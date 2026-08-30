import { resolveImageUrl } from "../lib/api";

function initials(name = "?") {
  return name.slice(0, 2).toUpperCase();
}

export default function Avatar({ user, size = 32, className = "", style = {} }) {
  const url = resolveImageUrl(user?.avatarUrl);
  const label = user?.displayName || user?.username || "?";

  const dimensionStyle = { width: size, height: size, fontSize: Math.max(10, size * 0.4), ...style };

  if (url) {
    return (
      <img
        src={url}
        alt={label}
        className={`avatar ${className}`}
        style={{ ...dimensionStyle, objectFit: "cover" }}
      />
    );
  }

  return (
    <div className={`avatar ${className}`} style={dimensionStyle}>
      {initials(label)}
    </div>
  );
}
