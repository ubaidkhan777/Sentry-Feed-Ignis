import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import Signal from "../components/Signal";

export default function CreatePost() {
  const router = useRouter();
  const { user, ready } = useAuth() || {};
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [previewIsVideo, setPreviewIsVideo] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && !user) router.push("/login");
  }, [ready, user]);

  function onFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewIsVideo(file.type.startsWith("video/"));
    setImagePreview(URL.createObjectURL(file));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setResult(null);
    try {
      let imageUrl;
      let mediaType;
      if (imageFile) {
        setUploading(true);
        const uploaded = await api.uploadImage(imageFile);
        imageUrl = uploaded.url;
        mediaType = uploaded.mediaType;
        setUploading(false);
      }
      const post = await api.createPost({ title, body, imageUrl, mediaType });
      setResult(post);
      if (post.moderationStatus === "APPROVED") {
        setTimeout(() => router.push(`/post/${post.id}`), 900);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  return (
    <div style={{ maxWidth: 470, margin: "24px auto", padding: "0 16px" }}>
      <h1 className="page-title" style={{ marginTop: 0 }}>New post</h1>
      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label>Photo or video</label>
          <label className="image-drop" style={{ display: "block" }}>
            {imagePreview ? (
              previewIsVideo ? (
                <video src={imagePreview} controls style={{ width: "100%", maxHeight: 320 }} />
              ) : (
                <img src={imagePreview} alt="preview" />
              )
            ) : (
              <>📷 tap to choose a photo or video (optional)</>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              onChange={onFileChange}
            />
          </label>
        </div>
        <div className="field">
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="field">
          <label>Caption</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} required />
        </div>
        {error && <div className="error-text">{error}</div>}
        <button className="btn" disabled={submitting} style={{ width: "100%" }}>
          {uploading ? "Uploading photo…" : submitting ? "Running moderation pipeline…" : "Share"}
        </button>
      </form>

      {result && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Signal status={result.moderationStatus} score={result.toxicityScore} />
            {result.isDuplicate && (
              <span className="signal flagged"><span className="signal-dot" />duplicate</span>
            )}
          </div>
          {result.moderationStatus === "APPROVED" ? (
            <p style={{ color: "var(--text-dim)", margin: 0 }}>Approved and published — redirecting…</p>
          ) : (
            <p style={{ color: "var(--text-dim)", margin: 0 }}>
              Flagged by the moderation pipeline. It's queued for human review and won't appear in the
              public feed until a moderator approves it.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
