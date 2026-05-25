import React, { useState, useEffect } from "react";
import { adminApi, emailApi } from "../api/emailApi";
import s from "./AdminPage.module.css";

export default function AdminPage() {
  const [tab, setTab] = useState("overview");
  const TABS = [
    { id: "overview", label: "Overview" },
    { id: "plans",    label: "Plans" },
    { id: "users",    label: "Users" },
    { id: "payments", label: "Payments" },
  ];

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <p className={s.pageLabel}>ADMIN</p>
        <h2 className={s.pageTitle}>Admin Dashboard</h2>
      </div>
      <div className={s.tabs}>
        {TABS.map(t => (
          <button key={t.id} className={`${s.tab} ${tab === t.id ? s.tabActive : ""}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "overview" && <AdminOverview />}
      {tab === "plans"    && <AdminPlans />}
      {tab === "users"    && <AdminUsers />}
      {tab === "payments" && <AdminPayments />}
    </div>
  );
}

/* ── Overview ── */
function AdminOverview() {
  const [stats, setStats] = useState(null);
  useEffect(() => { adminApi.stats().then(setStats).catch(() => {}); }, []);
  if (!stats) return <Loader />;
  const cards = [
    { label: "Total users",     value: stats.total_users },
    { label: "Active subs",     value: stats.active_subs,    accent: "green" },
    { label: "Trial users",     value: stats.trial_subs,     accent: "yellow" },
    { label: "Revenue (month)", value: `KES ${Math.round(stats.revenue_month).toLocaleString()}`, accent: "green" },
    { label: "Total revenue",   value: `KES ${Math.round(stats.revenue_total).toLocaleString()}` },
    { label: "Payments today",  value: stats.payments_today },
  ];
  return (
    <div className={s.grid}>
      {cards.map((c, i) => (
        <div key={i} className={`${s.statCard} ${c.accent ? s["accent_" + c.accent] : ""}`}>
          <span className={s.statVal}>{c.value}</span>
          <span className={s.statLabel}>{c.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Plans ── */
function AdminPlans() {
  const [plans,   setPlans]   = useState([]);
  const [editing, setEditing] = useState(null);
  const [adding,  setAdding]  = useState(false);

  useEffect(() => { load(); }, []);
  function load() { adminApi.plans().then(r => setPlans(r.plans || [])).catch(() => {}); }

  async function del(id) {
    if (!confirm("Delete this plan?")) return;
    await adminApi.deletePlan(id);
    load();
  }

  return (
    <div className={s.section}>
      <div className={s.sectionHead}>
        <span className={s.sectionTitle}>Subscription Plans</span>
        <button className={s.addBtn} onClick={() => { setAdding(true); setEditing(null); }}>+ New plan</button>
      </div>

      {adding && <PlanForm onSaved={() => { setAdding(false); load(); }} onCancel={() => setAdding(false)} />}

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr>
            <th>Name</th><th>Price/mo (KES)</th><th>Accounts</th><th>AI Replies</th><th>Status</th><th></th>
          </tr></thead>
          <tbody>
            {plans.map(p => editing === p.id ? (
              <tr key={p.id}><td colSpan={6}>
                <PlanForm existing={p} onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />
              </td></tr>
            ) : (
              <tr key={p.id}>
                <td><span className={p.is_popular ? s.popularMark : ""}>{p.name}</span></td>
                <td className={s.mono}>{p.price_monthly.toLocaleString()}</td>
                <td className={s.mono}>{p.max_accounts}</td>
                <td className={s.mono}>{p.max_ai_replies}</td>
                <td><span className={`${s.badge} ${p.is_active ? s.badgeGreen : s.badgeGray}`}>{p.is_active ? "Active" : "Inactive"}</span></td>
                <td className={s.actions}>
                  <button className={s.editBtn} onClick={() => { setEditing(p.id); setAdding(false); }}>Edit</button>
                  <button className={s.delBtn}  onClick={() => del(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlanForm({ existing, onSaved, onCancel }) {
  const [name,      setName]      = useState(existing?.name           || "");
  const [slug,      setSlug]      = useState(existing?.slug           || "");
  const [monthly,   setMonthly]   = useState(existing?.price_monthly  || 0);
  const [annual,    setAnnual]    = useState(existing?.price_annual   || 0);
  const [accounts,  setAccounts]  = useState(existing?.max_accounts   || 1);
  const [replies,   setReplies]   = useState(existing?.max_ai_replies || 50);
  const [features,  setFeatures]  = useState((existing?.features || []).join("\n"));
  const [popular,   setPopular]   = useState(existing?.is_popular     || false);
  const [active,    setActive]    = useState(existing?.is_active      ?? true);
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name, slug: slug || name.toLowerCase().replace(/\s+/g, "-"),
      price_monthly: Number(monthly), price_annual: Number(annual),
      max_accounts: Number(accounts), max_ai_replies: Number(replies),
      features: features.split("\n").map(l => l.trim()).filter(Boolean),
      is_popular: popular, is_active: active,
    };
    try {
      existing ? await adminApi.updatePlan(existing.id, payload) : await adminApi.createPlan(payload);
      onSaved();
    } catch (e) { alert(e.message); }
    setBusy(false);
  }

  return (
    <div className={s.planForm}>
      <form onSubmit={save} className={s.formGrid}>
        <F label="NAME"><input className={s.inp} value={name} onChange={e => setName(e.target.value)} required /></F>
        <F label="SLUG"><input className={s.inp} value={slug} onChange={e => setSlug(e.target.value)} placeholder="auto-generated" /></F>
        <F label="PRICE/MO (KES)"><input className={s.inp} type="number" value={monthly} onChange={e => setMonthly(e.target.value)} /></F>
        <F label="PRICE/YR (KES)"><input className={s.inp} type="number" value={annual}  onChange={e => setAnnual(e.target.value)} /></F>
        <F label="MAX ACCOUNTS"><input className={s.inp} type="number" value={accounts} onChange={e => setAccounts(e.target.value)} /></F>
        <F label="AI REPLIES/DAY"><input className={s.inp} type="number" value={replies}  onChange={e => setReplies(e.target.value)} /></F>
        <div className={s.fullWidth}>
          <F label="FEATURES (one per line)">
            <textarea className={s.inp} rows={4} value={features} onChange={e => setFeatures(e.target.value)} />
          </F>
        </div>
        <div className={s.checkRow}>
          <label className={s.checkLabel}><input type="checkbox" checked={popular} onChange={e => setPopular(e.target.checked)} /> Popular</label>
          <label className={s.checkLabel}><input type="checkbox" checked={active}  onChange={e => setActive(e.target.checked)}  /> Active</label>
        </div>
        <div className={s.formActions}>
          <button className={s.addBtn} type="submit" disabled={busy}>{busy ? "Saving…" : existing ? "Save" : "Create"}</button>
          <button type="button" className={s.cancelBtn} onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

/* ── Users ── */
function AdminUsers() {
  const [users,  setUsers]  = useState([]);
  const [query,  setQuery]  = useState("");
  const [plans,  setPlans]  = useState([]);
  const [loading,setLoading]= useState(true);

  useEffect(() => {
    Promise.all([adminApi.users(), emailApi.plans()])
      .then(([u, p]) => { setUsers(u.users || []); setPlans(p.plans || []); })
      .finally(() => setLoading(false));
  }, []);

  async function search(e) {
    e.preventDefault();
    setLoading(true);
    adminApi.users(query).then(r => setUsers(r.users || [])).finally(() => setLoading(false));
  }

  async function toggle(user, field) {
    await adminApi.updateUser(user.id, { [field]: !user[field] });
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, [field]: !u[field] } : u));
  }

  async function assignPlan(userId, planId) {
    await adminApi.updateUser(userId, { plan_id: Number(planId) });
    adminApi.users(query).then(r => setUsers(r.users || []));
  }

  return (
    <div className={s.section}>
      <form className={s.searchRow} onSubmit={search}>
        <input className={s.searchInput} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search users by name or email…" />
        <button className={s.addBtn} type="submit">Search</button>
      </form>

      {loading ? <Loader /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr>
              <th>User</th><th>Email</th><th>Plan</th><th>Sub status</th><th>Active</th><th>Admin</th><th>Assign plan</th>
            </tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td className={s.mono}>{u.username}</td>
                  <td className={s.mono} style={{ fontSize: "0.7rem" }}>{u.email}</td>
                  <td>{u.subscription?.plan?.name || "—"}</td>
                  <td>
                    {u.subscription
                      ? <span className={`${s.badge} ${u.subscription.status === "active" ? s.badgeGreen : u.subscription.status === "trial" ? s.badgeYellow : s.badgeGray}`}>
                          {u.subscription.status}
                        </span>
                      : "—"}
                  </td>
                  <td>
                    <button className={`${s.toggleBtn} ${u.is_active ? s.toggleOn : s.toggleOff}`} onClick={() => toggle(u, "is_active")}>
                      {u.is_active ? "Yes" : "No"}
                    </button>
                  </td>
                  <td>
                    <button className={`${s.toggleBtn} ${u.is_staff ? s.toggleOn : s.toggleOff}`} onClick={() => toggle(u, "is_staff")}>
                      {u.is_staff ? "Yes" : "No"}
                    </button>
                  </td>
                  <td>
                    <select className={s.planSelect} value={u.subscription?.plan?.id || ""} onChange={e => assignPlan(u.id, e.target.value)}>
                      <option value="">—</option>
                      {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── Payments ── */
function AdminPayments() {
  const [payments, setPayments] = useState([]);
  useEffect(() => { adminApi.payments().then(r => setPayments(r.payments || [])).catch(() => {}); }, []);

  return (
    <div className={s.section}>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr>
            <th>User</th><th>Plan</th><th>Amount (KES)</th><th>Phone</th><th>Status</th><th>Receipt</th><th>Date</th>
          </tr></thead>
          <tbody>
            {payments.map(p => (
              <tr key={p.id}>
                <td className={s.mono}>{p.user}</td>
                <td>{p.plan}</td>
                <td className={s.mono}>{p.amount.toLocaleString()}</td>
                <td className={s.mono}>{p.phone}</td>
                <td><span className={`${s.badge} ${p.status === "success" ? s.badgeGreen : p.status === "pending" ? s.badgeYellow : s.badgeRed}`}>{p.status}</span></td>
                <td className={s.mono} style={{ fontSize: "0.65rem" }}>{p.receipt || "—"}</td>
                <td className={s.mono} style={{ fontSize: "0.65rem" }}>{new Date(p.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function F({ label, children }) {
  return <div className={s.formField}><label className={s.formLabel}>{label}</label>{children}</div>;
}
function Loader() { return <p style={{ fontFamily: "var(--mono)", fontSize: "0.75rem", color: "var(--ink-muted)", padding: "32px 0" }}>Loading…</p>; }
