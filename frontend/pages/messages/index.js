import { useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "../../lib/auth";
import { useMessages } from "../../lib/messages";
import Avatar from "../../components/Avatar";

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function Messages() {
  const router = useRouter();
  const { user, ready } = useAuth() || {};
  const { conversations, refresh } = useMessages() || {};

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  useEffect(() => {
    refresh?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return null;

  return (
    <div className="container" style={{ paddingTop: 0 }}>
      <h1 className="page-title">Messages</h1>
      {(!conversations || conversations.length === 0) && (
        <div className="empty-state">
          No conversations yet. Visit someone's <Link href="/people" className="btn-text">profile</Link> to
          start one.
        </div>
      )}
      {conversations?.map((c) => (
        <Link
          key={c.user.id}
          href={`/messages/${c.user.username}`}
          className="card"
          style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8, padding: "12px 16px" }}
        >
          <Avatar user={c.user} size={44} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{c.user.displayName || c.user.username}</div>
            <div
              style={{
                fontSize: 13,
                color: "var(--text-dim)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                fontWeight: c.unreadCount > 0 ? 600 : 400,
              }}
            >
              {c.lastMessage.senderId === c.user.id ? "" : "You: "}
              {c.lastMessage.body}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{timeAgo(c.lastMessage.createdAt)}</span>
            {c.unreadCount > 0 && <span className="notif-badge" style={{ position: "static" }}>{c.unreadCount}</span>}
          </div>
        </Link>
      ))}
    </div>
  );
}
