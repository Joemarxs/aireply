import { useState, useCallback } from "react";
import { emailApi } from "../api/emailApi";

export function useEmailFlow() {
  // ── Conversation view ──────────────────────────────────────────────────────
  const [conversations,    setConversations]    = useState([]);
  const [selectedConv,     setSelectedConv]     = useState(null);
  const [convPhase,        setConvPhase]        = useState("idle"); // idle|loading|loaded|error
  const [convError,        setConvError]        = useState("");
  const [fromCache,        setFromCache]        = useState(false);

  // ── Bulk reply flow ────────────────────────────────────────────────────────
  const [emails,       setEmails]       = useState([]);
  const [checked,      setChecked]      = useState({});
  const [replies,      setReplies]      = useState({});
  const [bulkPhase,    setBulkPhase]    = useState("idle");
  const [bulkError,    setBulkError]    = useState("");

  // ── Load conversations ─────────────────────────────────────────────────────
  async function loadConversations(refresh = false) {
    setConvPhase("loading");
    setConvError("");
    if (refresh) setConversations([]);
    try {
      const res = await emailApi.conversations(30, refresh);
      setConversations(res.conversations);
      setFromCache(res.cached && !refresh);
      setConvPhase("loaded");
    } catch (e) {
      if (e.message.includes("no_account") || e.message.includes("No email account")) {
        setConvError("no_account");
      } else {
        setConvError(e.message);
      }
      setConvPhase("error");
    }
  }

  // ── Load inbox for bulk reply ──────────────────────────────────────────────
  async function loadInbox(refresh = false) {
    setBulkPhase("listing");
    setBulkError("");
    try {
      const { emails: list } = await emailApi.list(20, refresh);
      setEmails(list);
      const initial = {};
      list.forEach(em => { initial[em.id] = !em.replied; });
      setChecked(initial);
      setBulkPhase("listed");
    } catch (e) {
      if (e.message.includes("no_account") || e.message.includes("No email account")) {
        setBulkError("no_account");
      } else {
        setBulkError(e.message);
      }
      setBulkPhase("idle");
    }
  }

  function resetBulk() {
    setEmails([]); setChecked({}); setReplies({});
    setBulkPhase("idle"); setBulkError("");
  }

  // ── Check controls ─────────────────────────────────────────────────────────
  const toggleEmailCheck = useCallback((id) => {
    setChecked(prev => ({ ...prev, [id]: !prev[id] }));
  }, []);
  function checkAll()       { const a = {}; emails.forEach(em => { a[em.id] = true; }); setChecked(a); }
  function checkUnreplied() { const a = {}; emails.forEach(em => { a[em.id] = !em.replied; }); setChecked(a); }
  function uncheckAll()     { const a = {}; emails.forEach(em => { a[em.id] = false; }); setChecked(a); }

  const checkedEmails = emails.filter(em => checked[em.id]);
  const checkedCount  = checkedEmails.length;

  // ── Generate ───────────────────────────────────────────────────────────────
  async function generateSelected() {
    if (!checkedEmails.length) return;
    setBulkPhase("generating");
    setBulkError("");
    const seed = {};
    checkedEmails.forEach(em => { seed[em.id] = { reply: "", sending: false, sent: false, error: "", checked: true }; });
    setReplies(seed);

    const CHUNK = 5;
    for (let i = 0; i < checkedEmails.length; i += CHUNK) {
      await Promise.all(checkedEmails.slice(i, i + CHUNK).map(async (em) => {
        try {
          const { reply } = await emailApi.generate({ sender: em.sender, subject: em.subject, body: em.body });
          setReplies(prev => ({ ...prev, [em.id]: { ...prev[em.id], reply } }));
        } catch (e) {
          const msg = e.message.includes("limit_reached") || e.message.includes("Daily AI reply limit")
            ? "Daily AI reply limit reached — upgrade your plan."
            : e.message;
          setReplies(prev => ({ ...prev, [em.id]: { ...prev[em.id], error: msg } }));
        }
      }));
    }
    setBulkPhase("review");
  }

  const toggleReplyCheck = useCallback((id) => {
    setReplies(prev => ({ ...prev, [id]: { ...prev[id], checked: !prev[id].checked } }));
  }, []);

  const editReply = useCallback((id, text) => {
    setReplies(prev => ({ ...prev, [id]: { ...prev[id], reply: text } }));
  }, []);

  async function sendSelected() {
    const toSend = checkedEmails.filter(em => replies[em.id]?.checked && replies[em.id]?.reply && !replies[em.id]?.sent);
    if (!toSend.length) return;
    setBulkPhase("sending");
    await Promise.all(toSend.map(async (em) => {
      setReplies(prev => ({ ...prev, [em.id]: { ...prev[em.id], sending: true } }));
      try {
        await emailApi.send({ reply_to: em.reply_to, subject: em.subject, body: replies[em.id].reply, message_id: em.message_id, sender: em.sender, was_auto: true });
        setEmails(prev => prev.map(e => e.id === em.id ? { ...e, replied: true, reply_text: replies[em.id].reply, replied_at: new Date().toISOString() } : e));
        setReplies(prev => ({ ...prev, [em.id]: { ...prev[em.id], sending: false, sent: true } }));
      } catch (e) {
        setReplies(prev => ({ ...prev, [em.id]: { ...prev[em.id], sending: false, error: e.message } }));
      }
    }));
    setBulkPhase("done");
  }

  const generatedCount = Object.values(replies).filter(r => r.reply).length;
  const sendableCount  = checkedEmails.filter(em => replies[em.id]?.checked && replies[em.id]?.reply && !replies[em.id]?.sent).length;
  const sentCount      = Object.values(replies).filter(r => r.sent).length;
  const repliedCount   = emails.filter(em => em.replied).length;

  return {
    // conversations
    conversations, selectedConv, setSelectedConv,
    convPhase, convError, fromCache,
    loadConversations,
    // bulk
    emails, checked, toggleEmailCheck, checkAll, checkUnreplied, uncheckAll, checkedCount,
    replies, bulkPhase, bulkError,
    loadInbox, resetBulk, generateSelected, toggleReplyCheck, editReply, sendSelected,
    generatedCount, sendableCount, sentCount, repliedCount,
  };
}
