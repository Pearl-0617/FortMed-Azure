import { useState } from "react";
import { get } from "../api";
import { useLoad, PageHead, Alert, Empty, fmtTime, label } from "../ui";

const TYPES = ["USER", "ROOM_TYPE", "ROOM", "AVAILABILITY", "RESERVATION", "INQUIRY", "TEMPLATE", "PAYMENT", "REQUEST"];

export default function ActivityLog() {
  const [type, setType] = useState("");
  const { data, error } = useLoad(() => get(`/activity?entityType=${type}`), [type]);
  return (
    <section className="page">
      <PageHead title="Activity log" subtitle="Who changed what and when. Shows the latest 200 changes, newest first." />
      <div className="toolbar">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by record type">
          <option value="">All record types</option>
          {TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
        </select>
      </div>
      <Alert>{error}</Alert>
      <div className="card">
        {data && data.length === 0 ? <Empty>No entries.</Empty> : (
          <table>
            <thead><tr><th>When</th><th>Record</th><th>Action</th><th>Change</th><th>Note</th><th>By</th></tr></thead>
            <tbody>{(data || []).map((l) => (
              <tr key={l.id}><td>{fmtTime(l.changedAt)}</td><td>{label(l.entityType)} #{l.entityId}</td><td>{l.action}</td>
                <td>{l.oldValue || l.newValue ? `${l.oldValue ?? ""} → ${l.newValue ?? ""}` : "—"}</td><td>{l.note || "—"}</td><td>{l.changedBy}</td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </section>
  );
}
