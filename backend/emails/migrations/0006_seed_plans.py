from django.db import migrations

PLANS = [
    {"name":"Free","slug":"free","price_monthly":0,"price_annual":0,"max_accounts":1,"max_emails_day":20,"max_ai_replies":10,"features":["1 email account","20 emails/day","10 AI replies/month","Basic dashboard"],"is_active":True,"is_popular":False,"sort_order":0},
    {"name":"Starter","slug":"starter","price_monthly":999,"price_annual":9990,"max_accounts":2,"max_emails_day":100,"max_ai_replies":100,"features":["2 email accounts","100 emails/day","100 AI replies/month","Full dashboard","Bulk reply","Priority support"],"is_active":True,"is_popular":False,"sort_order":1},
    {"name":"Pro","slug":"pro","price_monthly":2499,"price_annual":24990,"max_accounts":5,"max_emails_day":500,"max_ai_replies":500,"features":["5 email accounts","500 emails/day","500 AI replies/month","Full dashboard","Bulk reply","Analytics","Priority support","Custom AI tone"],"is_active":True,"is_popular":True,"sort_order":2},
    {"name":"Business","slug":"business","price_monthly":5999,"price_annual":59990,"max_accounts":20,"max_emails_day":2000,"max_ai_replies":2000,"features":["20 email accounts","2,000 emails/day","Unlimited AI replies","Full dashboard","Bulk reply","Advanced analytics","Dedicated support","Custom AI tone","Team access"],"is_active":True,"is_popular":False,"sort_order":3},
]

def seed(apps, schema_editor):
    Plan = apps.get_model("emails", "SubscriptionPlan")
    for p in PLANS:
        Plan.objects.get_or_create(slug=p["slug"], defaults=p)

class Migration(migrations.Migration):
    dependencies = [("emails", "0005_subscriptions")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
