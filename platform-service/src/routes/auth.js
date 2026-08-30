const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyFirebaseToken } = require("../lib/firebaseAdmin");

const router = express.Router();

const registerSchema = z.object({
  username: z.string().min(3).max(32),
  email: z.string().email(),
  password: z.string().min(8),
});

router.post("/register", asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });
  if (existing) {
    return res.status(409).json({ error: "Username or email already taken" });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { username, email, passwordHash },
    select: { id: true, username: true, displayName: true, avatarUrl: true, email: true, role: true, createdAt: true },
  });

  const token = signToken(user);
  res.status(201).json({ user, token });
}));

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post("/login", asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) return res.status(401).json({ error: "Invalid credentials" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid credentials" });

  const token = signToken(user);
  res.json({
    user: { id: user.id, username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl, email: user.email, role: user.role },
    token,
  });
}));

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// POST /auth/firebase-login
// Body: { idToken, username? }
// The frontend signs up / logs in against Firebase Auth directly, then
// calls this endpoint with the resulting Firebase ID token. We verify it
// server-side (never trust a client-asserted uid/email) and either:
//   - link it to an existing local account with the same email, or
//   - create a new local account (requires `username` on first call), or
//   - just refresh the session for an already-linked account.
// Either way we return our own app JWT so the rest of the API — which
// only knows about that JWT — doesn't need to change at all.
const firebaseLoginSchema = z.object({
  idToken: z.string().min(10),
  username: z.string().min(3).max(32).optional(),
});

router.post("/firebase-login", asyncHandler(async (req, res) => {
  const parsed = firebaseLoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { idToken, username } = parsed.data;

  let decoded;
  try {
    decoded = await verifyFirebaseToken(idToken);
  } catch (err) {
    console.error("[auth/firebase-login] token verification failed:", err.message);
    return res.status(401).json({ error: "Invalid or expired Firebase token" });
  }

  const { uid, email, email_verified: emailVerified } = decoded;
  if (!email) return res.status(400).json({ error: "Firebase account has no email on file" });

  let user = await prisma.user.findUnique({ where: { firebaseUid: uid } });

  if (!user) {
    // Not linked yet — check for an existing account with this email
    // (e.g. one of the seeded demo accounts) and link it instead of
    // creating a duplicate.
    user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { firebaseUid: uid, emailVerified },
      });
    } else {
      // Brand new account. Need a username the first time through.
      if (!username) {
        return res.status(400).json({ error: "username is required to finish creating your account" });
      }
      const usernameTaken = await prisma.user.findUnique({ where: { username } });
      if (usernameTaken) return res.status(409).json({ error: "Username already taken" });

      user = await prisma.user.create({
        data: { username, email, firebaseUid: uid, emailVerified, passwordHash: null },
      });
    }
  } else if (user.emailVerified !== emailVerified) {
    // Keep our copy of verification status in sync with Firebase (e.g.
    // the user clicked the verification link since their last login).
    user = await prisma.user.update({ where: { id: user.id }, data: { emailVerified } });
  }

  const token = signToken(user);
  res.json({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    },
    token,
  });
}));

module.exports = router;
