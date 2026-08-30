import Link from "next/link";
import { useNotifications } from "../lib/notifications";

export default function NotificationBell() {
  const { unreadCount } = useNotifications() || {};

  return (
    <Link href="/notifications" className="nav-icon" title="Notifications" style={{ position: "relative" }}>
      🔔
      {unreadCount > 0 && (
        <span className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
      )}
    </Link>
  );
}
