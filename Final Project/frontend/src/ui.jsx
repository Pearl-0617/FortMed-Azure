
import { useCallback, useEffect, useState } from "react";

export const money = (n) => "₱" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const isoDay = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
export const fmtDay = (d) => (d ? new Date(d + "T00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—");
export const fmtTime = (t) => (t ? new Date(t).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
export const label = (s) => (s ? s.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()) : "");


export function useLoad(fn, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(() => {
    setLoading(true);
    return fn().then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load };
}

export function PageHead({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div><h1 className="page-title">{title}</h1>{subtitle && <p className="page-sub">{subtitle}</p>}</div>
      <div className="page-actions">{children}</div>
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children, actions, wide }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className={wide ? "dialog wide" : "dialog"}>
        <h2>{title}</h2>
        {subtitle && <p className="muted">{subtitle}</p>}
        {children}
        <div className="dialog-actions">
          <button className="btn" onClick={onClose}>Close</button>
          {actions}
        </div>
      </div>
    </div>
  );
}

export const Badge = ({ tone = "gray", children }) => <span className={"badge " + tone}>{children}</span>;
export const Field = ({ label: l, children }) => <label className="field">{l}{children}</label>;
export const Alert = ({ kind = "error", children }) => (children ? <p className={kind === "error" ? "error" : "notice"} role={kind === "error" ? "alert" : "status"}>{children}</p> : null);
export const Empty = ({ children = "Nothing to show yet." }) => <p className="empty">{children}</p>;
export const Kpi = ({ value, label: l, onClick }) => (
  <button className="kpi" onClick={onClick}><strong>{value}</strong><span>{l}</span></button>
);
