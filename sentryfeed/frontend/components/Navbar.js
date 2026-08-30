import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../lib/auth";
import { useTheme } from "../lib/theme";
import { PeopleIcon, ShieldIcon, GearIcon, ThemeIcon } from "./Icons";

export default function Navbar() {
  const { user, ready, logout } = useAuth() || {};
  const { theme, toggleTheme } = useTheme() || {};
  const router = useRouter();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="brand">
          <span className="brand-dot" />
          Ignis
        </Link>
        <nav className="nav-links">
          <button className="nav-icon-btn" onClick={toggleTheme} title="Cycle theme" aria-label="Cycle theme">
            <ThemeIcon theme={theme} />
          </button>
          {ready && user && (
            <>
              <Link href="/people" className="nav-icon-btn" title="Find people"><PeopleIcon /></Link>
              {(user.role === "MODERATOR" || user.role === "ADMIN") && (
                <Link href="/moderator" className="nav-icon-btn" title="Moderation"><ShieldIcon /></Link>
              )}
              <Link href="/settings" className="nav-icon-btn" title="Settings"><GearIcon /></Link>
              <Link href={`/profile/${user.username}`} className="nav-username">
                {user.username}
              </Link>
              <button className="btn-ghost" onClick={() => { logout(); router.push("/"); }}>
                Log out
              </button>
            </>
          )}
          {ready && !user && (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/register" className="btn">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
