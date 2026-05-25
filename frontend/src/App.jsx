import React, { useState } from "react";
import { useAuth } from "./hooks/useAuth.jsx";
import { useEmailFlow } from "./hooks/useEmailFlow";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import AccountsPage from "./pages/AccountsPage";
import ProfilePage from "./pages/ProfilePage";
import SubscriptionPage from "./pages/SubscriptionPage";
import RulesPage from "./pages/RulesPage.jsx";
import AdminPage from "./pages/AdminPage";
import ConversationList from "./components/ConversationList";
import ThreadView from "./components/ThreadView";
import InboxList from "./components/InboxList";
import BulkReviewList from "./components/BulkReviewList";
import ActionBar, { Btn } from "./components/ActionBar";
import Spinner from "./components/Spinner";
import s from "./App.module.css";

// Nav items for bottom bar (mobile) and top nav (desktop)
const NAV = [
  { id: "dashboard",     label: "Home",     icon: <HomeIcon /> },
  { id: "conversations", label: "Inbox",    icon: <InboxIcon /> },
  { id: "bulk",          label: "Reply",    icon: <ReplyIcon /> },
  { id: "accounts",      label: "Accounts", icon: <AccountsIcon /> },
  { id: "profile",       label: "Profile",   icon: <ProfileIcon /> },
  { id: "subscription",  label: "Plan",      icon: <PlanIcon /> },
  { id: "rules",         label: "Rules",     icon: <RulesIcon /> },
];

export default function App() {
  const { user, loading, logout } = useAuth();
  const [view, setView] = useState("dashboard");
  const [bulkSelected, setBulkSelected] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const {
    conversations, selectedConv, setSelectedConv,
    convPhase, convError, fromCache, loadConversations,
    emails, checked, toggleEmailCheck, checkAll, checkUnreplied, uncheckAll, checkedCount,
    replies, bulkPhase, bulkError,
    loadInbox, resetBulk, generateSelected, toggleReplyCheck, editReply, sendSelected,
    generatedCount, sendableCount, sentCount, repliedCount,
  } = useEmailFlow();

  if (loading) return <div className={s.boot}><span className={s.bootSpinner} /></div>;
  if (!user)   return <AuthPage />;

  function goTo(v) {
    setMenuOpen(false);
    setBulkSelected(null);
    if (v === "conversations" && convPhase === "idle") loadConversations(false);
    if (v === "bulk") { resetBulk(); loadInbox(false); }
    setView(v);
  }

  const unrepliedCount = emails.length - repliedCount;

  return (
    <div className={s.shell}>
      {/* ── Top header (desktop + mobile) ── */}
      <header className={s.header}>
        <div className={s.logo}>
          <span className={s.logoIcon}>✉</span>
          <span className={s.logoText}>ai<span className={s.logoAccent}>reply</span></span>
        </div>

        {/* Desktop nav */}
        <nav className={s.desktopNav}>
          {NAV.map(n => (
            <button key={n.id} className={`${s.dNavBtn} ${view === n.id ? s.dNavActive : ""}`} onClick={() => goTo(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
        {user?.is_staff && (
          <button className={`${s.dNavBtn} ${s.adminBtn} ${view === "admin" ? s.dNavActive : ""}`} onClick={() => goTo("admin")}>
            ⚙ Admin
          </button>
        )}

        <div className={s.headerRight}>
          <span className={s.userBadge}>{user.username}</span>
          <button className={s.logoutBtn} onClick={logout} title="Sign out">
            <LogoutIcon />
          </button>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className={s.main}>
        <div className={s.inner}>

          {view === "dashboard" && <Dashboard onGoToInbox={() => goTo("conversations")} />}
          {view === "accounts"  && <AccountsPage />}
          {view === "profile"   && <ProfilePage />}
          {view === "subscription" && <SubscriptionPage />}
          {user?.is_staff && view === "admin" && <AdminPage />}
          {view === "rules" && <RulesPage />}

          {/* ── Conversations ── */}
          {view === "conversations" && (
            <div className={s.convPage}>
              <div className={s.pageHead}>
                <div>
                  <p className={s.pageLabel}>CONVERSATIONS</p>
                  <h2 className={s.pageTitle}>All threads</h2>
                  {fromCache && convPhase === "loaded" && <p className={s.cacheNote}>Cached · auto-refreshes in 5 min</p>}
                </div>
                <button className={s.refreshBtn} onClick={() => loadConversations(true)} disabled={convPhase === "loading"}>
                  {convPhase === "loading" ? "…" : "↻ Refresh"}
                </button>
              </div>

              {convPhase === "loading" && conversations.length === 0 && (
                <div className={s.center}><Spinner label="Loading…" /></div>
              )}
              {convPhase === "error" && (
                <div className={s.errorBox}>
                  <span className={s.errorLabel}>ERROR</span>
                  <span className={s.errorMsg}>{convError}</span>
                  <Btn variant="default" onClick={() => loadConversations(true)}>Retry</Btn>
                </div>
              )}

              {/* Mobile: stacked; Desktop: side-by-side */}
              {(convPhase === "loaded" || conversations.length > 0) && (
                <div className={`${s.twoCol} ${selectedConv ? s.detailOpen : ""}`}>
                  <div className={s.listPane}>
                    <ConversationList
                      conversations={conversations}
                      selectedId={selectedConv?.thread_id}
                      onSelect={(c) => setSelectedConv(c)}
                    />
                  </div>
                  <div className={s.detailPane}>
                    {selectedConv && (
                      <div className={s.detailPaneInner}>
                        <button className={s.backBtn} onClick={() => setSelectedConv(null)}>← Back</button>
                        <ThreadView conversation={selectedConv} />
                      </div>
                    )}
                    {!selectedConv && (
                      <div className={s.detailEmpty}>← Select a conversation</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Bulk Reply ── */}
          {view === "bulk" && (
            <div className={s.bulkPage}>
              {bulkPhase === "listing" && (
                <div className={s.center}><Spinner label="Loading inbox…" /></div>
              )}

              {bulkPhase === "listed" && (
                <>
                  <div className={s.pageHead}>
                    <div>
                      <p className={s.pageLabel}>BULK REPLY</p>
                      <h2 className={s.pageTitle}>Select emails</h2>
                      {repliedCount > 0 && (
                        <p className={s.inboxSub}>
                          <span className={s.repliedStat}>✓ {repliedCount} replied</span>
                          {unrepliedCount > 0 && <span className={s.unrepliedStat}> · {unrepliedCount} pending</span>}
                        </p>
                      )}
                    </div>
                    <div className={s.selectControls}>
                      <button className={s.selBtn} onClick={checkUnreplied}>Unreplied</button>
                      <button className={s.selBtn} onClick={checkAll}>All</button>
                      <button className={s.selBtn} onClick={uncheckAll}>None</button>
                    </div>
                  </div>

                  <div className={`${s.twoCol} ${bulkSelected ? s.detailOpen : ""}`}>
                    <div className={s.listPane}>
                      <div className={s.selCount}>{checkedCount} selected</div>
                      <InboxList
                        emails={emails}
                        onSelect={(em) => setBulkSelected(em.conversation || null)}
                        selectedId={bulkSelected?.thread_id}
                        checked={checked}
                        onToggleCheck={toggleEmailCheck}
                      />
                    </div>
                    <div className={s.detailPane}>
                      {bulkSelected && (
                        <div className={s.detailPaneInner}>
                          <button className={s.backBtn} onClick={() => setBulkSelected(null)}>← Back</button>
                          <ThreadView conversation={bulkSelected} />
                        </div>
                      )}
                      {!bulkSelected && (
                        <div className={s.detailEmpty}>Tap an email to preview</div>
                      )}
                    </div>
                  </div>

                  <div className={s.stickyBar}>
                    <ActionBar>
                      <Btn variant="primary" onClick={generateSelected} disabled={checkedCount === 0}>
                        ✦ Generate {checkedCount} repl{checkedCount !== 1 ? "ies" : "y"}
                      </Btn>
                      <Btn variant="default" onClick={() => { resetBulk(); setBulkSelected(null); loadInbox(true); }}>↻</Btn>
                    </ActionBar>
                  </div>
                </>
              )}

              {bulkPhase === "generating" && (
                <div className={s.generatePhase}>
                  <div className={s.center}><Spinner label={`Generating… ${generatedCount}/${checkedCount}`} /></div>
                  <div className={s.progressTrack}><div className={s.progressBar} style={{ width: `${checkedCount ? (generatedCount / checkedCount) * 100 : 0}%` }} /></div>
                  <BulkReviewList emails={emails.filter(em => checked[em.id])} replies={replies} onToggle={toggleReplyCheck} onEdit={editReply} />
                </div>
              )}

              {["review","sending","done"].includes(bulkPhase) && (
                <div className={s.reviewPhase}>
                  <div className={s.banner}>
                    {bulkPhase === "done"
                      ? <><span className={s.bannerIcon}>✓</span><span className={s.bannerText}>{sentCount} sent.</span></>
                      : <><span className={s.bannerIcon}>✦</span><span className={s.bannerText}><strong>{generatedCount}</strong> generated · <strong>{sendableCount}</strong> to send</span></>
                    }
                  </div>
                  <BulkReviewList emails={emails.filter(em => checked[em.id])} replies={replies} onToggle={toggleReplyCheck} onEdit={editReply} />
                  <div className={s.stickyBar}>
                    <ActionBar>
                      {bulkPhase === "done" ? (
                        <>
                          <Btn variant="primary" onClick={() => setView("dashboard")}>→ Dashboard</Btn>
                          <Btn variant="default" onClick={() => goTo("conversations")}>Conversations</Btn>
                        </>
                      ) : bulkPhase === "sending" ? (
                        <Spinner label={`Sending… ${sentCount}/${sendableCount}`} />
                      ) : (
                        <>
                          <Btn variant="send" onClick={sendSelected} disabled={sendableCount === 0}>↑ Send {sendableCount}</Btn>
                          <Btn variant="default" onClick={generateSelected}>↺</Btn>
                        </>
                      )}
                    </ActionBar>
                  </div>
                </div>
              )}

              {bulkError && (
                <div className={s.errorBox}>
                  <span className={s.errorLabel}>ERROR</span>
                  <span className={s.errorMsg}>{bulkError}</span>
                  <Btn variant="default" onClick={resetBulk}>Dismiss</Btn>
                </div>
              )}
            </div>
          )}

        </div>
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className={s.mobileNav}>
        {NAV.map(n => (
          <button key={n.id} className={`${s.mNavBtn} ${view === n.id ? s.mNavActive : ""}`} onClick={() => goTo(n.id)}>
            <span className={s.mNavIcon}>{n.icon}</span>
            <span className={s.mNavLabel}>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

// ── No-account prompt ────────────────────────────────────────────────────────
function NoAccountPrompt({ onGoToAccounts }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      gap: 16, padding: "60px 20px", textAlign: "center",
    }}>
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--border2)" strokeWidth="1.5">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.73a16 16 0 0 0 6.29 6.29l1.62-1.62a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
      </svg>
      <div>
        <div style={{ fontSize: "1rem", color: "var(--ink)", marginBottom: 8 }}>No email account connected</div>
        <div style={{ fontFamily: "var(--mono)", fontSize: "0.78rem", color: "var(--ink-muted)", lineHeight: 1.6 }}>
          Connect a Zoho, Gmail, Outlook, or other email account to get started.
        </div>
      </div>
      <button
        onClick={onGoToAccounts}
        style={{
          background: "var(--accent)", color: "#000", border: "none", borderRadius: "var(--radius)",
          fontFamily: "var(--mono)", fontSize: "0.8rem", fontWeight: 500,
          padding: "11px 24px", cursor: "pointer",
        }}>
        → Connect an account
      </button>
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────
function HomeIcon()     { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>; }
function InboxIcon()    { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>; }
function ReplyIcon()    { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>; }
function AccountsIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.73a16 16 0 0 0 6.29 6.29l1.62-1.62a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>; }
function PlanIcon()     { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 1 0 0 7h5a3.5 3.5 0 1 1 0 7H6"/></svg>; }
function ProfileIcon()  { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>; }
function RulesIcon()    { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>; }
function LogoutIcon()   { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>; }
