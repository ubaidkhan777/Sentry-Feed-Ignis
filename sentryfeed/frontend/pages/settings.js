import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../lib/auth";
import { useTheme } from "../lib/theme";

export default function Settings() {
  const router = useRouter();
  const { user, ready, logout } = useAuth() || {};
  const { theme, toggleTheme } = useTheme() || {};

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  if (!user) return null;

  return (
    <div style={{ maxWidth: 470, margin: "24px auto", padding: "0 16px" }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>Settings</h1>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="metric-label" style={{ marginBottom: 10 }}>Account</div>
        <div style={{ fontSize: 14, marginBottom: 6 }}>
          <strong>Username</strong> — {user.username}
        </div>
        <div style={{ fontSize: 14, marginBottom: 6 }}>
          <strong>Email</strong> — {user.email}
        </div>
        <div style={{ fontSize: 14 }}>
          <strong>Email verified</strong> —{" "}
          {user.emailVerified ? (
            <span style={{ color: "var(--signal-clean)" }}>yes</span>
          ) : (
            <span style={{ color: "var(--signal-pending)" }}>no</span>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="metric-label" style={{ marginBottom: 10 }}>Appearance</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 14 }}>Theme: {theme === "dark" ? "Dark" : "Light"}</span>
          <button className="btn-ghost" onClick={toggleTheme}>
            Switch to {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="metric-label" style={{ marginBottom: 10 }}>Session</div>
        <button
          className="btn-danger"
          style={{ width: "100%" }}
          onClick={() => {
            logout();
            router.push("/");
          }}
        >
          Log out
        </button>
      </div>
    </div>
  );
}
