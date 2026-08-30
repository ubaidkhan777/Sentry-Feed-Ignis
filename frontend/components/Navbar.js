import Link from "next/link";
import { Bell, MessageCircle } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useMessages } from "../lib/messages";
import { useNotifications } from "../lib/notifications";

export default function Navbar() {
  const { user, ready } = useAuth() || {};
  const { unreadCount: unreadMessages } = useMessages() || {};
  const { unreadCount: unreadNotifs } = useNotifications() || {};

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="brand">
          <span className="brand-dot" />
          Ignis
        </Link>

        {ready && user && (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Link href="/notifications" className="icon-pill" title="Notifications" aria-label="Notifications">
              <Bell size={21} strokeWidth={2.2} />
              {unreadNotifs > 0 && (
                <span className="notif-badge">{unreadNotifs > 9 ? "9+" : unreadNotifs}</span>
              )}
            </Link>
            <Link href="/messages" className="icon-pill" title="Messages" aria-label="Messages">
              <MessageCircle size={21} strokeWidth={2.2} />
              {unreadMessages > 0 && (
                <span className="notif-badge">{unreadMessages > 9 ? "9+" : unreadMessages}</span>
              )}
            </Link>
          </div>
        )}

        {ready && !user && (
          <nav className="nav-links">
            <Link href="/login">Log in</Link>
            <Link href="/register" className="btn">Sign up</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
