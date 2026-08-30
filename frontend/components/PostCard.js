import Link from "next/link";
import { useState, useRef } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { api, resolveImageUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import Signal from "./Signal";
import Avatar from "./Avatar";

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function PostCard({ post }) {
  const { user } = useAuth() || {};
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.upvotes ?? 0);
  const [burst, setBurst] = useState(false);
  const busyRef = useRef(false);

  async function toggleLike() {
    if (!user || busyRef.current) return;
    busyRef.current = true;
    try {
      if (!liked) {
        await api.vote({ postId: post.id, value: 1 });
        setLiked(true);
        setLikeCount((c) => c + 1);
      } else {
        await api.removeVote({ postId: post.id });
        setLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      console.error(err);
    } finally {
      busyRef.current = false;
    }
  }

  function onDoubleClick() {
    if (!liked) toggleLike();
    setBurst(true);
    setTimeout(() => setBurst(false), 750);
  }

  const imageUrl = resolveImageUrl(post.imageUrl);
  const isVideo = post.mediaType === "video";

  return (
    <article className="post-card">
      <div className="post-header">
        <Link href={`/profile/${post.author?.username}`}>
          <Avatar user={post.author} size={32} />
        </Link>
        <div className="post-header-text">
          <Link href={`/profile/${post.author?.username}`} className="post-username">
            {post.author?.displayName || post.author?.username}
          </Link>
          <div className="post-subtext">
            <Signal status={post.moderationStatus} score={post.toxicityScore} />
            {post.isDuplicate && <span className="signal flagged"><span className="signal-dot" />dup</span>}
          </div>
        </div>
      </div>

      <div className="post-image-wrap" onDoubleClick={onDoubleClick}>
        {isVideo && imageUrl ? (
          <video src={imageUrl} playsInline muted loop autoPlay onClick={(e) => e.preventDefault()} />
        ) : imageUrl ? (
          <img src={imageUrl} alt={post.title} draggable={false} />
        ) : (
          <div className="post-image-placeholder">{post.title}</div>
        )}
        <span className={`like-burst ${burst ? "animate" : ""}`}>❤️</span>
      </div>

      <div className="post-actions">
        <button className={`icon-btn ${liked ? "liked" : ""}`} onClick={toggleLike} aria-label="Like">
          <Heart size={24} strokeWidth={2} fill={liked ? "currentColor" : "none"} />
        </button>
        <Link href={`/post/${post.id}`} className="icon-btn" aria-label="Comment">
          <MessageCircle size={23} strokeWidth={2} />
        </Link>
      </div>

      <div className="post-body-section">
        <div className="post-likes">{likeCount} likes</div>
        <p className="post-caption">
          <span className="post-username">{post.author?.username}</span>
          {post.title}
        </p>
        {post.body && (
          <p className="post-caption" style={{ color: "var(--text-dim)" }}>
            {post.body.length > 160 ? post.body.slice(0, 160) + "…" : post.body}
          </p>
        )}
        {post.tags?.length > 0 && (
          <p className="post-caption">
            {post.tags.map((t) => (
              <span key={t} className="tag" style={{ marginRight: 8 }}>#{t}</span>
            ))}
          </p>
        )}
        <Link href={`/post/${post.id}`} className="post-comments-link">
          View all {post._count?.comments ?? 0} comments
        </Link>
        <div className="post-timestamp">{timeAgo(post.createdAt)} ago</div>
      </div>
    </article>
  );
}
