import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api } from "../../lib/api";
import { getSocket } from "../../lib/socket";
import { useAuth } from "../../lib/auth";
import { useMessages } from "../../lib/messages";
import Avatar from "../../components/Avatar";

export default function Thread() {
  const router = useRouter();
  const { username } = router.query;
  const { user } = useAuth() || {};
  const { refresh } = useMessages() || {};

  const [otherUser, setOtherUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!username) return;
    load();
  }, [username]);

  function load() {
    api.getThread(username).then((data) => {
      setOtherUser(data.user);
      setMessages(data.messages);
      refresh?.(); // clears unread badge for this conversation
    }).catch((e) => setError(e.message));
  }

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !otherUser || !user) return;
    const onMessage = (m) => {
      const belongsHere =
        (m.senderId === otherUser.id && m.recipientId === user.id) ||
        (m.senderId === user.id && m.recipientId === otherUser.id);
      if (!belongsHere) return;
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
    };
    socket.on("message:new", onMessage);
    return () => socket.off("message:new", onMessage);
  }, [otherUser, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function onSubmit(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError("");
    const text = body;
    setBody("");
    try {
      await api.sendMessage(username, text);
    } catch (e) {
      setError(e.message);
      setBody(text);
    } finally {
      setSending(false);
    }
  }

  if (!user) return null;
  if (error && !otherUser) return <div className="empty-state">{error}</div>;
  if (!otherUser) return <div className="empty-state">loading…</div>;

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "0 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 0" }}>
        <Link href={`/profile/${otherUser.username}`}>
          <Avatar user={otherUser} size={36} />
        </Link>
        <Link href={`/profile/${otherUser.username}`} style={{ fontWeight: 700, fontSize: 15 }}>
          {otherUser.displayName || otherUser.username}
        </Link>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          minHeight: 300,
          maxHeight: "60vh",
          overflowY: "auto",
          padding: "8px 4px",
        }}
      >
        {messages.length === 0 && (
          <div className="empty-state">Say hi to {otherUser.displayName || otherUser.username} 👋</div>
        )}
        {messages.map((m) => {
          const mine = m.senderId === user.id;
          return (
            <div key={m.id} style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start" }}>
              <div className={mine ? "bubble bubble-mine" : "bubble bubble-theirs"}>{m.body}</div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <div className="error-text">{error}</div>}
      <form onSubmit={onSubmit} style={{ display: "flex", gap: 8, padding: "10px 0" }}>
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message…"
          style={{
            flex: 1,
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: 999,
            padding: "10px 16px",
            fontSize: 14,
          }}
        />
        <button className="btn" disabled={sending || !body.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
