"use client";

import { useAuth } from "@/lib/useAuth";
import { useT } from "@/lib/i18n";

// Account chip: sign in, or show the user (or "Guest") + relevant actions.
export function AuthControl() {
  const { user, loading, openAuth, logout } = useAuth();
  const { t } = useT();
  if (loading) return null;
  if (!user) {
    return (
      <button className="btn" style={{ fontSize: 13, padding: "6px 12px" }} onClick={() => openAuth()}>
        {t("auth.signIn")}
      </button>
    );
  }
  if (user.guest) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, color: "var(--muted)" }}>{t("auth.guest")}</span>
        <button className="btn btn-primary" style={{ fontSize: 13, padding: "6px 12px" }} onClick={() => openAuth("upgrade")}>
          {t("auth.saveAccount")}
        </button>
        <button className="btn btn-ghost" style={{ fontSize: 13, padding: "6px 10px" }} onClick={() => logout()}>
          {t("auth.exit")}
        </button>
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 13, color: "var(--muted)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {user.email}
      </span>
      <button className="btn btn-ghost" style={{ fontSize: 13, padding: "6px 10px" }} onClick={() => logout()}>
        {t("auth.signOut")}
      </button>
    </div>
  );
}
