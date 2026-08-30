import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../lib/api";
import { getSocket } from "../lib/socket";
import { useAuth } from "../lib/auth";
import PostCard from "../components/PostCard";
import PostCardSkeleton from "../components/PostCardSkeleton";

export default function Home() {
  const { user, ready } = useAuth() || {};
  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState("trending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .listPosts({ sort })
      .then(setPosts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [sort, user]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onNew = (post) => setPosts((prev) => [post, ...prev]);
    socket.on("feed:new", onNew);
    return () => socket.off("feed:new", onNew);
  }, []);

  if (ready && !user) return <Landing />;
  if (!user) return null;

  const storyAuthors = [];
  const seen = new Set();
  for (const p of posts) {
    const u = p.author?.username;
    if (u && !seen.has(u)) {
      seen.add(u);
      storyAuthors.push(p.author);
    }
    if (storyAuthors.length >= 8) break;
  }

  return (
    <div className="container" style={{ paddingTop: 0 }}>
      {storyAuthors.length > 0 && (
        <div className="stories-row">
          <div className="story">
            <div className="story-ring">
              <div className="story-ring-inner">+</div>
            </div>
            <div className="story-label">Your fire</div>
          </div>
          {storyAuthors.map((a) => (
            <Link href={`/profile/${a.username}`} className="story" key={a.username}>
              <div className="story-ring">
                <div className="story-ring-inner">{a.username.slice(0, 2).toUpperCase()}</div>
              </div>
              <div className="story-label">{a.username}</div>
            </Link>
          ))}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, margin: "16px 0 12px" }}>
        <button
          className={sort === "trending" ? "btn" : "btn-ghost"}
          onClick={() => setSort("trending")}
        >
          Trending
        </button>
        <button className={sort === "new" ? "btn" : "btn-ghost"} onClick={() => setSort("new")}>
          New
        </button>
      </div>

      {error && <div className="error-text">{error}</div>}
      {loading && (
        <>
          <PostCardSkeleton />
          <PostCardSkeleton />
        </>
      )}
      {!loading && posts.length === 0 && (
        <div className="empty-state">
          Your feed only shows posts from people you follow. <Link href="/people" className="btn-text">Find people to follow</Link>,
          or <Link href="/create-post" className="btn-text">share your first post</Link>.
        </div>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}

function Landing() {
  return (
    <div className="landing">
      <div className="landing-hero">
        <div className="landing-badge">
          <span className="brand-dot" /> AI-moderated · follow-based feed
        </div>
        <h1 className="landing-title">
          Share moments.
          <br />
          Moderated by AI, <span style={{ color: "var(--accent)" }}>seen by people you trust.</span>
        </h1>
        <p className="landing-sub">
          Ignis is a photo &amp; video feed where every post runs through an AI moderation pipeline
          before it's published, and your posts are only ever visible to people who follow you.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/register" className="btn" style={{ padding: "12px 22px", fontSize: 15 }}>
            Create an account
          </Link>
          <Link href="/login" className="btn-ghost" style={{ padding: "12px 22px", fontSize: 15 }}>
            Log in
          </Link>
        </div>
      </div>

      <div className="landing-features">
        <div className="landing-feature">
          <div className="landing-feature-icon">🛡️</div>
          <h3>AI moderation</h3>
          <p>Every post and comment is scored for toxicity and duplicates before it ever reaches your feed.</p>
        </div>
        <div className="landing-feature">
          <div className="landing-feature-icon">🔒</div>
          <h3>Follow-gated privacy</h3>
          <p>No public firehose — posts are only visible to your followers, enforced on the backend.</p>
        </div>
        <div className="landing-feature">
          <div className="landing-feature-icon">▶</div>
          <h3>Photos &amp; Reels</h3>
          <p>Share photos or short videos, with a dedicated vertical feed for Reels.</p>
        </div>
      </div>
    </div>
  );
}
