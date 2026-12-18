import { useEffect, useState } from "react";
import { get, hasLogin, logout } from "./api";
import GuestPortal from "./pages/GuestPortal";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import Reservations from "./pages/Reservations";
import Rooms from "./pages/Rooms";
import Inquiries from "./pages/Inquiries";
import Templates from "./pages/Templates";
import Payments from "./pages/Payments";
import Cancellations from "./pages/Cancellations";
import Reports from "./pages/Reports";
import Staff from "./pages/Staff";
import ActivityLog from "./pages/ActivityLog";

const NAV = [
  { id: "overview", label: "Overview", icon: "◧", page: Overview },
  { id: "reservations", label: "Reservations", icon: "▤", page: Reservations },
  { id: "rooms", label: "Rooms and availability", icon: "⌂", page: Rooms },
  { id: "inquiries", label: "Guest inquiries", icon: "✉", page: Inquiries },
  { id: "templates", label: "Response templates", icon: "❝", page: Templates },
  { id: "payments", label: "Payments", icon: "₱", page: Payments },
  { id: "requests", label: "Cancellations and rebookings", icon: "⟲", page: Cancellations },
  { id: "reports", label: "Reports", icon: "▥", page: Reports, admin: true },
  { id: "staff", label: "Staff accounts", icon: "◉", page: Staff, admin: true },
  { id: "activity", label: "Activity log", icon: "☰", page: ActivityLog, admin: true },
];

const isStaffRoute = () =>
    window.location.pathname.startsWith("/staff") ||
    window.location.pathname.startsWith("/admin");

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(hasLogin());
  const [staffMode, setStaffMode] = useState(isStaffRoute() || hasLogin());
  const [active, setActive] = useState("overview");

  useEffect(() => {
    if (hasLogin()) {
      get("/auth/me")
          .then(setUser)
          .catch(() => logout())
          .finally(() => setChecking(false));
    }
  }, []);

  if (checking) return <p className="empty">Loading FortMed Azure…</p>;

  // Public Guest Website (default "/" route)
  if (!user && !staffMode) {
    return <GuestPortal />;
  }

  // Staff / Admin Login ("/staff" or "/admin" route)
  if (!user && staffMode) {
    return (
        <Login
            onLogin={(u) => {
              setUser(u);
              setActive("overview");
            }}
        />
    );
  }

  // Authenticated Staff / Admin Dashboard
  const isAdmin = user.role === "ADMINISTRATOR";
  const items = NAV.filter((n) => !n.admin || isAdmin);
  const Page = (items.find((n) => n.id === active) || items[0]).page;

  return (
      <div className="shell">
        <nav className="sidenav" aria-label="Main">
          <div className="brand">
            <span className="logo small" aria-hidden="true" />
            <div>
              <strong>FortMed Azure</strong>
              <small>Cebu Club Fort Med Resort</small>
            </div>
          </div>
          {items.map((n) => (
              <button
                  key={n.id}
                  className={n.id === active ? "nav-btn active" : "nav-btn"}
                  onClick={() => setActive(n.id)}
                  aria-current={n.id === active ? "page" : undefined}
              >
                <span className="icon" aria-hidden="true">{n.icon}</span>
                {n.label}
              </button>
          ))}
          <div className="user-card">
            <strong>{user.fullName}</strong>
            <span>{isAdmin ? "Administrator" : "Staff"}</span>
            <button
                onClick={() => {
                  logout();
                  setUser(null);
                  setStaffMode(false);
                  window.history.replaceState(null, "", "/");
                }}
            >
              Log out
            </button>
          </div>
        </nav>
        <main><Page user={user} go={setActive} /></main>
      </div>
  );
}
