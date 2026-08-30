const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const redis = require("../lib/redis");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { moderateContent } = require("../lib/mlClient");
const { computeScore } = require("../lib/trending");

const router = express.Router();

const createPostSchema = z.object({
  title: z.string().min(3).max(300),
  body: z.string().min(1).max(20000),
  imageUrl: z.string().optional(),
  mediaType: z.enum(["image", "video"]).optional(),
  // Optional — set by external publishers (e.g. a scheduled/retried
  // campaign publish) that need exactly-once semantics. Ordinary in-app
  // posting from the UI omits this.
  idempotencyKey: z.string().min(1).max(200).optional(),
});

// Toxicity scores above this threshold are auto-flagged for moderator
// review rather than published straight to the feed (proposal 6.1/6.3).
const TOXICITY_FLAG_THRESHOLD = 0.7;

router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = createPostSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { title, body, imageUrl, mediaType, idempotencyKey } = parsed.data;

  // Exactly-once path: if this key was already used, return the existing
  // post instead of moderating/creating again. Must be checked before the
  // (slower, external) moderation call runs, not just before the DB write
  // — otherwise a retry during a timeout still pays for and risks a second
  // moderation decision diverging from the first.
  if (idempotencyKey) {
    const existing = await prisma.post.findUnique({
      where: { idempotencyKey },
      include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });
    if (existing) {
      return res.status(200).json(existing);
    }
  }

  // Run the ML moderation pipeline synchronously at creation time.
  const result = await moderateContent({ text: `${title}\n\n${body}`, hiveId: req.user.id });

  const isToxic = result.toxicity.label === "toxic" && result.toxicity.score >= TOXICITY_FLAG_THRESHOLD;
  const isDuplicate = !!result.duplicate.is_duplicate;
  const moderationStatus = isToxic || isDuplicate ? "FLAGGED" : "APPROVED";

  let post;
  try {
    post = await prisma.post.create({
      data: {
        title,
        body,
        imageUrl: imageUrl || null,
        mediaType: mediaType || "image",
        authorId: req.user.id,
        moderationStatus,
        toxicityScore: result.toxicity.score,
        isDuplicate,
        duplicateOfId: result.duplicate.duplicate_of || null,
        tags: result.tags || [],
        idempotencyKey: idempotencyKey || null,
      },
      include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });
  } catch (err) {
    // Race: two concurrent requests with the same key both passed the
    // findUnique check above before either committed. The unique
    // constraint on idempotencyKey rejects the second create — fetch and
    // return the winner instead of surfacing a 500.
    if (idempotencyKey && err.code === "P2002") {
      post = await prisma.post.findUnique({
        where: { idempotencyKey },
        include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
      });
      return res.status(200).json(post);
    }
    throw err;
  }

  // Log the AI decision for later precision/recall + human-agreement evaluation.
  await prisma.moderationLog.create({
    data: {
      postId: post.id,
      aiLabel: isToxic ? "toxic" : isDuplicate ? "duplicate" : "clean",
      aiConfidence: result.toxicity.score,
    },
  });

  // Only broadcast approved content live; flagged content stays in the
  // moderator queue until reviewed. We broadcast to everyone rather than
  // just followers for simplicity — the frontend feed query itself still
  // enforces the follow-only visibility rule on every fetch/refresh.
  if (moderationStatus === "APPROVED") {
    req.app.get("io").emit("feed:new", post);
  }

  res.status(201).json(post);
}));

// GET /posts?sort=trending|new&mediaType=image|video
// Feed is private-by-default: only posts from people you follow (plus your
// own posts) are returned, matching the follow-gated visibility model.
router.get("/", requireAuth, asyncHandler(async (req, res) => {
  const { sort = "trending", mediaType } = req.query;

  const following = await prisma.follow.findMany({
    where: { followerId: req.user.id },
    select: { followingId: true },
  });
  const visibleAuthorIds = [req.user.id, ...following.map((f) => f.followingId)];

  const where = { moderationStatus: "APPROVED", authorId: { in: visibleAuthorIds } };
  if (mediaType === "image" || mediaType === "video") {
    where.mediaType = mediaType;
  }

  const cacheKey = `feed:${req.user.id}:${sort}:${mediaType || "any"}`;
  const cached = await redis.get(cacheKey);
  if (cached) return res.json(JSON.parse(cached));

  const posts = await prisma.post.findMany({
    where,
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      votes: true,
      _count: { select: { comments: true } },
    },
    orderBy: sort === "new" ? { createdAt: "desc" } : undefined,
    take: 50,
  });

  let result = posts;
  if (sort === "trending") {
    result = posts
      .map((p) => {
        const upvotes = p.votes.filter((v) => v.value === 1).length;
        const downvotes = p.votes.filter((v) => v.value === -1).length;
        const score = computeScore({
          upvotes,
          downvotes,
          commentCount: p._count.comments,
          createdAt: p.createdAt,
          toxicityScore: p.toxicityScore || 0,
        });
        return { ...p, upvotes, downvotes, score };
      })
      .sort((a, b) => b.score - a.score);
  } else {
    result = posts.map((p) => ({
      ...p,
      upvotes: p.votes.filter((v) => v.value === 1).length,
      downvotes: p.votes.filter((v) => v.value === -1).length,
    }));
  }

  await redis.set(cacheKey, JSON.stringify(result), "EX", 15); // short TTL, real-time feed still pushes via sockets
  res.json(result);
}));

router.get("/:id", optionalAuth, asyncHandler(async (req, res) => {
  const post = await prisma.post.findUnique({
    where: { id: req.params.id },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      votes: true,
      comments: {
        where: { moderationStatus: { in: ["APPROVED", "PENDING"] } },
        include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } }, votes: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!post) return res.status(404).json({ error: "Post not found" });

  const isSelf = req.user?.id === post.authorId;
  const isModerator = req.user?.role === "MODERATOR" || req.user?.role === "ADMIN";
  let canView = isSelf || isModerator;
  if (!canView && req.user) {
    const follow = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: req.user.id, followingId: post.authorId } },
    });
    canView = !!follow;
  }
  if (!canView) {
    return res.status(403).json({ error: "This post is only visible to the author's followers." });
  }

  res.json(post);
}));

module.exports = router;
