"""
criteria_views.py — CRUD for ReplyCriteria + subscription enforcement
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import ReplyCriteria, EmailAccount, EmailLog
from . import services


def _get_or_create_criteria(user):
    criteria, _ = ReplyCriteria.objects.get_or_create(user=user)
    return criteria


def _serialize_criteria(c):
    return {
        "id":                    c.pk,
        "enabled":               c.enabled,
        "auto_reply_weekends":   c.auto_reply_weekends,
        "auto_reply_after_hours": c.auto_reply_after_hours,
        "after_hours_start":     c.after_hours_start.strftime("%H:%M") if c.after_hours_start else None,
        "after_hours_end":       c.after_hours_end.strftime("%H:%M") if c.after_hours_end else None,
        "whitelist_senders":     c.whitelist_senders or [],
        "blacklist_senders":     c.blacklist_senders or [],
        "skip_marketing":        c.skip_marketing,
        "keyword_rules":         c.keyword_rules or [],
        "default_template":      c.default_template,
        "updated_at":            c.updated_at.isoformat(),
    }


# ── GET / PUT  /api/criteria/ ─────────────────────────────────────────────────
@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
def reply_criteria(request):
    criteria = _get_or_create_criteria(request.user)

    if request.method == "GET":
        return Response(_serialize_criteria(criteria))

    # PUT — update
    d = request.data
    bool_fields = [
        "enabled", "auto_reply_weekends", "auto_reply_after_hours", "skip_marketing"
    ]
    for f in bool_fields:
        if f in d:
            setattr(criteria, f, bool(d[f]))

    if "after_hours_start" in d:
        criteria.after_hours_start = d["after_hours_start"] or None
    if "after_hours_end" in d:
        criteria.after_hours_end = d["after_hours_end"] or None
    if "whitelist_senders" in d:
        criteria.whitelist_senders = [s.strip() for s in (d["whitelist_senders"] or []) if s.strip()]
    if "blacklist_senders" in d:
        criteria.blacklist_senders = [s.strip() for s in (d["blacklist_senders"] or []) if s.strip()]
    if "keyword_rules" in d:
        criteria.keyword_rules = d["keyword_rules"] or []
    if "default_template" in d:
        criteria.default_template = d["default_template"] or ""

    criteria.save()
    return Response(_serialize_criteria(criteria))


# ── POST  /api/criteria/test/ — test a single email against criteria ──────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def test_criteria(request):
    sender  = request.data.get("sender",  "")
    subject = request.data.get("subject", "")
    body    = request.data.get("body",    "")

    criteria = _get_or_create_criteria(request.user)
    should_reply, template = criteria.should_auto_reply(sender, subject, body)

    return Response({
        "should_auto_reply": should_reply,
        "matched_template":  template,
        "reason":            "keyword_or_whitelist" if should_reply else "blocked_or_no_match",
    })


# ── POST  /api/criteria/run/ — run auto-reply pass against inbox ──────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def run_auto_reply(request):
    """
    Scans the inbox and sends auto-replies for emails that match criteria.
    Respects subscription limits.
    """
    from django.utils import timezone
    from .models import UserSubscription

    criteria = _get_or_create_criteria(request.user)
    if not criteria.enabled:
        return Response({"error": "Auto-reply criteria is disabled."}, status=400)

    # ── Subscription enforcement ───────────────────────────────────────────────
    try:
        sub = request.user.subscription
        if not sub.is_valid():
            return Response({"error": "Your subscription has expired. Please renew to use auto-reply."}, status=403)
        plan = sub.plan
        if plan:
            today_count = EmailLog.objects.filter(
                user=request.user, replied_at__date=timezone.now().date()
            ).count()
            if today_count >= plan.max_emails_day:
                return Response({
                    "error": f"Daily limit reached ({plan.max_emails_day} emails/day on {plan.name} plan).",
                    "limit": plan.max_emails_day,
                    "used":  today_count,
                }, status=429)
            ai_month = EmailLog.objects.filter(
                user=request.user, was_auto=True,
                replied_at__gte=timezone.now().replace(day=1, hour=0, minute=0, second=0)
            ).count()
            if ai_month >= plan.max_ai_replies:
                return Response({
                    "error": f"Monthly AI reply limit reached ({plan.max_ai_replies} on {plan.name} plan).",
                    "limit": plan.max_ai_replies,
                    "used":  ai_month,
                }, status=429)
    except UserSubscription.DoesNotExist:
        return Response({"error": "No subscription found."}, status=403)

    account_id = request.data.get("account")
    if account_id:
        try:
            account = EmailAccount.objects.get(pk=account_id, user=request.user)
        except EmailAccount.DoesNotExist:
            return Response({"error": "Account not found."}, status=404)
    else:
        account = (
            EmailAccount.objects.filter(user=request.user, is_default=True).first()
            or EmailAccount.objects.filter(user=request.user).first()
        )

    if not account:
        return Response({"error": "No email account configured."}, status=400)

    try:
        emails = services.fetch_emails(account, limit=50)
    except RuntimeError as exc:
        return Response({"error": str(exc)}, status=502)

    already_replied = {
        log.email_id for log in EmailLog.objects.filter(user=request.user)
    }

    sent = []
    skipped = []
    errors = []

    for email in emails:
        mid = email["message_id"]
        if mid in already_replied or email.get("replied"):
            continue

        should_reply, template = criteria.should_auto_reply(
            email["sender"], email["subject"], email["body"]
        )
        if not should_reply:
            skipped.append({"id": mid, "subject": email["subject"]})
            continue

        # Re-check per-run limits
        today_count = EmailLog.objects.filter(
            user=request.user, replied_at__date=timezone.now().date()
        ).count()
        if plan and today_count >= plan.max_emails_day:
            break

        # Generate reply if no template
        reply_body = template
        if not reply_body:
            try:
                reply_body = services.generate_reply(
                    email["sender"], email["subject"], email["body"]
                )
            except RuntimeError as exc:
                errors.append({"id": mid, "error": str(exc)})
                continue

        try:
            services.send_reply(account, email["reply_to"], email["subject"], reply_body, mid)
            EmailLog.objects.update_or_create(
                user=request.user, email_id=mid,
                defaults={
                    "sender":     email["sender"],
                    "subject":    email["subject"],
                    "reply_text": reply_body,
                    "was_auto":   True,
                    "account":    account,
                }
            )
            sent.append({"id": mid, "subject": email["subject"], "to": email["reply_to"]})
        except RuntimeError as exc:
            errors.append({"id": mid, "error": str(exc)})

    return Response({
        "sent":    sent,
        "skipped": skipped,
        "errors":  errors,
        "summary": f"Sent {len(sent)}, skipped {len(skipped)}, errors {len(errors)}",
    })
