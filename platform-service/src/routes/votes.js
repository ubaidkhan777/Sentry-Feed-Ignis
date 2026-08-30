const express = require("express");
const asyncHandler = require("../lib/asyncHandler");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const notify = require("../lib/notify");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const voteSchema = z.object({
  postId: z.string().uuid().optional(),
  commentId: z.string().uuid().optional(),
  value: z.union([z.literal(1), z.literal(-1)]),
}).refine((d) => (!!d.postId) !== (!!d.commentId), {
  message: "Provide exactly one of postId or commentId",
});

router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = voteSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { postId, commentId, value } = parsed.data;

  const where = postId
    ? { userId_postId: { userId: req.user.id, postId } }
    : { userId_commentId: { userId: req.user.id, commentId } };

  const vote = await prisma.vote.upsert({
    where,
    update: { value },
    create: { userId: req.user.id, postId, commentId, value },
  });

  if (postId && value === 1) {
    const post = await prisma.post.findUnique({ where: { id: postId }, select: { authorId: true } });
    if (post) {
      await notify(req.app.get("io"), {
        userId: post.authorId,
        actorId: req.user.id,
        type: "like",
        postId,
      });
    }
  }

  res.status(200).json(vote);
}));

router.delete("/", requireAuth, asyncHandler(async (req, res) => {
  const { postId, commentId } = req.body;
  const where = postId
    ? { userId_postId: { userId: req.user.id, postId } }
    : { userId_commentId: { userId: req.user.id, commentId } };

  await prisma.vote.delete({ where }).catch(() => {});
  res.status(204).send();
}));

module.exports = router;
