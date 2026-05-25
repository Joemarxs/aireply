from django.db import migrations, models
import django.db.models.deletion
from django.conf import settings


class Migration(migrations.Migration):

    dependencies = [
        ('emails', '0006_seed_plans'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='ReplyCriteria',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('user', models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=django.db.models.deletion.CASCADE, related_name='reply_criteria')),
                # Date/time rules
                ('auto_reply_weekends', models.BooleanField(default=False, help_text='Auto-reply on weekends')),
                ('auto_reply_after_hours', models.BooleanField(default=False)),
                ('after_hours_start', models.TimeField(null=True, blank=True)),
                ('after_hours_end', models.TimeField(null=True, blank=True)),
                # Sender rules
                ('whitelist_senders', models.JSONField(default=list, help_text='Always auto-reply to these senders')),
                ('blacklist_senders', models.JSONField(default=list, help_text='Never reply to these senders')),
                # Marketing filter
                ('skip_marketing', models.BooleanField(default=True, help_text='Avoid auto-reply to marketing emails')),
                # Keyword rules  [{"keyword": "...", "reply_template": "...", "match_subject": true, "match_body": true}]
                ('keyword_rules', models.JSONField(default=list)),
                # Custom out-of-office / default template
                ('default_template', models.TextField(blank=True)),
                ('enabled', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
        ),
    ]
