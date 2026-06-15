"use client";

import { LOCALES, useT, type Locale } from "@/lib/i18n";

// UI language selector (separate from the deck content language).
export function LanguageSwitcher() {
  const { locale, setLocale } = useT();
  return (
    <select
      className="field"
      aria-label="Interface language"
      value={locale}
      onChange={(e) => setLocale(e.target.value as Locale)}
      style={{ width: "auto", padding: "6px 8px", fontSize: 13 }}
    >
      {LOCALES.map((l) => (
        <option key={l.id} value={l.id}>
          {l.name}
        </option>
      ))}
    </select>
  );
}
