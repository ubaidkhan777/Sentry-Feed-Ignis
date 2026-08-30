import { useState } from "react";
import { useRouter } from "next/router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, firebaseConfigured } from "../lib/firebase";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import GoogleSignInButton from "../components/GoogleSignInButton";

export default function Login() {
  const router = useRouter();
  const { login } = useAuth() || {};
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await cred.user.getIdToken();
      const { user, token } = await api.firebaseLogin({ idToken });
      login(user, token);
      router.push("/");
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "60px auto" }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>Log in</h1>
      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <div className="error-text">{error}</div>}
        <button className="btn" disabled={submitting} style={{ width: "100%" }}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>
      <GoogleSignInButton />
      <p style={{ color: "var(--text-dim)", fontSize: 13, marginTop: 12 }}>
        New here? <a href="/register" className="btn-text">Create an account</a> — sign-in now runs
        through Firebase, so seeded demo accounts (admin/mod/alice) won't work here unless you've
        created matching Firebase users for them.
      </p>
    </div>
  );
}

function firebaseErrorMessage(e) {
  const code = e?.code || "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Invalid email or password.";
  }
  if (code === "auth/too-many-requests") return "Too many attempts. Please wait a moment and try again.";
  return e.message || "Something went wrong. Please try again.";
}
