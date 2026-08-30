import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api, resolveImageUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";

function initials(name = "?") {
  return name.slice(0, 2).toUpperCase();
}

export default function HivePage() {
  const router = useRouter();
  const { slug } = router.query;
  const { user } = useAuth() || {};

  const [hive, setHive] = useState(null);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;
    api.getHive(slug).then(setHive).catch((e) => setError(e.message));
    api.listPosts({ hive: slug }).then(setPosts).catch(console.error);
  }, [slug]);

  async function join() {
    try {
      await api.joinHive(slug);
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <div className="empty-state">{error}</div>;
  if (!hive) return <div className="empty-state">loading…</div>;

  return (
    <div className="container-wide">
      <div style={{ display: "flex", gap: 24, alignItems: "center", padding: "32px 0" }}>
        <div className="avatar" style={{ width: 80, height: 80, fontSize: 26 }}>
          {initials(hive.name)}
        </div>
        <div>
          <h1 style={{ margin: "0 0 8px", fontWeight: 400, fontSize: 22 }}>h/{hive.slug}</h1>
          <div style={{ display: "flex", gap: 20, fontSize: 14, marginBottom: 8 }}>
            <span><strong>{hive._count?.posts ?? 0}</strong> posts</span>
            <span><strong>{hive._count?.memberships ?? 0}</strong> members</span>
          </div>
          <p style={{ color: "var(--text-dim)", fontSize: 13.5, margin: "0 0 10px" }}>
            {hive.description}
          </p>
          {user && (
            <button className="btn-ghost" onClick={join}>
              Join
            </button>
          )}
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", paddingTop: 4 }} />

      {posts.length === 0 && <div className="empty-state">no approved posts in this hive yet.</div>}
      <div className="photo-grid">
        {posts.map((p) => {
          const img = resolveImageUrl(p.imageUrl);
          return (
            <Link key={p.id} href={`/post/${p.id}`} className="photo-grid-cell">
              {img ? <img src={img} alt={p.title} /> : <div className="no-image">{p.title}</div>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
