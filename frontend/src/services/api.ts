/**
 * API service for The Curated Archive backend.
 * Handles JWT access/refresh token lifecycle automatically.
 */

const BASE_URL = (import.meta as any).env?.VITE_API_URL ?? 'http://localhost:8000/api';
const AUTH_URL = (import.meta as any).env?.VITE_API_URL
  ? (import.meta as any).env.VITE_API_URL.replace('/api', '/api/auth')
  : 'http://localhost:8000/api/auth';

// ─── Token Storage ────────────────────────────────────────────────────────────

export const TokenStore = {
  getAccess: () => localStorage.getItem('curator_access'),
  getRefresh: () => localStorage.getItem('curator_refresh'),
  set: (access: string, refresh: string) => {
    localStorage.setItem('curator_access', access);
    localStorage.setItem('curator_refresh', refresh);
  },
  clear: () => {
    localStorage.removeItem('curator_access');
    localStorage.removeItem('curator_refresh');
  },
};

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CuratorProfile {
  id: number;
  username: string;
  email: string;
  name: string;
  is_staff: boolean;
}

export interface ApiArchiveItem {
  id: string;
  title: string;
  category: string;
  subcategory: string;
  image: string;   // resolved URL (file or external)
  year: string;
  location: string;
  reflection: string;
  tags: string[];
  mood: string;
  created_at: string;
  updated_at: string;
}

export interface CategoryMap {
  flowers: string[];
  fashion: string[];
  art: string[];
  machines: string[];
  architecture: string[];
  [key: string]: string[];
}

export interface DashboardStats {
  total_items: number;
  by_category: Record<string, number>;
  latest_items: ApiArchiveItem[];
}

// ─── Core Fetch Wrapper ───────────────────────────────────────────────────────

let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

async function refreshAccessToken(): Promise<string | null> {
  const refresh = TokenStore.getRefresh();
  if (!refresh) return null;

  try {
    const res = await fetch(`${AUTH_URL}/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) {
      TokenStore.clear();
      return null;
    }
    const data = await res.json();
    // simplejwt rotation returns new access (and optionally new refresh)
    const newAccess: string = data.access;
    const newRefresh: string = data.refresh ?? refresh;
    TokenStore.set(newAccess, newRefresh);
    return newAccess;
  } catch {
    TokenStore.clear();
    return null;
  }
}

async function apiFetch(
  path: string,
  options: RequestInit = {},
  isRetry = false
): Promise<Response> {
  const access = TokenStore.getAccess();
  const headers = new Headers(options.headers ?? {});

  if (access && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${access}`);
  }
  // Don't set Content-Type for FormData — browser sets multipart boundary
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  // 401 → try token refresh once
  if (res.status === 401 && !isRetry) {
    if (isRefreshing) {
      // Queue up while another refresh is in flight
      return new Promise((resolve) => {
        refreshQueue.push(async (newToken) => {
          if (!newToken) resolve(res);
          else {
            const headers2 = new Headers(options.headers ?? {});
            headers2.set('Authorization', `Bearer ${newToken}`);
            resolve(fetch(`${BASE_URL}${path}`, { ...options, headers: headers2 }));
          }
        });
      });
    }

    isRefreshing = true;
    const newToken = await refreshAccessToken();
    isRefreshing = false;
    refreshQueue.forEach((cb) => cb(newToken));
    refreshQueue = [];

    if (newToken) {
      return apiFetch(path, options, true);
    }
  }

  return res;
}

async function apiJSON<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, options);
  if (!res.ok) {
    let message = `API error ${res.status}`;
    try {
      const body = await res.json();
      message = body.detail ?? body.non_field_errors?.[0] ?? JSON.stringify(body);
    } catch { /* ignore */ }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

// ─── Auth Endpoints ───────────────────────────────────────────────────────────

export const authApi = {
  async login(username: string, password: string) {
    const res = await fetch(`${AUTH_URL}/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail ?? 'Invalid credentials');
    }
    const data: { access: string; refresh: string; curator: CuratorProfile } =
      await res.json();
    TokenStore.set(data.access, data.refresh);
    return data;
  },

  async logout() {
    const refresh = TokenStore.getRefresh();
    if (refresh) {
      await apiFetch('/auth/logout/'.replace('/api', ''), {
        method: 'POST',
        body: JSON.stringify({ refresh }),
      }).catch(() => {});
    }
    TokenStore.clear();
  },

  async me(): Promise<CuratorProfile> {
    const res = await fetch(`${AUTH_URL}/me/`, {
      headers: { Authorization: `Bearer ${TokenStore.getAccess()}` },
    });
    if (!res.ok) throw new Error('Not authenticated');
    return res.json();
  },
};

// Workaround — logout hits /api/auth/logout but our wrapper prefixes /api
export async function logout() {
  const refresh = TokenStore.getRefresh();
  const access = TokenStore.getAccess();
  if (refresh && access) {
    await fetch(`${AUTH_URL}/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${access}`,
      },
      body: JSON.stringify({ refresh }),
    }).catch(() => {});
  }
  TokenStore.clear();
}

export async function login(username: string, password: string) {
  const res = await fetch(`${AUTH_URL}/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? 'Invalid credentials. Please try again.');
  }
  const data: { access: string; refresh: string; curator: CuratorProfile } =
    await res.json();
  TokenStore.set(data.access, data.refresh);
  return data;
}

export async function getMe(): Promise<CuratorProfile> {
  const access = TokenStore.getAccess();
  if (!access) throw new Error('No token');
  const res = await fetch(`${AUTH_URL}/me/`, {
    headers: { Authorization: `Bearer ${access}` },
  });
  if (!res.ok) throw new Error('Not authenticated');
  return res.json();
}

// ─── Archive Item Endpoints ───────────────────────────────────────────────────

export const archiveApi = {
  list(params?: Record<string, string>): Promise<{ results?: ApiArchiveItem[]; count?: number } | ApiArchiveItem[]> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return apiJSON(`/items/${qs}`);
  },

  get(id: string): Promise<ApiArchiveItem> {
    return apiJSON(`/items/${id}/`);
  },

  /** Create with a URL — sends JSON */
  createWithUrl(data: {
    title: string;
    category: string;
    subcategory?: string;
    image_url: string;
    year?: string;
    location?: string;
    reflection: string;
    tags: string[];
    mood: string;
  }): Promise<ApiArchiveItem> {
    return apiJSON('/items/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /** Create with a file — sends multipart/form-data */
  createWithFile(data: {
    title: string;
    category: string;
    subcategory?: string;
    image_file: File;
    year?: string;
    location?: string;
    reflection: string;
    tags: string[];
    mood: string;
  }): Promise<ApiArchiveItem> {
    const form = new FormData();
    form.append('title', data.title);
    form.append('category', data.category);
    if (data.subcategory) form.append('subcategory', data.subcategory);
    form.append('image_file', data.image_file);
    if (data.year) form.append('year', data.year);
    if (data.location) form.append('location', data.location);
    form.append('reflection', data.reflection);
    // Django JSONField from FormData — send as JSON string
    form.append('tags', JSON.stringify(data.tags));
    form.append('mood', data.mood);

    return apiJSON('/items/', { method: 'POST', body: form });
  },

  delete(id: string): Promise<void> {
    return apiFetch(`/items/${id}/`, { method: 'DELETE' }).then((res) => {
      if (!res.ok && res.status !== 204) throw new Error('Delete failed');
    });
  },
};

// ─── Categories ───────────────────────────────────────────────────────────────

export function getCategories(): Promise<CategoryMap> {
  return apiJSON('/categories/');
}
