import React, { useState, useEffect } from "react";
import { emailApi } from "../api/emailApi";
import s from "./LandingPage.module.css";

// ── Landing page icons ────────────────────────────────────────────────────────
function BotIcon()    { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="6" r="3"/><path d="M12 9v2"/><path d="M8 15h.01M12 15h.01M16 15h.01"/></svg>; }
function BulkIcon()   { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4 20-7z"/></svg>; }
function ThreadIcon() { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>; }
function MobileIcon() { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>; }
function MultiIcon()  { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>; }
function ChartIcon()  { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>; }

export default function LandingPage({ onLogin, onRegister }) {
  const [plans, setPlans]   = useState([]);
  const [billing, setBilling] = useState("monthly");

  useEffect(() => {
    emailApi.plans().then(r => setPlans(r.plans || [])).catch(() => {});
  }, []);

  return (
    <div className={s.page}>
      {/* ── Nav ── */}
      <nav className={s.nav}>
        <div className={s.navLogo}>
          <span className={s.navIcon}>✉</span>
          <span className={s.navName}>ai<span className={s.navAccent}>reply</span></span>
        </div>
        <div className={s.navRight}>
          <button className={s.navLink} onClick={onLogin}>Sign in</button>
          <button className={s.navCta} onClick={onRegister}>Get started</button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className={s.hero}>
        <div className={s.heroBadge}>✦ AI-Powered Email Automation</div>
        <h1 className={s.heroTitle}>
          Reply to every email.<br />
          <span className={s.heroAccent}>Automatically.</span>
        </h1>
        <p className={s.heroSub}>
          Connect your inbox, let Claude AI draft intelligent replies, review them in seconds,
          and send them all at once. Turn hours of email management into minutes.
        </p>
        <div className={s.heroCtas}>
          <button className={s.ctaPrimary} onClick={onRegister}>Start free trial →</button>
          <button className={s.ctaSecondary} onClick={onLogin}>Sign in</button>
        </div>
        <p className={s.heroNote}>14-day free trial · No credit card required</p>

        {/* Floating preview */}
        <div className={s.heroPreview}>
          <PreviewWindow />
        </div>
      </section>

      {/* ── Features ── */}
      <section className={s.features} id="features">
        <div className={s.sectionLabel}>FEATURES</div>
        <h2 className={s.sectionTitle}>Everything you need to<br />master your inbox</h2>
        <div className={s.featureGrid}>
          {FEATURES.map((f, i) => (
            <div key={i} className={s.featureCard} style={{ animationDelay: `${i * 80}ms` }}>
              <div className={s.featureIcon}>{f.icon}</div>
              <h3 className={s.featureName}>{f.name}</h3>
              <p className={s.featureDesc}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className={s.howItWorks}>
        <div className={s.sectionLabel}>HOW IT WORKS</div>
        <h2 className={s.sectionTitle}>From inbox to done<br />in three steps</h2>
        <div className={s.steps}>
          {STEPS.map((step, i) => (
            <div key={i} className={s.step}>
              <div className={s.stepNum}>{String(i + 1).padStart(2, "0")}</div>
              <div className={s.stepContent}>
                <h3 className={s.stepTitle}>{step.title}</h3>
                <p className={s.stepDesc}>{step.desc}</p>
              </div>
              {i < STEPS.length - 1 && <div className={s.stepLine} />}
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className={s.pricing} id="pricing">
        <div className={s.sectionLabel}>PRICING</div>
        <h2 className={s.sectionTitle}>Simple, transparent pricing</h2>
        <p className={s.pricingSub}>All plans include a 14-day free trial. Pay in KES via M-Pesa.</p>

        <div className={s.billingToggle}>
          <button className={`${s.billBtn} ${billing === "monthly" ? s.billActive : ""}`} onClick={() => setBilling("monthly")}>Monthly</button>
          <button className={`${s.billBtn} ${billing === "annual" ? s.billActive : ""}`} onClick={() => setBilling("annual")}>
            Annual <span className={s.saveBadge}>Save 20%</span>
          </button>
        </div>

        <div className={s.planGrid}>
          {(plans.length ? plans : DEFAULT_PLANS).map((plan, i) => (
            <PlanCard key={plan.id || i} plan={plan} billing={billing} onSelect={onRegister} />
          ))}
        </div>
      </section>

      {/* ── Providers ── */}
      <section className={s.providers}>
        <p className={s.providersLabel}>WORKS WITH</p>
        <div className={s.providerList}>
          {["Zoho Mail", "Gmail", "Outlook", "Yahoo Mail", "Custom IMAP"].map(p => (
            <span key={p} className={s.providerItem}>{p}</span>
          ))}
        </div>
      </section>

      {/* ── CTA strip ── */}
      <section className={s.ctaStrip}>
        <h2 className={s.ctaStripTitle}>Ready to take control of your inbox?</h2>
        <button className={s.ctaPrimary} onClick={onRegister}>Start your free trial →</button>
      </section>

      {/* ── Footer ── */}
      <footer className={s.footer}>
        <div className={s.footerLogo}>
          <span className={s.navIcon}>✉</span>
          <span className={s.navName}>ai<span className={s.navAccent}>reply</span></span>
        </div>
        <p className={s.footerNote}>© {new Date().getFullYear()} aireply · Powered by Claude AI · Payments via M-Pesa</p>
      </footer>
    </div>
  );
}

// ── Preview window ────────────────────────────────────────────────────────────
function PreviewWindow() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setActive(a => (a + 1) % 3), 2500);
    return () => clearInterval(t);
  }, []);
  const emails = [
    { from: "client@company.com", subject: "Project proposal follow-up", preview: "Hi, I wanted to follow up on the proposal we discussed..." },
    { from: "hr@startup.io",      subject: "Interview invitation",        preview: "We'd like to invite you for a technical interview..." },
    { from: "support@vendor.com", subject: "Invoice #4821 due",           preview: "This is a reminder that invoice #4821 is due in 3 days..." },
  ];
  return (
    <div className={s.previewBox}>
      <div className={s.previewBar}>
        <span className={s.dot1}/><span className={s.dot2}/><span className={s.dot3}/>
        <span className={s.previewTitle}>aireply — inbox</span>
      </div>
      <div className={s.previewBody}>
        <div className={s.previewList}>
          {emails.map((em, i) => (
            <div key={i} className={`${s.previewRow} ${active === i ? s.previewActive : ""}`} onClick={() => setActive(i)}>
              <div className={s.previewFrom}>{em.from.split("@")[0]}</div>
              <div className={s.previewSubj}>{em.subject}</div>
            </div>
          ))}
        </div>
        <div className={s.previewDetail}>
          <div className={s.previewDetailHead}>
            <span className={s.previewDetailFrom}>{emails[active].from}</span>
            <span className={s.previewBadge}>✦ AI Reply ready</span>
          </div>
          <p className={s.previewDetailText}>{emails[active].preview}</p>
          <div className={s.previewReply}>
            <div className={s.previewReplyLabel}>GENERATED REPLY</div>
            <div className={s.previewReplyText}>
              Thank you for reaching out. I appreciate your message and will get back to you with a detailed response shortly. Best regards,
            </div>
            <button className={s.previewSendBtn}>↑ Send reply</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlanCard({ plan, billing, onSelect }) {
  const price = billing === "annual" && plan.price_annual
    ? Math.round(plan.price_annual / 12)
    : Math.round(plan.price_monthly || 0);

  return (
    <div className={`${s.planCard} ${plan.is_popular ? s.planPopular : ""}`}>
      {plan.is_popular && <div className={s.popularBadge}>Most Popular</div>}
      <div className={s.planName}>{plan.name}</div>
      <div className={s.planPrice}>
        {price === 0 ? (
          <span className={s.planFree}>Free</span>
        ) : (
          <>
            <span className={s.planCurrency}>KES</span>
            <span className={s.planAmount}>{price.toLocaleString()}</span>
            <span className={s.planPer}>/mo</span>
          </>
        )}
      </div>
      {billing === "annual" && plan.price_annual > 0 && (
        <div className={s.planAnnualNote}>Billed annually · KES {Number(plan.price_annual).toLocaleString()}/yr</div>
      )}
      <ul className={s.planFeatures}>
        {(plan.features || []).map((f, i) => (
          <li key={i} className={s.planFeatureItem}><span className={s.checkMark}>✓</span>{f}</li>
        ))}
        <li className={s.planFeatureItem}><span className={s.checkMark}>✓</span>{plan.max_accounts} email account{plan.max_accounts > 1 ? "s" : ""}</li>
        <li className={s.planFeatureItem}><span className={s.checkMark}>✓</span>{plan.max_ai_replies} AI replies/day</li>
      </ul>
      <button className={`${s.planBtn} ${plan.is_popular ? s.planBtnPrimary : ""}`} onClick={onSelect}>
        {price === 0 ? "Start free" : "Get started"} →
      </button>
    </div>
  );
}

// ── Static data ───────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: <BotIcon />,      name: "AI-Powered Replies",  desc: "Claude AI reads every email and crafts professional, context-aware replies that sound like you." },
  { icon: <BulkIcon />,     name: "Bulk Send",            desc: "Generate and send replies to 20+ emails in seconds. Review, edit, uncheck — then fire them all at once." },
  { icon: <ThreadIcon />,   name: "Full Conversations",  desc: "See complete email threads with sent and received messages. Never lose context again." },
  { icon: <MobileIcon />,   name: "Mobile First",         desc: "Designed for phones. Manage your inbox from anywhere with a native-app feel." },
  { icon: <MultiIcon />,    name: "Multi-Account",        desc: "Connect Zoho, Gmail, Outlook, Yahoo — or any IMAP provider. All in one place." },
  { icon: <ChartIcon />,    name: "Analytics Dashboard",  desc: "Track replied vs pending, auto vs manual, and your reply activity over time." },
];

const STEPS = [
  { title: "Connect your inbox",    desc: "Link your email account in seconds. Supports Zoho, Gmail, Outlook, Yahoo, and any custom IMAP/SMTP server." },
  { title: "Generate AI replies",   desc: "Select emails to reply to — all of them or just specific ones. Claude generates professional drafts instantly." },
  { title: "Review & send",         desc: "Read each draft, edit anything you want, uncheck emails to skip, then send all selected replies at once." },
];

const DEFAULT_PLANS = [
  { id: 1, name: "Starter", slug: "starter", price_monthly: 0,    price_annual: 0,     max_accounts: 1, max_ai_replies: 20,  features: ["20 AI replies/day", "1 email account", "Basic dashboard", "14-day trial"], is_popular: false },
  { id: 2, name: "Pro",     slug: "pro",     price_monthly: 1500, price_annual: 14400, max_accounts: 3, max_ai_replies: 200, features: ["200 AI replies/day", "3 email accounts", "Bulk send", "Full analytics", "Priority support"], is_popular: true },
  { id: 3, name: "Business",slug: "business",price_monthly: 3500, price_annual: 33600, max_accounts: 10,max_ai_replies: 1000,features: ["Unlimited AI replies", "10 email accounts", "Team features", "Advanced analytics", "Dedicated support", "Custom integrations"], is_popular: false },
];
