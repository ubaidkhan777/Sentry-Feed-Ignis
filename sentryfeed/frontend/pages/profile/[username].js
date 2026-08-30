import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api, resolveImageUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";

function initials(name = "?") {
  return name.slice(0, 2).toUpperCase();
}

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
      <div style={{ display: "flex", gap: 24, alignItems: "center", padding: "32px 0" }}>
        <div className="avatar" style={{ width: 80, height: 80, fontSize: 26 }}>
          {initials(profile.username)}
        </div>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontWeight: 400, fontSize: 22 }}>{profile.username}</h1>
            {!profile.isSelf && currentUser && (
              <button className={profile.isFollowing ? "btn-ghost" : "btn"} onClick={toggleFollow} disabled={busy}>
                {profile.isFollowing ? "Following" : "Follow"}
              </button>
            )}
          </div>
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
