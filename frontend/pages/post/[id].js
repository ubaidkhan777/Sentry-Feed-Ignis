import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Heart } from "lucide-react";
import { api, resolveImageUrl } from "../../lib/api";
import { getSocket } from "../../lib/socket";
import { useAuth } from "../../lib/auth";
import Signal from "../../components/Signal";
import Avatar from "../../components/Avatar";

export default function PostDetail() {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useAuth() || {};

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    if (!id) return;
    api
      .getPost(id)
      .then((p) => {
        setPost(p);
        setComments(p.comments || []);
        setLikeCount(p.votes?.filter((v) => v.value === 1).length ?? 0);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    if (!socket) return;
    socket.emit("post:join", id);
    const onComment = (comment) =>
      setComments((prev) => (prev.some((c) => c.id === comment.id) ? prev : [...prev, comment]));
    socket.on("comment:new", onComment);
    return () => {
      socket.emit("post:leave", id);
      socket.off("comment:new", onComment);
    };
  }, [id]);

  async function toggleLike() {
    if (!user) return;
    try {
      if (!liked) {
        await api.vote({ postId: id, value: 1 });
        setLiked(true);
        setLikeCount((c) => c + 1);
      } else {
        await api.removeVote({ postId: id });
        setLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      const comment = await api.createComment({ postId: id, body });
      if (comment.moderationStatus !== "APPROVED") {
        setError("Your comment was flagged by the moderation pipeline and is awaiting human review.");
      }
      // Approved comments arrive via the "comment:new" socket event (deduped
      // by id), so we don't add it here too — avoids double-posting.
      setBody("");
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!post) return <div className="empty-state">{error || "loading…"}</div>;

  const imageUrl = resolveImageUrl(post.imageUrl);

  return (
    <div className="container-wide">
      <div
        className="card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 0,
          padding: 0,
          marginTop: 24,
          overflow: "hidden",
        }}
      >
        <div style={{ flex: "1 1 400px", minWidth: 280, background: "#efefef" }}>
          {post.mediaType === "video" && imageUrl ? (
            <video src={imageUrl} controls style={{ width: "100%", display: "block" }} />
          ) : imageUrl ? (
            <img src={imageUrl} alt={post.title} style={{ width: "100%", display: "block" }} />
          ) : (
            <div className="post-image-placeholder" style={{ minHeight: 320 }}>
              {post.title}
            </div>
          )}
        </div>

        <div style={{ flex: "1 1 320px", minWidth: 280, display: "flex", flexDirection: "column" }}>
          <div className="post-header" style={{ borderBottom: "1px solid var(--border)" }}>
            <Link href={`/profile/${post.author?.username}`}>
              <Avatar user={post.author} size={32} />
            </Link>
            <div className="post-header-text">
              <Link href={`/profile/${post.author?.username}`} className="post-username">
                {post.author?.displayName || post.author?.username}
              </Link>
              <div className="post-subtext">
                <Signal status={post.moderationStatus} score={post.toxicityScore} />
              </div>
            </div>
          </div>

          <div style={{ padding: "12px 14px", flex: 1, overflowY: "auto", maxHeight: 380 }}>
            <p className="post-caption">
              <span className="post-username">{post.author?.username}</span>
              {post.title}
            </p>
            <p className="post-caption" style={{ color: "var(--text-dim)" }}>{post.body}</p>
            {post.tags?.length > 0 && (
              <p className="post-caption">
                {post.tags.map((t) => (
                  <span key={t} className="tag" style={{ marginRight: 8 }}>#{t}</span>
                ))}
              </p>
            )}
            <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "10px 0" }} />
            {comments.length === 0 && (
              <div style={{ color: "var(--text-faint)", fontSize: 13 }}>No comments yet.</div>
            )}
            {comments.map((c) => (
              <p key={c.id} className="post-caption" style={{ marginBottom: 10 }}>
                <span className="post-username">{c.author?.username}</span>
                {c.body}
                {c.moderationStatus !== "APPROVED" && (
                  <span style={{ marginLeft: 8 }}>
                    <Signal status={c.moderationStatus} score={c.toxicityScore} />
                  </span>
                )}
              </p>
            ))}
          </div>

          <div className="post-actions" style={{ borderTop: "1px solid var(--border)" }}>
            <button className={`icon-btn ${liked ? "liked" : ""}`} onClick={toggleLike}>
              <Heart size={24} strokeWidth={2} fill={liked ? "currentColor" : "none"} />
            </button>
          </div>
          <div style={{ padding: "0 14px 10px" }}>
            <div className="post-likes">{likeCount} likes</div>
          </div>

          {user ? (
            <form
              onSubmit={submitComment}
              style={{ borderTop: "1px solid var(--border)", padding: "10px 14px", display: "flex", gap: 8 }}
            >
              <input
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Add a comment…"
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  fontSize: 13.5,
                  background: "transparent",
                }}
              />
              <button className="btn-text" disabled={submitting}>
                Post
              </button>
            </form>
          ) : (
            <div style={{ padding: "10px 14px", fontSize: 13, color: "var(--text-faint)" }}>
              log in to comment.
            </div>
          )}
          {error && <div className="error-text" style={{ padding: "0 14px 10px" }}>{error}</div>}
        </div>
      </div>
    </div>
  );
}
