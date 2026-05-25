"""
plan_limits.py
──────────────
Helpers to check if a user is within their plan's limits.
"""
from datetime import timedelta
from django.utils import timezone


# Starter / free plan defaults used when no subscription exists
FREE_LIMITS = {
    "max_accounts":   1,
    "max_ai_replies": 20,
}


def get_user_limits(user):
    """Return the effective limits dict for this user."""
    try:
        sub = user.subscription
        if sub and sub.plan and sub.is_valid():
            return {
                "max_accounts":   sub.plan.max_accounts,
                "max_ai_replies": sub.plan.max_ai_replies,
                "plan_name":      sub.plan.name,
                "status":         sub.status,
            }
    except Exception:
        pass
    return {**FREE_LIMITS, "plan_name": "Free", "status": "none"}


def check_ai_reply_limit(user):
    """
    Returns (allowed: bool, used: int, limit: int).
    Counts AI replies generated today.
    """
    from .models import EmailLog
    limits = get_user_limits(user)
    limit  = limits["max_ai_replies"]
    today  = timezone.now().date()
    used   = EmailLog.objects.filter(
        user=user,
        replied_at__date=today,
        was_auto=True,
    ).count()
    return used < limit, used, limit


def check_account_limit(user):
    """Returns (allowed: bool, used: int, limit: int)."""
    from .models import EmailAccount
    limits = get_user_limits(user)
    limit  = limits["max_accounts"]
    used   = EmailAccount.objects.filter(user=user).count()
    return used < limit, used, limit
