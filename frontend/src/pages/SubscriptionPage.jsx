import React, { useState, useEffect, useRef } from "react";
import { emailApi, paymentApi } from "../api/emailApi";
import s from "./SubscriptionPage.module.css";

export default function SubscriptionPage() {
  const [plans,   setPlans]   = useState([]);
  const [sub,     setSub]     = useState(null);
  const [history, setHistory] = useState([]);
  const [billing, setBilling] = useState("monthly");
  const [loading, setLoading] = useState(true);
  const [payState, setPayState] = useState(null); // null | { planId, plan }
  const [tab, setTab] = useState("plans"); // plans | history

  useEffect(() => {
    Promise.all([emailApi.plans(), paymentApi.mySubscription(), paymentApi.history()])
      .then(([p, s, h]) => { setPlans(p.plans || []); setSub(s); setHistory(h.payments || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function onPaymentSuccess() {
    setPayState(null);
    paymentApi.mySubscription().then(setSub).catch(() => {});
    paymentApi.history().then(h => setHistory(h.payments || [])).catch(() => {});
  }

  if (loading) return <div className={s.page}><p className={s.loading}>Loading…</p></div>;

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <p className={s.pageLabel}>BILLING</p>
        <h2 className={s.pageTitle}>Subscription</h2>
      </div>

      {/* Current plan banner */}
      {sub && (
        <div className={`${s.currentBanner} ${sub.status === "active" ? s.active : sub.status === "trial" ? s.trial : s.expired}`}>
          <div>
            <span className={s.currentLabel}>CURRENT PLAN</span>
            <span className={s.currentPlan}>{sub.plan?.name || "None"}</span>
          </div>
          <div className={s.currentRight}>
            <span className={`${s.statusBadge} ${s["status_" + sub.status]}`}>{sub.status.toUpperCase()}</span>
            {sub.expires_at && (
              <span className={s.expires}>
                {sub.status === "trial" ? "Trial ends" : "Renews"} {new Date(sub.expires_at).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className={s.tabs}>
        <button className={`${s.tab} ${tab === "plans" ? s.tabActive : ""}`} onClick={() => setTab("plans")}>Plans</button>
        <button className={`${s.tab} ${tab === "history" ? s.tabActive : ""}`} onClick={() => setTab("history")}>Payment history</button>
      </div>

      {tab === "plans" && (
        <>
          <div className={s.billingToggle}>
            <button className={`${s.billBtn} ${billing === "monthly" ? s.billActive : ""}`} onClick={() => setBilling("monthly")}>Monthly</button>
            <button className={`${s.billBtn} ${billing === "annual" ? s.billActive : ""}`} onClick={() => setBilling("annual")}>
              Annual <span className={s.saveBadge}>–20%</span>
            </button>
          </div>

          <div className={s.planGrid}>
            {plans.map(plan => (
              <div key={plan.id} className={`${s.planCard} ${sub?.plan?.id === plan.id ? s.currentCard : ""} ${plan.is_popular ? s.popularCard : ""}`}>
                {plan.is_popular && <div className={s.popularBadge}>Popular</div>}
                {sub?.plan?.id === plan.id && <div className={s.currentPlanBadge}>Current</div>}
                <div className={s.planName}>{plan.name}</div>
                <div className={s.planPrice}>
                  {plan.price_monthly === 0 ? (
                    <span className={s.planFree}>Free</span>
                  ) : (
                    <>
                      <span className={s.currency}>KES</span>
                      <span className={s.amount}>
                        {billing === "annual" && plan.price_annual
                          ? Math.round(plan.price_annual / 12).toLocaleString()
                          : Math.round(plan.price_monthly).toLocaleString()}
                      </span>
                      <span className={s.per}>/mo</span>
                    </>
                  )}
                </div>
                <ul className={s.features}>
                  {(plan.features || []).map((f, i) => (
                    <li key={i}><span className={s.check}>✓</span>{f}</li>
                  ))}
                  <li><span className={s.check}>✓</span>{plan.max_accounts} email account{plan.max_accounts > 1 ? "s" : ""}</li>
                  <li><span className={s.check}>✓</span>{plan.max_ai_replies} AI replies/day</li>
                </ul>
                {plan.price_monthly > 0 && sub?.plan?.id !== plan.id ? (
                  <button className={`${s.planBtn} ${plan.is_popular ? s.planBtnPrimary : ""}`}
                    onClick={() => setPayState({ planId: plan.id, plan, billing })}>
                    {sub?.plan?.price_monthly > plan.price_monthly ? "Downgrade" : "Upgrade"} →
                  </button>
                ) : plan.price_monthly === 0 && sub?.plan?.id !== plan.id ? (
                  <button className={s.planBtn} onClick={() => paymentApi.initiatePay({ plan_id: plan.id, phone: "free", billing }).then(() => paymentApi.mySubscription().then(setSub))}>
                    Switch to free
                  </button>
                ) : (
                  <div className={s.currentPlanBtn}>✓ Active plan</div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "history" && (
        <div className={s.historyList}>
          {history.length === 0 && <p className={s.emptyHistory}>No payments yet.</p>}
          {history.map(p => (
            <div key={p.id} className={s.historyRow}>
              <div>
                <span className={s.historyPlan}>{p.plan}</span>
                <span className={s.historyDate}>{new Date(p.created_at).toLocaleDateString()}</span>
              </div>
              <div className={s.historyRight}>
                <span className={s.historyAmount}>KES {p.amount.toLocaleString()}</span>
                <span className={`${s.historyStatus} ${s["hs_" + p.status]}`}>{p.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* M-Pesa payment modal */}
      {payState && (
        <MpesaModal
          plan={payState.plan}
          billing={payState.billing}
          onSuccess={onPaymentSuccess}
          onClose={() => setPayState(null)}
        />
      )}
    </div>
  );
}

function MpesaModal({ plan, billing, onSuccess, onClose }) {
  const [phone,   setPhone]   = useState("");
  const [step,    setStep]    = useState("form"); // form | pending | done | failed
  const [payId,   setPayId]   = useState(null);
  const [receipt, setReceipt] = useState("");
  const [error,   setError]   = useState("");
  const [simulated, setSimulated] = useState(false);
  const pollRef = useRef(null);

  const amount = billing === "annual" && plan.price_annual ? plan.price_annual : plan.price_monthly;

  async function submit(e) {
    e.preventDefault();
    setError(""); setStep("pending");
    try {
      const res = await paymentApi.initiatePay({ plan_id: plan.id, phone, billing });
      setPayId(res.payment_id);
      if (res.simulated) {
        setSimulated(true);
        setStep("done");
        return;
      }
      // Poll for status
      pollRef.current = setInterval(async () => {
        const s = await paymentApi.checkStatus(res.payment_id);
        if (s.status === "success") {
          clearInterval(pollRef.current);
          setReceipt(s.receipt);
          setStep("done");
        } else if (s.status === "failed" || s.status === "cancelled") {
          clearInterval(pollRef.current);
          setStep("failed");
          setError("Payment was not completed. Please try again.");
        }
      }, 3000);
    } catch (e) {
      setError(e.message);
      setStep("form");
    }
  }

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  return (
    <div className={s.modalOverlay} onClick={onClose}>
      <div className={s.modal} onClick={e => e.stopPropagation()}>
        <button className={s.modalClose} onClick={onClose}>✕</button>

        {step === "form" && (
          <>
            <div className={s.modalHead}>
              <div className={s.mpesaLogo}>M</div>
              <div>
                <div className={s.modalTitle}>Pay with M-Pesa</div>
                <div className={s.modalSub}>{plan.name} · KES {Number(amount).toLocaleString()} {billing}</div>
              </div>
            </div>
            <form className={s.modalForm} onSubmit={submit}>
              <div className={s.modalField}>
                <label className={s.modalLabel}>SAFARICOM PHONE NUMBER</label>
                <input
                  className={s.modalInput}
                  type="tel" value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="07XXXXXXXX or 254XXXXXXXXX"
                  required autoFocus
                />
              </div>
              {error && <div className={s.modalError}>{error}</div>}
              <div className={s.modalNote}>
                You will receive an STK push on your phone. Enter your M-Pesa PIN to complete payment.
              </div>
              <button className={s.modalBtn} type="submit">Send STK push →</button>
            </form>
          </>
        )}

        {step === "pending" && (
          <div className={s.pendingState}>
            <div className={s.pendingSpinner} />
            <div className={s.pendingTitle}>Waiting for payment</div>
            <div className={s.pendingDesc}>Check your phone ({phone}) and enter your M-Pesa PIN.</div>
            <div className={s.pendingAmount}>KES {Number(amount).toLocaleString()}</div>
          </div>
        )}

        {step === "done" && (
          <div className={s.successState}>
            <div className={s.successIcon}>✓</div>
            <div className={s.successTitle}>Payment successful!</div>
            {simulated
              ? <div className={s.successDesc}>Subscription activated (test mode).</div>
              : <div className={s.successDesc}>M-Pesa receipt: <strong>{receipt}</strong></div>
            }
            <div className={s.successPlan}>{plan.name} plan is now active.</div>
            <button className={s.modalBtn} onClick={onSuccess}>Continue →</button>
          </div>
        )}

        {step === "failed" && (
          <div className={s.failedState}>
            <div className={s.failedIcon}>✗</div>
            <div className={s.failedTitle}>Payment failed</div>
            <div className={s.failedDesc}>{error}</div>
            <button className={s.modalBtn} onClick={() => setStep("form")}>Try again</button>
          </div>
        )}
      </div>
    </div>
  );
}
