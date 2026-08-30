import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { api } from "../../../lib/api";
import Avatar from "../../../components/Avatar";

export default function Following() {
  const router = useRouter();
  const { username } = router.query;
  const [list, setList] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!username) return;
    api.listFollowing(username).then(setList).catch((e) => setError(e.message));
  }, [username]);

  return (
    <div className="container" style={{ paddingTop: 0 }}>
      <h1 className="page-title">{username} follows</h1>
      {error && <div className="error-text">{error}</div>}
      {!list && !error && <div className="empty-state">loading…</div>}
      {list && list.length === 0 && <div className="empty-state">Not following anyone yet.</div>}
      {list?.map((u) => (
        <Link
          key={u.id}
          href={`/profile/${u.username}`}
          className="card"
          style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8, padding: "12px 16px" }}
        >
          <Avatar user={u} size={40} />
          <span style={{ fontWeight: 600, fontSize: 14 }}>{u.displayName || u.username}</span>
        </Link>
      ))}
    </div>
  );
}
