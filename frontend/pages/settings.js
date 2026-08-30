import { useEffect } from "react";
import { useRouter } from "next/router";
import { Sun, Moon } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useTheme, DRAGON_ELEMENTS } from "../lib/theme";

export default function Settings() {
  const router = useRouter();
  const { user, ready, logout } = useAuth() || {};
  const { theme, toggleTheme, dragon, setDragonElement } = useTheme() || {};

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
          <span style={{ fontSize: 14 }}>
            {theme === "dark" ? "Dark mode" : "Light mode"}
          </span>
          <button
            className={`theme-switch ${theme === "dark" ? "is-dark" : ""}`}
            onClick={toggleTheme}
            role="switch"
            aria-checked={theme === "dark"}
            aria-label="Toggle dark mode"
          >
            <span className="theme-switch-track">
              <span className="theme-switch-icon sun"><Sun size={14} strokeWidth={2.4} /></span>
              <span className="theme-switch-icon moon"><Moon size={13} strokeWidth={2.4} /></span>
              <span className="theme-switch-thumb" />
            </span>
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="metric-label" style={{ marginBottom: 10 }}>Dragon element</div>
        <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "0 0 14px" }}>
          Choose the flame color that runs through buttons, avatars, and accents.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {DRAGON_ELEMENTS.map((d) => (
            <button
              key={d.id}
              onClick={() => setDragonElement(d.id)}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: d.swatch,
                  display: "block",
                  boxShadow: dragon === d.id ? "0 0 0 3px var(--surface), 0 0 0 5px var(--text)" : "0 2px 8px rgba(0,0,0,0.15)",
                  transition: "box-shadow 0.15s ease, transform 0.15s ease",
                  transform: dragon === d.id ? "scale(1.08)" : "scale(1)",
                }}
              />
              <span style={{ fontSize: 12, fontWeight: dragon === d.id ? 700 : 500, color: "var(--text-dim)" }}>
                {d.label}
              </span>
            </button>
          ))}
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
