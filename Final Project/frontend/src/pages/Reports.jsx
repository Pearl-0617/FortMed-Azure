import { useState } from "react";
import { get } from "../api";
import { useLoad, PageHead, Kpi, Alert, Empty, Badge, money, fmtDay, isoDay, addDays, label } from "../ui";

export default function Reports() {
  const [from, setFrom] = useState(isoDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [to, setTo] = useState(isoDay(addDays(new Date(), 30)));
  const { data: d, error } = useLoad(() => (to >= from ? get(`/reports/summary?from=${from}&to=${to}`) : Promise.resolve(null)), [from, to]);
  const count = (obj, k) => (obj && obj[k]) || 0;

  return (
    <section className="page">
      <PageHead title="Reports" subtitle="Reservations, payments, requests and inquiries for a period (by check-in date).">
        <button className="btn" onClick={() => window.print()}>Print</button>
      </PageHead>
      <div className="toolbar no-print">
        <label className="field">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field">To<input type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <Alert>{error}</Alert>
      {d && (
        <>
          <div className="kpis">
            <Kpi value={money(d.bookedValue)} label="Booked value" />
            <Kpi value={money(d.collected)} label="Collected (verified)" />
            <Kpi value={money(d.outstanding)} label="Outstanding balance" />
            <Kpi value={money(d.refundsPaid)} label="Refunds paid" />
            <Kpi value={d.cancellations} label="Cancellation requests" />
            <Kpi value={d.rebookings} label="Rebooking requests" />
            <Kpi value={d.pendingPayments} label="Payments awaiting review" />
          </div>
          <div className="grid2">
            <div className="card">
              <h2 className="section">Reservations by status</h2>
              <table><tbody>{["PENDING", "CONFIRMED", "CANCELLED"].map((s) => <tr key={s}><td>{label(s)}</td><td><strong>{count(d.reservationsByStatus, s)}</strong></td></tr>)}</tbody></table>
            </div>
            <div className="card">
              <h2 className="section">Inquiries by status</h2>
              <table><tbody>{["NEW", "IN_PROGRESS", "RESOLVED"].map((s) => <tr key={s}><td>{label(s)}</td><td><strong>{count(d.inquiriesByStatus, s)}</strong></td></tr>)}</tbody></table>
            </div>
          </div>
          <h2 className="section">Reservation records</h2>
          <div className="card">
            {d.reservations.length === 0 ? <Empty>No reservations in this period.</Empty> : (
              <table>
                <thead><tr><th>Reference</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>Source</th><th>Status</th><th>Total</th><th>Paid</th><th>Balance</th></tr></thead>
                <tbody>{d.reservations.map((r) => (
                  <tr key={r.id}><td>{r.reference}</td><td>{r.guestName}</td><td>{r.room.roomNumber}</td><td>{fmtDay(r.checkIn)}</td><td>{fmtDay(r.checkOut)}</td><td>{r.source}</td>
                    <td><Badge tone={r.status === "CONFIRMED" ? "green" : r.status === "PENDING" ? "amber" : "gray"}>{label(r.status)}</Badge></td>
                    <td>{money(r.totalAmount)}</td><td>{money(r.paid)}</td><td>{money(r.balance)}</td></tr>
                ))}</tbody>
              </table>
            )}
          </div>
        </>
      )}
    </section>
  );
}
