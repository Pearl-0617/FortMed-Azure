import { useState } from "react";
import { get, post, put } from "../api";
import { useLoad, PageHead, Modal, Badge, Field, Alert } from "../ui";

export default function Staff({ user }) {
  const { data, error, reload } = useLoad(() => get("/users"));
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState("");
  const done = (text) => { setModal(null); setMsg(text); reload(); };
  const toggle = (u) => put(`/users/${u.id}/active`, { active: !u.active })
    .then(() => { setMsg(u.active ? `${u.fullName} was deactivated and can no longer log in.` : `${u.fullName} was activated.`); reload(); })
    .catch((e) => setMsg(e.message));

  return (
    <section className="page">
      <PageHead title="Staff accounts" subtitle="Create accounts, assign roles, and switch access on or off.">
        <button className="btn primary" onClick={() => setModal({ type: "new" })}>New account</button>
      </PageHead>
      <Alert kind="info">{msg}</Alert><Alert>{error}</Alert>
      <div className="card">
        <table>
          <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>{(data || []).map((u) => (
            <tr key={u.id}><td><strong>{u.fullName}</strong>{u.id === user.id && <small>You</small>}</td><td>{u.username}</td>
              <td>{u.role === "ADMINISTRATOR" ? "Administrator" : "Staff"}</td>
              <td><Badge tone={u.active ? "green" : "gray"}>{u.active ? "Active" : "Deactivated"}</Badge></td>
              <td className="actions"><button className="btn sm" onClick={() => setModal({ type: "edit", u })}>Edit</button>
                <button className="btn sm" onClick={() => toggle(u)}>{u.active ? "Deactivate" : "Activate"}</button></td></tr>
          ))}</tbody>
        </table>
      </div>
      {modal?.type === "new" && <Form onClose={() => setModal(null)} onSaved={() => done("Account created.")} />}
      {modal?.type === "edit" && <Form u={modal.u} onClose={() => setModal(null)} onSaved={() => done("Account updated.")} />}
    </section>
  );
}

function Form({ u, onClose, onSaved }) {
  const [f, setF] = useState({ fullName: u?.fullName || "", username: u?.username || "", password: "", role: u?.role || "STAFF" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = () => (u ? put(`/users/${u.id}`, { fullName: f.fullName, role: f.role, password: f.password }) : post("/users", f)).then(onSaved).catch((e) => setError(e.message));
  return (
    <Modal title={u ? "Edit account" : "New account"} onClose={onClose} actions={<button className="btn primary" onClick={save}>Save</button>}>
      <Field label="Full name"><input value={f.fullName} onChange={set("fullName")} /></Field>
      <Field label="Username"><input value={f.username} onChange={set("username")} disabled={!!u} /></Field>
      <Field label="Role"><select value={f.role} onChange={set("role")}><option value="STAFF">Staff</option><option value="ADMINISTRATOR">Administrator</option></select></Field>
      <Field label={u ? "New password (leave empty to keep the current one)" : "Password (at least 8 characters)"}><input type="password" value={f.password} onChange={set("password")} autoComplete="new-password" /></Field>
      <Alert>{error}</Alert>
    </Modal>
  );
}
