import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Settings } from "lucide-react";
import { api, resolveImageUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import Avatar from "../../components/Avatar";

export default function Profile() {
  const router = useRouter();
  const { username } = router.query;
  const { user: currentUser } = useAuth() || {};

  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!username) return;
    load();
  }, [username]);

  function load() {
    api.getProfile(username).then(setProfile).catch((e) => setError(e.message));
  }

  async function toggleFollow() {
    setBusy(true);
    try {
      if (profile.isFollowing) await api.unfollowUser(username);
      else await api.followUser(username);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <div className="empty-state">{error}</div>;
  if (!profile) return <div className="empty-state">loading…</div>;

  return (
    <div className="container-wide">
      <div className="profile-banner">
        <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
        <Avatar user={profile} size={80} style={{ fontSize: 26 }} />
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <h1 style={{ margin: 0, fontWeight: 700, fontSize: 22 }}>
              {profile.displayName || profile.username}
            </h1>
            {profile.isSelf ? (
              <>
                <Link href="/profile/edit" className="btn-ghost">
                  Edit profile
                </Link>
                <Link href="/settings" className="icon-pill icon-pill-ghost" title="Settings" aria-label="Settings">
                  <Settings size={19} strokeWidth={2.1} />
                </Link>
              </>
            ) : (
              currentUser && (
                <>
                  <button className={profile.isFollowing ? "btn-ghost" : "btn"} onClick={toggleFollow} disabled={busy}>
                    {profile.isFollowing ? "Following" : "Follow"}
                  </button>
                  <Link href={`/messages/${profile.username}`} className="btn-ghost">
                    Message
                  </Link>
                </>
              )
            )}
          </div>
          {profile.displayName && (
            <div style={{ color: "var(--text-faint)", fontSize: 13, marginBottom: 6 }}>@{profile.username}</div>
          )}
          {profile.bio && (
            <p style={{ fontSize: 13.5, color: "var(--text-dim)", margin: "0 0 10px", maxWidth: 420 }}>
              {profile.bio}
            </p>
          )}
          <div style={{ display: "flex", gap: 20, fontSize: 14 }}>
            <span><strong>{profile._count?.posts ?? 0}</strong> posts</span>
            <Link href={`/profile/${profile.username}/followers`} style={{ color: "inherit" }}>
              <strong>{profile._count?.followers ?? 0}</strong> followers
            </Link>
            <Link href={`/profile/${profile.username}/following`} style={{ color: "inherit" }}>
              <strong>{profile._count?.following ?? 0}</strong> following
            </Link>
          </div>
        </div>
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", paddingTop: 4 }} />

      {!profile.canViewPosts ? (
        <div className="empty-state">
          This account's posts are only visible to followers. Follow {profile.username} to see their posts.
        </div>
      ) : profile.posts.length === 0 ? (
        <div className="empty-state">No posts yet.</div>
      ) : (
        <div className="photo-grid">
          {profile.posts.map((p) => {
            const img = resolveImageUrl(p.imageUrl);
            return (
              <Link key={p.id} href={`/post/${p.id}`} className="photo-grid-cell">
                {p.mediaType === "video" && img ? (
                  <video src={img} muted />
                ) : img ? (
                  <img src={img} alt={p.title} />
                ) : (
                  <div className="no-image">{p.title}</div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
