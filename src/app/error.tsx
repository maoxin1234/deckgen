"use client";

// Root error boundary: a render/runtime error shows this instead of a white screen.
import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: 24,
        textAlign: "center",
      }}
    >
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>Something went wrong</h1>
      <p style={{ color: "var(--muted)", maxWidth: 460, fontSize: 14 }}>
        {error.message || "An unexpected error occurred."}
      </p>
      <div style={{ display: "flex", gap: 10 }}>
        <button className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn">
          Back to studio
        </Link>
      </div>
    </div>
  );
}
