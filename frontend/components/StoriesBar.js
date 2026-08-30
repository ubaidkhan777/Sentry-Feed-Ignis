import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import Avatar from "./Avatar";
import StoryViewer from "./StoryViewer";

export default function StoriesBar() {
  const { user } = useAuth() || {};
  const [groups, setGroups] = useState([]);
  const [viewerIndex, setViewerIndex] = useState(null);

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  function load() {
    api.listStories().then(setGroups).catch(() => {});
  }

  const ownGroup = groups.find((g) => g.author.id === user?.id);

  if (!user) return null;

  return (
    <div className="stories-row">
      <div className="story" onClick={() => (ownGroup ? setViewerIndex(groups.indexOf(ownGroup)) : null)}>
        <Link href="/create-story" onClick={(e) => e.stopPropagation()} style={{ position: "relative" }}>
          {ownGroup ? (
            <div className={`story-ring ${ownGroup.hasUnseen ? "unseen" : "seen"}`}>
              <div className="story-ring-inner">
                <Avatar user={user} size={52} />
              </div>
            </div>
          ) : (
            <div className="story-ring seen">
              <div className="story-ring-inner">
                <Avatar user={user} size={52} />
              </div>
            </div>
          )}
          <span className="story-add-badge">+</span>
        </Link>
        <div className="story-label">Your story</div>
      </div>

      {groups
        .filter((g) => g.author.id !== user?.id)
        .map((g) => (
          <div key={g.author.id} className="story" onClick={() => setViewerIndex(groups.indexOf(g))}>
            <div className={`story-ring ${g.hasUnseen ? "unseen" : "seen"}`}>
              <div className="story-ring-inner">
                <Avatar user={g.author} size={52} />
              </div>
            </div>
            <div className="story-label">{g.author.displayName || g.author.username}</div>
          </div>
        ))}

      {viewerIndex !== null && (
        <StoryViewer
          groups={groups}
          startGroupIndex={viewerIndex}
          onClose={() => {
            setViewerIndex(null);
            load(); // refresh seen/unseen state
          }}
        />
      )}
    </div>
  );
}
