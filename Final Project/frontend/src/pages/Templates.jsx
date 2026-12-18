import { useState } from "react";
import { get, post, put } from "../api";
import { useLoad, PageHead, Field, Alert, Badge, label } from "../ui";

const TOPICS = ["PRICING", "BOOKING", "PAYMENT", "CANCELLATION", "FACILITIES", "OTHER"];
const blank = { title: "", topic: "PRICING", body: "", approved: true };

export default function Templates() {
  const { data, error, reload } = useLoad(() => get("/templates"));
  const [form, setForm] = useState(blank);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = () => {
    setErr(""); setMsg("");
    (form.id ? put(`/templates/${form.id}`, form) : post("/templates", form))
      .then(() => { setMsg(form.id ? "Template updated." : "Template saved."); setForm(blank); reload(); })
      .catch((e) => setErr(e.message));
  };

  return (
    <section className="page">
      <PageHead title="Response templates" subtitle="Approved answers staff can reuse for common questions." />
      <Alert>{error}</Alert>
      <div className="grid2">
        <div className="card">
          <h2 className="section">Saved templates</h2>
          {(data || []).map((t) => (
            <button key={t.id} className="tpl" onClick={() => { setForm(t); setMsg(""); }}>
              <strong>{t.title}</strong> <Badge tone="blue">{label(t.topic)}</Badge> {!t.approved && <Badge tone="amber">Not approved</Badge>}
              <small>{t.body}</small>
            </button>
          ))}
        </div>
        <div className="card">
          <h2 className="section">{form.id ? "Edit template" : "New template"}</h2>
          <Field label="Title"><input value={form.title} onChange={set("title")} /></Field>
          <Field label="Topic"><select value={form.topic} onChange={set("topic")}>{TOPICS.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select></Field>
          <Field label="Reply text"><textarea rows="6" value={form.body} onChange={set("body")} /></Field>
          <label className="check"><input type="checkbox" checked={form.approved} onChange={(e) => setForm({ ...form, approved: e.target.checked })} /> Approved for use</label>
          <Alert>{err}</Alert><Alert kind="info">{msg}</Alert>
          <div className="dialog-actions">
            {form.id && <button className="btn" onClick={() => setForm(blank)}>Cancel edit</button>}
            <button className="btn primary" onClick={save}>{form.id ? "Save changes" : "Save template"}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
