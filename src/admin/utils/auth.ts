const AUTH_KEY = "kz_admin_auth_v1";

import { addLogEntry } from "@/admin/data/activityLog";

export const DEMO_ADMIN = {
  username: "admin",
  password: "kickzone123",
  name: "KickZone Owner",
};

interface StoredAuth {
  username: string;
  name: string;
  loggedInAt: string;
}

export function fakeLogin(username: string, password: string): boolean {
  if (typeof window === "undefined") return false;
  if (
    username.trim().toLowerCase() !== DEMO_ADMIN.username ||
    password !== DEMO_ADMIN.password
  ) {
    return false;
  }
  const auth: StoredAuth = {
    username: DEMO_ADMIN.username,
    name: DEMO_ADMIN.name,
    loggedInAt: new Date().toISOString(),
  };
  window.localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  addLogEntry({ actionType: "Login", admin: auth.name, description: `${auth.name} signed in.` });
  return true;
}

export function isAdminLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.localStorage.getItem(AUTH_KEY));
  } catch {
    return false;
  }
}

export function getAdminName(): string {
  if (typeof window === "undefined") return DEMO_ADMIN.name;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return DEMO_ADMIN.name;
    const auth = JSON.parse(raw) as StoredAuth;
    return auth.name || DEMO_ADMIN.name;
  } catch {
    return DEMO_ADMIN.name;
  }
}

export function fakeLogout(): void {
  if (typeof window === "undefined") return;
  addLogEntry({ actionType: "Login", description: `${getAdminName()} signed out.` });
  window.localStorage.removeItem(AUTH_KEY);
}
