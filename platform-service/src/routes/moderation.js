const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// All routes here require a moderator or admin.
router.use(requireAuth, requireRole("MODERATOR", "ADMIN"));

// GET /moderation/queue - everything currently flagged/pending human review
router.get("/queue", asyncHandler(async (_req, res) => {
  const posts = await prisma.post.findMany({
    where: { moderationStatus: { in: ["FLAGGED", "PENDING"] } },
    include: {
      author: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const comments = await prisma.comment.findMany({
    where: { moderationStatus: { in: ["FLAGGED", "PENDING"] } },
    include: {
      author: { select: { id: true, username: true } },
      post: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json({ posts, comments });
}));

const decisionSchema = z.object({
  decision: z.enum(["APPROVE", "REMOVE"]),
});

// POST /moderation/posts/:id/decision
router.post("/posts/:id/decision", asyncHandler(async (req, res) => {
  const parsed = decisionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const newStatus = parsed.data.decision === "APPROVE" ? "APPROVED" : "REMOVED";
  const post = await prisma.post.update({
    where: { id: req.params.id },
    data: { moderationStatus: newStatus },
  });

  // Record the human decision against the most recent AI log entry for
  // this post so we can compute human-AI agreement rate (proposal 6.3).
  const log = await prisma.moderationLog.findFirst({
    where: { postId: post.id },
    orderBy: { createdAt: "desc" },
  });
  if (log) {
    const humanLabel = newStatus === "APPROVED" ? "clean" : "toxic";
    await prisma.moderationLog.update({
      where: { id: log.id },
      data: {
        humanLabel,
        humanReviewerId: req.user.id,
        agreed: humanLabel === log.aiLabel,
        reviewedAt: new Date(),
      },
    });
  }

  if (newStatus === "APPROVED") {
    req.app.get("io").emit("feed:new", post);
  }

  res.json(post);
}));

// POST /moderation/comments/:id/decision
router.post("/comments/:id/decision", asyncHandler(async (req, res) => {
  const parsed = decisionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const newStatus = parsed.data.decision === "APPROVE" ? "APPROVED" : "REMOVED";
  const comment = await prisma.comment.update({
    where: { id: req.params.id },
    data: { moderationStatus: newStatus },
  });

  res.json(comment);
}));

// GET /moderation/metrics - precision, recall, F1, and human-agreement rate,
// computed directly from ModerationLog entries that have been reviewed.
router.get("/metrics", asyncHandler(async (_req, res) => {
  const logs = await prisma.moderationLog.findMany({ where: { humanLabel: { not: null } } });

  let tp = 0, fp = 0, fn = 0, tn = 0, agreed = 0;
  for (const log of logs) {
    const aiPositive = log.aiLabel === "toxic" || log.aiLabel === "duplicate";
    const humanPositive = log.humanLabel === "toxic" || log.humanLabel === "duplicate";
    if (aiPositive && humanPositive) tp++;
    else if (aiPositive && !humanPositive) fp++;
    else if (!aiPositive && humanPositive) fn++;
    else tn++;
    if (log.agreed) agreed++;
  }

  const precision = tp + fp === 0 ? null : tp / (tp + fp);
  const recall = tp + fn === 0 ? null : tp / (tp + fn);
  const f1 = precision !== null && recall !== null && precision + recall > 0
    ? (2 * precision * recall) / (precision + recall)
    : null;
  const agreementRate = logs.length === 0 ? null : agreed / logs.length;

  res.json({
    sampleSize: logs.length,
    confusionMatrix: { truePositive: tp, falsePositive: fp, falseNegative: fn, trueNegative: tn },
    precision,
    recall,
    f1,
    humanAgreementRate: agreementRate,
  });
}));

module.exports = router;
