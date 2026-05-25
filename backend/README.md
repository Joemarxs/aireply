# The Curated Archive — Django Backend

A REST API backend for **The Curated Archive** website. Built with Django + Django REST Framework. Supports JWT authentication, image file uploads, and external image URLs.

---

## Quick Start

### 1. Prerequisites

- Python 3.11+
- pip

### 2. Install dependencies

```bash
cd curator_backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env — at minimum set a strong SECRET_KEY
```

### 4. Run migrations

```bash
python manage.py migrate
```

### 5. Create your curator account

```bash
python manage.py create_curator
```

You will be prompted for a username, email, and password.

### 6. Seed the archive with default items

```bash
python manage.py seed_archive
```

### 7. Start the development server

```bash
python manage.py runserver
```

The API is now live at **http://127.0.0.1:8000/api/**

---

## API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/login/` | ❌ | Log in — returns access + refresh tokens |
| `POST` | `/api/auth/refresh/` | ❌ | Rotate access token |
| `POST` | `/api/auth/logout/` | ✅ | Blacklist refresh token |
| `GET`  | `/api/auth/me/` | ✅ | Current curator profile |
| `PATCH`| `/api/auth/me/` | ✅ | Update first/last name, email |

#### Login example

```bash
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "curator", "password": "your-password"}'
```

Response:
```json
{
  "access":  "<jwt-access-token>",
  "refresh": "<jwt-refresh-token>",
  "curator": {
    "id": 1,
    "username": "curator",
    "email": "curator@example.com",
    "name": "Joemark",
    "is_staff": true
  }
}
```

Store the `access` token and send it on every protected request:

```
Authorization: Bearer <access-token>
```

---

### Archive Items

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/items/` | ❌ | List all items |
| `POST` | `/api/items/` | ✅ | Add an item |
| `GET`  | `/api/items/<id>/` | ❌ | Get a single item |
| `PATCH`| `/api/items/<id>/` | ✅ | Update an item |
| `DELETE`| `/api/items/<id>/` | ✅ | Delete an item |

#### Query parameters for `GET /api/items/`

| Param | Example | Description |
|-------|---------|-------------|
| `category` | `?category=flowers` | Filter by category |
| `subcategory` | `?subcategory=cars` | Filter by subcategory |
| `mood` | `?mood=ethereal` | Filter by mood |
| `search` | `?search=orchid` | Full-text search |
| `ordering` | `?ordering=-created_at` | Sort (`title`, `year`, `created_at`) |

#### Add item with an **image URL** (JSON)

```bash
curl -X POST http://localhost:8000/api/items/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Peonies in Fog",
    "category": "flowers",
    "image_url": "https://images.unsplash.com/photo-1563241527-3004b7be0ffd",
    "year": "2023",
    "location": "Kyoto, in spring",
    "reflection": "There is a quiet resilience in how these petals hold the morning dew.",
    "tags": ["ethereal", "soft"],
    "mood": "ethereal"
  }'
```

#### Add item with an **uploaded image** (multipart)

```bash
curl -X POST http://localhost:8000/api/items/ \
  -H "Authorization: Bearer <token>" \
  -F "title=My Photo" \
  -F "category=art" \
  -F "reflection=A personal note about this piece." \
  -F "mood=calm" \
  -F "image_file=@/path/to/photo.jpg"
```

---

### Categories & Subcategories

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/categories/` | ❌ | All categories + their subcategories |
| `GET`  | `/api/subcategories/` | ❌ | Raw subcategory list |
| `POST` | `/api/subcategories/` | ✅ | Add a custom subcategory |

#### `GET /api/categories/` example response

```json
{
  "flowers":      [],
  "fashion":      [],
  "art":          [],
  "machines":     ["cars", "motorcycles", "airplanes", "computers"],
  "architecture": ["brutalist", "modernist", "classical", "interiors"]
}
```

---

### Dashboard

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET`  | `/api/dashboard/stats/` | ✅ | Item counts + latest 5 items |

---

## Connecting the React Frontend

In your React app replace the `ArchiveContext` localStorage calls with `fetch` calls to this API.

### Suggested frontend service (`src/services/api.ts`)

```typescript
const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

function authHeaders() {
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function getItems(params?: Record<string, string>) {
  const qs = params ? "?" + new URLSearchParams(params) : "";
  const res = await fetch(`${BASE}/items/${qs}`);
  return res.json();
}

export async function addItemWithUrl(data: object) {
  const res = await fetch(`${BASE}/items/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function addItemWithFile(formData: FormData) {
  const res = await fetch(`${BASE}/items/`, {
    method: "POST",
    headers: { ...authHeaders() },   // no Content-Type — browser sets multipart boundary
    body: formData,
  });
  return res.json();
}

export async function deleteItem(id: string) {
  return fetch(`${BASE}/items/${id}/`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
}

export async function login(username: string, password: string) {
  const res = await fetch(`${BASE}/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (res.ok) {
    localStorage.setItem("access_token",  data.access);
    localStorage.setItem("refresh_token", data.refresh);
  }
  return { ok: res.ok, data };
}

export async function logout() {
  const refresh = localStorage.getItem("refresh_token");
  await fetch(`${BASE}/auth/logout/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ refresh }),
  });
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}
```

### Environment variable

Add to your frontend `.env`:

```
VITE_API_URL=http://localhost:8000/api
```

---

## Project Structure

```
curator_backend/
├── manage.py
├── requirements.txt
├── .env.example
│
├── curator_backend/          # Django project package
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
│
├── archive/                  # Archive items app
│   ├── models.py             # ArchiveItem, Subcategory
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   ├── admin.py
│   └── management/
│       └── commands/
│           ├── seed_archive.py      # python manage.py seed_archive
│           └── create_curator.py   # python manage.py create_curator
│
├── authentication/           # JWT auth app
│   ├── views.py              # Login, Logout, Me
│   ├── serializers.py
│   └── urls.py
│
└── media/                    # Uploaded images (git-ignored)
```

---

## Data Model

### ArchiveItem fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | UUID | auto | Primary key |
| `title` | string | ✅ | |
| `category` | enum | ✅ | flowers / fashion / art / machines / architecture |
| `subcategory` | string | ❌ | e.g. cars, brutalist |
| `image_file` | file | ❌* | Uploaded image |
| `image_url` | URL | ❌* | External image URL |
| `year` | string | ❌ | e.g. "2024", "c. 100 BCE" |
| `location` | string | ❌ | |
| `reflection` | text | ✅ | Poetic description |
| `tags` | array | ❌ | List of strings |
| `mood` | enum | ✅ | calm / elegant / futuristic … |

*At least one of `image_file` or `image_url` is required.

---

## Admin Panel

Visit **http://localhost:8000/admin/** and log in with your curator credentials to manage items through Django's built-in admin interface.

---

## Production Notes

- Set `DEBUG=False` in `.env`
- Generate a strong `SECRET_KEY`: `python -c "import secrets; print(secrets.token_urlsafe(50))"`
- Configure a production database (PostgreSQL recommended) in `settings.py`
- Set `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` to your real domains
- Use a CDN or object storage (AWS S3, Cloudflare R2) for `MEDIA_ROOT` via `django-storages`
- Run `python manage.py collectstatic` and serve static files via nginx / whitenoise
