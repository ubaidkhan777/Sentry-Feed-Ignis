import Link from "next/link";
import { useRouter } from "next/router";
import { Home, PlayCircle, PlusCircle, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "../lib/auth";
import Avatar from "./Avatar";

function Item({ href, icon, label, active }) {
  return (
    <Link href={href} className={`bottom-nav-item ${active ? "active" : ""}`} title={label} aria-label={label}>
      <span className="bottom-nav-icon">{icon}</span>
    </Link>
  );
}

export default function BottomNav() {
  const { user, ready } = useAuth() || {};
  const router = useRouter();

  if (!ready || !user) return null;

  const path = router.pathname;
  const iconProps = { size: 23, strokeWidth: 2.1 };

  return (
    <nav className="bottom-nav">
      <Item href="/" icon={<Home {...iconProps} />} label="Home" active={path === "/"} />
      <Item href="/reels" icon={<PlayCircle {...iconProps} />} label="Reels" active={path === "/reels"} />
      <Item href="/create-post" icon={<PlusCircle {...iconProps} />} label="New post" active={path === "/create-post"} />
      <Item href="/people" icon={<Search {...iconProps} />} label="Find people" active={path === "/people"} />
      {(user.role === "MODERATOR" || user.role === "ADMIN") && (
        <Item href="/moderator" icon={<ShieldCheck {...iconProps} />} label="Moderation" active={path === "/moderator"} />
      )}
      <Link
        href={`/profile/${user.username}`}
        className={`bottom-nav-item ${path.startsWith("/profile") ? "active" : ""}`}
        title="Profile"
      >
        <Avatar user={user} size={26} />
      </Link>
    </nav>
  );
}
