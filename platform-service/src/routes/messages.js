const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const asyncHandler = require("../lib/asyncHandler");
const { requireAuth } = require("../middleware/auth");
const { moderateContent } = require("../lib/mlClient");

const router = express.Router();

const TOXICITY_BLOCK_THRESHOLD = 0.7;
const USER_FIELDS = { id: true, username: true, displayName: true, avatarUrl: true };

router.use(requireAuth);

// GET /messages/conversations - one row per person you've exchanged
// messages with, most recent first, with an unread count.
router.get("/conversations", asyncHandler(async (req, res) => {
  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: req.user.id }, { recipientId: req.user.id }] },
    include: { sender: { select: USER_FIELDS }, recipient: { select: USER_FIELDS } },
    orderBy: { createdAt: "desc" },
  });

  const conversations = new Map();
  for (const m of messages) {
    const other = m.senderId === req.user.id ? m.recipient : m.sender;
    if (!conversations.has(other.id)) {
      conversations.set(other.id, { user: other, lastMessage: m, unreadCount: 0 });
    }
    if (m.recipientId === req.user.id && !m.read) {
      conversations.get(other.id).unreadCount += 1;
    }
  }

  res.json([...conversations.values()]);
}));

// GET /messages/:username - full thread with a user, marks their
// messages to you as read as a side effect of viewing the thread.
router.get("/:username", asyncHandler(async (req, res) => {
  const other = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!other) return res.status(404).json({ error: "User not found" });

  const thread = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: req.user.id, recipientId: other.id },
        { senderId: other.id, recipientId: req.user.id },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  await prisma.message.updateMany({
    where: { senderId: other.id, recipientId: req.user.id, read: false },
    data: { read: true },
  });

  res.json({ user: { id: other.id, username: other.username, displayName: other.displayName, avatarUrl: other.avatarUrl }, messages: thread });
}));

const sendSchema = z.object({ body: z.string().min(1).max(2000) });

// POST /messages/:username - send a message. Toxic messages are rejected
// outright (not sent, not stored) rather than queued for review.
router.post("/:username", asyncHandler(async (req, res) => {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const other = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!other) return res.status(404).json({ error: "User not found" });
  if (other.id === req.user.id) return res.status(400).json({ error: "You can't message yourself" });

  const result = await moderateContent({ text: parsed.data.body, hiveId: req.user.id });
  const isToxic = result.toxicity.label === "toxic" && result.toxicity.score >= TOXICITY_BLOCK_THRESHOLD;
  if (isToxic) {
    return res.status(422).json({
      error: "This message was flagged as potentially harmful by our moderation system and wasn't sent. Please rephrase it.",
    });
  }

  const message = await prisma.message.create({
    data: { senderId: req.user.id, recipientId: other.id, body: parsed.data.body },
  });

  req.app.get("io").to(`user:${other.id}`).emit("message:new", message);
  req.app.get("io").to(`user:${req.user.id}`).emit("message:new", message); // sync sender's other tabs

  res.status(201).json(message);
}));

module.exports = router;
