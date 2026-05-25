"""
subscription_views.py — Plans, payments (M-Pesa STK push), admin management
"""
import base64, json, requests
from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework import status

from .models import SubscriptionPlan, UserSubscription, Payment


# ── Public: list plans ────────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([AllowAny])
def list_plans(request):
    plans = SubscriptionPlan.objects.filter(is_active=True)
    return Response({"plans": [_plan_data(p) for p in plans]})


# ── User: get my subscription ─────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_subscription(request):
    sub = _ensure_subscription(request.user)
    return Response(_sub_data(sub))


# ── User: initiate M-Pesa STK push ────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def initiate_payment(request):
    plan_id      = request.data.get("plan_id")
    phone        = request.data.get("phone", "").strip()
    billing      = request.data.get("billing", "monthly")

    if not plan_id or not phone:
        return Response({"error": "plan_id and phone are required."}, status=400)

    try:
        plan = SubscriptionPlan.objects.get(pk=plan_id, is_active=True)
    except SubscriptionPlan.DoesNotExist:
        return Response({"error": "Plan not found."}, status=404)

    amount = float(plan.price_annual if billing == "annual" and plan.price_annual else plan.price_monthly)
    phone  = _normalise_phone(phone)
    if not phone:
        return Response({"error": "Invalid phone number. Use format: 07XXXXXXXX or 254XXXXXXXXX"}, status=400)

    # Create pending payment record
    payment = Payment.objects.create(
        user=request.user, plan=plan,
        amount=amount, phone_number=phone, billing=billing,
    )

    # Try real M-Pesa STK push; fall back to simulation if not configured
    mpesa_cfg = _mpesa_config()
    if mpesa_cfg:
        result = _stk_push(mpesa_cfg, phone, amount, payment.pk)
        if result.get("error"):
            payment.status = "failed"
            payment.save()
            return Response({"error": result["error"]}, status=502)
        payment.mpesa_ref = result.get("CheckoutRequestID", "")
        payment.save()
        return Response({
            "payment_id":    payment.pk,
            "checkout_id":   payment.mpesa_ref,
            "message":       "STK push sent. Enter your M-Pesa PIN on your phone.",
            "simulated":     False,
        })
    else:
        # Simulation mode — auto-confirm after 3 seconds
        payment.mpesa_ref     = f"SIM_{payment.pk}"
        payment.mpesa_receipt = f"SIM{payment.pk:08d}"
        payment.status        = "success"
        payment.save()
        _activate_subscription(request.user, plan, billing)
        return Response({
            "payment_id":  payment.pk,
            "message":     "Payment simulated (M-Pesa not configured). Subscription activated.",
            "simulated":   True,
        })


# ── M-Pesa callback (called by Safaricom) ────────────────────────────────────
@api_view(["POST"])
@permission_classes([AllowAny])
def mpesa_callback(request):
    data = request.data
    try:
        body = data.get("Body", {}).get("stkCallback", {})
        checkout_id   = body.get("CheckoutRequestID", "")
        result_code   = body.get("ResultCode", 1)
        result_desc   = body.get("ResultDesc", "")
        callback_meta = body.get("CallbackMetadata", {}).get("Item", [])

        receipt = next((i["Value"] for i in callback_meta if i["Name"] == "MpesaReceiptNumber"), "")

        payment = Payment.objects.filter(mpesa_ref=checkout_id).first()
        if not payment:
            return Response({"ResultCode": 0, "ResultDesc": "Accepted"})

        payment.callback_data = data
        if result_code == 0:
            payment.status        = "success"
            payment.mpesa_receipt = receipt
            payment.save()
            _activate_subscription(payment.user, payment.plan, payment.billing)
        else:
            payment.status = "failed"
            payment.save()
    except Exception:
        pass
    return Response({"ResultCode": 0, "ResultDesc": "Accepted"})


# ── User: check payment status ────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def payment_status(request, pk):
    try:
        payment = Payment.objects.get(pk=pk, user=request.user)
    except Payment.DoesNotExist:
        return Response({"error": "Not found."}, status=404)
    return Response({
        "status":  payment.status,
        "receipt": payment.mpesa_receipt,
        "plan":    payment.plan.name if payment.plan else "",
    })


# ── User: payment history ─────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def payment_history(request):
    payments = Payment.objects.filter(user=request.user)[:20]
    return Response({"payments": [_payment_data(p) for p in payments]})


# ── Admin: list all plans ─────────────────────────────────────────────────────
@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def admin_plans(request):
    if request.method == "GET":
        plans = SubscriptionPlan.objects.all()
        return Response({"plans": [_plan_data(p) for p in plans]})
    # POST — create plan
    d = request.data
    plan = SubscriptionPlan.objects.create(
        name           = d.get("name", ""),
        slug           = d.get("slug", ""),
        price_monthly  = d.get("price_monthly", 0),
        price_annual   = d.get("price_annual",  0),
        max_accounts   = d.get("max_accounts",  1),
        max_emails_day = d.get("max_emails_day", 50),
        max_ai_replies = d.get("max_ai_replies", 50),
        features       = d.get("features",  []),
        is_active      = d.get("is_active", True),
        is_popular     = d.get("is_popular", False),
        sort_order     = d.get("sort_order", 0),
    )
    return Response(_plan_data(plan), status=201)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAdminUser])
def admin_plan_detail(request, pk):
    try:
        plan = SubscriptionPlan.objects.get(pk=pk)
    except SubscriptionPlan.DoesNotExist:
        return Response({"error": "Not found."}, status=404)
    if request.method == "GET":
        return Response(_plan_data(plan))
    if request.method == "PUT":
        d = request.data
        for f in ["name","slug","price_monthly","price_annual","max_accounts",
                  "max_emails_day","max_ai_replies","features","is_active","is_popular","sort_order"]:
            if f in d: setattr(plan, f, d[f])
        plan.save()
        return Response(_plan_data(plan))
    plan.delete()
    return Response({"deleted": True})


# ── Admin: list users ─────────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_users(request):
    search = request.query_params.get("q", "")
    users  = User.objects.all().order_by("-date_joined")
    if search:
        users = users.filter(username__icontains=search) | users.filter(email__icontains=search)
    data = []
    for u in users[:100]:
        sub = getattr(u, "subscription", None)
        data.append({
            "id":          u.pk,
            "username":    u.username,
            "email":       u.email,
            "is_active":   u.is_active,
            "is_staff":    u.is_staff,
            "date_joined": u.date_joined.isoformat(),
            "subscription": _sub_data(sub) if sub else None,
        })
    return Response({"users": data, "count": len(data)})


@api_view(["PUT"])
@permission_classes([IsAdminUser])
def admin_user_detail(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({"error": "Not found."}, status=404)
    d = request.data
    if "is_active" in d: user.is_active = d["is_active"]
    if "is_staff"  in d: user.is_staff  = d["is_staff"]
    if "plan_id"   in d:
        try:
            plan = SubscriptionPlan.objects.get(pk=d["plan_id"])
            sub  = _ensure_subscription(user)
            sub.plan   = plan
            sub.status = "active"
            sub.expires_at = timezone.now() + timedelta(days=30)
            sub.save()
        except SubscriptionPlan.DoesNotExist:
            pass
    user.save()
    return Response({"ok": True})


# ── Admin: payment list ───────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_payments(request):
    payments = Payment.objects.select_related("user","plan").all()[:200]
    return Response({"payments": [_payment_data(p) for p in payments]})


# ── Admin: dashboard stats ────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_stats(request):
    now = timezone.now()
    return Response({
        "total_users":   User.objects.count(),
        "active_subs":   UserSubscription.objects.filter(status="active").count(),
        "trial_subs":    UserSubscription.objects.filter(status="trial").count(),
        "revenue_month": sum(
            float(p.amount) for p in
            Payment.objects.filter(status="success", created_at__gte=now - timedelta(days=30))
        ),
        "revenue_total": sum(float(p.amount) for p in Payment.objects.filter(status="success")),
        "payments_today": Payment.objects.filter(status="success", created_at__date=now.date()).count(),
    })


# ── Helpers ───────────────────────────────────────────────────────────────────

def _ensure_subscription(user):
    sub, created = UserSubscription.objects.get_or_create(user=user)
    if created:
        # Assign free/trial plan
        free = SubscriptionPlan.objects.filter(is_active=True).order_by("price_monthly").first()
        if free:
            sub.plan   = free
            sub.status = "trial"
            sub.expires_at = timezone.now() + timedelta(days=14)
            sub.save()
    return sub


def _activate_subscription(user, plan, billing="monthly"):
    sub, _ = UserSubscription.objects.get_or_create(user=user)
    sub.plan    = plan
    sub.status  = "active"
    sub.billing = billing
    days = 365 if billing == "annual" else 30
    sub.expires_at = timezone.now() + timedelta(days=days)
    sub.save()


def _plan_data(p):
    return {
        "id": p.pk, "name": p.name, "slug": p.slug,
        "price_monthly": float(p.price_monthly),
        "price_annual":  float(p.price_annual),
        "max_accounts":  p.max_accounts,
        "max_emails_day": p.max_emails_day,
        "max_ai_replies": p.max_ai_replies,
        "features":  p.features,
        "is_active": p.is_active,
        "is_popular": p.is_popular,
        "sort_order": p.sort_order,
    }


def _sub_data(sub):
    if not sub:
        return None
    return {
        "plan":       _plan_data(sub.plan) if sub.plan else None,
        "status":     sub.status,
        "billing":    sub.billing,
        "expires_at": sub.expires_at.isoformat() if sub.expires_at else None,
        "is_valid":   sub.is_valid(),
    }


def _payment_data(p):
    return {
        "id":         p.pk,
        "user":       p.user.username,
        "plan":       p.plan.name if p.plan else "",
        "amount":     float(p.amount),
        "phone":      p.phone_number,
        "status":     p.status,
        "receipt":    p.mpesa_receipt,
        "billing":    p.billing,
        "created_at": p.created_at.isoformat(),
    }


def _normalise_phone(phone):
    """Convert 07XX or +254XX to 254XXXXXXXXX"""
    import re
    p = re.sub(r"\D", "", phone)
    if p.startswith("0") and len(p) == 10:
        p = "254" + p[1:]
    if p.startswith("254") and len(p) == 12:
        return p
    return ""


def _mpesa_config():
    c_key    = getattr(settings, "MPESA_CONSUMER_KEY",    "")
    c_secret = getattr(settings, "MPESA_CONSUMER_SECRET", "")
    shortcode = getattr(settings, "MPESA_SHORTCODE",      "")
    passkey   = getattr(settings, "MPESA_PASSKEY",        "")
    if not all([c_key, c_secret, shortcode, passkey]):
        return None
    return {"key": c_key, "secret": c_secret, "shortcode": shortcode, "passkey": passkey}


def _stk_push(cfg, phone, amount, payment_id):
    import datetime
    # Get access token
    try:
        token_res = requests.get(
            "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
            auth=(cfg["key"], cfg["secret"]), timeout=10
        )
        token = token_res.json().get("access_token", "")
    except Exception as e:
        return {"error": f"M-Pesa auth failed: {e}"}

    timestamp = datetime.datetime.now().strftime("%Y%m%d%H%M%S")
    password  = base64.b64encode(
        f"{cfg['shortcode']}{cfg['passkey']}{timestamp}".encode()
    ).decode()

    payload = {
        "BusinessShortCode": cfg["shortcode"],
        "Password":    password,
        "Timestamp":   timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount":      int(amount),
        "PartyA":      phone,
        "PartyB":      cfg["shortcode"],
        "PhoneNumber": phone,
        "CallBackURL": getattr(settings, "MPESA_CALLBACK_URL", "https://example.com/api/mpesa/callback/"),
        "AccountReference": f"aireply-{payment_id}",
        "TransactionDesc": "aireply subscription",
    }

    try:
        res = requests.post(
            "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
            json=payload, headers={"Authorization": f"Bearer {token}"}, timeout=15
        )
        return res.json()
    except Exception as e:
        return {"error": f"STK push failed: {e}"}
