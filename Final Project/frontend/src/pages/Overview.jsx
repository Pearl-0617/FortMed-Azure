import { get } from "../api";
import { useLoad, PageHead, Kpi, Alert, Empty, Badge, fmtDay, label } from "../ui";

export default function Overview({ user, go }) {
  const { data, error } = useLoad(() => get("/reports/overview"));
  const d = data;
  return (
    <section className="page">
      <PageHead title={`Welcome, ${user.fullName.split(" ")[0]}`} subtitle="Here is what needs attention today." />
      <Alert>{error}</Alert>
      {d && (
        <>
          <div className="kpis">
            <Kpi value={d.arrivalsToday} label="Arrivals today" onClick={() => go("reservations")} />
            <Kpi value={d.departuresToday} label="Departures today" onClick={() => go("reservations")} />
            <Kpi value={`${d.roomsOccupiedToday} / ${d.roomsInService}`} label="Rooms occupied" onClick={() => go("rooms")} />
            <Kpi value={d.pendingReservations} label="Reservations to confirm" onClick={() => go("reservations")} />
            <Kpi value={d.paymentsToVerify} label="Payments to verify" onClick={() => go("payments")} />
            <Kpi value={d.openInquiries} label="Open guest inquiries" onClick={() => go("inquiries")} />
            <Kpi value={d.pendingRequests} label="Pending cancellations and rebookings" onClick={() => go("requests")} />
          </div>
          <h2 className="section">Arrivals in the next 7 days</h2>
          <div className="card">
            {d.upcoming.length === 0 ? <Empty>No arrivals in the next 7 days.</Empty> : (
              <table>
                <thead><tr><th>Reference</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>Status</th></tr></thead>
                <tbody>
                  {d.upcoming.map((r) => (
                    <tr key={r.id}><td>{r.reference}</td><td>{r.guestName}</td><td>{r.room.roomNumber} · {r.room.roomType.name}</td>
                      <td>{fmtDay(r.checkIn)}</td><td>{fmtDay(r.checkOut)}</td>
                      <td><Badge tone={r.status === "CONFIRMED" ? "green" : "amber"}>{label(r.status)}</Badge></td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </section>
  );
}
