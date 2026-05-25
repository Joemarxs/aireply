from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.db.models import Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from .models import EmailAccount, PROVIDER_DEFAULTS, PROVIDER_CHOICES


# ── Register ──────────────────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    username = request.data.get("username", "").strip()
    email    = request.data.get("email",    "").strip()
    password = request.data.get("password", "")

    if not username or not password:
        return Response({"error": "Username and password are required."}, status=400)
    if len(password) < 6:
        return Response({"error": "Password must be at least 6 characters."}, status=400)
    if User.objects.filter(username=username).exists():
        return Response({"error": "Username already taken."}, status=400)
    if email and User.objects.filter(email=email).exists():
        return Response({"error": "Email already registered."}, status=400)

    user = User.objects.create_user(username=username, email=email, password=password)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "username": user.username, "email": user.email}, status=201)


# ── Login (username OR email) ─────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    identifier = request.data.get("username", "").strip()  # accepts username or email
    password   = request.data.get("password", "")

    if not identifier or not password:
        return Response({"error": "Username/email and password are required."}, status=400)

    # Try username first, then email
    user = authenticate(username=identifier, password=password)
    if not user:
        # Try matching by email
        try:
            u = User.objects.get(email__iexact=identifier)
            user = authenticate(username=u.username, password=password)
        except User.DoesNotExist:
            pass

    if not user:
        return Response({"error": "Invalid credentials."}, status=401)
    if not user.is_active:
        return Response({"error": "Account is disabled."}, status=403)

    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "username": user.username, "email": user.email})


# ── Logout ────────────────────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    request.user.auth_token.delete()
    return Response({"logged_out": True})


# ── Me ────────────────────────────────────────────────────────────────────────
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response({
        "username": request.user.username,
        "email":    request.user.email,
        "is_staff": request.user.is_staff,
    })


# ── List / Create email accounts ──────────────────────────────────────────────
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def email_accounts(request):
    if request.method == "GET":
        accounts = EmailAccount.objects.filter(user=request.user)
        return Response({"accounts": [_serialize_account(a) for a in accounts]})

    # POST — create new account
    # Enforce plan limit
    from .plan_limits import check_account_limit, get_user_limits
    allowed, used, limit = check_account_limit(request.user)
    if not allowed:
        lims = get_user_limits(request.user)
        return Response({
            "error": "limit_reached",
            "message": f"Your {lims['plan_name']} plan allows {limit} email account{'s' if limit != 1 else ''}. Upgrade to connect more.",
        }, status=429)

    data = request.data
    provider = data.get("provider", "zoho")
    defaults = PROVIDER_DEFAULTS.get(provider, PROVIDER_DEFAULTS["custom"])

    account = EmailAccount.objects.create(
        user          = request.user,
        label         = data.get("label", "").strip(),
        provider      = provider,
        email_address = data.get("email_address", "").strip(),
        app_password  = data.get("app_password",  "").strip(),
        imap_host     = data.get("imap_host", defaults["imap_host"]),
        imap_port     = int(data.get("imap_port", defaults["imap_port"])),
        smtp_host     = data.get("smtp_host", defaults["smtp_host"]),
        smtp_port     = int(data.get("smtp_port", defaults["smtp_port"])),
        is_default    = not EmailAccount.objects.filter(user=request.user).exists(),
        fetch_limit   = int(data.get("fetch_limit", 20)),
    )
    return Response(_serialize_account(account), status=201)


# ── Get / Update / Delete a single account ───────────────────────────────────
@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def email_account_detail(request, pk):
    try:
        account = EmailAccount.objects.get(pk=pk, user=request.user)
    except EmailAccount.DoesNotExist:
        return Response({"error": "Not found."}, status=404)

    if request.method == "GET":
        return Response(_serialize_account(account))

    if request.method == "PUT":
        d = request.data
        for field in ["label", "provider", "email_address", "app_password",
                      "imap_host", "imap_port", "smtp_host", "smtp_port", "fetch_limit"]:
            if field in d:
                setattr(account, field, d[field])
        if d.get("is_default"):
            account.is_default = True
        account.save()
        return Response(_serialize_account(account))

    if request.method == "DELETE":
        account.delete()
        # If deleted was default, make newest remaining the default
        remaining = EmailAccount.objects.filter(user=request.user)
        if remaining.exists() and not remaining.filter(is_default=True).exists():
            first = remaining.first()
            first.is_default = True
            first.save()
        return Response({"deleted": True})


# ── Test connection ───────────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def test_account(request, pk):
    try:
        account = EmailAccount.objects.get(pk=pk, user=request.user)
    except EmailAccount.DoesNotExist:
        return Response({"error": "Not found."}, status=404)

    import imaplib
    try:
        with imaplib.IMAP4_SSL(account.imap_host, account.imap_port) as mail:
            mail.login(account.email_address, account.app_password)
        return Response({"ok": True, "message": "Connection successful ✓"})
    except Exception as e:
        return Response({"ok": False, "message": str(e)}, status=200)


def _serialize_account(a):
    return {
        "id":            a.pk,
        "label":         a.label,
        "provider":      a.provider,
        "email_address": a.email_address,
        "imap_host":     a.imap_host,
        "imap_port":     a.imap_port,
        "smtp_host":     a.smtp_host,
        "smtp_port":     a.smtp_port,
        "is_active":     a.is_active,
        "is_default":    a.is_default,
        "fetch_limit":   a.fetch_limit,
        "created_at":    a.created_at.isoformat(),
    }


# ── Google OAuth ──────────────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([AllowAny])
def google_auth(request):
    """
    Exchange a Google ID token (from the frontend) for an app token.
    Creates user if first sign-in, otherwise logs in existing user.
    """
    id_token_str = request.data.get("id_token", "")
    if not id_token_str:
        return Response({"error": "id_token is required."}, status=400)

    try:
        from google.oauth2 import id_token as google_id_token
        from google.auth.transport import requests as google_requests
        from django.conf import settings

        client_id = settings.GOOGLE_CLIENT_ID
        if not client_id:
            return Response({"error": "Google OAuth not configured on server."}, status=501)

        idinfo = google_id_token.verify_oauth2_token(
            id_token_str,
            google_requests.Request(),
            client_id,
        )
    except Exception as e:
        return Response({"error": f"Invalid Google token: {e}"}, status=401)

    google_email = idinfo.get("email", "").lower().strip()
    google_name  = idinfo.get("name",  "")
    google_sub   = idinfo.get("sub",   "")   # unique Google user ID

    if not google_email:
        return Response({"error": "Could not retrieve email from Google."}, status=400)

    # Find existing user by email or create one
    user = None
    try:
        user = User.objects.get(email__iexact=google_email)
    except User.DoesNotExist:
        # Derive a clean username from email
        base = google_email.split("@")[0].replace(".", "_").replace("-", "_")[:30]
        username = base
        n = 1
        while User.objects.filter(username=username).exists():
            username = f"{base}{n}"
            n += 1
        user = User.objects.create_user(
            username=username,
            email=google_email,
            password=None,                   # unusable password — Google-only login
        )
        user.first_name = google_name.split()[0] if google_name else ""
        user.save()

    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        "token":    token.key,
        "username": user.username,
        "email":    user.email,
        "is_new":   not user.has_usable_password() and user.date_joined == user.last_login,
    })


# ── Profile: view & update ─────────────────────────────────────────────────────
@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
def profile(request):
    user = request.user
    if request.method == "GET":
        return Response({
            "username":   user.username,
            "email":      user.email,
            "first_name": user.first_name,
            "last_name":  user.last_name,
            "date_joined": user.date_joined.isoformat(),
            "has_password": user.has_usable_password(),
        })

    # PUT — update profile fields
    data = request.data
    errors = {}

    new_username = data.get("username", "").strip()
    new_email    = data.get("email",    "").strip()
    first_name   = data.get("first_name", user.first_name).strip()
    last_name    = data.get("last_name",  user.last_name).strip()

    if new_username and new_username != user.username:
        if User.objects.filter(username=new_username).exclude(pk=user.pk).exists():
            errors["username"] = "Username already taken."
        else:
            user.username = new_username

    if new_email and new_email != user.email:
        if User.objects.filter(email__iexact=new_email).exclude(pk=user.pk).exists():
            errors["email"] = "Email already registered."
        else:
            user.email = new_email

    if errors:
        return Response({"errors": errors}, status=400)

    user.first_name = first_name
    user.last_name  = last_name
    user.save()
    return Response({"username": user.username, "email": user.email,
                     "first_name": user.first_name, "last_name": user.last_name})


# ── Change password ────────────────────────────────────────────────────────────
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password(request):
    user         = request.user
    current_pw   = request.data.get("current_password", "")
    new_pw       = request.data.get("new_password",     "")
    confirm_pw   = request.data.get("confirm_password", "")

    if not new_pw or len(new_pw) < 6:
        return Response({"error": "New password must be at least 6 characters."}, status=400)
    if new_pw != confirm_pw:
        return Response({"error": "Passwords do not match."}, status=400)

    # If user has a usable password, verify current one
    if user.has_usable_password():
        if not user.check_password(current_pw):
            return Response({"error": "Current password is incorrect."}, status=400)

    user.set_password(new_pw)
    user.save()
    # Re-issue token so existing sessions stay valid
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"ok": True, "token": token.key})
