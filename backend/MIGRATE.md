# Database Migration

Run this once after updating to add auth + EmailLog:

```bash
cd backend
python manage.py makemigrations emails
python manage.py migrate
```

This creates:
- `authtoken_token` — DRF auth tokens
- `emails_emaillog` — reply history for the dashboard
