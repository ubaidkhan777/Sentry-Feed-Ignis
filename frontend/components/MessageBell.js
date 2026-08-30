import Link from "next/link";
import { useMessages } from "../lib/messages";

export default function MessageBell() {
  const { unreadCount } = useMessages() || {};

  return (
    <Link href="/messages" className="nav-icon" title="Messages" style={{ position: "relative" }}>
      💬
      {unreadCount > 0 && (
        <span className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
      )}
    </Link>
  );
}
