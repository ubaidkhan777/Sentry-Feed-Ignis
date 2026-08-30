import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import Avatar from "../../components/Avatar";

export default function EditProfile() {
  const router = useRouter();
  const { user, ready, updateUser } = useAuth() || {};

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  useEffect(() => {
    if (!user) return;
    api.getProfile(user.username).then((p) => {
      setDisplayName(p.displayName || "");
      setBio(p.bio || "");
      setAvatarUrl(p.avatarUrl || null);
    }).catch(() => {});
  }, [user]);

  async function onAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    setUploading(true);
    setError("");
    try {
      const uploaded = await api.uploadImage(file);
      setAvatarUrl(uploaded.url);
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSaved(false);
    try {
      const updated = await api.updateProfile({ displayName: displayName || null, bio, avatarUrl });
      updateUser({ displayName: updated.displayName, avatarUrl: updated.avatarUrl });
      setSaved(true);
      setTimeout(() => router.push(`/profile/${user.username}`), 900);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <div style={{ maxWidth: 470, margin: "24px auto", padding: "0 16px" }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>Edit profile</h1>
      <form onSubmit={onSubmit} className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <Avatar user={{ username: user.username, displayName, avatarUrl: avatarPreview || avatarUrl }} size={72} />
          <label className="btn-ghost" style={{ cursor: "pointer", position: "relative" }}>
            {uploading ? "Uploading…" : "Change photo"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={onAvatarChange}
              style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
            />
          </label>
        </div>

        <div className="field">
          <label>Display name</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={user.username}
            maxLength={64}
          />
        </div>
        <div className="field">
          <label>Bio</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} placeholder="Tell people about yourself…" />
        </div>

        {error && <div className="error-text">{error}</div>}
        {saved && <div style={{ color: "var(--signal-clean)", fontSize: 13, marginBottom: 10 }}>Saved — redirecting…</div>}
        <button className="btn" disabled={submitting || uploading} style={{ width: "100%" }}>
          {submitting ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}
