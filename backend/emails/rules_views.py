from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import ReplyRule


def _rule_data(r):
    return {
        "id":                   r.pk,
        "name":                 r.name,
        "action":               r.action,
        "is_active":            r.is_active,
        "sort_order":           r.sort_order,
        "sender_contains":      r.sender_contains,
        "sender_not_contains":  r.sender_not_contains,
        "subject_contains":     r.subject_contains,
        "subject_not_contains": r.subject_not_contains,
        "body_keywords":        r.body_keywords,
        "body_exclude_keywords":r.body_exclude_keywords,
        "allowed_days":         r.allowed_days,
        "time_from":            r.time_from.strftime("%H:%M") if r.time_from else None,
        "time_to":              r.time_to.strftime("%H:%M")   if r.time_to   else None,
        "skip_marketing":       r.skip_marketing,
        "custom_reply":         r.custom_reply,
        "created_at":           r.created_at.isoformat(),
    }


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def reply_rules(request):
    if request.method == "GET":
        rules = ReplyRule.objects.filter(user=request.user)
        return Response({"rules": [_rule_data(r) for r in rules]})

    d = request.data
    rule = ReplyRule.objects.create(
        user                  = request.user,
        name                  = d.get("name", "New rule"),
        action                = d.get("action", "auto_reply"),
        is_active             = d.get("is_active", True),
        sort_order            = d.get("sort_order", 0),
        sender_contains       = d.get("sender_contains", ""),
        sender_not_contains   = d.get("sender_not_contains", ""),
        subject_contains      = d.get("subject_contains", ""),
        subject_not_contains  = d.get("subject_not_contains", ""),
        body_keywords         = d.get("body_keywords", ""),
        body_exclude_keywords = d.get("body_exclude_keywords", ""),
        allowed_days          = d.get("allowed_days", []),
        time_from             = d.get("time_from") or None,
        time_to               = d.get("time_to")   or None,
        skip_marketing        = d.get("skip_marketing", False),
        custom_reply          = d.get("custom_reply", ""),
    )
    return Response(_rule_data(rule), status=201)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def reply_rule_detail(request, pk):
    try:
        rule = ReplyRule.objects.get(pk=pk, user=request.user)
    except ReplyRule.DoesNotExist:
        return Response({"error": "Not found."}, status=404)

    if request.method == "GET":
        return Response(_rule_data(rule))

    if request.method == "PUT":
        d = request.data
        fields = [
            "name","action","is_active","sort_order",
            "sender_contains","sender_not_contains",
            "subject_contains","subject_not_contains",
            "body_keywords","body_exclude_keywords",
            "allowed_days","skip_marketing","custom_reply",
        ]
        for f in fields:
            if f in d:
                setattr(rule, f, d[f])
        if "time_from" in d:
            rule.time_from = d["time_from"] or None
        if "time_to" in d:
            rule.time_to = d["time_to"] or None
        rule.save()
        return Response(_rule_data(rule))

    rule.delete()
    return Response({"deleted": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def test_rule(request, pk):
    """Test a rule against a sample email payload."""
    try:
        ReplyRule.objects.get(pk=pk, user=request.user)
    except ReplyRule.DoesNotExist:
        return Response({"error": "Not found."}, status=404)

    from .rules_engine import evaluate_rules
    email = {
        "sender":  request.data.get("sender", ""),
        "subject": request.data.get("subject", ""),
        "body":    request.data.get("body", ""),
    }
    result = evaluate_rules(request.user, email)
    return Response({
        "action":       result["action"],
        "rule_matched": result["rule"].name if result["rule"] else None,
        "custom_reply": result["custom_reply"],
    })
