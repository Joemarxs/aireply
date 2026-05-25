from django.urls import path
from . import views
from . import rules_views

urlpatterns = [
    path("email/conversations/", views.list_conversations, name="email-conversations"),
    path("email/list/",          views.list_emails,         name="email-list"),
    path("email/fetch/",         views.fetch_email,         name="email-fetch"),
    path("email/generate/",      views.generate_reply,      name="email-generate"),
    path("email/send/",          views.send_reply,          name="email-send"),
    path("stats/",               views.stats,               name="stats"),
    # Reply rules
    path("rules/",               rules_views.reply_rules,       name="reply-rules"),
    path("rules/<int:pk>/",      rules_views.reply_rule_detail, name="reply-rule-detail"),
    path("rules/<int:pk>/test/", rules_views.test_rule,         name="reply-rule-test"),
]
