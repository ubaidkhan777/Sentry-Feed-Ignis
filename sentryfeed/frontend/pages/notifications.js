import { useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "../lib/auth";
import { useNotifications } from "../lib/notifications";
import { resolveImageUrl } from "../lib/api";

function initials(name = "?") {
  return name.slice(0, 2).toUpperCase();
}

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function describe(n) {
  if (n.type === "follow") return "started following you";
  if (n.type === "like") return "liked your post";
  if (n.type === "comment") return "commented on your post";
  return "did something";
}

export default function Notifications() {
  const router = useRouter();
  const { user, ready } = useAuth() || {};
  const { notifications, markRead } = useNotifications() || {};

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  useEffect(() => {
    markRead?.();
  }, []);

  if (!user) return null;

  return (
    <div className="container" style={{ paddingTop: 0 }}>
      <h1 className="page-title">Notifications</h1>
      {(!notifications || notifications.length === 0) && (
        <div className="empty-state">Nothing yet — likes, comments, and new followers will show up here.</div>
      )}
      {notifications?.map((n) => (
        <Link
          key={n.id}
          href={n.type === "follow" ? `/profile/${n.actor.username}` : `/post/${n.postId}`}
          className="card"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 8,
            padding: "12px 16px",
            opacity: n.read ? 0.75 : 1,
          }}
        >
          <div className="avatar" style={{ width: 36, height: 36, fontSize: 13, flexShrink: 0 }}>
            {initials(n.actor.username)}
          </div>
          <div style={{ flex: 1, fontSize: 13.5 }}>
            <strong>{n.actor.username}</strong> {describe(n)}
            <div style={{ color: "var(--text-faint)", fontSize: 11.5, marginTop: 2 }}>{timeAgo(n.createdAt)} ago</div>
          </div>
          {n.post?.imageUrl && (
            <img
              src={resolveImageUrl(n.post.imageUrl)}
              alt=""
              style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 4, flexShrink: 0 }}
            />
          )}
          {!n.read && <span className="signal-dot" style={{ background: "var(--accent)", flexShrink: 0 }} />}
        </Link>
      ))}
    </div>
  );
}
