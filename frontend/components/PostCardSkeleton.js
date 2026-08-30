export default function PostCardSkeleton() {
  return (
    <div className="skeleton-card">
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px" }}>
        <div className="skeleton" style={{ width: 32, height: 32, borderRadius: "50%" }} />
        <div className="skeleton" style={{ width: 100, height: 10 }} />
      </div>
      <div className="skeleton skeleton-image" />
      <div className="skeleton skeleton-line" style={{ width: "40%" }} />
      <div className="skeleton skeleton-line" style={{ width: "70%" }} />
    </div>
  );
}
