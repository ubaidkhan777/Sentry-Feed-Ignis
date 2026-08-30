import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../lib/auth";
import NotificationBell from "./NotificationBell";
import { HomeIcon, ReelsIcon, CreateIcon } from "./Icons";

export default function BottomNav() {
  const { user, ready } = useAuth() || {};
  const router = useRouter();

  if (!ready || !user) return null;

  const isActive = (path) => router.pathname === path;
  const isProfile = router.pathname.startsWith("/profile");

  return (
    <>
      <div className="bottom-nav-spacer" />
      <nav className="bottom-nav">
        <Link href="/" className={`bottom-nav-icon ${isActive("/") ? "active" : ""}`} aria-label="Home">
          <HomeIcon />
        </Link>
        <Link href="/reels" className={`bottom-nav-icon ${isActive("/reels") ? "active" : ""}`} aria-label="Reels">
          <ReelsIcon />
        </Link>
        <Link href="/create-post" className="bottom-nav-create" aria-label="New post">
          <CreateIcon />
        </Link>
        <NotificationBell className={`bottom-nav-icon ${isActive("/notifications") ? "active" : ""}`} />
        <Link
          href={`/profile/${user.username}`}
          className={`bottom-nav-avatar ${isProfile ? "active" : ""}`}
          aria-label="Profile"
        >
          {user.username?.slice(0, 2).toUpperCase()}
        </Link>
      </nav>
    </>
  );
}
