export default function Signal({ status, score }) {
  const map = {
    APPROVED: { cls: "clean", label: "clean" },
    PENDING: { cls: "pending", label: "pending" },
    FLAGGED: { cls: "flagged", label: "flagged" },
    REMOVED: { cls: "flagged", label: "removed" },
  };
  const { cls, label } = map[status] || map.PENDING;
  const scoreText = typeof score === "number" ? ` ${score.toFixed(2)}` : "";

  return (
    <span className={`signal ${cls}`}>
      <span className="signal-dot" />
      {label}
      {scoreText}
    </span>
  );
}
