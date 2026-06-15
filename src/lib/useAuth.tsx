"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useT } from "./i18n";

export interface AuthUser {
  id: string;
  email: string;
  guest?: boolean;
}

type AuthMode = "login" | "register" | "upgrade";

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  openAuth: (mode?: AuthMode) => void;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  user: null,
  loading: true,
  openAuth: () => {},
  loginAsGuest: async () => {},
  logout: async () => {},
  refresh: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<AuthMode | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
  }, []);

  const loginAsGuest = useCallback(async () => {
    const res = await fetch("/api/auth/guest", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setUser(data.user);
      setModalMode(null);
    } else {
      throw new Error(data.error || "Could not start guest session");
    }
  }, []);

  return (
    <Ctx.Provider
      value={{
        user,
        loading,
        openAuth: (mode = "login") => setModalMode(mode),
        loginAsGuest,
        logout,
        refresh,
      }}
    >
      {children}
      {modalMode && (
        <AuthModal
          initialMode={modalMode}
          onClose={() => setModalMode(null)}
          onAuthed={(u) => {
            setUser(u);
            setModalMode(null);
          }}
          onGuest={loginAsGuest}
        />
      )}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthState {
  return useContext(Ctx);
}

function AuthModal({
  initialMode,
  onClose,
  onAuthed,
  onGuest,
}: {
  initialMode: AuthMode;
  onClose: () => void;
  onAuthed: (u: AuthUser) => void;
  onGuest: () => Promise<void>;
}) {
  const { t } = useT();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isUpgrade = mode === "upgrade";
  const endpoint = mode === "login" ? "login" : mode === "register" ? "register" : "upgrade";
  const heading = mode === "login" ? t("auth.signIn") : mode === "register" ? t("auth.createAccount") : t("auth.saveAccount");
  const cta = heading;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      onAuthed(data.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function guest() {
    setBusy(true);
    setError("");
    try {
      await onGuest();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        style={{ width: 380, maxWidth: "92vw", background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, display: "grid", gap: 14 }}
      >
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{heading}</h2>
        {isUpgrade && (
          <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>{t("auth.saveAccountDesc")}</p>
        )}
        <div>
          <label className="lbl">{t("auth.email")}</label>
          <input className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="lbl">{t("auth.password")}</label>
          <input
            className="field"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>
        {error && <div style={{ color: "#ffb3bf", fontSize: 13 }}>{error}</div>}
        <button className="btn btn-primary" style={{ justifyContent: "center" }} disabled={busy}>
          {busy ? "…" : cta}
        </button>

        {!isUpgrade && (
          <>
            <button
              type="button"
              className="btn"
              style={{ justifyContent: "center" }}
              onClick={guest}
              disabled={busy}
            >
              {t("auth.continueGuest")}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ justifyContent: "center", fontSize: 13 }}
              onClick={() => {
                setMode((m) => (m === "login" ? "register" : "login"));
                setError("");
              }}
            >
              {mode === "login" ? t("auth.needAccount") : t("auth.haveAccount")}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
