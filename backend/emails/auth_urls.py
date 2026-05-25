from django.urls import path
from . import auth_views

urlpatterns = [
    path("register/",         auth_views.register,            name="auth-register"),
    path("login/",            auth_views.login_view,          name="auth-login"),
    path("logout/",           auth_views.logout_view,         name="auth-logout"),
    path("me/",               auth_views.me,                  name="auth-me"),
    path("google/",           auth_views.google_auth,         name="auth-google"),
    path("profile/",          auth_views.profile,             name="auth-profile"),
    path("change-password/",  auth_views.change_password,     name="auth-change-password"),
    path("accounts/",         auth_views.email_accounts,      name="email-accounts"),
    path("accounts/<int:pk>/",      auth_views.email_account_detail, name="email-account-detail"),
    path("accounts/<int:pk>/test/", auth_views.test_account,        name="email-account-test"),
]
