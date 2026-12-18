import { useEffect, useState } from "react";
import { get, post, put } from "../api";
import { useLoad, PageHead, Modal, Badge, Field, Alert, Empty, money, fmtDay, isoDay, addDays, label } from "../ui";

const SOURCES = ["Direct", "Facebook", "TikTok", "Agoda", "Booking.com", "Phone", "Walk-in"];
const TONE = { PENDING: "amber", CONFIRMED: "green", CANCELLED: "gray" };
const payState = (r) => (r.paid >= r.totalAmount ? ["Paid", "green"] : r.paid > 0 ? ["Partially paid", "amber"] : ["Unpaid", "gray"]);

export default function Reservations() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState("");
  const { data, error, reload } = useLoad(() => get(`/reservations?status=${status}&q=${encodeURIComponent(q)}`), [status, q]);

  const confirm = (r) =>
    post(`/reservations/${r.id}/confirm`).then(() => { setMsg(`${r.reference} confirmed. The room is now held.`); reload(); }).catch((e) => setMsg(e.message));
  const saved = (text) => { setModal(null); setMsg(text); reload(); };

  return (
    <section className="page">
      <PageHead title="Reservations" subtitle="Every booking from every channel in one list.">
        <button className="btn primary" onClick={() => setModal({ type: "new" })}>New reservation</button>
      </PageHead>
      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option><option value="PENDING">Pending</option><option value="CONFIRMED">Confirmed</option><option value="CANCELLED">Cancelled</option>
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guest, reference, or room" aria-label="Search" />
      </div>
      <Alert kind="info">{msg}</Alert>
      <Alert>{error}</Alert>
      <div className="card">
        {data && data.length === 0 ? <Empty>No reservations match.</Empty> : (
          <table>
            <thead><tr><th>Reference</th><th>Guest</th><th>Room</th><th>Stay</th><th>Guests</th><th>Source</th><th>Status</th><th>Total</th><th>Payment</th><th>Actions</th></tr></thead>
            <tbody>
              {(data || []).map((r) => {
                const [pl, pt] = payState(r);
                return (
                  <tr key={r.id}>
                    <td><strong>{r.reference}</strong></td>
                    <td>{r.guestName}<small>{r.contact}</small></td>
                    <td>{r.room.roomNumber}<small>{r.room.roomType.name}</small></td>
                    <td>{fmtDay(r.checkIn)} → {fmtDay(r.checkOut)}</td>
                    <td>{r.guests}</td><td>{r.source}</td>
                    <td><Badge tone={TONE[r.status]}>{label(r.status)}</Badge></td>
                    <td>{money(r.totalAmount)}</td>
                    <td><Badge tone={pt}>{pl}</Badge><small>Balance {money(r.balance)}</small></td>
                    <td className="actions">
                      {r.status === "PENDING" && <button className="btn primary sm" onClick={() => confirm(r)}>Confirm</button>}
                      {r.status !== "CANCELLED" && <button className="btn sm" onClick={() => setModal({ type: "edit", r })}>Edit</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {modal?.type === "new" && <NewReservation onClose={() => setModal(null)} onSaved={() => saved("Reservation saved as Pending. Confirm it to hold the room.")} />}
      {modal?.type === "edit" && <EditReservation r={modal.r} onClose={() => setModal(null)} onSaved={() => saved("Reservation updated.")} />}
    </section>
  );
}

function NewReservation({ onClose, onSaved }) {
  const [f, setF] = useState({ guestName: "", contact: "", source: "Direct", checkIn: isoDay(), checkOut: isoDay(addDays(new Date(), 1)), guests: 2, roomId: "" });
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (f.checkOut > f.checkIn) get(`/availability?checkIn=${f.checkIn}&checkOut=${f.checkOut}`).then(setRows).catch((e) => setError(e.message));
  }, [f.checkIn, f.checkOut]);

  const free = rows.filter((r) => r.available && r.room.roomType.capacity >= Number(f.guests));
  const chosen = free.find((r) => String(r.room.id) === String(f.roomId));
  const nights = Math.max(0, Math.round((new Date(f.checkOut) - new Date(f.checkIn)) / 86400000));

  const save = () => {
    if (!f.guestName.trim()) { setError("Enter the guest name."); return; }
    if (!f.roomId) { setError("Choose an available room."); return; }
    if (!f.checkIn || !f.checkOut || f.checkIn < isoDay() || f.checkOut <= f.checkIn) {
      setError("Check-in cannot be in the past and check-out must be after check-in."); return;
    }
    if (Number(f.guests) < 1) { setError("At least one guest is required."); return; }
    post("/reservations", { ...f, roomId: Number(f.roomId), guests: Number(f.guests) }).then(onSaved).catch((e) => setError(e.message));
  };

  return (
    <Modal title="New reservation" onClose={onClose} actions={<button className="btn primary" onClick={save} disabled={!f.guestName.trim() || !f.roomId || !f.checkIn || !f.checkOut || f.checkOut <= f.checkIn || f.checkIn < isoDay()}>Save reservation</button>}>
      <div className="form-grid">
        <Field label="Guest name"><input value={f.guestName} onChange={set("guestName")} /></Field>
        <Field label="Contact"><input value={f.contact} onChange={set("contact")} /></Field>
        <Field label="Check-in"><input type="date" min={isoDay()} value={f.checkIn} onChange={(e) => setF({ ...f, checkIn: e.target.value, checkOut: f.checkOut > e.target.value ? f.checkOut : "" })} /></Field>
        <Field label="Check-out"><input type="date" min={f.checkIn ? isoDay(addDays(new Date(`${f.checkIn}T00:00:00`), 1)) : isoDay(addDays(new Date(), 1))} value={f.checkOut} onChange={set("checkOut")} /></Field>
        <Field label="Guests"><input type="number" min="1" value={f.guests} onChange={set("guests")} /></Field>
        <Field label="Booking source"><select value={f.source} onChange={set("source")}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
      </div>
      <Field label="Available room">
        <select value={f.roomId} onChange={set("roomId")}>
          <option value="">Choose a room</option>
          {free.map((r) => <option key={r.room.id} value={r.room.id}>{r.room.roomNumber} · {r.room.roomType.name} · {money(r.room.roomType.ratePerNight)} per night</option>)}
        </select>
      </Field>
      {free.length === 0 && <p className="muted">No room is free for these dates and guests.</p>}
      {chosen && <p className="notice">{nights} night(s) × {money(chosen.room.roomType.ratePerNight)} = <strong>{money(nights * chosen.room.roomType.ratePerNight)}</strong></p>}
      <Alert>{error}</Alert>
    </Modal>
  );
}

function EditReservation({ r, onClose, onSaved }) {
  const [f, setF] = useState({ guestName: r.guestName, contact: r.contact || "", guests: r.guests, source: r.source || "Direct" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = () => put(`/reservations/${r.id}`, { ...f, guests: Number(f.guests) }).then(onSaved).catch((e) => setError(e.message));
  return (
    <Modal title={`Edit ${r.reference}`} subtitle="To change dates or room, use a rebooking request." onClose={onClose} actions={<button className="btn primary" onClick={save}>Save</button>}>
      <Field label="Guest name"><input value={f.guestName} onChange={set("guestName")} /></Field>
      <Field label="Contact"><input value={f.contact} onChange={set("contact")} /></Field>
      <Field label="Guests"><input type="number" min="1" value={f.guests} onChange={set("guests")} /></Field>
      <Field label="Booking source"><select value={f.source} onChange={set("source")}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Alert>{error}</Alert>
    </Modal>
  );
}
