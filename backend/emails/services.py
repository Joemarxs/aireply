"""
emails/services.py
──────────────────
All email operations now work against an EmailAccount instance passed in,
so each user can have multiple connected accounts.
"""

import imaplib, smtplib, email as email_lib, threading, time, re
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.header import decode_header as _hdr_decode

import anthropic
from django.conf import settings


# ─────────────────────────────────────────────────────────────────────────────
# Cache  { cache_key -> {"data": ..., "ts": float} }
# ─────────────────────────────────────────────────────────────────────────────
_CACHE: dict = {}
_CACHE_LOCK  = threading.Lock()
CACHE_TTL    = 300


def _cache_get(key):
    with _CACHE_LOCK:
        e = _CACHE.get(key)
        if e and (time.time() - e["ts"]) < CACHE_TTL:
            return e["data"]
    return None

def _cache_set(key, data):
    with _CACHE_LOCK:
        _CACHE[key] = {"data": data, "ts": time.time()}

def _cache_invalidate(key):
    with _CACHE_LOCK:
        _CACHE.pop(key, None)

def cache_key(account):
    return f"inbox:{account.email_address}:{account.pk}"


# ─────────────────────────────────────────────────────────────────────────────
# Header helpers
# ─────────────────────────────────────────────────────────────────────────────

def _decode_header_value(raw) -> str:
    parts = _hdr_decode(raw or "")
    out = []
    for chunk, enc in parts:
        if isinstance(chunk, bytes):
            out.append(chunk.decode(enc or "utf-8", errors="replace"))
        else:
            out.append(chunk)
    return " ".join(out).strip()

def _clean_mid(mid: str) -> str:
    return mid.strip().strip("<>") if mid else ""

def _parse_references(raw: str) -> list:
    return [m.strip("<>") for m in re.findall(r"<[^>]+>", raw or "")]

def _extract_body(msg) -> str:
    if msg.is_multipart():
        for part in msg.walk():
            ct = part.get_content_type()
            cd = part.get("Content-Disposition", "")
            if ct == "text/plain" and "attachment" not in cd:
                charset = part.get_content_charset() or "utf-8"
                try:
                    return part.get_payload(decode=True).decode(charset, errors="replace")
                except Exception:
                    return ""
        for part in msg.walk():
            if part.get_content_type() == "text/html" and "attachment" not in part.get("Content-Disposition", ""):
                charset = part.get_content_charset() or "utf-8"
                raw_html = part.get_payload(decode=True).decode(charset, errors="replace")
                return re.sub(r"<[^>]+>", "", raw_html).strip()
    else:
        charset = msg.get_content_charset() or "utf-8"
        try:
            return msg.get_payload(decode=True).decode(charset, errors="replace")
        except Exception:
            return ""
    return ""


# ─────────────────────────────────────────────────────────────────────────────
# Fetch raw messages from a folder
# ─────────────────────────────────────────────────────────────────────────────

_SENT_CANDIDATES = [
    "Sent", "Sent Messages", "Sent Items",
    '"Sent Messages"', "[Gmail]/Sent Mail", "INBOX.Sent",
]

def _fetch_folder(mail, folder: str, limit: int) -> list:
    try:
        st, _ = mail.select(f'"{folder}"', readonly=True)
        if st != "OK":
            st, _ = mail.select(folder, readonly=True)
            if st != "OK":
                return []
    except Exception:
        return []

    st, data = mail.search(None, "ALL")
    if st != "OK" or not data[0]:
        return []

    all_ids = data[0].split()
    selected = all_ids[-limit:][::-1]

    try:
        _, unseen = mail.search(None, "UNSEEN")
        unseen_ids = set(unseen[0].split()) if unseen[0] else set()
    except Exception:
        unseen_ids = set()

    messages = []
    for msg_id in selected:
        try:
            st, msg_data = mail.fetch(msg_id, "(RFC822)")
            if st != "OK":
                continue
            msg = email_lib.message_from_bytes(msg_data[0][1])
            messages.append({
                "imap_id":     msg_id.decode(),
                "folder":      folder,
                "message_id":  _clean_mid(msg.get("Message-ID", "")),
                "in_reply_to": _clean_mid(msg.get("In-Reply-To", "")),
                "references":  _parse_references(msg.get("References", "")),
                "sender":      msg.get("From", ""),
                "reply_to":    msg.get("Reply-To", "") or msg.get("From", ""),
                "to":          msg.get("To", ""),
                "subject":     _decode_header_value(msg.get("Subject", "(no subject)")),
                "body":        _extract_body(msg).strip(),
                "date":        msg.get("Date", ""),
                "is_unread":   msg_id in unseen_ids,
                "is_sent":     folder.lower() not in ("inbox",),
            })
        except Exception:
            continue
    return messages


def _find_sent_folder(mail) -> str | None:
    try:
        _, folders = mail.list()
        names = []
        for f in folders:
            if isinstance(f, bytes):
                f = f.decode(errors="replace")
            parts = f.split('"')
            names.append(parts[-2] if len(parts) >= 3 else f.split()[-1].strip('"'))
        for c in _SENT_CANDIDATES:
            clean = c.strip('"')
            if any(n.lower() == clean.lower() for n in names):
                return clean
    except Exception:
        pass
    return None


# ─────────────────────────────────────────────────────────────────────────────
# Threading
# ─────────────────────────────────────────────────────────────────────────────

def _normalise_subject(s: str) -> str:
    return re.sub(r"^(re|fwd?|fw)[\s:]+", "", s.strip(), flags=re.IGNORECASE).lower().strip()

def _extract_email_addr(raw: str) -> str:
    m = re.search(r"<([^>]+)>", raw)
    return m.group(1).lower() if m else raw.lower().strip()

def _date_key(x):
    try:
        from email.utils import parsedate_to_datetime
        from datetime import timezone
        dt = parsedate_to_datetime(x["date"])
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        from datetime import datetime, timezone
        return datetime.min.replace(tzinfo=timezone.utc)

def _contact_key(email_addr: str, own_email: str) -> str:
    """
    Return the external party's email address for a message.
    For sent messages, that is the To: address; for received it is From:.
    This ensures all messages between two people share the same contact key.
    """
    a = email_addr.lower().strip()
    o = own_email.lower().strip()
    return a if a != o else ""


def _thread_messages(messages: list, own_email: str = "") -> list:
    """
    Group messages into conversations.

    Rules to keep conversations UNIQUE and NON-MIXED:
    1. Primary key: explicit Message-ID / In-Reply-To / References headers.
       These are authoritative — follow them unconditionally.
    2. Subject fallback: only group by normalised subject when BOTH messages
       involve the same external contact (same From/To address pair).
       This prevents different people's "Re: Hello" threads from merging.
    3. Every message belongs to exactly one conversation.
    """
    parent = {m["message_id"]: m["message_id"] for m in messages if m["message_id"]}

    def find(x):
        while parent.get(x, x) != x:
            parent[x] = parent.get(parent.get(x, x), x)
            x = parent.get(x, x)
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    # Pass 1: thread by explicit headers (always safe)
    for m in messages:
        if not m["message_id"]:
            continue
        if m["in_reply_to"] and m["in_reply_to"] in parent:
            union(m["message_id"], m["in_reply_to"])
        for ref in m["references"]:
            if ref in parent:
                union(m["message_id"], ref)

    # Pass 2: subject fallback — ONLY within the same contact
    # key = (normalised_subject, external_contact_email)
    subj_contact_root: dict = {}
    for m in messages:
        if not m["message_id"]:
            continue
        norm    = _normalise_subject(m["subject"])
        contact = _extract_email_addr(m["to"] if m["is_sent"] else m["sender"])
        # Skip if contact is ourself or unknown
        if not contact or contact == own_email.lower():
            continue
        sc_key = (norm, contact)
        root   = find(m["message_id"])
        if sc_key not in subj_contact_root:
            subj_contact_root[sc_key] = root
        else:
            union(root, subj_contact_root[sc_key])

    # Cluster
    clusters: dict = {}
    for m in messages:
        key = find(m["message_id"]) if m["message_id"] else f"__no_mid_{m['imap_id']}"
        clusters.setdefault(key, []).append(m)

    conversations = []
    for thread_id, msgs in clusters.items():
        msgs.sort(key=_date_key)
        # External participants = everyone except own account
        external = [
            _extract_email_addr(m["to"] if m["is_sent"] else m["sender"])
            for m in msgs
        ]
        participants = list({e for e in external if e and e != own_email.lower()})

        conversations.append({
            "thread_id":     thread_id,
            "subject":       msgs[0]["subject"],
            "participants":  participants,
            "last_date":     msgs[-1]["date"] if msgs else "",
            "is_unread":     any(m["is_unread"] for m in msgs),
            "replied":       any(m["is_sent"] for m in msgs),
            "message_count": len(msgs),
            "reply_text":    "",
            "replied_at":    None,
            "messages":      msgs,
        })

    conversations.sort(key=lambda c: _date_key({"date": c["last_date"]}), reverse=True)
    return conversations


# ─────────────────────────────────────────────────────────────────────────────
# Public API — all take an EmailAccount instance
# ─────────────────────────────────────────────────────────────────────────────

def fetch_conversations(account, limit: int = None, force_refresh: bool = False) -> list:
    """
    Fetch INBOX + Sent, thread them into per-contact conversations.
    `limit` defaults to account.fetch_limit (configurable per account).
    """
    # Respect per-account fetch limit; caller can override but never exceed 200
    effective_limit = limit or getattr(account, "fetch_limit", 20) or 20
    effective_limit = min(int(effective_limit), 200)

    key = cache_key(account)
    if not force_refresh:
        cached = _cache_get(key)
        if cached is not None:
            return cached

    own_email = account.email_address.lower().strip()

    try:
        with imaplib.IMAP4_SSL(account.imap_host, account.imap_port) as mail:
            mail.login(account.email_address, account.app_password)
            inbox_msgs = _fetch_folder(mail, "INBOX", effective_limit)
            sent_folder = _find_sent_folder(mail)
            sent_msgs   = _fetch_folder(mail, sent_folder, effective_limit) if sent_folder else []
            for m in sent_msgs:
                m["is_sent"] = True
            conversations = _thread_messages(inbox_msgs + sent_msgs, own_email=own_email)
    except (imaplib.IMAP4.error, OSError) as exc:
        raise RuntimeError(f"IMAP error: {exc}") from exc

    _cache_set(key, conversations)
    return conversations


def fetch_emails(account, limit: int = 20) -> list:
    conversations = fetch_conversations(account, limit=limit)
    flat = []
    for conv in conversations:
        received = [m for m in conv["messages"] if not m["is_sent"]] or conv["messages"]
        m = received[-1]
        flat.append({
            "id":            m["imap_id"],
            "message_id":    m["message_id"],
            "sender":        m["sender"],
            "reply_to":      m["reply_to"],
            "subject":       m["subject"],
            "body":          m["body"],
            "date":          m["date"],
            "is_unread":     m["is_unread"],
            "replied":       conv["replied"],
            "thread_id":     conv["thread_id"],
            "message_count": conv["message_count"],
            "conversation":  conv,
        })
    return flat


def generate_reply(sender: str, subject: str, body: str) -> str:
    api_key = settings.ANTHROPIC_API_KEY
    if not api_key:
        raise RuntimeError("ANTHROPIC_API_KEY is not set.")

    client = anthropic.Anthropic(api_key=api_key)
    prompt = f"""You are a professional email assistant. Write a concise, polite reply.
Rules: 3-5 sentences. Professional and friendly. Don't invent facts. No subject line. End with "Best regards," followed by a blank line.

From: {sender}
Subject: {subject}

{body}

Write only the reply body:"""

    try:
        msg = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=512,
            messages=[{"role": "user", "content": prompt}],
        )
        return msg.content[0].text.strip()
    except anthropic.APIError as exc:
        raise RuntimeError(f"Claude API error: {exc}") from exc


def send_reply(account, reply_to: str, subject: str, body: str, in_reply_to: str = "") -> None:
    msg = MIMEMultipart("alternative")
    msg["Subject"]  = f"Re: {subject}" if not subject.lower().startswith("re:") else subject
    msg["From"]     = account.email_address
    msg["To"]       = reply_to
    if in_reply_to:
        irt = f"<{in_reply_to}>" if not in_reply_to.startswith("<") else in_reply_to
        msg["In-Reply-To"] = irt
        msg["References"]  = irt
    msg.attach(MIMEText(body, "plain"))

    try:
        with smtplib.SMTP_SSL(account.smtp_host, account.smtp_port) as server:
            server.login(account.email_address, account.app_password)
            server.sendmail(account.email_address, reply_to, msg.as_string())
    except (smtplib.SMTPException, OSError) as exc:
        raise RuntimeError(f"SMTP error: {exc}") from exc

    _cache_invalidate(cache_key(account))


# Legacy fallback using .env (used when no account configured yet)
def _env_account():
    from types import SimpleNamespace
    return SimpleNamespace(
        pk=0,
        email_address=settings.EMAIL_ADDRESS or "",
        app_password=settings.EMAIL_PASSWORD or "",
        imap_host=settings.IMAP_HOST,
        imap_port=settings.IMAP_PORT,
        smtp_host=settings.SMTP_HOST,
        smtp_port=settings.SMTP_PORT,
    )
