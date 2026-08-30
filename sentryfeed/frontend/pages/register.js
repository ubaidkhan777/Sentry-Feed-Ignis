import { useState } from "react";
import { useRouter } from "next/router";
import { createUserWithEmailAndPassword, sendEmailVerification } from "firebase/auth";
import { auth, firebaseConfigured } from "../lib/firebase";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import GoogleSignInButton from "../components/GoogleSignInButton";

export default function Register() {
  const router = useRouter();
  const { login } = useAuth() || {};
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      if (!firebaseConfigured) {
        throw new Error(
          "Firebase isn't configured yet. Set NEXT_PUBLIC_FIREBASE_* in your .env — see README."
        );
      }
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(cred.user);
      const idToken = await cred.user.getIdToken();

      const { user, token } = await api.firebaseLogin({ idToken, username });
      login(user, token);
      setVerifySent(true);
      setTimeout(() => router.push("/"), 1800);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "60px auto" }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>Sign up</h1>
      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label>Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Password (min 6 characters)</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </div>
        {error && <div className="error-text">{error}</div>}
        {verifySent && (
          <div style={{ color: "var(--signal-clean)", fontSize: 13, marginBottom: 10 }}>
            Account created — check {email} for a verification link.
          </div>
        )}
        <button className="btn" disabled={submitting} style={{ width: "100%" }}>
          {submitting ? "Creating account…" : "Sign up"}
        </button>
      </form>
      <GoogleSignInButton />
    </div>
  );
}

function firebaseErrorMessage(e) {
  const code = e?.code || "";
  if (code === "auth/email-already-in-use") return "That email is already registered.";
  if (code === "auth/weak-password") return "Password should be at least 6 characters.";
  if (code === "auth/invalid-email") return "That doesn't look like a valid email address.";
  return e.message || "Something went wrong. Please try again.";
}
