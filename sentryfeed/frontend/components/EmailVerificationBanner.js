import { useState } from "react";
import { sendEmailVerification } from "firebase/auth";
import { auth } from "../lib/firebase";
import { useAuth } from "../lib/auth";

export default function EmailVerificationBanner() {
  const { user } = useAuth() || {};
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  if (!user || user.emailVerified) return null;

  async function resend() {
    setError("");
    try {
      if (!auth?.currentUser) {
        setError("Please log out and back in, then try resending.");
        return;
      }
      await sendEmailVerification(auth.currentUser);
      setSent(true);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div
      style={{
        background: "#fff8e1",
        borderBottom: "1px solid var(--signal-pending)",
        padding: "8px 16px",
        fontSize: 13,
        display: "flex",
        justifyContent: "center",
        gap: 10,
        alignItems: "center",
        color: "#7a5900",
      }}
    >
      <span>Please verify your email address ({user.email}).</span>
      {sent ? (
        <span>Verification email sent — check your inbox.</span>
      ) : (
        <button className="btn-text" onClick={resend}>
          Resend email
        </button>
      )}
      {error && <span style={{ color: "var(--like)" }}>{error}</span>}
    </div>
  );
}
