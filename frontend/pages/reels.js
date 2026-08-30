import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Heart, MessageCircle, Volume2, VolumeX } from "lucide-react";
import { api, resolveImageUrl } from "../lib/api";
import { useAuth } from "../lib/auth";

function initials(name = "?") {
  return name.slice(0, 2).toUpperCase();
}

function ReelItem({ post }) {
  const { user } = useAuth() || {};
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.upvotes ?? 0);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  async function toggleLike() {
    if (!user) return;
    try {
      if (!liked) {
        await api.vote({ postId: post.id, value: 1 });
        setLiked(true);
        setLikeCount((c) => c + 1);
      } else {
        await api.removeVote({ postId: post.id });
        setLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      }
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div
      style={{
        scrollSnapAlign: "start",
        height: "calc(100vh - 60px - 58px)",
        position: "relative",
        background: "#000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <video
        ref={videoRef}
        src={resolveImageUrl(post.imageUrl)}
        loop
        muted={muted}
        playsInline
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
        onClick={() => setMuted((m) => !m)}
      />
      <div
        style={{
          position: "absolute",
          bottom: 20,
          left: 16,
          right: 70,
          color: "#fff",
          textShadow: "0 1px 4px rgba(0,0,0,0.7)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
            {initials(post.author?.username)}
          </div>
          <strong>{post.author?.username}</strong>
        </div>
        <p style={{ fontSize: 13.5, margin: 0 }}>{post.title}</p>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 20,
          right: 14,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          color: "#fff",
        }}
      >
        <button
          onClick={toggleLike}
          style={{
            background: "none",
            border: "none",
            display: "flex",
            color: liked ? "var(--like)" : "#fff",
          }}
        >
          <Heart size={30} strokeWidth={2} fill={liked ? "currentColor" : "none"} />
        </button>
        <span style={{ fontSize: 12, marginTop: -12 }}>{likeCount}</span>
        <Link href={`/post/${post.id}`} style={{ color: "#fff", display: "flex" }}>
          <MessageCircle size={27} strokeWidth={2} />
        </Link>
        <span style={{ display: "flex", color: "#fff" }}>
          {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
        </span>
      </div>
    </div>
  );
}

export default function Reels() {
  const router = useRouter();
  const { user, ready } = useAuth() || {};
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  useEffect(() => {
    if (!user) return;
    api
      .listPosts({ sort: "new", mediaType: "video" })
      .then(setPosts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;
  if (loading) return <div className="empty-state">loading reels…</div>;
  if (posts.length === 0) {
    return (
      <div className="empty-state">
        no video posts yet. <Link href="/create-post" className="btn-text">upload one</Link>.
      </div>
    );
  }

  return (
    <div style={{ height: "calc(100vh - 60px - 58px)", overflowY: "scroll", scrollSnapType: "y mandatory" }}>
      {posts.map((p) => (
        <ReelItem key={p.id} post={p} />
      ))}
    </div>
  );
}
