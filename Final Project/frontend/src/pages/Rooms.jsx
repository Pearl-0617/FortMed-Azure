import { useState } from "react";
import { get, post, put, del } from "../api";
import { useLoad, PageHead, Modal, Badge, Field, Alert, Empty, money, fmtDay, isoDay, addDays, label } from "../ui";

export default function Rooms() {
  const [tab, setTab] = useState("availability");
  return (
    <section className="page">
      <PageHead title="Rooms and availability" subtitle="Check dates, block rooms, and keep room types and rates up to date." />
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "availability"} className={tab === "availability" ? "tab on" : "tab"} onClick={() => setTab("availability")}>Availability</button>
        <button role="tab" aria-selected={tab === "setup"} className={tab === "setup" ? "tab on" : "tab"} onClick={() => setTab("setup")}>Room types and rooms</button>
      </div>
      {tab === "availability" ? <Availability /> : <Setup />}
    </section>
  );
}

function Availability() {
  const [from, setFrom] = useState(isoDay());
  const [to, setTo] = useState(isoDay(addDays(new Date(), 1)));
  const [picked, setPicked] = useState([]);
  const [reason, setReason] = useState("BLOCKED");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const rows = useLoad(() => (to > from ? get(`/availability?checkIn=${from}&checkOut=${to}`) : Promise.resolve([])), [from, to]);
  const records = useLoad(() => get("/availability/records"));

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const refresh = () => { setPicked([]); rows.reload(); records.reload(); };

  const block = () => {
    setMsg(""); setError("");
    post("/availability/block", { roomIds: picked, startDate: from, endDate: to, reason, note })
      .then(() => { setMsg(`${picked.length} room(s) marked ${label(reason).toLowerCase()}.`); refresh(); })
      .catch((e) => setError(e.message));   // if one room fails, none are saved
  };
  const release = (id) => del(`/availability/${id}`).then(() => { setMsg("Record released."); refresh(); }).catch((e) => setError(e.message));

  return (
    <>
      <div className="toolbar">
        <Field label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To (check-out day)"><input type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      <Alert kind="info">{msg}</Alert><Alert>{error || rows.error}</Alert>
      <div className="card">
        <table>
          <thead><tr><th></th><th>Room</th><th>Type</th><th>Capacity</th><th>Rate</th><th>For these dates</th></tr></thead>
          <tbody>
            {(rows.data || []).map((r) => (
              <tr key={r.room.id}>
                <td><input type="checkbox" disabled={!r.available} checked={picked.includes(r.room.id)} onChange={() => toggle(r.room.id)} aria-label={`Select room ${r.room.roomNumber}`} /></td>
                <td><strong>{r.room.roomNumber}</strong></td><td>{r.room.roomType.name}</td><td>{r.room.roomType.capacity}</td><td>{money(r.room.roomType.ratePerNight)}</td>
                <td>{r.available ? <Badge tone="green">Available</Badge> : <Badge tone={r.reason === "BOOKED" ? "blue" : "amber"}>{label(r.reason)}{r.note ? ` · ${r.note}` : ""}</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="bulk">
          <strong>Mark the selected rooms unavailable for these dates</strong>
          <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason"><option value="BOOKED">Booked</option><option value="BLOCKED">Blocked</option><option value="MAINTENANCE">Maintenance</option></select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" aria-label="Note" />
          <button className="btn primary" disabled={picked.length === 0} onClick={block}>Save {picked.length || ""} room(s)</button>
        </div>
      </div>
      <h2 className="section">Upcoming records</h2>
      <div className="card">
        {records.data && records.data.length === 0 ? <Empty>No upcoming records.</Empty> : (
          <table>
            <thead><tr><th>Room</th><th>From</th><th>To</th><th>Reason</th><th>Note</th><th></th></tr></thead>
            <tbody>
              {(records.data || []).map((a) => (
                <tr key={a.id}><td>{a.room.roomNumber}</td><td>{fmtDay(a.startDate)}</td><td>{fmtDay(a.endDate)}</td><td>{label(a.reason)}</td><td>{a.note}</td>
                  <td>{a.reservationId ? <small>Held by reservation</small> : <button className="btn sm" onClick={() => release(a.id)}>Release</button>}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function Setup() {
  const types = useLoad(() => get("/room-types"));
  const rooms = useLoad(() => get("/rooms"));
  const [modal, setModal] = useState(null);
  const [details, setDetails] = useState(null);
  const [msg, setMsg] = useState("");
  const saved = () => { setModal(null); types.reload(); rooms.reload(); };

  const toggleService = (r) =>
    put(`/rooms/${r.id}`, { roomNumber: r.roomNumber, roomTypeId: r.roomType.id, inService: !r.inService })
      .then(() => { setMsg(""); rooms.reload(); }).catch((e) => setMsg(e.message));

  return (
    <>
      <Alert>{msg}</Alert>
      <div className="split-head"><h2 className="section">Room types and rates</h2><button className="btn" onClick={() => setModal({ type: "type" })}>Add room type</button></div>
      <div className="card">
        <table>
          <thead><tr><th>Name</th><th>Capacity</th><th>Rate per night</th><th>Description</th><th></th></tr></thead>
          <tbody>{(types.data || []).map((t) => (
            <tr key={t.id}><td><strong>{t.name}</strong></td><td>{t.capacity}</td><td>{money(t.ratePerNight)}</td><td>{t.description}</td>
              <td><button className="btn sm" onClick={() => setModal({ type: "type", t })}>Edit</button></td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="split-head"><h2 className="section">Rooms</h2><button className="btn" onClick={() => setModal({ type: "room" })}>Add room</button></div>
      <div className="card">
        <table>
          <thead><tr><th>Room</th><th>Type</th><th>Capacity</th><th>Rate / night</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{(rooms.data || []).map((r) => (
            <tr key={r.id}>
              <td><button type="button" className="room-number-link" onClick={() => setDetails(r)}>{r.roomNumber}</button></td>
              <td>{r.roomType.name}</td><td>{r.roomType.capacity} guests</td><td>{money(r.roomType.ratePerNight)}</td>
              <td><Badge tone={r.inService ? "green" : "gray"}>{r.inService ? "In service" : "Out of service"}</Badge></td>
              <td className="actions"><button className="btn sm" onClick={() => setDetails(r)}>Details</button><button className="btn sm" onClick={() => setModal({ type: "room", r })}>Edit</button>
                <button className="btn sm" onClick={() => toggleService(r)}>{r.inService ? "Take out of service" : "Put in service"}</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {details && <Modal title={`Room ${details.roomNumber}`} subtitle="Room information and service status" onClose={() => setDetails(null)} wide>
        <div className="room-admin-detail-grid">
          <div><span className="detail-label">Room type</span><strong>{details.roomType.name}</strong></div>
          <div><span className="detail-label">Capacity</span><strong>{details.roomType.capacity} guests</strong></div>
          <div><span className="detail-label">Rate per night</span><strong>{money(details.roomType.ratePerNight)}</strong></div>
          <div><span className="detail-label">Service status</span><Badge tone={details.inService ? "green" : "gray"}>{details.inService ? "In service" : "Out of service"}</Badge></div>
        </div>
        <h3>About this room type</h3><p className="muted">{details.roomType.description || "No description has been added for this room type."}</p>
        <div className="dialog-actions"><button className="btn" onClick={() => { setDetails(null); setModal({ type: "room", r: details }); }}>Edit room</button></div>
      </Modal>}
      {modal?.type === "type" && <TypeForm t={modal.t} onClose={() => setModal(null)} onSaved={saved} />}
      {modal?.type === "room" && <RoomForm r={modal.r} types={types.data || []} onClose={() => setModal(null)} onSaved={saved} />}
    </>
  );
}

function TypeForm({ t, onClose, onSaved }) {
  const [f, setF] = useState({ name: t?.name || "", capacity: t?.capacity || 2, ratePerNight: t?.ratePerNight || "", description: t?.description || "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = () => {
    const body = { ...f, capacity: Number(f.capacity), ratePerNight: Number(f.ratePerNight) };
    (t ? put(`/room-types/${t.id}`, body) : post("/room-types", body)).then(onSaved).catch((e) => setError(e.message));
  };
  return (
    <Modal title={t ? "Edit room type" : "Add room type"} onClose={onClose} actions={<button className="btn primary" onClick={save}>Save</button>}>
      <Field label="Name"><input value={f.name} onChange={set("name")} /></Field>
      <Field label="Capacity (guests)"><input type="number" min="1" value={f.capacity} onChange={set("capacity")} /></Field>
      <Field label="Rate per night (₱)"><input type="number" min="0" step="0.01" value={f.ratePerNight} onChange={set("ratePerNight")} /></Field>
      <Field label="Description"><input value={f.description} onChange={set("description")} /></Field>
      <Alert>{error}</Alert>
    </Modal>
  );
}

function RoomForm({ r, types, onClose, onSaved }) {
  const [f, setF] = useState({ roomNumber: r?.roomNumber || "", roomTypeId: r?.roomType.id || types[0]?.id || "" });
  const [error, setError] = useState("");
  const save = () => {
    const body = { roomNumber: f.roomNumber, roomTypeId: Number(f.roomTypeId), inService: r ? r.inService : true };
    (r ? put(`/rooms/${r.id}`, body) : post("/rooms", body)).then(onSaved).catch((e) => setError(e.message));
  };
  return (
    <Modal title={r ? "Edit room" : "Add room"} onClose={onClose} actions={<button className="btn primary" onClick={save}>Save</button>}>
      <Field label="Room number"><input value={f.roomNumber} onChange={(e) => setF({ ...f, roomNumber: e.target.value })} /></Field>
      <Field label="Room type"><select value={f.roomTypeId} onChange={(e) => setF({ ...f, roomTypeId: e.target.value })}>{types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <Alert>{error}</Alert>
    </Modal>
  );
}
