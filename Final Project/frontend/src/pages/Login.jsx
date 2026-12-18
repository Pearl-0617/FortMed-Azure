import { useState } from "react";
import { login } from "../api";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    login(username.trim(), password)
      .then((user) => {
        setPassword("");
        onLogin(user);
      })
      .catch((err) => setError(err.message || "Unable to sign in. Please check your details."))
      .finally(() => setBusy(false));
  };

  return (
    <main className="staff-login-page">
      <div className="staff-login-shade" aria-hidden="true" />
      <section className="staff-login-card" aria-labelledby="staff-login-title">
        <div className="staff-login-logo-wrap">
          <img className="staff-login-logo" src="/images/logo.png" alt="Club FortMed" />
        </div>
        <p className="staff-login-eyebrow">FORTMED AZURE PORTAL</p>
        <h1 id="staff-login-title">Welcome back</h1>
        <p className="staff-login-subtitle">Please enter your staff details to sign in.</p>

        <form onSubmit={submit} noValidate>
          <label className="staff-login-field">
            <span>Username</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              autoComplete="username"
              maxLength={80}
              placeholder="Enter your username"
              required
            />
          </label>
          <label className="staff-login-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              maxLength={128}
              placeholder="Enter your password"
              required
            />
          </label>
          {error && <p className="staff-login-error" role="alert">{error}</p>}
          <div className="staff-login-meta">
            <span className="staff-login-dot" />
            <span>Secure staff access</span>
            <span className="staff-login-resort">Cebu Club Fort Med</span>
          </div>
          <button className="staff-login-submit" type="submit" disabled={busy || !username.trim() || !password}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="staff-login-footer">Authorized personnel only · FortMed Azure</p>
      </section>
      <p className="staff-login-copyright">© {new Date().getFullYear()} Cebu Club Fort Med Resort</p>
    </main>
  );
}
