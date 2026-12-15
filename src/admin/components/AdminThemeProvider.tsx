"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type AdminTheme = "light" | "dark";

interface AdminThemeValue {
  theme: AdminTheme;
  toggleTheme: () => void;
}

const THEME_KEY = "kz_admin_theme";
const AdminThemeContext = createContext<AdminThemeValue | null>(null);

export function AdminThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<AdminTheme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stored: AdminTheme = "light";
    try {
      stored =
        window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch {
      stored = "light";
    }
    setTheme(stored);
    setReady(true);
    document.body.classList.add("admin-body");
    document.body.dataset.adminTheme = stored;
    return () => {
      document.body.classList.remove("admin-body");
      delete document.body.dataset.adminTheme;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.body.classList.add("admin-body");
    document.body.dataset.adminTheme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme still works for this session if storage is unavailable.
    }
  }, [theme, ready]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <AdminThemeContext.Provider value={value}>
      {children}
    </AdminThemeContext.Provider>
  );
}

export function useAdminTheme(): AdminThemeValue {
  const context = useContext(AdminThemeContext);
  if (!context) {
    throw new Error("useAdminTheme must be used inside AdminThemeProvider");
  }
  return context;
}
