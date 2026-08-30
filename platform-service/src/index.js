require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const notificationRoutes = require("./routes/notifications");
const storyRoutes = require("./routes/stories");
const messageRoutes = require("./routes/messages");
const postRoutes = require("./routes/posts");
const commentRoutes = require("./routes/comments");
const voteRoutes = require("./routes/votes");
const moderationRoutes = require("./routes/moderation");
const { router: uploadRoutes, UPLOAD_DIR } = require("./routes/uploads");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.set("io", io);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow <img> tags from the frontend origin to load /uploads
  })
);
app.use(cors());
app.use(express.json());
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use("/uploads", express.static(UPLOAD_DIR));

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/notifications", notificationRoutes);
app.use("/stories", storyRoutes);
app.use("/messages", messageRoutes);
app.use("/posts", postRoutes);
app.use("/comments", commentRoutes);
app.use("/votes", voteRoutes);
app.use("/moderation", moderationRoutes);
app.use("/uploads", uploadRoutes);

// Real-time updates: clients join a post's room to get live comments
// on that post (proposal 6.2, adapted for the follow-based feed model).
io.on("connection", (socket) => {
  // Client joins their own room right after login so we can push
  // notifications (follow/like/comment) to them in real time. This trusts
  // the client-provided id (no token check on the socket handshake) —
  // acceptable for this FYP's threat model since notifications are
  // low-sensitivity, but note this if you productionize it further.
  socket.on("user:join", (userId) => socket.join(`user:${userId}`));
  socket.on("post:join", (postId) => socket.join(`post:${postId}`));
  socket.on("post:leave", (postId) => socket.leave(`post:${postId}`));
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);

  // Foreign key violation (P2003) on authorId/userId etc. almost always
  // means the request's JWT refers to a user that no longer exists in the
  // database (e.g. the DB was reset but the browser kept an old token).
  if (err.code === "P2003") {
    return res.status(401).json({
      error: "Your session refers to an account that no longer exists. Please log out and log back in.",
    });
  }
  // Record not found for an update/delete.
  if (err.code === "P2025") {
    return res.status(404).json({ error: "The requested item no longer exists." });
  }
  // Unique constraint violation.
  if (err.code === "P2002") {
    return res.status(409).json({ error: "That value is already in use." });
  }
  // Multer upload errors (bad file type, file too large, etc.) — these
  // carry a safe, user-facing message already.
  if (err.name === "MulterError" || /image/i.test(err.message || "")) {
    return res.status(400).json({ error: err.message });
  }

  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Ignis platform-service listening on :${PORT}`);
});
