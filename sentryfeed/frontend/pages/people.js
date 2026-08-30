import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../lib/api";

function initials(name = "?") {
  return name.slice(0, 2).toUpperCase();
}

export default function People() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    load();
  }, []);

  function load() {
    setLoading(true);
    api.listUsers().then(setUsers).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }

  async function toggleFollow(u) {
    setBusyId(u.id);
    try {
      if (u.isFollowing) await api.unfollowUser(u.username);
      else await api.followUser(u.username);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, isFollowing: !x.isFollowing } : x)));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  const filtered = users.filter((u) => u.username.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="container" style={{ paddingTop: 0 }}>
      <h1 className="page-title">Find people to follow</h1>
      <div className="field">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username…"
        />
      </div>
      {error && <div className="error-text">{error}</div>}
      {loading && <div className="empty-state">loading…</div>}
      {!loading && filtered.length === 0 && (
        <div className="empty-state">{query ? "No matching users." : "No other users yet."}</div>
      )}
      {filtered.map((u) => (
        <div
          key={u.id}
          className="card"
          style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10, padding: "12px 16px" }}
        >
          <Link href={`/profile/${u.username}`} className="avatar">
            {initials(u.username)}
          </Link>
          <Link href={`/profile/${u.username}`} style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>
            {u.username}
          </Link>
          <button
            className={u.isFollowing ? "btn-ghost" : "btn"}
            onClick={() => toggleFollow(u)}
            disabled={busyId === u.id}
          >
            {u.isFollowing ? "Following" : "Follow"}
          </button>
        </div>
      ))}
    </div>
  );
}
