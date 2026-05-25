"""
emails/views.py  — all endpoints require token auth
"""
import threading
from django.utils import timezone
from datetime import timedelta
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from . import services
from .models import EmailLog, EmailAccount
from .plan_limits import check_ai_reply_limit, get_user_limits
from .rules_engine import evaluate_rules


NO_ACCOUNT_ERROR = {
    "error": "no_account",
    "message": "No email account connected. Go to Accounts to connect one.",
}

def _get_account(request):
    account_id = request.query_params.get("account") or request.data.get("account")
    if account_id:
        try:
            return EmailAccount.objects.get(pk=account_id, user=request.user)
        except EmailAccount.DoesNotExist:
            pass
    return (
        EmailAccount.objects.filter(user=request.user, is_default=True).first()
        or EmailAccount.objects.filter(user=request.user).first()
        or services._env_account()
    )

def _has_account(request):
    """Returns True if user has at least one configured account (or env fallback)."""
    if EmailAccount.objects.filter(user=request.user).exists():
        return True
    # Check env fallback
    env = services._env_account()
    return bool(env.email_address and env.app_password)


# ── GET /api/email/conversations/ ─────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_conversations(request):
    if not _has_account(request):
        return Response(NO_ACCOUNT_ERROR, status=400)
    force   = request.query_params.get("refresh", "0") == "1"
    limit   = request.query_params.get("limit")
    account = _get_account(request)

    try:
        conversations = services.fetch_conversations(
            account, limit=int(limit) if limit else None, force_refresh=force
        )
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=502)

    replied_map = {
        log.email_id: {"reply_text": log.reply_text, "replied_at": log.replied_at.isoformat()}
        for log in EmailLog.objects.filter(user=request.user)
    }
    for conv in conversations:
        db = next((replied_map[m["message_id"]] for m in conv["messages"] if m["message_id"] in replied_map), None)
        if db:
            conv["replied"]    = True
            conv["reply_text"] = db["reply_text"]
            conv["replied_at"] = db["replied_at"]
        else:
            conv.setdefault("reply_text", "")
            conv.setdefault("replied_at", None)

    return Response({"conversations": conversations, "count": len(conversations), "cached": not force})


# ── GET /api/email/list/ ──────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_emails(request):
    if not _has_account(request):
        return Response(NO_ACCOUNT_ERROR, status=400)
    force   = request.query_params.get("refresh", "0") == "1"
    limit   = request.query_params.get("limit")
    account = _get_account(request)

    try:
        conversations = services.fetch_conversations(
            account, limit=int(limit) if limit else None, force_refresh=force
        )
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=502)

    replied_map = {
        log.email_id: {"reply_text": log.reply_text, "replied_at": log.replied_at.isoformat()}
        for log in EmailLog.objects.filter(user=request.user)
    }

    emails = []
    for conv in conversations:
        received = [m for m in conv["messages"] if not m["is_sent"]] or conv["messages"]
        m   = received[-1]
        mid = m["message_id"]
        db  = replied_map.get(mid)
        emails.append({
            "id":            m["imap_id"],
            "message_id":    mid,
            "sender":        m["sender"],
            "reply_to":      m["reply_to"],
            "subject":       m["subject"],
            "body":          m["body"],
            "date":          m["date"],
            "is_unread":     m["is_unread"],
            "replied":       conv["replied"] or bool(db),
            "reply_text":    (db or {}).get("reply_text", ""),
            "replied_at":    (db or {}).get("replied_at"),
            "thread_id":     conv["thread_id"],
            "message_count": conv["message_count"],
            "conversation":  conv,
        })
    return Response({"emails": emails, "count": len(emails)})


# ── POST /api/email/generate/ ────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_reply(request):
    sender  = request.data.get("sender",  "")
    subject = request.data.get("subject", "")
    body    = request.data.get("body",    "")
    if not body:
        return Response({"error": "Field 'body' is required."}, status=400)

    # Check plan limits
    allowed, used, limit = check_ai_reply_limit(request.user)
    if not allowed:
        limits = get_user_limits(request.user)
        return Response({
            "error": "limit_reached",
            "message": f"Daily AI reply limit reached ({used}/{limit}). Upgrade your plan to generate more replies.",
            "plan": limits.get("plan_name"),
        }, status=429)

    try:
        reply = services.generate_reply(sender, subject, body)
        return Response({"reply": reply})
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=502)


# ── POST /api/email/send/ ─────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def send_reply(request):
    reply_to   = request.data.get("reply_to",   "")
    subject    = request.data.get("subject",    "")
    body       = request.data.get("body",       "")
    message_id = request.data.get("message_id", "")
    sender_raw = request.data.get("sender",     "")
    was_auto   = request.data.get("was_auto",   False)
    if not reply_to or not body:
        return Response({"error": "Fields 'reply_to' and 'body' are required."}, status=400)
    account = _get_account(request)
    try:
        services.send_reply(account, reply_to, subject, body, message_id)
        EmailLog.objects.update_or_create(
            user=request.user, email_id=message_id or reply_to,
            defaults={
                "sender":     sender_raw or reply_to,
                "subject":    subject,
                "reply_text": body,
                "was_auto":   was_auto,
                "account":    account if hasattr(account, "pk") and account.pk else None,
            }
        )
        return Response({"sent": True})
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=502)


# ── GET /api/fetch_email/ ─────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def fetch_email(request):
    account = _get_account(request)
    try:
        emails = services.fetch_emails(account, limit=1)
        if not emails:
            return Response({"error": "No emails found."}, status=404)
        return Response(emails[0])
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=502)


# ── GET /api/stats/ ───────────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def stats(request):
    """
    Fast stats endpoint.
    - Uses CACHED conversations (no fresh IMAP fetch unless cache is cold).
    - Fetches unread count directly via a fast IMAP STATUS call in a thread.
    - DB log counts are always accurate.
    """
    account = _get_account(request)

    # ── 1. DB stats (always fast) ─────────────────────────────────────────────
    now  = timezone.now()
    logs = EmailLog.objects.filter(user=request.user)

    today         = logs.filter(replied_at__date=now.date()).count()
    week          = logs.filter(replied_at__gte=now - timedelta(days=7)).count()
    month         = logs.filter(replied_at__gte=now - timedelta(days=30)).count()
    total_replied_db = logs.count()
    auto_replied     = logs.filter(was_auto=True).count()

    daily = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        daily.append({"date": day.strftime("%a"), "count": logs.filter(replied_at__date=day.date()).count()})

    # ── 2. IMAP stats — use cache, fall back to fast STATUS call ──────────────
    total = unread = replied_total = 0
    try:
        # Try to get from cache first (free)
        cached = services._cache_get(services.cache_key(account))
        if cached is not None:
            conversations = cached
        else:
            # Cache is cold — do a quick fetch with account limit
            conversations = services.fetch_conversations(account)

        total        = len(conversations)
        unread       = sum(1 for c in conversations if c.get("is_unread"))
        imap_replied = sum(1 for c in conversations if c.get("replied"))

        # Union with DB replied IDs
        replied_ids = {log.email_id for log in logs}
        imap_mids   = {m["message_id"] for c in conversations if c.get("replied") for m in c["messages"] if m["message_id"]}
        replied_total = imap_replied + len(replied_ids - imap_mids)

    except Exception:
        pass  # stats degrade gracefully

    accounts_qs = EmailAccount.objects.filter(user=request.user)
    accounts = [
        {"id": a.pk, "label": a.label or a.email_address, "provider": a.provider,
         "is_default": a.is_default, "email_address": a.email_address}
        for a in accounts_qs
    ]

    return Response({
        "inbox": {
            "total":   total,
            "unread":  unread,
            "replied": replied_total,
            "pending": max(0, total - replied_total),
        },
        "replies": {
            "today": today, "week": week, "month": month,
            "total": total_replied_db, "auto": auto_replied,
        },
        "daily":    daily,
        "accounts": accounts,
    })
