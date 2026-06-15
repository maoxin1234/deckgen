"use client";

import { useState } from "react";
import type { Theme } from "@/lib/deck/themes";
import { useT } from "@/lib/i18n";
import { Sparkles, Spinner } from "./Icons";

interface Direction {
  theme: Theme;
  rationale: string;
}

// AI design panel: asks the model for distinct visual directions tailored to the
// deck's topic, then lets the user apply one. Runs through whatever LLM provider
// is configured (Claude / OpenAI / Gemini / DeepSeek / local / offline).
export function DesignDirections({
  topic,
  slideTitles,
  provider,
  activeThemeId,
  onApply,
}: {
  topic: string;
  slideTitles: string[];
  provider?: string;
  activeThemeId: string;
  onApply: (theme: Theme) => void;
}) {
  const { t } = useT();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [directions, setDirections] = useState<Direction[]>([]);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, slideTitles, provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Design failed");
      setDirections(data.directions ?? []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        className="btn btn-primary"
        style={{ width: "100%", justifyContent: "center" }}
        onClick={generate}
        disabled={loading}
      >
        {loading ? <Spinner size={16} /> : <Sparkles size={16} />}
        {directions.length ? t("design.regenerate") : t("design.letAi")}
      </button>

      {error && (
        <div style={{ color: "#ffb3bf", fontSize: 12.5, marginTop: 8 }}>{error}</div>
      )}

      {directions.length > 0 && (
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          {directions.map((d, i) => (
            <div
              key={i}
              style={{
                border: `1px solid ${activeThemeId === "custom" ? "var(--border)" : "var(--border)"}`,
                borderRadius: 12,
                overflow: "hidden",
                background: "var(--panel)",
              }}
            >
              <div
                style={{
                  height: 56,
                  background: d.theme.bgGradient || d.theme.bg,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 12px",
                  gap: 8,
                }}
              >
                <span style={{ color: d.theme.text, fontFamily: d.theme.fontHead, fontWeight: 600, fontSize: 15 }}>
                  {d.theme.name}
                </span>
                <span style={{ flex: 1 }} />
                <span style={{ width: 16, height: 16, borderRadius: 99, background: d.theme.accent }} />
                <span style={{ width: 16, height: 16, borderRadius: 99, background: d.theme.accent2 }} />
              </div>
              <div style={{ padding: 10 }}>
                <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 8px", lineHeight: 1.4 }}>
                  {d.rationale}
                </p>
                <button
                  className="btn"
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={() => onApply(d.theme)}
                >
                  {t("common.apply")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
