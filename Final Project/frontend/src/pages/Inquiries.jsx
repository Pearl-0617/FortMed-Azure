import { useEffect, useState } from "react";
import * as api from "../api";


export const TOPICS = { PRICING: "Pricing", BOOKING: "Booking", PAYMENT: "Payment", CANCELLATION: "Cancellation", FACILITIES: "Facilities", OTHER: "Other" };
export const STATUS = { NEW: "New", IN_PROGRESS: "In progress", RESOLVED: "Resolved" };

export const MOVES = {
  NEW: [{ to: "IN_PROGRESS", label: "Start work" }],
  IN_PROGRESS: [{ to: "RESOLVED", label: "Resolve" }],
  RESOLVED: [{ to: "IN_PROGRESS", label: "Reopen" }],
};
export const CHANNELS = ["Website", "Viber / WhatsApp", "Messenger", "Phone", "Email", "Walk-in", "Facebook"];
export const CURRENT_USER = { name: "System Administrator", role: "Administrator" };

export const SAMPLE_INQUIRIES = [];

export const SAMPLE_HISTORY = [];

export const SAMPLE_TEMPLATES = [
  {
    id: 1,
    title: "Overnight & Day-Use Rates",
    topic: "PRICING",
    body: "Thank you for contacting Cebu Club Fort Med Resort! Overnight rates start at ₱2,846.00 (Dec–May) / ₱2,625.00 (Jun–Nov) for Deluxe (breakfast not included). Day-Use is ₱350.00/Adult, ₱250.00/Kid (7 yrs & below), and ₱400.00/Cottage.",
  },
  {
    id: 2,
    title: "Extra Person & Mattress",
    topic: "BOOKING",
    body: "We can accommodate an extra person for ₱350.00 and an extra mattress for ₱200.00 per night. Please share your booking reference so we can update your stay.",
  },
  {
    id: 3,
    title: "Pool & Beach Hours",
    topic: "FACILITIES",
    body: "The pools and beachfront are open for Day-Use and overnight guests. Night swimming outside posted hours is restricted for safety reasons.",
  },
];


const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso) => {            // "2026-11-12T10:12" -> "Nov 12, 10:12"
  const [d, t] = iso.split("T");
  const [, m, day] = d.split("-");
  return `${MONTHS[+m - 1]} ${+day}, ${t.slice(0, 5)}`;
};




export function TopicBadge({ topic = "PRICING" }) {
  return <span className="pill topic">{TOPICS[topic] ?? topic}</span>;
}


export function StatusBadge({ status = "NEW" }) {
  return <span className={"pill status-" + status}>{STATUS[status] ?? status}</span>;
}


export function StatusAction({ status = "NEW", onMove = () => {} }) {
  return (
    <>
      {(MOVES[status] ?? []).map((m) => (
        <button key={m.to} className="link" onClick={() => onMove(m.to, m.label)}>{m.label}</button>
      ))}
    </>
  );
}


export function RowActions({ onCopy = () => {}, onHistory = () => {}, onEdit = () => {}, onDelete = () => {}, showDelete = false }) {
  return (
    <div className="actions">
      <button className="btn" onClick={onCopy}>Copy reply</button>
      <button className="btn" onClick={onHistory}>History</button>
      <button className="btn" onClick={onEdit}>Edit</button>
      {showDelete && <button className="btn" onClick={onDelete}>Delete</button>}
    </div>
  );
}



export function InquiryRow({ inquiry = SAMPLE_INQUIRIES[0], onMove = () => {}, onCopy = () => {}, onHistory = () => {}, onEdit = () => {}, onDelete = () => {} }) {
  const q = inquiry;
  return (
    <tr>
      <td>{fmtDate(q.receivedAt)}</td>
      <td>{q.guest}{q.contact && <small>{q.contact}</small>}</td>
      <td>{q.channel}</td>
      <td><TopicBadge topic={q.topic} /></td>
      <td>
        {q.message}
        {q.note && <small>Note: {q.note}</small>}
        {q.needsPersonal && <small>Needs a personal reply</small>}
      </td>
      <td>
        <StatusBadge status={q.status} />
        <StatusAction status={q.status} onMove={(to, label) => onMove(q, to, label)} />
      </td>
      <td>
        <RowActions showDelete={q.status === "RESOLVED"} onCopy={() => onCopy(q)} onHistory={() => onHistory(q)} onEdit={() => onEdit(q)} onDelete={() => onDelete(q)} />
      </td>
    </tr>
  );
}



export function InquiryTable({ inquiries = SAMPLE_INQUIRIES, onMove, onCopy, onHistory, onEdit, onDelete }) {
  return (
    <div className="card">
      <table>
        <thead>
          <tr><th>Received</th><th>Guest</th><th>Channel</th><th>Topic</th><th>Message</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {inquiries.length === 0 && <tr><td colSpan="7" className="empty">No inquiries match. Clear the filters or record a new inquiry.</td></tr>}
          {inquiries.map((q) => (
            <InquiryRow key={q.id} inquiry={q} onMove={onMove} onCopy={onCopy} onHistory={onHistory} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}



export function InquiryToolbar({ status = "", topic = "", search = "", onStatus = () => {}, onTopic = () => {}, onSearch = () => {}, onRecord = () => {} }) {
  return (
    <div className="toolbar">
      <select value={status} onChange={(e) => onStatus(e.target.value)} aria-label="Filter by status">
        <option value="">All statuses</option>
        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <select value={topic} onChange={(e) => onTopic(e.target.value)} aria-label="Filter by topic">
        <option value="">All topics</option>
        {Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search message or name" aria-label="Search message or name" />
      <button className="btn primary" onClick={onRecord}>Record inquiry</button>
    </div>
  );
}



export function InquiryHistory({ inquiryId = 2, entries = SAMPLE_HISTORY.filter((h) => h.inquiryId === 2), onClose = () => {} }) {
  const rows = [...entries].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <section className="card history">
      <div className="history-head">
        <h2>History of inquiry #{inquiryId}</h2>
        <button className="link" onClick={onClose}>close</button>
      </div>
      {rows.length === 0 && <p className="empty">No changes yet.</p>}
      {rows.map((h, i) => (
        <p key={i}>
          {fmtDate(h.at)} · <strong>{h.action}</strong>
          {h.detail && ` (${h.detail})`}{h.note && `: ${h.note}`} <span className="muted">by {h.by}</span>
        </p>
      ))}
    </section>
  );
}


export function Dialog({ title, subtitle, children, actions, overlay = false }) {
  const box = (
    <div className="dialog" role="dialog" aria-modal={overlay || undefined} aria-label={title}>
      <h2>{title}</h2>
      {subtitle && <p className="muted">{subtitle}</p>}
      {children}
      {actions && <div className="dialog-actions">{actions}</div>}
    </div>
  );
  return overlay ? <div className="overlay">{box}</div> : box;
}



export function NoteDialog({ action = "Resolve", onCancel = () => {}, onConfirm = () => {}, overlay = false }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const confirm = () => {
    if (!note.trim()) return setError("Please write a short note.");
    onConfirm(note.trim());
  };
  return (
    <Dialog
      overlay={overlay}
      title={`${action}: write a short note (required)`}
      subtitle="The note is saved in the inquiry history."
      actions={<><button className="btn" onClick={onCancel}>Cancel</button><button className="btn primary" onClick={confirm}>{action}</button></>}
    >
      <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="Sent the quotation by phone" />
      {error && <p className="error" role="alert">{error}</p>}
    </Dialog>
  );
}



const BLANK = { guest: "", contact: "", channel: "Messenger", topic: "PRICING", message: "" };

export function InquiryForm({ initial = null, onSave = () => {}, onCancel = () => {}, overlay = false }) {
  const [f, setF] = useState(initial ? { guest: initial.guest, contact: initial.contact, channel: initial.channel, topic: initial.topic, message: initial.message } : BLANK);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = () => {
    if (!f.guest.trim() || !f.message.trim()) return setError("Enter the guest name and the message.");
    onSave({ ...f, guest: f.guest.trim(), message: f.message.trim(), ...(initial ? { id: initial.id } : {}) });
  };
  return (
    <Dialog
      overlay={overlay}
      title={initial ? "Edit inquiry" : "Record inquiry"}
      actions={<><button className="btn" onClick={onCancel}>Cancel</button><button className="btn primary" onClick={save}>Save inquiry</button></>}
    >
      <label>Guest name<input value={f.guest} onChange={set("guest")} /></label>
      <label>Contact (phone, email, or profile)<input value={f.contact} onChange={set("contact")} /></label>
      <label>Channel
        <select value={f.channel} onChange={set("channel")}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
      </label>
      <label>Topic
        <select value={f.topic} onChange={set("topic")}>{Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </label>
      <label>Message<textarea rows="3" value={f.message} onChange={set("message")} /></label>
      {error && <p className="error" role="alert">{error}</p>}
    </Dialog>
  );
}



export function ReplyPicker({ inquiry = SAMPLE_INQUIRIES[0], templates = SAMPLE_TEMPLATES, onClose = () => {}, onPersonal = () => {}, overlay = false }) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const matching = templates.filter((t) => t.topic === inquiry.topic);
  const copy = () => { navigator.clipboard?.writeText(text); setCopied(true); };
  return (
    <Dialog
      overlay={overlay}
      title={`Copy reply: ${inquiry.guest}`}
      subtitle={inquiry.message}
      actions={<>
        <button className="btn" onClick={onPersonal}>Handle personally</button>
        <button className="btn" onClick={onClose}>Close</button>
        <button className="btn primary" onClick={copy} disabled={!text}>{copied ? "Copied" : "Copy reply"}</button>
      </>}
    >
      <h3>Approved templates for {TOPICS[inquiry.topic]}</h3>
      {matching.length === 0 && <p className="empty">No approved template for this topic. Write a personal reply.</p>}
      {matching.map((t) => (
        <button key={t.id} className="tpl" onClick={() => { setText(t.body); setCopied(false); }}>
          <strong>{t.title}</strong><small>{t.body}</small>
        </button>
      ))}
      <textarea rows="4" value={text} onChange={(e) => { setText(e.target.value); setCopied(false); }} aria-label="Reply text" placeholder="Pick a template or type a reply" />
    </Dialog>
  );
}



export function ConfirmDialog({ title = "Delete inquiry", message = "Delete this inquiry? This cannot be undone.", confirmLabel = "Delete", onCancel = () => {}, onConfirm = () => {}, overlay = false }) {
  return (
    <Dialog
      overlay={overlay}
      title={title}
      actions={<><button className="btn" onClick={onCancel}>Cancel</button><button className="btn danger" onClick={onConfirm}>{confirmLabel}</button></>}
    >
      <p>{message}</p>
    </Dialog>
  );
}


const toEntry = (l) => ({
  at: l.changedAt.slice(0, 16), action: l.action,
  detail: [l.oldValue, l.newValue].filter(Boolean).join(" → "), note: l.note || "", by: l.changedBy,
});

export default function GuestInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState("");
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState(null);
  const [historyId, setHistoryId] = useState(null);
  const [message, setMessage] = useState("");

  const load = () => api.get("/inquiries").then(setInquiries).catch((e) => setMessage(e.message));
  useEffect(() => {
    load();
    api.get("/templates").then((t) => setTemplates(t.filter((x) => x.approved))).catch(() => {});
  }, []);

  const close = () => setDialog(null);
  const openHistory = (id) => api.get(`/inquiries/${id}/history`).then((rows) => { setHistory(rows.map(toEntry)); setHistoryId(id); }).catch((e) => setMessage(e.message));
  const done = (text) => { close(); setMessage(text); load(); if (historyId) openHistory(historyId); };
  const fail = (e) => { close(); setMessage(e.message); load(); };

  const q = search.trim().toLowerCase();
  const shown = inquiries.filter((r) =>
    (!status || r.status === status) && (!topic || r.topic === topic) &&
    (!q || r.message.toLowerCase().includes(q) || r.guest.toLowerCase().includes(q)));


  const save = (data) => {
    const call = data.id ? api.put(`/inquiries/${data.id}`, { ...data, version: inquiries.find((r) => r.id === data.id).version }) : api.post("/inquiries", data);
    call.then(() => done(data.id ? "Inquiry updated." : "Inquiry saved as New.")).catch(fail);
  };


  const applyMove = (row, to, note) =>
    api.put(`/inquiries/${row.id}/status`, { status: to, note, version: row.version }).then(() => done("Status updated.")).catch(fail);
  const onMove = (row, to, label) =>
    (to === "RESOLVED" || row.status === "RESOLVED") ? setDialog({ type: "note", row, to, label }) : applyMove(row, to, "");

  const remove = () => api.del(`/inquiries/${dialog.row.id}`).then(() => { if (historyId === dialog.row.id) setHistoryId(null); done("Inquiry deleted."); }).catch(fail);
  const flagPersonal = () => api.put(`/inquiries/${dialog.row.id}/personal`).then(() => done("Marked for a personal reply.")).catch(fail);

  return (
    <section className="page">
      <h1 className="page-title">Guest inquiries</h1>
      <p className="page-sub">Record, categorize, and answer guest questions.</p>
      <InquiryToolbar status={status} topic={topic} search={search} onStatus={setStatus} onTopic={setTopic} onSearch={setSearch} onRecord={() => setDialog({ type: "form" })} />
      {message && <p className="notice" role="status">{message}</p>}
      <InquiryTable
        inquiries={shown}
        onMove={onMove}
        onCopy={(row) => setDialog({ type: "reply", row })}
        onHistory={(row) => openHistory(row.id)}
        onEdit={(row) => setDialog({ type: "form", row })}
        onDelete={(row) => setDialog({ type: "delete", row })}
      />
      {historyId && <InquiryHistory inquiryId={historyId} entries={history} onClose={() => setHistoryId(null)} />}

      {dialog?.type === "form" && <InquiryForm overlay initial={dialog.row} onSave={save} onCancel={close} />}
      {dialog?.type === "note" && <NoteDialog overlay action={dialog.label} onCancel={close} onConfirm={(note) => applyMove(dialog.row, dialog.to, note)} />}
      {dialog?.type === "reply" && <ReplyPicker overlay inquiry={dialog.row} templates={templates} onClose={close} onPersonal={flagPersonal} />}
      {dialog?.type === "delete" && <ConfirmDialog overlay onCancel={close} onConfirm={remove} />}
    </section>
  );
}
