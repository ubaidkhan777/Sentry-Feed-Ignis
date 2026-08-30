const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const notify = require("../lib/notify");
const { requireAuth } = require("../middleware/auth");
const { moderateContent } = require("../lib/mlClient");

const router = express.Router();

const createCommentSchema = z.object({
  postId: z.string().uuid(),
  body: z.string().min(1).max(5000),
  parentId: z.string().uuid().optional(),
});

const TOXICITY_FLAG_THRESHOLD = 0.7;

router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = createCommentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { postId, body, parentId } = parsed.data;

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return res.status(404).json({ error: "Post not found" });

  const result = await moderateContent({ text: body, hiveId: post.authorId });
  const isToxic = result.toxicity.label === "toxic" && result.toxicity.score >= TOXICITY_FLAG_THRESHOLD;
  const moderationStatus = isToxic ? "FLAGGED" : "APPROVED";

  const comment = await prisma.comment.create({
    data: {
      body,
      authorId: req.user.id,
      postId,
      parentId: parentId || null,
      moderationStatus,
      toxicityScore: result.toxicity.score,
    },
    include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
  });

  await prisma.moderationLog.create({
    data: {
      postId,
      aiLabel: isToxic ? "toxic" : "clean",
      aiConfidence: result.toxicity.score,
    },
  });

  if (moderationStatus === "APPROVED") {
    req.app.get("io").to(`post:${postId}`).emit("comment:new", comment);
    await notify(req.app.get("io"), {
      userId: post.authorId,
      actorId: req.user.id,
      type: "comment",
      postId,
    });
  }

  res.status(201).json(comment);
}));

module.exports = router;
