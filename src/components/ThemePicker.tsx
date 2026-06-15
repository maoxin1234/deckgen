"use client";

import { THEMES } from "@/lib/deck/themes";

// Compact theme swatch picker. Each swatch previews the theme background and its
// two accent colors. Used in the studio and the editor toolbar.
export function ThemePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 10 }}>
      {THEMES.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            title={t.name}
            style={{
              textAlign: "left",
              borderRadius: 12,
              padding: 8,
              cursor: "pointer",
              background: "var(--panel)",
              border: `2px solid ${selected ? "var(--accent)" : "var(--border)"}`,
            }}
          >
            <div
              style={{
                height: 42,
                borderRadius: 8,
                background: t.bgGradient || t.bg,
                display: "flex",
                alignItems: "flex-end",
                gap: 5,
                padding: 7,
              }}
            >
              <span style={{ width: 14, height: 14, borderRadius: 99, background: t.accent }} />
              <span style={{ width: 14, height: 14, borderRadius: 99, background: t.accent2 }} />
            </div>
            <div style={{ fontSize: 12, marginTop: 6, color: "var(--text)" }}>{t.name}</div>
          </button>
        );
      })}
    </div>
  );
}
