"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgePercent,
  BarChart3,
  CalendarDays,
  ChevronRight,
  LayoutGrid,
  LogOut,
  History,
  Menu,
  Moon,
  Settings,
  Sun,
  TimerReset,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { ADMIN_DATA_EVENT, getPendingCount } from "@/admin/data/mockApi";
import { fakeLogout, getAdminName } from "@/admin/utils/auth";
import { useAdminTheme } from "@/admin/components/AdminThemeProvider";

const NAV_ITEMS = [
  {
    href: "/admin/pending",
    label: "Pending Payments",
    shortLabel: "Pending",
    icon: Wallet,
    badge: true,
  },
  {
    href: "/admin/bookings",
    label: "All Bookings",
    shortLabel: "Bookings",
    icon: CalendarDays,
  },
  {
    href: "/admin/regular",
    label: "Regular Bookings",
    shortLabel: "Regular",
    icon: TimerReset,
  },
  {
    href: "/admin/slots",
    label: "Slot Management",
    shortLabel: "Slots",
    icon: LayoutGrid,
  },
  {
    href: "/admin/pricing",
    label: "Pricing & Discounts",
    shortLabel: "Pricing",
    icon: BadgePercent,
  },
  {
    href: "/admin/reports",
    label: "Reports",
    shortLabel: "Reports",
    icon: BarChart3,
  },
  {
    href: "/admin/activity-log",
    label: "Activity Log",
    shortLabel: "Activity",
    icon: History,
  },
  {
    href: "/admin/settings",
    label: "Settings",
    shortLabel: "Settings",
    icon: Settings,
  },
];

const BOTTOM_ITEMS = NAV_ITEMS.filter((item) =>
  ["/admin/pending", "/admin/bookings", "/admin/slots", "/admin/reports"].includes(
    item.href,
  ),
);

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname().replace(/\/+$/, "") || "/admin/pending";
  const router = useRouter();
  const { theme, toggleTheme } = useAdminTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [adminName, setAdminName] = useState("KickZone Owner");

  useEffect(() => {
    setAdminName(getAdminName());
    const refreshCount = () => {
      getPendingCount().then(setPendingCount).catch(() => setPendingCount(0));
    };
    refreshCount();
    window.addEventListener(ADMIN_DATA_EVENT, refreshCount);
    return () => window.removeEventListener(ADMIN_DATA_EVENT, refreshCount);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [drawerOpen]);

  const handleLogout = () => {
    fakeLogout();
    router.replace("/admin/login");
  };

  const navLink = (item: (typeof NAV_ITEMS)[number], onClick?: () => void) => {
    const Icon = item.icon;
    const active = isActivePath(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        className="admin-nav-link"
        data-active={active}
        aria-current={active ? "page" : undefined}
        onClick={onClick}
      >
        <Icon size={19} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
        <span>{item.label}</span>
        {item.badge && pendingCount > 0 ? (
          <span className="admin-nav-count">{pendingCount}</span>
        ) : null}
      </Link>
    );
  };

  return (
    <div className="admin-app">
      <aside className="admin-sidebar admin-no-print fixed inset-y-0 left-0 z-50 hidden w-[272px] flex-col p-5 lg:flex">
        <Link
          href="/admin/pending"
          className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-2"
          aria-label="KickZone admin home"
        >
          <span className="admin-brand-mark">KZ</span>
          <span>
            <span className="block text-[1.0625rem] font-bold leading-tight tracking-[-0.02em] text-[var(--admin-text)]">
              KickZone
            </span>
            <span className="block text-xs font-medium text-[var(--admin-muted)]">
              Turf management
            </span>
          </span>
        </Link>

        <nav className="mt-8 flex flex-1 flex-col gap-1.5" aria-label="Admin menu">
          {NAV_ITEMS.map((item) => navLink(item))}
        </nav>

        <div className="border-t border-[var(--admin-border)] pt-3">
          <div className="flex items-center gap-2.5 rounded-[10px] px-2 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--admin-accent-soft)] text-xs font-bold text-[var(--admin-accent)]">
              KZ
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--admin-text)]">
                {adminName}
              </p>
              <p className="text-[11px] text-[var(--admin-muted)]">Owner</p>
            </div>
          </div>
          <p className="px-2 pt-2 text-[11px] leading-relaxed text-[var(--admin-faint)]">
            Demo admin · mock data only
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-[272px]">
        <header className="admin-topbar admin-no-print sticky top-0 z-40">
          <div className="flex h-[72px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                className="admin-icon-btn admin-mobile-only -ml-1 border-transparent bg-transparent"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open admin menu"
                aria-expanded={drawerOpen}
              >
                <Menu size={22} aria-hidden="true" />
              </button>
              <Link
                href="/admin/pending"
                className="flex min-h-11 min-w-0 items-center gap-2"
                aria-label="KickZone admin home"
              >
                <span className="admin-brand-mark admin-mobile-only h-9 w-9 rounded-[10px] text-sm">
                  KZ
                </span>
                <span className="truncate text-[1.0625rem] font-bold tracking-[-0.02em] text-[var(--admin-text)]">
                  KickZone
                </span>
                <span className="hidden text-xs font-semibold text-[var(--admin-muted)] sm:inline">
                  Admin
                </span>
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span className="mr-1 hidden text-sm text-[var(--admin-muted)] md:inline">
                {adminName}
              </span>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={toggleTheme}
                aria-label={`Switch to ${
                  theme === "light" ? "dark" : "light"
                } mode`}
              >
                {theme === "light" ? (
                  <Moon size={19} aria-hidden="true" />
                ) : (
                  <Sun size={19} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary ml-1 px-3 sm:px-4"
                onClick={handleLogout}
                aria-label="Logout"
              >
                <LogOut size={17} aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="admin-shell-main flex-1">{children}</main>
      </div>

      <nav
        className="admin-bottom-nav admin-no-print fixed inset-x-0 bottom-0 z-40 lg:hidden"
        aria-label="Quick admin navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="admin-bottom-link relative"
                data-active={active}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={21} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
                <span>{item.shortLabel}</span>
                {item.badge && pendingCount > 0 ? (
                  <span className="absolute right-[22%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--admin-danger)] px-1 text-[9px] font-bold text-white">
                    {pendingCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      {drawerOpen ? (
        <div className="admin-no-print fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[rgba(31,26,21,0.5)]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close admin menu"
          />
          <div
            className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col overflow-y-auto overscroll-contain border-r border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
          >
            <div className="flex items-center justify-between gap-2 px-1 py-1">
              <Link
                href="/admin/pending"
                className="flex min-h-11 items-center gap-2.5"
                onClick={() => setDrawerOpen(false)}
              >
                <span className="admin-brand-mark h-10 w-10 rounded-[10px] text-sm">
                  KZ
                </span>
                <span className="text-lg font-bold text-[var(--admin-text)]">
                  KickZone
                </span>
              </Link>
              <button
                type="button"
                className="admin-icon-btn border-transparent bg-transparent"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin menu"
              >
                <X size={21} aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-5 flex flex-1 flex-col gap-1" aria-label="Admin menu">
              {NAV_ITEMS.map((item) =>
                navLink(item, () => setDrawerOpen(false)),
              )}
            </nav>

            <div className="border-t border-[var(--admin-border)] pt-3">
              <div className="flex items-center gap-2 px-2 pb-2">
                <Users size={16} className="text-[var(--admin-muted)]" aria-hidden="true" />
                <span className="text-sm text-[var(--admin-text)]">
                  {adminName}
                </span>
                <ChevronRight
                  size={15}
                  className="ml-auto text-[var(--admin-faint)]"
                  aria-hidden="true"
                />
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-block"
                onClick={handleLogout}
              >
                <LogOut size={17} aria-hidden="true" />
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
