import React, { useEffect, useState } from "react";
import { emailApi } from "../api/emailApi";
import { useAuth } from "../hooks/useAuth.jsx";
import s from "./Dashboard.module.css";

export default function Dashboard({ onGoToInbox }) {
  const { user } = useAuth();
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);
  const [error,     setError]     = useState("");

  function load(showRefresh = false) {
    if (showRefresh) setRefreshing(true); else setLoading(true);
    emailApi.stats()
      .then(d => { setData(d); setError(""); })
      .catch(e => setError(e.message))
      .finally(() => { setLoading(false); setRefreshing(false); });
  }

  useEffect(() => { load(); }, []);

  const maxDay = data ? Math.max(...data.daily.map(d => d.count), 1) : 1;

  return (
    <div className={s.page}>
      <div className={s.greetRow}>
        <div className={s.greeting}>
          <p className={s.greetLabel}>DASHBOARD</p>
          <h1 className={s.greetTitle}>Good day, <span className={s.greetName}>{user?.username}</span></h1>
        </div>
        <button className={s.refreshBtn} onClick={() => load(true)} disabled={refreshing || loading}>
          {refreshing ? "…" : "↻ Refresh"}
        </button>
      </div>

      {loading && <div className={s.loading}>Loading stats…</div>}
      {error   && <div className={s.error}>{error}</div>}

      {data && (
        <>
          {/* ── Inbox overview ── */}
          <div className={s.inboxOverview}>
            <OverviewCard
              label="Conversations"
              value={data.inbox.total}
              sub="in inbox"
            />
            <OverviewCard
              label="Unread"
              value={data.inbox.unread}
              sub="threads"
              accent="blue"
            />
            <OverviewCard
              label="Replied"
              value={data.inbox.replied}
              sub="threads"
              accent="green"
            />
            <OverviewCard
              label="Pending"
              value={data.inbox.pending}
              sub="need reply"
              accent={data.inbox.pending > 0 ? "yellow" : null}
            />
          </div>

          {/* ── Reply activity ── */}
          <div className={s.grid}>
            <StatCard label="Replied today"      value={data.replies.today}  />
            <StatCard label="Replied this week"  value={data.replies.week}   />
            <StatCard label="Replied this month" value={data.replies.month}  />
            <StatCard label="All-time replies"   value={data.replies.total}  />
            <StatCard label="Auto-replies"       value={data.replies.auto}   accent />
            <StatCard label="Manual replies"     value={data.replies.total - data.replies.auto} />
          </div>

          {/* ── 7-day chart ── */}
          <div className={s.chartCard}>
            <div className={s.chartHead}>
              <span className={s.chartLabel}>REPLY ACTIVITY — LAST 7 DAYS</span>
              <span className={s.chartTotal}>{data.replies.week} this week</span>
            </div>
            <div className={s.bars}>
              {data.daily.map((d, i) => (
                <div key={i} className={s.barCol}>
                  <div className={s.barTrack}>
                    <div
                      className={s.bar}
                      style={{ height: `${(d.count / maxDay) * 100}%` }}
                      title={`${d.count} replies`}
                    />
                  </div>
                  <span className={s.barLabel}>{d.date}</span>
                  <span className={s.barVal}>{d.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Replied vs pending donut-style bar ── */}
          {data.inbox.total > 0 && (
            <div className={s.breakdownCard}>
              <span className={s.chartLabel}>INBOX STATUS</span>
              <div className={s.statusTrack}>
                <div
                  className={s.statusReplied}
                  style={{ width: `${(data.inbox.replied / data.inbox.total) * 100}%` }}
                  title={`${data.inbox.replied} replied`}
                />
                <div
                  className={s.statusPending}
                  style={{ width: `${(data.inbox.pending / data.inbox.total) * 100}%` }}
                  title={`${data.inbox.pending} pending`}
                />
              </div>
              <div className={s.statusLegend}>
                <span className={s.legendReplied}>■ Replied ({data.inbox.replied})</span>
                <span className={s.legendPending}>■ Pending ({data.inbox.pending})</span>
                <span className={s.legendUnread}>■ Unread ({data.inbox.unread})</span>
              </div>
            </div>
          )}

          {/* ── Auto vs manual ── */}
          {data.replies.total > 0 && (
            <div className={s.breakdownCard}>
              <span className={s.chartLabel}>REPLY BREAKDOWN</span>
              <div className={s.progressRow}>
                <span className={s.progLabel}>Auto</span>
                <div className={s.progTrack}>
                  <div className={s.progBarAuto} style={{ width: `${(data.replies.auto / data.replies.total) * 100}%` }} />
                </div>
                <span className={s.progVal}>{data.replies.auto}</span>
              </div>
              <div className={s.progressRow}>
                <span className={s.progLabel}>Manual</span>
                <div className={s.progTrack}>
                  <div className={s.progBarManual} style={{ width: `${((data.replies.total - data.replies.auto) / data.replies.total) * 100}%` }} />
                </div>
                <span className={s.progVal}>{data.replies.total - data.replies.auto}</span>
              </div>
            </div>
          )}
        </>
      )}

      <div className={s.actions}>
        <button className={s.cta} onClick={onGoToInbox}>→ Open conversations</button>
      </div>
    </div>
  );
}

function OverviewCard({ label, value, sub, accent }) {
  return (
    <div className={[s.overviewCard, accent ? s["accent_" + accent] : ""].filter(Boolean).join(" ")}>
      <span className={s.overviewVal}>{value ?? "—"}</span>
      <span className={s.overviewLabel}>{label}</span>
      {sub && <span className={s.overviewSub}>{sub}</span>}
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className={`${s.card} ${accent ? s.cardAccent : ""}`}>
      <span className={s.cardVal}>{value ?? "—"}</span>
      <span className={s.cardLabel}>{label}</span>
    </div>
  );
}
