/**
 * Firebase Admin SDK setup — used only to VERIFY ID tokens that the
 * frontend obtained from Firebase Auth (email/password sign-up + email
 * verification). The backend never talks to Firebase for anything else;
 * Postgres/Prisma remains the source of truth for everything except
 * "is this email address who it says it is".
 *
 * Requires a Firebase service account. In the Firebase console:
 *   Project settings → Service accounts → Generate new private key
 * That downloads a JSON file. Base64-encode its contents and set it as
 * FIREBASE_SERVICE_ACCOUNT_BASE64 in your .env (base64 avoids newline/
 * quoting issues with multi-line JSON in .env files and Docker Compose).
 *
 *   # macOS/Linux:
 *   base64 -i serviceAccountKey.json | tr -d '\n'
 *   # Windows PowerShell:
 *   [Convert]::ToBase64String([IO.File]::ReadAllBytes("serviceAccountKey.json"))
 */
const admin = require("firebase-admin");

let initialized = false;

function ensureInitialized() {
  if (initialized) return;

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!raw) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_BASE64 is not set. Add your Firebase service account " +
        "(base64-encoded) to platform-service/.env — see src/lib/firebaseAdmin.js for how."
    );
  }

  // Copy-pasting a long single-line base64 value into a text editor very
  // commonly introduces stray newlines/whitespace at the wrap points,
  // which silently corrupts the decoded bytes (you get a plausible-looking
  // but wrong private key, which fails deep inside ASN.1 parsing rather
  // than with an obvious "bad base64" error). Stripping all whitespace
  // before decoding makes this robust to that.
  const base64 = raw.replace(/\s+/g, "");

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(Buffer.from(base64, "base64").toString("utf8"));
  } catch (err) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_BASE64 doesn't decode to valid JSON — it's likely truncated or " +
        "corrupted from copy-pasting. Re-generate it and paste it again as a single unbroken line."
    );
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  initialized = true;
}

/**
 * Verifies a Firebase ID token sent by the frontend after sign-up/login.
 * Throws if the token is invalid/expired. Returns the decoded token,
 * which includes uid, email, email_verified, name, etc.
 */
async function verifyFirebaseToken(idToken) {
  ensureInitialized();
  return admin.auth().verifyIdToken(idToken);
}

module.exports = { verifyFirebaseToken };
