from django.urls import path
from . import subscription_views as v

urlpatterns = [
    # Public
    path("plans/",                    v.list_plans,         name="plans-list"),
    # User
    path("subscription/",             v.my_subscription,    name="my-subscription"),
    path("subscription/pay/",         v.initiate_payment,   name="initiate-payment"),
    path("subscription/pay/<int:pk>/",v.payment_status,     name="payment-status"),
    path("subscription/history/",     v.payment_history,    name="payment-history"),
    path("mpesa/callback/",           v.mpesa_callback,     name="mpesa-callback"),
    # Admin
    path("admin/stats/",              v.admin_stats,        name="admin-stats"),
    path("admin/plans/",              v.admin_plans,        name="admin-plans"),
    path("admin/plans/<int:pk>/",     v.admin_plan_detail,  name="admin-plan-detail"),
    path("admin/users/",              v.admin_users,        name="admin-users"),
    path("admin/users/<int:pk>/",     v.admin_user_detail,  name="admin-user-detail"),
    path("admin/payments/",           v.admin_payments,     name="admin-payments"),
]
