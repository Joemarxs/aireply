# AI Email Reply

Reads your latest unread email, generates a professional reply with Claude AI,
lets you edit it, then sends it — Django backend + React frontend.

---

## Requirements

| Tool       | Minimum version | Download                        |
|------------|-----------------|---------------------------------|
| Python     | 3.10+           | https://www.python.org          |
| Node.js    | 18+             | https://nodejs.org              |
| npm        | 9+              | (bundled with Node)             |

---

## Project layout

```
ai_email_reply/
├── backend/                   ← Django REST API (runs on port 8000)
│   ├── emails/
│   │   ├── services.py        IMAP fetch · Claude generate · SMTP send
│   │   ├── views.py           3 API endpoints
│   │   └── urls.py
│   ├── ai_email_reply/        Django project config
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example           ← copy to .env and fill in secrets
│   ├── start_backend.sh       Mac / Linux
│   └── start_backend.bat      Windows
│
└── frontend/                  ← React + Vite (runs on port 5173)
    ├── src/
    │   ├── api/emailApi.js    API calls (reads VITE_API_BASE_URL)
    │   ├── hooks/             useEmailFlow — all state & logic
    │   ├── components/        EmailCard · ReplyEditor · ActionBar
    │   └── App.jsx
    ├── .env.example           ← copy to .env and set backend URL
    ├── start_frontend.sh      Mac / Linux
    └── start_frontend.bat     Windows
```

---

## Setup — 3 steps

### Step 1 — Configure the backend

```
backend/.env.example  →  copy to  backend/.env
```

Open `backend/.env` and fill in:

```env
EMAIL_ADDRESS=your@zohomail.com
EMAIL_PASSWORD=your_app_password        # Zoho App Password, NOT your login password
ANTHROPIC_API_KEY=sk-ant-...
DJANGO_SECRET_KEY=any-long-random-string
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

> **Zoho App Password**: accounts.zoho.com → Security → App Passwords → Generate  
> **Gmail users**: see "Other email providers" at the bottom of this file.

---

### Step 2 — Configure the frontend

```
frontend/.env.example  →  copy to  frontend/.env
```

Open `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000   # local dev default — leave as-is
```

Change `VITE_API_BASE_URL` only if your backend is hosted on a different server.

---

### Step 3 — Start both servers

#### Mac / Linux

Open **two terminals**:

```bash
# Terminal 1 — backend
cd backend
bash start_backend.sh

# Terminal 2 — frontend
cd frontend
bash start_frontend.sh
```

#### Windows

Double-click in two separate windows:

```
backend\start_backend.bat
frontend\start_frontend.bat
```

Open **http://localhost:5173** in your browser.

---

## API endpoints (backend)

| Method | Path                  | Body fields                              | Description          |
|--------|-----------------------|------------------------------------------|----------------------|
| GET    | /api/email/fetch/     | —                                        | Latest unread email  |
| POST   | /api/email/generate/  | sender, subject, body                    | AI reply draft       |
| POST   | /api/email/send/      | reply_to, subject, body, message_id      | Send via SMTP        |

---

## Hosting on separate servers

The backend and frontend are fully independent — they only communicate via the three API endpoints above.

**Backend (e.g. Railway, Render, VPS)**
- Deploy the `backend/` folder as a Python/Django service
- Set all `.env` variables in your host's environment settings
- Update `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` to include your production URLs

**Frontend (e.g. Vercel, Netlify)**
- Deploy the `frontend/` folder
- Set env variable: `VITE_API_BASE_URL=https://your-backend-domain.com`
- Build command: `npm run build`  
- Publish directory: `dist`

---

## Other email providers

### Gmail

```env
IMAP_HOST=imap.gmail.com
IMAP_PORT=993
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
```

Also edit `backend/emails/services.py` → `send_reply()`:  
Replace `smtplib.SMTP_SSL(...)` with:
```python
with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
    server.ehlo()
    server.starttls()
    server.login(...)
    server.sendmail(...)
```

Gmail requires an **App Password** (not your Google account password):  
myaccount.google.com → Security → 2-Step Verification → App Passwords
