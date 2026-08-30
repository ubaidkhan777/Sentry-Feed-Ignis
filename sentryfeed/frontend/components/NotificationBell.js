import Link from "next/link";
import { useNotifications } from "../lib/notifications";
import { BellIcon } from "./Icons";

export default function NotificationBell({ className = "nav-icon-btn" }) {
  const { unreadCount } = useNotifications() || {};

  return (
    <Link href="/notifications" className={className} title="Notifications" style={{ position: "relative" }}>
      <BellIcon />
      {unreadCount > 0 && (
        <span className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
      )}
    </Link>
  );
}
