from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

# ── Email account ─────────────────────────────────────────────────────────────

PROVIDER_CHOICES = [
    ("zoho",    "Zoho Mail"),
    ("gmail",   "Gmail"),
    ("outlook", "Outlook / Hotmail"),
    ("yahoo",   "Yahoo Mail"),
    ("custom",  "Custom IMAP/SMTP"),
]

PROVIDER_DEFAULTS = {
    "zoho":    {"imap_host": "imap.zoho.com",         "imap_port": 993, "smtp_host": "smtp.zoho.com",         "smtp_port": 465},
    "gmail":   {"imap_host": "imap.gmail.com",        "imap_port": 993, "smtp_host": "smtp.gmail.com",        "smtp_port": 465},
    "outlook": {"imap_host": "outlook.office365.com", "imap_port": 993, "smtp_host": "smtp.office365.com",    "smtp_port": 587},
    "yahoo":   {"imap_host": "imap.mail.yahoo.com",   "imap_port": 993, "smtp_host": "smtp.mail.yahoo.com",   "smtp_port": 465},
    "custom":  {"imap_host": "",                       "imap_port": 993, "smtp_host": "",                      "smtp_port": 465},
}


class EmailAccount(models.Model):
    user          = models.ForeignKey(User, on_delete=models.CASCADE, related_name="email_accounts")
    label         = models.CharField(max_length=100, blank=True)
    provider      = models.CharField(max_length=20, choices=PROVIDER_CHOICES, default="zoho")
    email_address = models.CharField(max_length=255)
    app_password  = models.CharField(max_length=255)
    imap_host     = models.CharField(max_length=255)
    imap_port     = models.PositiveIntegerField(default=993)
    smtp_host     = models.CharField(max_length=255)
    smtp_port     = models.PositiveIntegerField(default=465)
    fetch_limit   = models.PositiveIntegerField(default=20)
    is_active     = models.BooleanField(default=True)
    is_default    = models.BooleanField(default=False)
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_default", "created_at"]

    def save(self, *args, **kwargs):
        if self.provider in PROVIDER_DEFAULTS and not self.imap_host:
            d = PROVIDER_DEFAULTS[self.provider]
            self.imap_host = d["imap_host"]; self.imap_port = d["imap_port"]
            self.smtp_host = d["smtp_host"]; self.smtp_port = d["smtp_port"]
        if self.is_default:
            EmailAccount.objects.filter(user=self.user, is_default=True).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)


class EmailLog(models.Model):
    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name="email_logs")
    account     = models.ForeignKey(EmailAccount, on_delete=models.SET_NULL, null=True, blank=True)
    email_id    = models.CharField(max_length=255)
    sender      = models.CharField(max_length=512)
    subject     = models.CharField(max_length=512, blank=True)
    reply_text  = models.TextField(blank=True)
    replied_at  = models.DateTimeField(auto_now_add=True)
    was_auto    = models.BooleanField(default=False)

    class Meta:
        ordering = ["-replied_at"]


# ── Subscriptions ─────────────────────────────────────────────────────────────

class SubscriptionPlan(models.Model):
    name            = models.CharField(max_length=100)
    slug            = models.SlugField(unique=True)
    price_monthly   = models.DecimalField(max_digits=10, decimal_places=2)   # KES
    price_annual    = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    max_accounts    = models.PositiveIntegerField(default=1)
    max_emails_day  = models.PositiveIntegerField(default=50)
    max_ai_replies  = models.PositiveIntegerField(default=50)
    features        = models.JSONField(default=list)   # list of feature strings
    is_active       = models.BooleanField(default=True)
    is_popular      = models.BooleanField(default=False)
    sort_order      = models.PositiveIntegerField(default=0)
    created_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "price_monthly"]

    def __str__(self):
        return f"{self.name} (KES {self.price_monthly}/mo)"


class UserSubscription(models.Model):
    STATUS_CHOICES = [
        ("active",    "Active"),
        ("trial",     "Trial"),
        ("expired",   "Expired"),
        ("cancelled", "Cancelled"),
        ("pending",   "Pending Payment"),
    ]
    BILLING_CHOICES = [("monthly", "Monthly"), ("annual", "Annual")]

    user         = models.OneToOneField(User, on_delete=models.CASCADE, related_name="subscription")
    plan         = models.ForeignKey(SubscriptionPlan, on_delete=models.SET_NULL, null=True)
    status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default="trial")
    billing      = models.CharField(max_length=10, choices=BILLING_CHOICES, default="monthly")
    started_at   = models.DateTimeField(auto_now_add=True)
    expires_at   = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    def is_valid(self):
        if self.status in ("active", "trial"):
            if self.expires_at and self.expires_at < timezone.now():
                return False
            return True
        return False

    def __str__(self):
        return f"{self.user.username} — {self.plan} ({self.status})"


class Payment(models.Model):
    STATUS_CHOICES = [
        ("pending",   "Pending"),
        ("success",   "Success"),
        ("failed",    "Failed"),
        ("cancelled", "Cancelled"),
    ]

    user             = models.ForeignKey(User, on_delete=models.CASCADE, related_name="payments")
    plan             = models.ForeignKey(SubscriptionPlan, on_delete=models.SET_NULL, null=True)
    amount           = models.DecimalField(max_digits=10, decimal_places=2)
    phone_number     = models.CharField(max_length=20)
    mpesa_ref        = models.CharField(max_length=100, blank=True)     # M-Pesa checkout request ID
    mpesa_receipt    = models.CharField(max_length=100, blank=True)     # M-Pesa receipt number
    status           = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    billing          = models.CharField(max_length=10, default="monthly")
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)
    callback_data    = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} KES {self.amount} — {self.status}"


# ── Reply Rules ───────────────────────────────────────────────────────────────

class ReplyRule(models.Model):
    """
    Criteria for auto-replying or filtering emails.
    Rules are evaluated in order (lower sort_order = higher priority).
    """
    ACTION_CHOICES = [
        ("auto_reply", "Auto-reply"),
        ("skip",       "Skip / Do not reply"),
    ]
    DAY_CHOICES = [
        (0, "Monday"), (1, "Tuesday"), (2, "Wednesday"),
        (3, "Thursday"), (4, "Friday"), (5, "Saturday"), (6, "Sunday"),
    ]

    user         = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reply_rules")
    name         = models.CharField(max_length=100)
    action       = models.CharField(max_length=20, choices=ACTION_CHOICES, default="auto_reply")
    is_active    = models.BooleanField(default=True)
    sort_order   = models.PositiveIntegerField(default=0)

    # ── Conditions (all non-blank conditions must match = AND logic) ──────────
    # Sender matching
    sender_contains    = models.CharField(max_length=255, blank=True,
        help_text="Match if sender email contains this text (case-insensitive)")
    sender_not_contains = models.CharField(max_length=255, blank=True,
        help_text="Skip if sender email contains this text")

    # Subject matching
    subject_contains   = models.CharField(max_length=255, blank=True)
    subject_not_contains = models.CharField(max_length=255, blank=True)

    # Body keyword matching
    body_keywords      = models.TextField(blank=True,
        help_text="Comma-separated keywords — match if ANY present in body")
    body_exclude_keywords = models.TextField(blank=True,
        help_text="Comma-separated keywords — skip if ANY present in body")

    # Day-of-week restrictions (blank = all days)
    allowed_days       = models.JSONField(default=list, blank=True,
        help_text="List of day numbers (0=Mon … 6=Sun). Empty = any day.")

    # Time window (server local time, 24h)
    time_from          = models.TimeField(null=True, blank=True)
    time_to            = models.TimeField(null=True, blank=True)

    # Marketing/newsletter filter (auto-detects common patterns)
    skip_marketing     = models.BooleanField(default=False,
        help_text="Skip emails that look like newsletters or marketing campaigns")

    # Custom reply template (leave blank to use AI-generated reply)
    custom_reply       = models.TextField(blank=True,
        help_text="Static reply to send instead of AI-generated one. Use {{name}} placeholder.")

    created_at         = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "created_at"]

    def __str__(self):
        return f"{self.user.username} — {self.name} ({self.action})"
