const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const asyncHandler = require("../lib/asyncHandler");
const notify = require("../lib/notify");
const { requireAuth, optionalAuth } = require("../middleware/auth");

const router = express.Router();

const PUBLIC_FIELDS = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  createdAt: true,
};

// GET /users - simple directory so people have a way to find others to
// follow (there's no search infra yet — this just lists everyone).
router.get("/", requireAuth, asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { id: { not: req.user.id } },
    select: PUBLIC_FIELDS,
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const following = await prisma.follow.findMany({
    where: { followerId: req.user.id },
    select: { followingId: true },
  });
  const followingIds = new Set(following.map((f) => f.followingId));

  res.json(users.map((u) => ({ ...u, isFollowing: followingIds.has(u.id) })));
}));

// PATCH /users/me - edit your own profile (display name, bio, avatar).
// Must come before the /:username routes so "me" isn't parsed as a username.
const updateProfileSchema = z.object({
  displayName: z.string().max(64).nullable().optional(),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().nullable().optional(),
});

router.patch("/me", requireAuth, asyncHandler(async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: parsed.data,
    select: { ...PUBLIC_FIELDS, email: true, role: true, emailVerified: true, bio: true },
  });
  res.json(user);
}));

// GET /users/:username - profile info + posts (posts only included if the
// requester follows this user, is the user themself, or is a moderator).
router.get("/:username", optionalAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { username: req.params.username },
    select: {
      ...PUBLIC_FIELDS,
      bio: true,
      role: true,
      _count: { select: { followers: true, following: true, posts: true } },
    },
  });
  if (!user) return res.status(404).json({ error: "User not found" });

  const isSelf = req.user?.id === user.id;
  const isModerator = req.user?.role === "MODERATOR" || req.user?.role === "ADMIN";
  let isFollowing = false;
  if (req.user && !isSelf) {
    const follow = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: req.user.id, followingId: user.id } },
    });
    isFollowing = !!follow;
  }

  const canViewPosts = isSelf || isFollowing || isModerator;

  const posts = canViewPosts
    ? await prisma.post.findMany({
        where: { authorId: user.id, moderationStatus: "APPROVED" },
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { comments: true, votes: true } } },
      })
    : [];

  res.json({ ...user, isSelf, isFollowing, canViewPosts, posts });
}));

// GET /users/:username/followers
router.get("/:username/followers", optionalAuth, asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!target) return res.status(404).json({ error: "User not found" });

  const rows = await prisma.follow.findMany({
    where: { followingId: target.id },
    include: { follower: { select: PUBLIC_FIELDS } },
    orderBy: { createdAt: "desc" },
  });
  res.json(rows.map((r) => r.follower));
}));

// GET /users/:username/following
router.get("/:username/following", optionalAuth, asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!target) return res.status(404).json({ error: "User not found" });

  const rows = await prisma.follow.findMany({
    where: { followerId: target.id },
    include: { following: { select: PUBLIC_FIELDS } },
    orderBy: { createdAt: "desc" },
  });
  res.json(rows.map((r) => r.following));
}));

// POST /users/:username/follow
router.post("/:username/follow", requireAuth, asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!target) return res.status(404).json({ error: "User not found" });
  if (target.id === req.user.id) return res.status(400).json({ error: "You can't follow yourself" });

  const follow = await prisma.follow.upsert({
    where: { followerId_followingId: { followerId: req.user.id, followingId: target.id } },
    update: {},
    create: { followerId: req.user.id, followingId: target.id },
  });

  await notify(req.app.get("io"), { userId: target.id, actorId: req.user.id, type: "follow" });

  res.status(201).json(follow);
}));

// DELETE /users/:username/follow
router.delete("/:username/follow", requireAuth, asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!target) return res.status(404).json({ error: "User not found" });

  await prisma.follow
    .delete({
      where: { followerId_followingId: { followerId: req.user.id, followingId: target.id } },
    })
    .catch(() => {});
  res.status(204).send();
}));

module.exports = router;
