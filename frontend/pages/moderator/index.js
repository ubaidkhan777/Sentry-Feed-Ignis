import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import Signal from "../../components/Signal";

export default function ModeratorDashboard() {
  const router = useRouter();
  const { user, ready } = useAuth() || {};
  const [queue, setQueue] = useState({ posts: [], comments: [] });
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState("");

  const isMod = user && (user.role === "MODERATOR" || user.role === "ADMIN");

  useEffect(() => {
    if (!ready) return;
    if (!user) return router.push("/login");
    if (!isMod) return router.push("/");
    refresh();
  }, [ready, user]);

  function refresh() {
    api.moderationQueue().then(setQueue).catch((e) => setError(e.message));
    api.moderationMetrics().then(setMetrics).catch((e) => setError(e.message));
  }

  async function decide(id, decision) {
    try {
      await api.decidePost(id, decision);
      setQueue((q) => ({ ...q, posts: q.posts.filter((p) => p.id !== id) }));
      api.moderationMetrics().then(setMetrics).catch(() => {});
    } catch (e) {
      setError(e.message);
    }
  }

  async function decideComment(id, decision) {
    try {
      await api.decideComment(id, decision);
      setQueue((q) => ({ ...q, comments: q.comments.filter((c) => c.id !== id) }));
    } catch (e) {
      setError(e.message);
    }
  }

  if (!isMod) return null;

  return (
    <div>
      <h1 className="page-title">Moderation dashboard</h1>
      {error && <div className="error-text">{error}</div>}

      {metrics && (
        <div className="metrics-row">
          <Metric label="Reviewed" value={metrics.sampleSize} />
          <Metric label="Precision" value={fmtPct(metrics.precision)} />
          <Metric label="Recall" value={fmtPct(metrics.recall)} />
          <Metric label="F1" value={fmtPct(metrics.f1)} />
          <Metric label="Human agreement" value={fmtPct(metrics.humanAgreementRate)} />
        </div>
      )}

      <h2 className="page-title">Posts awaiting review ({queue.posts.length})</h2>
      {queue.posts.length === 0 && <div className="empty-state">queue is empty.</div>}
      {queue.posts.map((p) => (
        <div key={p.id} className="card" style={{ marginBottom: 10 }}>
          <div className="post-meta">
            <span>{p.author?.username}</span>
            <Signal status={p.moderationStatus} score={p.toxicityScore} />
            {p.isDuplicate && <span className="signal flagged"><span className="signal-dot" />duplicate</span>}
          </div>
          <h3 style={{ margin: "6px 0" }}>{p.title}</h3>
          <p style={{ color: "var(--text-dim)", fontSize: 14 }}>{p.body}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={() => decide(p.id, "APPROVE")}>
              Approve
            </button>
            <button className="btn-danger" onClick={() => decide(p.id, "REMOVE")}>
              Remove
            </button>
          </div>
        </div>
      ))}

      <h2 className="page-title">Comments awaiting review ({queue.comments.length})</h2>
      {queue.comments.length === 0 && <div className="empty-state">queue is empty.</div>}
      {queue.comments.map((c) => (
        <div key={c.id} className="card" style={{ marginBottom: 10 }}>
          <div className="post-meta">
            <span>{c.author?.username}</span>
            <span>·</span>
            <span>on "{c.post?.title}"</span>
            <Signal status={c.moderationStatus} score={c.toxicityScore} />
          </div>
          <p style={{ fontSize: 14, margin: "6px 0" }}>{c.body}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={() => decideComment(c.id, "APPROVE")}>
              Approve
            </button>
            <button className="btn-danger" onClick={() => decideComment(c.id, "REMOVE")}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function fmtPct(v) {
  return v === null || v === undefined ? "—" : `${Math.round(v * 100)}%`;
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value ?? "—"}</div>
    </div>
  );
}
