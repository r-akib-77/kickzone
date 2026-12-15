"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Phone, Search } from "lucide-react";
import { KICKZONE } from "@/config/kickzone";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/book", label: "Book" },
  { href: "/facilities", label: "Facilities" },
  { href: "/pricing", label: "Pricing" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact" },
];

// Find is rendered separately on mobile so it stays beside the hamburger
// instead of being tucked inside the mobile dropdown.
const FIND_LINK = { href: "/find-booking", label: "Find" };
const DESKTOP_LINKS = [
  ...LINKS.slice(0, 2),
  FIND_LINK,
  ...LINKS.slice(2),
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Normalize the trailing slash added by `trailingSlash: true` in next.config.
  const currentPath = pathname.replace(/\/+$/, "") || "/";

  useEffect(() => {
    setOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-[#2B3237] bg-[#080A0B]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="Kick-Zone home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kickzone-logo.jpg"
            alt="Kick-Zone logo"
            className="h-10 w-10 rounded-lg object-cover"
          />
          <span className="font-sport text-lg font-black tracking-tight">
            KICK<span className="text-neon">-ZONE</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {DESKTOP_LINKS.map((l) => {
            const active = currentPath === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm font-semibold transition-colors hover:text-[#39FF14] ${
                  active ? "text-[#39FF14]" : "text-[#A5ADB4]"
                }${l.href === "/book" ? " animate-nav-blink" : ""}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <a
            href={KICKZONE.phone.telHref}
            className="flex items-center gap-1.5 text-sm font-semibold text-[#A5ADB4] hover:text-white"
          >
            <Phone size={16} />
            {KICKZONE.phone.display}
          </a>
          <Link
            href="/book"
            className="btn-neon rounded-full px-5 py-2.5 text-sm"
          >
            Book Your Slot
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href={FIND_LINK.href}
            onClick={() => setOpen(false)}
            aria-current={currentPath === FIND_LINK.href ? "page" : undefined}
            aria-label="Find my booking"
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition-colors ${
              currentPath === FIND_LINK.href
                ? "border-[#39FF14]/50 bg-[#39FF14]/10 text-[#39FF14]"
                : "border-[#2B3237] text-[#A5ADB4] hover:border-[#39FF14]/40 hover:text-white"
            }`}
          >
            <Search size={16} strokeWidth={2.5} aria-hidden="true" />
            <span className="hidden min-[360px]:inline">Find</span>
          </Link>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-[#171B1E]"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <div
        className={`grid transition-all duration-300 ease-in-out motion-reduce:transition-none lg:hidden ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <nav
          id="mobile-menu"
          className={`bg-[#111416] ${
            open
              ? "visible max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain"
              : "invisible overflow-hidden"
          }`}
          aria-label="Mobile"
          aria-hidden={!open}
        >
          <div className="flex flex-col gap-1.5 border-t border-[#2B3237] px-4 py-5">
            {LINKS.map((l) => {
              const active = currentPath === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  tabIndex={open ? 0 : -1}
                  className={`rounded-xl px-4 py-3.5 text-base font-semibold ${
                    active
                      ? "bg-[#171B1E] text-[#39FF14]"
                      : "text-[#A5ADB4] hover:bg-[#171B1E] hover:text-white"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
            <Link
              href="/book"
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className="btn-neon mt-2 rounded-full px-5 py-4 text-center text-base"
            >
              Book Your Slot
            </Link>
            <a
              href={KICKZONE.phone.telHref}
              tabIndex={open ? 0 : -1}
              className="mt-1 flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-5 py-4 text-base font-semibold text-white"
            >
              <Phone size={18} /> {KICKZONE.phone.display}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
