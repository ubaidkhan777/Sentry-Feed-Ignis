import Link from "next/link";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "40px 20px",
      }}
    >
      <div style={{ fontSize: 64, marginBottom: 8 }}>🔥</div>
      <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Page not found</h1>
      <p style={{ color: "var(--text-dim)", fontSize: 14, marginBottom: 20 }}>
        This page doesn't exist, or the link is broken.
      </p>
      <Link href="/" className="btn">
        Back to feed
      </Link>
    </div>
  );
}
