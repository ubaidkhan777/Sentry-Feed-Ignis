import { useState } from "react";
import { useRouter } from "next/router";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, firebaseConfigured } from "../lib/firebase";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

function suggestUsername(user) {
  const base = (user.displayName || user.email.split("@")[0])
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 28);
  return base || "user";
}

export default function GoogleSignInButton() {
  const router = useRouter();
  const { login } = useAuth() || {};
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Shown only the first time a brand-new Google account signs in, since
  // our backend needs a username but Google doesn't collect one.
  const [needsUsername, setNeedsUsername] = useState(false);
  const [username, setUsername] = useState("");
  const [pendingIdToken, setPendingIdToken] = useState(null);

  async function finishLogin(idToken, usernameToTry) {
    const { user, token } = await api.firebaseLogin({ idToken, username: usernameToTry });
    login(user, token);
    router.push("/");
  }

  async function onGoogleClick() {
    setError("");
    setSubmitting(true);
    try {
      if (!firebaseConfigured) {
        throw new Error("Firebase isn't configured yet. Set NEXT_PUBLIC_FIREBASE_* in your .env — see README.");
      }
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();

      try {
        await finishLogin(idToken);
      } catch (e) {
        if (/username is required/i.test(e.message)) {
          // Brand-new account — ask for a username before we finish creating it.
          setPendingIdToken(idToken);
          setUsername(suggestUsername(cred.user));
          setNeedsUsername(true);
        } else {
          throw e;
        }
      }
    } catch (e) {
      setError(googleErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  async function onConfirmUsername(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await finishLogin(pendingIdToken, username);
      setNeedsUsername(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (needsUsername) {
    return (
      <form onSubmit={onConfirmUsername} className="card" style={{ marginTop: 12 }}>
        <div className="field">
          <label>Choose a username to finish setting up your account</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} maxLength={32} required />
        </div>
        {error && <div className="error-text">{error}</div>}
        <button className="btn" disabled={submitting} style={{ width: "100%" }}>
          {submitting ? "Finishing setup…" : "Continue"}
        </button>
      </form>
    );
  }

  return (
    <div style={{ marginTop: 10 }}>
      <button
        type="button"
        className="btn-ghost"
        onClick={onGoogleClick}
        disabled={submitting}
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
      >
        <span style={{ fontSize: 16 }}>G</span> Continue with Google
      </button>
      {error && <div className="error-text">{error}</div>}
    </div>
  );
}

function googleErrorMessage(e) {
  const code = e?.code || "";
  if (code === "auth/popup-closed-by-user") return "Sign-in window was closed before finishing.";
  if (code === "auth/popup-blocked") return "Your browser blocked the sign-in popup. Please allow popups and try again.";
  if (code === "auth/account-exists-with-different-credential") {
    return "An account already exists with this email using a different sign-in method.";
  }
  return e.message || "Google sign-in failed. Please try again.";
}
