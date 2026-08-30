const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const createHiveSchema = z.object({
  slug: z.string().min(3).max(32).regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, hyphens only"),
  name: z.string().min(3).max(64),
  description: z.string().max(500).optional(),
});

router.get("/", async (_req, res) => {
  const hives = await prisma.hive.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { posts: true, memberships: true } } },
  });
  res.json(hives);
});

router.get("/:slug", asyncHandler(async (req, res) => {
  const hive = await prisma.hive.findUnique({
    where: { slug: req.params.slug },
    include: { _count: { select: { posts: true, memberships: true } } },
  });
  if (!hive) return res.status(404).json({ error: "Hive not found" });
  res.json(hive);
}));

router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = createHiveSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const existing = await prisma.hive.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return res.status(409).json({ error: "A hive with this slug already exists" });

  const hive = await prisma.hive.create({
    data: { ...parsed.data, ownerId: req.user.id },
  });
  // owner auto-joins their own hive
  await prisma.hiveMembership.create({ data: { userId: req.user.id, hiveId: hive.id } });

  res.status(201).json(hive);
}));

router.post("/:slug/join", requireAuth, asyncHandler(async (req, res) => {
  const hive = await prisma.hive.findUnique({ where: { slug: req.params.slug } });
  if (!hive) return res.status(404).json({ error: "Hive not found" });

  const membership = await prisma.hiveMembership.upsert({
    where: { userId_hiveId: { userId: req.user.id, hiveId: hive.id } },
    update: {},
    create: { userId: req.user.id, hiveId: hive.id },
  });
  res.status(200).json(membership);
}));

module.exports = router;
