import { useEffect, useState } from "react";
import { get, post, put } from "../api";
import { useLoad, PageHead, Modal, Badge, Field, Alert, Empty, money, fmtDay, fmtTime, isoDay, label } from "../ui";

const TONE = { PENDING_VERIFICATION: "amber", VERIFIED: "green", REJECTED: "red", REFUNDED: "gray" };
const METHODS = ["GCASH", "MAYA", "BANK_TRANSFER", "CASH"];

export default function Payments({ user }) {
  const [tab, setTab] = useState("payments");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState("");
  const list = useLoad(() => get(`/payments?status=${status}`), [status]);
  const balances = useLoad(() => get("/payments/balances"));
  const isAdmin = user.role === "ADMINISTRATOR";
  const done = (text) => { setModal(null); setMsg(text); list.reload(); balances.reload(); };
  const pending = (list.data || []).filter((p) => p.status === "PENDING_VERIFICATION").length;

  return (
    <section className="page">
      <PageHead title="Payments" subtitle="Record payments and verify them against the GCash, Maya, or bank record.">
        <button className="btn primary" onClick={() => setModal({ type: "record" })}>Record payment</button>
      </PageHead>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "payments"} className={tab === "payments" ? "tab on" : "tab"} onClick={() => setTab("payments")}>Payments</button>
        <button role="tab" aria-selected={tab === "balances"} className={tab === "balances" ? "tab on" : "tab"} onClick={() => setTab("balances")}>Outstanding balances</button>
      </div>
      <Alert kind="info">{msg}</Alert><Alert>{list.error || balances.error}</Alert>
      {tab === "payments" ? (
        <>
          <p className="notice">{pending} payment(s) awaiting verification. A payment screenshot alone is not proof of payment: check it against the GCash, Maya, or bank record.</p>
          <div className="toolbar">
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
              <option value="">All statuses</option>
              {["PENDING_VERIFICATION", "VERIFIED", "REJECTED", "REFUNDED"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </select>
          </div>
          <div className="card">
            {list.data && list.data.length === 0 ? <Empty>No payments yet.</Empty> : (
              <table>
                <thead><tr><th>Reservation</th><th>Guest</th><th>Amount</th><th>Method</th><th>Reference</th><th>Date</th><th>Status</th><th>Reviewed by</th><th></th></tr></thead>
                <tbody>
                  {(list.data || []).map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.reservation.reference}</strong></td><td>{p.reservation.guestName}</td><td>{money(p.amount)}</td>
                      <td>{label(p.method)}</td><td>{p.transactionRef || "—"}</td><td>{fmtDay(p.paidOn)}</td>
                      <td><Badge tone={TONE[p.status]}>{label(p.status)}</Badge></td>
                      <td>{p.reviewedBy || "—"}{p.reviewNote && <small>{p.reviewNote}</small>}</td>
                      <td className="actions">
                        <button className="btn sm" onClick={() => setModal({ type: "history", p })}>History</button>
                        {p.status === "PENDING_VERIFICATION" && <button className="btn primary sm" onClick={() => setModal({ type: "review", p })}>Review</button>}
                        {p.status === "VERIFIED" && isAdmin && <button className="btn sm" onClick={() => setModal({ type: "refund", p })}>Mark refunded</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <div className="card">
          {balances.data && balances.data.length === 0 ? <Empty>No outstanding balances.</Empty> : (
            <table>
              <thead><tr><th>Reservation</th><th>Guest</th><th>Check-in</th><th>Total</th><th>Verified paid</th><th>Balance</th></tr></thead>
              <tbody>{(balances.data || []).map((r) => (
                <tr key={r.id}><td><strong>{r.reference}</strong></td><td>{r.guestName}</td><td>{fmtDay(r.checkIn)}</td><td>{money(r.totalAmount)}</td><td>{money(r.paid)}</td><td><strong>{money(r.balance)}</strong></td></tr>
              ))}</tbody>
            </table>
          )}
        </div>
      )}
      {modal?.type === "record" && <RecordPayment onClose={() => setModal(null)} onSaved={() => done("Payment recorded. It is pending verification.")} />}
      {modal?.type === "review" && <Review p={modal.p} onClose={() => setModal(null)} onSaved={() => done("Payment reviewed.")} />}
      {modal?.type === "refund" && <Review p={modal.p} refund onClose={() => setModal(null)} onSaved={() => done("Payment marked refunded.")} />}
      {modal?.type === "history" && <History p={modal.p} onClose={() => setModal(null)} />}
    </section>
  );
}

function RecordPayment({ onClose, onSaved }) {
  const reservations = useLoad(() => get("/reservations"));
  const [f, setF] = useState({ reservationId: "", amount: "", method: "GCASH", transactionRef: "", paidOn: isoDay() });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const open = (reservations.data || []).filter((r) => r.status !== "CANCELLED");
  const save = () => post("/payments", { ...f, reservationId: Number(f.reservationId), amount: Number(f.amount) }).then(onSaved).catch((e) => setError(e.message));
  return (
    <Modal title="Record payment" onClose={onClose} actions={<button className="btn primary" onClick={save}>Save payment</button>}>
      <Field label="Reservation">
        <select value={f.reservationId} onChange={set("reservationId")}>
          <option value="">Choose a reservation</option>
          {open.map((r) => <option key={r.id} value={r.id}>{r.reference} · {r.guestName} · balance {money(r.balance)}</option>)}
        </select>
      </Field>
      <div className="form-grid">
        <Field label="Amount (₱)"><input type="number" min="0" step="0.01" value={f.amount} onChange={set("amount")} /></Field>
        <Field label="Method"><select value={f.method} onChange={set("method")}>{METHODS.map((m) => <option key={m} value={m}>{label(m)}</option>)}</select></Field>
        <Field label="Transaction reference"><input value={f.transactionRef} onChange={set("transactionRef")} /></Field>
        <Field label="Payment date"><input type="date" value={f.paidOn} onChange={set("paidOn")} /></Field>
      </div>
      <Alert>{error}</Alert>
    </Modal>
  );
}

function Review({ p, refund, onClose, onSaved }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const send = (decision) => put(`/payments/${p.id}/review`, { decision, note }).then(onSaved).catch((e) => setError(e.message));
  return (
    <Modal title={refund ? "Mark payment refunded" : "Verify payment"} onClose={onClose}
      subtitle={`${p.reservation.reference} · ${p.reservation.guestName} · ${money(p.amount)} via ${label(p.method)} · ref ${p.transactionRef || "none"}`}
      actions={refund ? <button className="btn primary" onClick={() => send("REFUNDED")}>Mark refunded</button>
        : <><button className="btn danger" onClick={() => send("REJECTED")}>Reject</button><button className="btn primary" onClick={() => send("VERIFIED")}>Verify</button></>}>
      {!refund && <p className="notice">Check this payment in the GCash, Maya, or bank record first. Do not rely on a screenshot alone.</p>}
      <Field label="Note (required)"><textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <Alert>{error}</Alert>
    </Modal>
  );
}

function History({ p, onClose }) {
  const { data } = useLoad(() => get(`/activity?entityType=PAYMENT&entityId=${p.id}`));
  return (
    <Modal title={`History: ${p.reservation.reference}`} onClose={onClose}>
      {data && data.length === 0 && <Empty>No changes yet.</Empty>}
      {(data || []).map((l) => <p key={l.id}>{fmtTime(l.changedAt)} · <strong>{l.action}</strong>{l.oldValue && ` (${label(l.oldValue)} → ${label(l.newValue)})`}{l.note && `: ${l.note}`} <span className="muted">by {l.changedBy}</span></p>)}
    </Modal>
  );
}
