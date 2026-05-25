const BASE = (import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000") + "/api";

function getToken() { return localStorage.getItem("token"); }

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Token ${token}` } : {}),
  };
  const res  = await fetch(`${BASE}${path}`, { headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

export const authApi = {
  register:      (d)      => request("/auth/register/", { method: "POST", body: JSON.stringify(d) }),
  login:         (d)      => request("/auth/login/",    { method: "POST", body: JSON.stringify(d) }),
  logout:        ()       => request("/auth/logout/",   { method: "POST" }),
  me:            ()       => request("/auth/me/"),
  getAccounts:   ()       => request("/auth/accounts/"),
  createAccount: (d)      => request("/auth/accounts/",          { method: "POST",   body: JSON.stringify(d) }),
  updateAccount: (id, d)  => request(`/auth/accounts/${id}/`,    { method: "PUT",    body: JSON.stringify(d) }),
  deleteAccount: (id)     => request(`/auth/accounts/${id}/`,    { method: "DELETE" }),
  testAccount:   (id)     => request(`/auth/accounts/${id}/test/`, { method: "POST" }),
};

export const profileApi = {
  get:            ()  => request("/auth/profile/"),
  update:         (d) => request("/auth/profile/",          { method: "PUT",  body: JSON.stringify(d) }),
  changePassword: (d) => request("/auth/change-password/",  { method: "POST", body: JSON.stringify(d) }),
  googleAuth:     (d) => request("/auth/google/",           { method: "POST", body: JSON.stringify(d) }),
};

export const emailApi = {
  conversations: (limit = 30, refresh = false, accountId = null) =>
    request(`/email/conversations/?limit=${limit}${refresh ? "&refresh=1" : ""}${accountId ? `&account=${accountId}` : ""}`),
  list:     (limit = 20, refresh = false, accountId = null) =>
    request(`/email/list/?limit=${limit}${refresh ? "&refresh=1" : ""}${accountId ? `&account=${accountId}` : ""}`),
  generate: (d)           => request("/email/generate/", { method: "POST", body: JSON.stringify(d) }),
  send:     (d)           => request("/email/send/",     { method: "POST", body: JSON.stringify(d) }),
  stats:    (accountId = null) =>
    request(`/stats/${accountId ? `?account=${accountId}` : ""}`),
  plans:    ()            => request("/plans/"),
};

export const paymentApi = {
  mySubscription: ()      => request("/subscription/"),
  initiatePay:    (d)     => request("/subscription/pay/",       { method: "POST", body: JSON.stringify(d) }),
  checkStatus:    (id)    => request(`/subscription/pay/${id}/`),
  history:        ()      => request("/subscription/history/"),
};

export const adminApi = {
  stats:       ()         => request("/admin/stats/"),
  plans:       ()         => request("/admin/plans/"),
  createPlan:  (d)        => request("/admin/plans/",            { method: "POST",   body: JSON.stringify(d) }),
  updatePlan:  (id, d)    => request(`/admin/plans/${id}/`,      { method: "PUT",    body: JSON.stringify(d) }),
  deletePlan:  (id)       => request(`/admin/plans/${id}/`,      { method: "DELETE" }),
  users:       (q = "")   => request(`/admin/users/${q ? `?q=${q}` : ""}`),
  updateUser:  (id, d)    => request(`/admin/users/${id}/`,      { method: "PUT",    body: JSON.stringify(d) }),
  payments:    ()         => request("/admin/payments/"),
};

export const rulesApi = {
  list:   ()         => request("/rules/"),
  create: (d)        => request("/rules/",          { method: "POST",   body: JSON.stringify(d) }),
  update: (id, d)    => request(`/rules/${id}/`,    { method: "PUT",    body: JSON.stringify(d) }),
  delete: (id)       => request(`/rules/${id}/`,    { method: "DELETE" }),
  test:   (id, d)    => request(`/rules/${id}/test/`, { method: "POST", body: JSON.stringify(d) }),
};
