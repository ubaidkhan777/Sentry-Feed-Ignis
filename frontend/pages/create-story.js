import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function CreateStory() {
  const router = useRouter();
  const { user, ready } = useAuth() || {};
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isVideo, setIsVideo] = useState(false);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  function onFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setIsVideo(f.type.startsWith("video/"));
    setPreview(URL.createObjectURL(f));
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError("Choose a photo or video first.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      setUploading(true);
      const uploaded = await api.uploadImage(file);
      setUploading(false);
      await api.createStory({ mediaUrl: uploaded.url, mediaType: uploaded.mediaType, caption });
      setDone(true);
      setTimeout(() => router.push("/"), 900);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  if (!user) return null;

  return (
    <div style={{ maxWidth: 420, margin: "24px auto", padding: "0 16px" }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>Add to your story</h1>
      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label className="image-drop" style={{ display: "block", aspectRatio: "9/16", maxHeight: 420 }}>
            {preview ? (
              isVideo ? (
                <video src={preview} controls style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              ) : (
                <img src={preview} alt="preview" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              )
            ) : (
              <>🔥 tap to choose a photo or video — disappears in 24h</>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              onChange={onFileChange}
            />
          </label>
        </div>
        <div className="field">
          <label>Caption (optional)</label>
          <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} />
        </div>
        {error && <div className="error-text">{error}</div>}
        {done && <div style={{ color: "var(--signal-clean)", fontSize: 13, marginBottom: 10 }}>Posted — redirecting…</div>}
        <button className="btn" disabled={submitting} style={{ width: "100%" }}>
          {uploading ? "Uploading…" : submitting ? "Sharing…" : "Share to story"}
        </button>
      </form>
    </div>
  );
}
