"""
rules_engine.py
───────────────
Evaluate ReplyRules against an email dict.

Usage:
    from emails.rules_engine import evaluate_rules

    result = evaluate_rules(user, email_dict)
    # result = {
    #   "action":       "auto_reply" | "skip" | "normal",  # normal = no rule matched
    #   "custom_reply": str | None,                        # if action==auto_reply and rule has custom text
    #   "rule":         ReplyRule | None,
    # }
"""

import re
from datetime import datetime, timezone as tz

MARKETING_PATTERNS = [
    r"unsubscribe", r"no.reply@", r"noreply@", r"donotreply@",
    r"newsletter", r"marketing@", r"promo@", r"deals@",
    r"notifications?@", r"alert@", r"news@",
    r"click here to unsubscribe", r"mailing list",
    r"you're receiving this", r"list-unsubscribe",
    r"automated.message", r"do not reply",
]

def _looks_like_marketing(email: dict) -> bool:
    haystack = (email.get("sender", "") + " " + email.get("body", "")).lower()
    return any(re.search(p, haystack) for p in MARKETING_PATTERNS)


def _keywords_match(text: str, keywords_csv: str) -> bool:
    """Return True if ANY keyword from the CSV is found in text (case-insensitive)."""
    if not keywords_csv.strip():
        return False
    text_lower = text.lower()
    for kw in keywords_csv.split(","):
        kw = kw.strip().lower()
        if kw and kw in text_lower:
            return True
    return False


def _day_allowed(allowed_days: list) -> bool:
    if not allowed_days:
        return True
    today = datetime.now(tz.utc).weekday()
    return today in allowed_days


def _time_allowed(time_from, time_to) -> bool:
    if time_from is None and time_to is None:
        return True
    now_t = datetime.now(tz.utc).time().replace(tzinfo=None)
    if time_from and time_to:
        if time_from <= time_to:
            return time_from <= now_t <= time_to
        else:  # spans midnight
            return now_t >= time_from or now_t <= time_to
    if time_from:
        return now_t >= time_from
    if time_to:
        return now_t <= time_to
    return True


def evaluate_rules(user, email: dict) -> dict:
    """
    Walk through the user's active rules in sort_order and return the first match.
    Returns {"action": "normal", "custom_reply": None, "rule": None} if nothing matches.
    """
    from .models import ReplyRule
    rules = ReplyRule.objects.filter(user=user, is_active=True)

    sender  = email.get("sender",  "").lower()
    subject = email.get("subject", "").lower()
    body    = email.get("body",    "")

    for rule in rules:
        # ── Day / time gate ──────────────────────────────────────────────────
        if not _day_allowed(rule.allowed_days):
            continue
        if not _time_allowed(rule.time_from, rule.time_to):
            continue

        # ── Marketing filter ─────────────────────────────────────────────────
        if rule.skip_marketing and _looks_like_marketing(email):
            return {"action": "skip", "custom_reply": None, "rule": rule}

        # ── Sender conditions ────────────────────────────────────────────────
        if rule.sender_contains and rule.sender_contains.lower() not in sender:
            continue
        if rule.sender_not_contains and rule.sender_not_contains.lower() in sender:
            continue

        # ── Subject conditions ───────────────────────────────────────────────
        if rule.subject_contains and rule.subject_contains.lower() not in subject:
            continue
        if rule.subject_not_contains and rule.subject_not_contains.lower() in subject:
            continue

        # ── Body keyword conditions ──────────────────────────────────────────
        if rule.body_keywords and not _keywords_match(body, rule.body_keywords):
            continue
        if rule.body_exclude_keywords and _keywords_match(body, rule.body_exclude_keywords):
            continue

        # ── Rule matched ─────────────────────────────────────────────────────
        custom = rule.custom_reply.strip() or None
        return {"action": rule.action, "custom_reply": custom, "rule": rule}

    return {"action": "normal", "custom_reply": None, "rule": None}
