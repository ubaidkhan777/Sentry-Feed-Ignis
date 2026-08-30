import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";

// These come from Firebase console → Project settings → General → Your
// apps → Web app → SDK setup and configuration. They're meant to be
// public (that's what NEXT_PUBLIC_ means) — Firebase's security comes
// from its server-side rules/token verification, not from hiding these.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app = firebaseConfigured
  ? getApps()[0] || initializeApp(firebaseConfig)
  : null;

export const auth = app ? getAuth(app) : null;
