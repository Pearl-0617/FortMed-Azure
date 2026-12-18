import { useEffect, useState } from "react";
import { get, post, put } from "../api";
import { useLoad, PageHead, Modal, Badge, Field, Alert, Empty, money, fmtDay, fmtTime, isoDay, addDays, label } from "../ui";

const TONE = { PENDING: "amber", APPROVED: "green", REJECTED: "red" };
const REFUND_TONE = { NONE: "gray", REQUESTED: "amber", APPROVED: "blue", REFUNDED: "green", REJECTED: "red" };

export default function Cancellations({ user }) {
  const { data, error, reload } = useLoad(() => get("/requests"));
  const policy = useLoad(() => get("/requests/policy"));
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState("");
  const isAdmin = user.role === "ADMINISTRATOR";
  const done = (text) => { setModal(null); setMsg(text); reload(); };
  const refund = (c, status) => put(`/requests/${c.id}/refund`, { status }).then(() => done("Refund updated.")).catch((e) => setMsg(e.message));

  return (
    <section className="page">
      <PageHead title="Cancellations and rebookings" subtitle="Review requests, apply the resort policy, and track refunds.">
        <button className="btn primary" onClick={() => setModal({ type: "new" })}>New request</button>
      </PageHead>
      {policy.data && <p className="notice"><strong>Cancellation policy:</strong> {policy.data.text}</p>}
      <Alert kind="info">{msg}</Alert><Alert>{error}</Alert>
      <div className="card">
        {data && data.length === 0 ? <Empty>No requests yet.</Empty> : (
          <table>
            <thead><tr><th>Reservation</th><th>Guest</th><th>Type</th><th>Current stay</th><th>Details</th><th>Status</th><th>Refund</th><th></th></tr></thead>
            <tbody>
              {(data || []).map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.reservation.reference}</strong></td><td>{c.reservation.guestName}</td><td>{label(c.type)}</td>
                  <td>{fmtDay(c.reservation.checkIn)} → {fmtDay(c.reservation.checkOut)}</td>
                  <td>{c.reason}
                    {c.type === "REBOOKING" && <small>To {fmtDay(c.newCheckIn)} → {fmtDay(c.newCheckOut)} · price difference {money(c.priceDifference)}</small>}
                    {c.decisionNote && <small>Decision: {c.decisionNote} ({c.decidedBy})</small>}</td>
                  <td><Badge tone={TONE[c.status]}>{label(c.status)}</Badge></td>
                  <td>{c.type === "CANCELLATION" && c.refundAmount != null ? <><Badge tone={REFUND_TONE[c.refundStatus]}>{label(c.refundStatus)}</Badge><small>{money(c.refundAmount)}</small></> : "—"}</td>
                  <td className="actions">
                    <button className="btn sm" onClick={() => setModal({ type: "history", c })}>History</button>
                    {isAdmin && c.status === "PENDING" && <button className="btn primary sm" onClick={() => setModal({ type: "review", c })}>Review</button>}
                    {isAdmin && c.refundStatus === "REQUESTED" && <><button className="btn sm" onClick={() => refund(c, "APPROVED")}>Approve refund</button><button className="btn sm" onClick={() => refund(c, "REJECTED")}>Reject refund</button></>}
                    {isAdmin && c.refundStatus === "APPROVED" && <button className="btn sm" onClick={() => refund(c, "REFUNDED")}>Mark refunded</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {modal?.type === "new" && <NewRequest onClose={() => setModal(null)} onSaved={() => done("Request recorded. It is waiting for the administrator.")} />}
      {modal?.type === "review" && <Review c={modal.c} onClose={() => setModal(null)} onSaved={() => done("Decision saved.")} />}
      {modal?.type === "history" && <History c={modal.c} onClose={() => setModal(null)} />}
    </section>
  );
}

function NewRequest({ onClose, onSaved }) {
  const reservations = useLoad(() => get("/reservations"));
  const rooms = useLoad(() => get("/rooms"));
  const [f, setF] = useState({ reservationId: "", type: "CANCELLATION", reason: "", newCheckIn: isoDay(addDays(new Date(), 1)), newCheckOut: isoDay(addDays(new Date(), 2)), newRoomId: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const open = (reservations.data || []).filter((r) => r.status !== "CANCELLED");
  const save = () => {
    if (!f.reservationId) { setError("Choose a reservation."); return; }
    if (!f.reason.trim()) { setError("Enter a reason for this request."); return; }
    if (f.type === "REBOOKING") {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const start = new Date(`${f.newCheckIn}T00:00:00`);
      const end = new Date(`${f.newCheckOut}T00:00:00`);
      if (!f.newCheckIn || !f.newCheckOut || start < today || end <= start) { setError("Choose valid dates. Check-out must be after check-in, and check-in cannot be in the past."); return; }
    }
    const body = { reservationId: Number(f.reservationId), type: f.type, reason: f.reason.trim() };
    if (f.type === "REBOOKING") Object.assign(body, { newCheckIn: f.newCheckIn, newCheckOut: f.newCheckOut, newRoomId: f.newRoomId ? Number(f.newRoomId) : null });
    post("/requests", body).then(onSaved).catch((e) => setError(e.message));
  };
  return (
    <Modal title="New request" onClose={onClose} actions={<button className="btn primary" onClick={save}>Record request</button>}>
      <Field label="Reservation">
        <select value={f.reservationId} onChange={set("reservationId")}>
          <option value="">Choose a reservation</option>
          {open.map((r) => <option key={r.id} value={r.id}>{r.reference} · {r.guestName} · {fmtDay(r.checkIn)}</option>)}
        </select>
      </Field>
      <Field label="Type"><select value={f.type} onChange={set("type")}><option value="CANCELLATION">Cancellation</option><option value="REBOOKING">Rebooking</option></select></Field>
      <Field label="Reason"><input value={f.reason} onChange={set("reason")} /></Field>
      {f.type === "REBOOKING" && (
        <div className="form-grid">
          <Field label="New check-in"><input type="date" min={isoDay()} value={f.newCheckIn} onChange={(e) => setF({ ...f, newCheckIn: e.target.value, newCheckOut: f.newCheckOut > e.target.value ? f.newCheckOut : "" })} /></Field>
          <Field label="New check-out"><input type="date" min={f.newCheckIn ? isoDay(addDays(new Date(`${f.newCheckIn}T00:00:00`), 1)) : isoDay(addDays(new Date(), 1))} value={f.newCheckOut} onChange={set("newCheckOut")} /></Field>
          <Field label="Room (leave empty to keep the same room)">
            <select value={f.newRoomId} onChange={set("newRoomId")}><option value="">Same room</option>{(rooms.data || []).map((r) => <option key={r.id} value={r.id}>{r.roomNumber} · {r.roomType.name}</option>)}</select>
          </Field>
        </div>
      )}
      <Alert>{error}</Alert>
    </Modal>
  );
}

function Review({ c, onClose, onSaved }) {
  const [note, setNote] = useState("");
  const [refund, setRefund] = useState(c.refundAmount ?? 0);
  const [error, setError] = useState("");
  const send = (approve) => put(`/requests/${c.id}/decision`, { approve, note, refundAmount: c.type === "CANCELLATION" ? Number(refund) : null }).then(onSaved).catch((e) => setError(e.message));
  return (
    <Modal title={`Review ${label(c.type).toLowerCase()}`} subtitle={`${c.reservation.reference} · ${c.reservation.guestName} · ${c.reason || "no reason given"}`} onClose={onClose}
      actions={<><button className="btn danger" onClick={() => send(false)}>Reject</button><button className="btn primary" onClick={() => send(true)}>Approve</button></>}>
      {c.type === "REBOOKING"
        ? <p className="notice">New stay {fmtDay(c.newCheckIn)} → {fmtDay(c.newCheckOut)}. Price difference: <strong>{money(c.priceDifference)}</strong>.</p>
        : <Field label={`Refund amount (₱). Suggested by the policy: ${money(c.refundAmount)}`}><input type="number" min="0" step="0.01" value={refund} onChange={(e) => setRefund(e.target.value)} /></Field>}
      <Field label="Decision note (required)"><textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <Alert>{error}</Alert>
    </Modal>
  );
}

function History({ c, onClose }) {
  const { data } = useLoad(() => get(`/activity?entityType=REQUEST&entityId=${c.id}`));
  return (
    <Modal title={`History: ${c.reservation.reference}`} onClose={onClose}>
      {data && data.length === 0 && <Empty>No changes yet.</Empty>}
      {(data || []).map((l) => <p key={l.id}>{fmtTime(l.changedAt)} · <strong>{l.action}</strong>{l.note && `: ${l.note}`} <span className="muted">by {l.changedBy}</span></p>)}
    </Modal>
  );
}
