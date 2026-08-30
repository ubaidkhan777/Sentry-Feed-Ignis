import { useEffect, useRef, useState } from "react";
import { resolveImageUrl, api } from "../lib/api";
import Avatar from "./Avatar";

const STORY_DURATION_MS = 5000;

export default function StoryViewer({ groups, startGroupIndex = 0, onClose }) {
  const [groupIndex, setGroupIndex] = useState(startGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(null);
  const startRef = useRef(null);
  const progressRef = useRef(0);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];

  useEffect(() => {
    if (!story) return;
    api.viewStory(story.id).catch(() => {});
  }, [story?.id]);

  useEffect(() => {
    if (!story) return;
    setProgress(0);
    startRef.current = performance.now();

    function tick(now) {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / STORY_DURATION_MS);
      progressRef.current = pct;
      setProgress(pct);
      if (pct >= 1) {
        advance();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupIndex, storyIndex]);

  function advance() {
    if (storyIndex < group.stories.length - 1) {
      setStoryIndex((i) => i + 1);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex((g) => g + 1);
      setStoryIndex(0);
    } else {
      onClose();
    }
  }

  function goBack() {
    if (storyIndex > 0) {
      setStoryIndex((i) => i - 1);
    } else if (groupIndex > 0) {
      const prevGroup = groups[groupIndex - 1];
      setGroupIndex((g) => g - 1);
      setStoryIndex(prevGroup.stories.length - 1);
    }
  }

  if (!story) return null;

  const mediaUrl = resolveImageUrl(story.mediaUrl);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#000",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "relative", width: "100%", maxWidth: 420, height: "100%", maxHeight: 780 }}>
        <div style={{ position: "absolute", top: 10, left: 10, right: 10, display: "flex", gap: 4, zIndex: 3 }}>
          {group.stories.map((s, i) => (
            <div
              key={s.id}
              style={{ flex: 1, height: 3, background: "rgba(255,255,255,0.3)", borderRadius: 2, overflow: "hidden" }}
            >
              <div
                style={{
                  height: "100%",
                  width: i < storyIndex ? "100%" : i === storyIndex ? `${progress * 100}%` : "0%",
                  background: "#fff",
                  transition: i === storyIndex ? "none" : "width 0.15s",
                }}
              />
            </div>
          ))}
        </div>

        <div
          style={{
            position: "absolute",
            top: 22,
            left: 12,
            right: 12,
            display: "flex",
            alignItems: "center",
            gap: 8,
            zIndex: 3,
          }}
        >
          <Avatar user={group.author} size={30} />
          <span style={{ color: "#fff", fontWeight: 600, fontSize: 13.5, textShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>
            {group.author.displayName || group.author.username}
          </span>
          <div style={{ flex: 1 }} />
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "#fff", fontSize: 24, padding: 0 }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#111",
          }}
        >
          {story.mediaType === "video" ? (
            <video
              src={mediaUrl}
              autoPlay
              muted
              playsInline
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          ) : (
            <img src={mediaUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          )}
        </div>

        {story.caption && (
          <div
            style={{
              position: "absolute",
              bottom: 20,
              left: 16,
              right: 16,
              color: "#fff",
              fontSize: 14,
              textShadow: "0 1px 4px rgba(0,0,0,0.7)",
              zIndex: 3,
            }}
          >
            {story.caption}
          </div>
        )}

        {/* Tap zones for navigation */}
        <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 2 }}>
          <div style={{ flex: 1 }} onClick={goBack} />
          <div style={{ flex: 1 }} onClick={advance} />
        </div>
      </div>
    </div>
  );
}
