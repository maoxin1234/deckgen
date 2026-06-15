"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Slide } from "@/lib/deck/schema";
import { getTheme, withCJK, type Theme } from "@/lib/deck/themes";

// Fixed design canvas. Everything is laid out at 1280x720 then scaled to fit the
// container, so a slide looks identical at thumbnail, editor, present and print sizes.
const DESIGN_W = 1280;
const DESIGN_H = 720;

export function SlideView({
  slide,
  themeId,
  theme: themeProp,
  rounded = true,
  shadow = true,
  animate,
}: {
  slide: Slide;
  themeId?: string;
  theme?: Theme; // pass a resolved theme (e.g. an AI-designed custom theme)
  rounded?: boolean;
  shadow?: boolean;
  animate?: "none" | "fade" | "slide" | "rise"; // present-mode entrance animation
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const base = themeProp ?? getTheme(themeId);
  // Render with CJK-aware font stacks so Chinese/JP/KR text uses a real webfont.
  const theme: Theme = { ...base, fontHead: withCJK(base.fontHead), fontBody: withCJK(base.fontBody) };

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / DESIGN_W);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: `${DESIGN_W} / ${DESIGN_H}`,
        overflow: "hidden",
        borderRadius: rounded ? 16 : 0,
        background: theme.bgGradient || theme.bg,
        boxShadow: shadow ? "0 12px 40px rgba(0,0,0,0.25)" : "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: DESIGN_W,
          height: DESIGN_H,
          transformOrigin: "top left",
          transform: `scale(${scale || 0.0001})`,
          color: theme.text,
          fontFamily: theme.fontBody,
        }}
      >
        <AutoFit>
          <div
            className={
              animate && animate !== "none" ? `dg-animate dg-tr-${animate}` : undefined
            }
          >
            <SlideBody slide={slide} theme={theme} />
          </div>
        </AutoFit>
      </div>
    </div>
  );
}

// Shrinks its child to fit the 720px design height when content would overflow,
// so long bullet lists / paragraphs are never clipped.
function AutoFit({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const h = el.scrollHeight;
      setScale(h > DESIGN_H ? DESIGN_H / h : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  });
  return (
    <div style={{ width: DESIGN_W, height: DESIGN_H, overflow: "hidden" }}>
      <div ref={ref} style={{ width: DESIGN_W, transformOrigin: "top center", transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

function SlideBody({ slide, theme }: { slide: Slide; theme: Theme }) {
  const pad = 88;
  // Flow layout (not absolute) so the content has a natural height AutoFit can measure.
  const frame = (extra?: React.CSSProperties): React.CSSProperties => ({
    width: DESIGN_W,
    minHeight: DESIGN_H,
    padding: pad,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    ...extra,
  });
  const centered = frame({ justifyContent: "center" });

  switch (slide.layout) {
    case "title":
      return (
        <div style={centered}>
          <AccentBar theme={theme} />
          <h1 style={{ font: `600 80px/1.05 ${theme.fontHead}`, margin: "18px 0 0", maxWidth: 980 }}>
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p style={{ fontSize: 30, lineHeight: 1.4, color: theme.muted, marginTop: 26, maxWidth: 860 }}>
              {slide.subtitle}
            </p>
          )}
        </div>
      );

    case "section":
      return (
        <div style={centered}>
          <span style={kicker(theme)}>Section</span>
          <h2 style={{ font: `600 66px/1.1 ${theme.fontHead}`, margin: "16px 0 0", maxWidth: 980 }}>
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p style={{ fontSize: 27, color: theme.muted, marginTop: 20, maxWidth: 820 }}>{slide.subtitle}</p>
          )}
        </div>
      );

    case "bullets":
    case "conclusion":
      return (
        <div style={frame()}>
          {slide.layout === "conclusion" && <span style={kicker(theme)}>Takeaways</span>}
          <Heading theme={theme}>{slide.title}</Heading>
          <ul style={{ listStyle: "none", margin: "36px 0 0", padding: 0, display: "grid", gap: 22 }}>
            {(slide.bullets ?? []).map((b, i) => (
              <li key={i} style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
                <span style={bulletDot(theme)} />
                <span style={{ fontSize: 27, lineHeight: 1.35 }}>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    case "two-column":
      return (
        <div style={frame()}>
          <Heading theme={theme}>{slide.title}</Heading>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, marginTop: 36, flex: 1 }}>
            {(slide.columns ?? []).slice(0, 2).map((c, i) => (
              <div
                key={i}
                style={{
                  background: theme.surface,
                  border: `1px solid ${theme.border}`,
                  borderRadius: 18,
                  padding: 30,
                }}
              >
                <h3 style={{ font: `600 28px/1.2 ${theme.fontHead}`, margin: 0, color: i === 0 ? theme.accent : theme.accent2 }}>
                  {c.heading}
                </h3>
                <ul style={{ listStyle: "none", margin: "20px 0 0", padding: 0, display: "grid", gap: 14 }}>
                  {c.bullets.map((b, j) => (
                    <li key={j} style={{ display: "flex", gap: 12 }}>
                      <span style={bulletDot(theme, i === 0 ? theme.accent : theme.accent2)} />
                      <span style={{ fontSize: 22, lineHeight: 1.35 }}>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      );

    case "quote":
      return (
        <div style={centered}>
          <div style={{ fontSize: 120, lineHeight: 0.6, color: theme.accent, fontFamily: theme.fontHead }}>
            &ldquo;
          </div>
          <blockquote style={{ font: `500 52px/1.25 ${theme.fontHead}`, margin: "10px 0 0", maxWidth: 1000 }}>
            {stripQuotes(slide.quote ?? "")}
          </blockquote>
          {slide.attribution && (
            <cite style={{ fontStyle: "normal", fontSize: 26, color: theme.muted, marginTop: 30 }}>
              {slide.attribution}
            </cite>
          )}
        </div>
      );

    case "stat":
      return (
        <div style={frame()}>
          <Heading theme={theme}>{slide.title}</Heading>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${Math.min((slide.stats ?? []).length || 1, 4)}, 1fr)`,
              gap: 28,
              marginTop: 44,
              flex: 1,
              alignContent: "center",
            }}
          >
            {(slide.stats ?? []).slice(0, 4).map((st, i) => (
              <div key={i}>
                <div style={{ font: `700 84px/1 ${theme.fontHead}`, color: i % 2 === 0 ? theme.accent : theme.accent2 }}>
                  {st.value}
                </div>
                <div style={{ fontSize: 23, color: theme.muted, marginTop: 14, maxWidth: 260 }}>{st.label}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case "chart":
      return (
        <div style={frame()}>
          <Heading theme={theme}>{slide.title}</Heading>
          <BarChart theme={theme} data={slide.chart?.data ?? []} />
        </div>
      );

    case "timeline":
      return (
        <div style={frame()}>
          <Heading theme={theme}>{slide.title}</Heading>
          <div style={{ display: "grid", gap: 0, marginTop: 36 }}>
            {(slide.timeline ?? []).map((t, i, arr) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "180px 28px 1fr", gap: 18 }}>
                <div style={{ font: `600 24px/1.3 ${theme.fontHead}`, color: theme.accent, textAlign: "right", paddingTop: 2 }}>
                  {t.when}
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <span style={{ width: 16, height: 16, borderRadius: 99, background: theme.accent, flexShrink: 0 }} />
                  {i < arr.length - 1 && <span style={{ width: 2, flex: 1, minHeight: 36, background: theme.border }} />}
                </div>
                <div style={{ paddingBottom: 26 }}>
                  <div style={{ font: `600 26px/1.25 ${theme.fontHead}` }}>{t.title}</div>
                  {t.detail && <div style={{ fontSize: 21, color: theme.muted, marginTop: 6 }}>{t.detail}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "image-text":
      return (
        <div style={frame({ flexDirection: "row", gap: 48, alignItems: "center" })}>
          <div style={{ flex: 1 }}>
            <Heading theme={theme}>{slide.title}</Heading>
            {slide.body && (
              <p style={{ fontSize: 26, lineHeight: 1.45, marginTop: 26, color: theme.text }}>{slide.body}</p>
            )}
          </div>
          <SlideImage theme={theme} url={slide.imageUrl} prompt={slide.imagePrompt} />
        </div>
      );

    default:
      return (
        <div style={frame()}>
          <Heading theme={theme}>{slide.title}</Heading>
        </div>
      );
  }
}

// ---- small building blocks ----

function Heading({ theme, children }: { theme: Theme; children: React.ReactNode }) {
  return <h2 style={{ font: `600 48px/1.12 ${theme.fontHead}`, margin: 0, maxWidth: 1040 }}>{children}</h2>;
}

function AccentBar({ theme }: { theme: Theme }) {
  return (
    <div
      style={{
        width: 88,
        height: 8,
        borderRadius: 99,
        background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`,
      }}
    />
  );
}

function BarChart({ theme, data }: { theme: Theme; data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  // Fixed pixel plot height so bar heights are definite (percentage heights
  // collapse against an auto-height flex parent).
  const PLOT = 420;
  const barArea = PLOT - 64; // leave room for the value + axis labels
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 28, marginTop: 36, height: PLOT }}>
      {data.slice(0, 7).map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
          <div style={{ font: `600 24px/1 ${theme.fontHead}`, color: theme.text, marginBottom: 8 }}>{d.value}</div>
          <div
            style={{
              width: "68%",
              height: Math.max(4, (d.value / max) * barArea),
              borderRadius: "8px 8px 0 0",
              background: `linear-gradient(180deg, ${i % 2 === 0 ? theme.accent : theme.accent2}, ${theme.accent2})`,
            }}
          />
          <div style={{ fontSize: 20, color: theme.muted, marginTop: 12, textAlign: "center" }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}

function SlideImage({ theme, url, prompt }: { theme: Theme; url?: string; prompt?: string }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={prompt ?? ""}
        style={{ width: 460, height: 520, flexShrink: 0, objectFit: "cover", borderRadius: 22, border: `1px solid ${theme.border}` }}
      />
    );
  }
  return (
    <div
      style={{
        width: 460,
        height: 520,
        flexShrink: 0,
        borderRadius: 22,
        border: `1px solid ${theme.border}`,
        background: `linear-gradient(135deg, ${theme.accent}22, ${theme.accent2}22)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: 36,
        textAlign: "center",
      }}
    >
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.8" />
        <path d="m21 15-5-5L5 21" />
      </svg>
      {prompt && <span style={{ fontSize: 18, color: theme.muted, lineHeight: 1.4 }}>{prompt}</span>}
    </div>
  );
}

function kicker(theme: Theme): React.CSSProperties {
  return { textTransform: "uppercase", letterSpacing: 3, fontSize: 18, fontWeight: 600, color: theme.accent };
}

function bulletDot(theme: Theme, color?: string): React.CSSProperties {
  return { width: 12, height: 12, borderRadius: 99, marginTop: 9, flexShrink: 0, background: color || theme.accent };
}

function stripQuotes(s: string): string {
  return s.replace(/^["“”']+|["“”']+$/g, "");
}
