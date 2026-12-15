"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  LogIn,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from "lucide-react";
import { DEMO_ADMIN, fakeLogin, isAdminLoggedIn } from "@/admin/utils/auth";
import { useAdminTheme } from "@/admin/components/AdminThemeProvider";

export default function AdminLoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useAdminTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAdminLoggedIn()) {
      router.replace("/admin/pending");
    }
  }, [router]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      const success = fakeLogin(username, password);
      if (!success) {
        setSubmitting(false);
        setError("Those login details do not match. Please try again.");
        return;
      }
      router.replace("/admin/pending");
    }, 350);
  };

  return (
    <main className="admin-auth">
      <button
        type="button"
        className="admin-icon-btn absolute right-4 top-4 z-10"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      >
        {theme === "light" ? (
          <Moon size={19} aria-hidden="true" />
        ) : (
          <Sun size={19} aria-hidden="true" />
        )}
      </button>

      <div className="admin-auth-card">
        <div className="flex items-center gap-3">
          <div className="admin-brand-mark" aria-hidden="true">
            KZ
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight text-[var(--admin-text)]">
              KickZone
            </p>
            <p className="text-sm text-[var(--admin-muted)]">
              Turf management
            </p>
          </div>
        </div>

        <div className="mt-8">
          <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--admin-accent)]">
            <ShieldCheck size={14} aria-hidden="true" />
            Admin access
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--admin-muted)]">
            Sign in to manage today&apos;s bookings and payments.
          </p>
        </div>

        <form
          className="mt-6 space-y-4"
          onSubmit={handleSubmit}
          noValidate
        >
          <div>
            <label className="admin-label" htmlFor="admin-username">
              Username
            </label>
            <div className="relative">
              <UserRound
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-faint)]"
                aria-hidden="true"
              />
              <input
                id="admin-username"
                name="username"
                autoComplete="username"
                className="admin-input admin-auth-input pl-10"
                placeholder="Enter username"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (error) setError("");
                }}
                aria-invalid={error ? "true" : "false"}
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="admin-label" htmlFor="admin-password">
              Password
            </label>
            <div className="relative">
              <LockKeyhole
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-faint)]"
                aria-hidden="true"
              />
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                className="admin-input admin-auth-input admin-auth-input-action pl-10 pr-12"
                placeholder="Enter password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError("");
                }}
                aria-invalid={error ? "true" : "false"}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <div
              className="rounded-[10px] border border-[var(--admin-rejected-border)] bg-[var(--admin-rejected-bg)] px-3 py-2.5 text-sm font-medium text-[var(--admin-rejected-text)]"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            className="admin-btn admin-btn-primary admin-btn-block min-h-12 text-base"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            ) : (
              <LogIn size={18} aria-hidden="true" />
            )}
            {submitting ? "Signing in…" : "Login to admin"}
          </button>
        </form>

        <div className="mt-5 rounded-[10px] border border-dashed border-[var(--admin-border-strong)] bg-[var(--admin-card-muted)] p-3 text-xs leading-relaxed text-[var(--admin-muted)]">
          <span className="font-semibold text-[var(--admin-text)]">
            Demo login:
          </span>{" "}
          {DEMO_ADMIN.username} / {DEMO_ADMIN.password}
        </div>

        <p className="mt-5 flex items-center gap-1.5 text-xs text-[var(--admin-faint)]">
          <ShieldCheck size={13} aria-hidden="true" />
          Demo mode only. No real data is stored on a server.
        </p>
      </div>
    </main>
  );
}
