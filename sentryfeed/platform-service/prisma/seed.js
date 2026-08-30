const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@sentryfeed.dev" },
    update: {},
    create: {
      username: "admin",
      email: "admin@sentryfeed.dev",
      passwordHash,
      role: "ADMIN",
      emailVerified: true,
    },
  });

  const mod = await prisma.user.upsert({
    where: { email: "mod@sentryfeed.dev" },
    update: {},
    create: {
      username: "moderator",
      email: "mod@sentryfeed.dev",
      passwordHash,
      role: "MODERATOR",
      emailVerified: true,
    },
  });

  const alice = await prisma.user.upsert({
    where: { email: "alice@sentryfeed.dev" },
    update: {},
    create: {
      username: "alice",
      email: "alice@sentryfeed.dev",
      passwordHash,
      role: "USER",
      emailVerified: true,
    },
  });

  // admin follows alice, so the "welcome" demo post is visible in admin's
  // feed out of the box (posts are only visible to followers, per the
  // follow-gated visibility model).
  await prisma.follow.upsert({
    where: { followerId_followingId: { followerId: admin.id, followingId: alice.id } },
    update: {},
    create: { followerId: admin.id, followingId: alice.id },
  });

  await prisma.post.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      title: "Welcome to Ignis",
      body: "This is a seeded demo post. AI moderation runs automatically on every new post and comment.",
      authorId: alice.id,
      moderationStatus: "APPROVED",
      toxicityScore: 0.02,
      tags: ["welcome", "meta"],
    },
  });

  console.log("Seed complete:", { admin: admin.email, mod: mod.email, alice: alice.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
