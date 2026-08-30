const prisma = require("./prisma");

/**
 * Creates a notification for `userId` (the recipient) triggered by
 * `actorId`, and pushes it live if they're connected. Never notifies
 * someone about their own action (e.g. liking your own post).
 */
async function notify(io, { userId, actorId, type, postId = null }) {
  if (userId === actorId) return null;

  const notification = await prisma.notification.create({
    data: { userId, actorId, type, postId },
    include: {
      actor: { select: { id: true, username: true, avatarUrl: true } },
      post: { select: { id: true, title: true, imageUrl: true } },
    },
  });

  io?.to(`user:${userId}`).emit("notification:new", notification);
  return notification;
}

module.exports = notify;
