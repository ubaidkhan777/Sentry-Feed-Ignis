const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const asyncHandler = require("../lib/asyncHandler");
const { requireAuth } = require("../middleware/auth");
const { moderateContent } = require("../lib/mlClient");

const router = express.Router();

const TOXICITY_FLAG_THRESHOLD = 0.7;
const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

const createStorySchema = z.object({
  mediaUrl: z.string().min(1),
  mediaType: z.enum(["image", "video"]),
  caption: z.string().max(300).optional(),
});

router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = createStorySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { mediaUrl, mediaType, caption } = parsed.data;

  // Only run the moderation pipeline if there's actual text to check —
  // image/video content moderation itself is future work (see README).
  let moderationStatus = "APPROVED";
  let toxicityScore = 0;
  if (caption && caption.trim()) {
    const result = await moderateContent({ text: caption, hiveId: req.user.id });
    const isToxic = result.toxicity.label === "toxic" && result.toxicity.score >= TOXICITY_FLAG_THRESHOLD;
    moderationStatus = isToxic ? "FLAGGED" : "APPROVED";
    toxicityScore = result.toxicity.score;
  }

  const story = await prisma.story.create({
    data: {
      authorId: req.user.id,
      mediaUrl,
      mediaType,
      caption: caption || null,
      moderationStatus,
      toxicityScore,
      expiresAt: new Date(Date.now() + STORY_LIFETIME_MS),
    },
    include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
  });

  if (moderationStatus === "APPROVED") {
    req.app.get("io").emit("story:new", story);
  }

  res.status(201).json(story);
}));

// GET /stories - active (non-expired, approved) stories from people you
// follow plus yourself, grouped by author with a hasUnseen flag so the
// frontend can ring unseen authors in color vs. seen ones in gray.
router.get("/", requireAuth, asyncHandler(async (req, res) => {
  const following = await prisma.follow.findMany({
    where: { followerId: req.user.id },
    select: { followingId: true },
  });
  const authorIds = [req.user.id, ...following.map((f) => f.followingId)];

  const stories = await prisma.story.findMany({
    where: {
      authorId: { in: authorIds },
      moderationStatus: "APPROVED",
      expiresAt: { gt: new Date() },
    },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      views: { where: { viewerId: req.user.id }, select: { id: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const groups = new Map();
  for (const story of stories) {
    const key = story.authorId;
    if (!groups.has(key)) {
      groups.set(key, { author: story.author, stories: [], hasUnseen: false });
    }
    const group = groups.get(key);
    const seen = story.views.length > 0;
    group.stories.push({ ...story, seen, views: undefined });
    if (!seen && story.authorId !== req.user.id) group.hasUnseen = true;
  }

  // Own stories first, then unseen-before-seen, matching Instagram's ordering.
  const result = [...groups.values()].sort((a, b) => {
    if (a.author.id === req.user.id) return -1;
    if (b.author.id === req.user.id) return 1;
    return b.hasUnseen - a.hasUnseen;
  });

  res.json(result);
}));

router.post("/:id/view", requireAuth, asyncHandler(async (req, res) => {
  const story = await prisma.story.findUnique({ where: { id: req.params.id } });
  if (!story) return res.status(404).json({ error: "Story not found" });
  if (story.authorId === req.user.id) return res.status(204).send();

  await prisma.storyView.upsert({
    where: { storyId_viewerId: { storyId: story.id, viewerId: req.user.id } },
    update: {},
    create: { storyId: story.id, viewerId: req.user.id },
  });
  res.status(204).send();
}));

module.exports = router;
