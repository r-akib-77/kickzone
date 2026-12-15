"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, Download, History, LockKeyhole, Search, SlidersHorizontal, X } from "lucide-react";
import { PageHeader, PageLoading } from "@/admin/components/ui/Primitives";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { getLogEntries, subscribeToLogEntries } from "@/admin/data/activityLog";
import type { AdminLogAction, AdminLogEntry } from "@/admin/data/types";
import { downloadCsv } from "@/admin/utils/csv";
import { formatDate, formatDateTime, todayISOInDhaka } from "@/admin/utils/format";

const PAGE_SIZE = 30;
const ACTIONS: AdminLogAction[] = ["Booking", "Regular", "Slot", "Settings", "Admin", "Login"];

function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function dayTitle(key: string): string {
  const today = todayISOInDhaka();
  if (key === today) return "Today";
  const yesterday = new Date(`${today}T12:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (key === yesterday.toISOString().slice(0, 10)) return "Yesterday";
  return formatDate(key);
}

function getTime(entry: AdminLogEntry): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(entry.at));
}

function actionTone(type: AdminLogAction): string {
  const tones: Record<AdminLogAction, string> = {
    Booking: "bg-[var(--admin-confirmed-bg)] text-[var(--admin-confirmed-text)]",
    Regular: "bg-[var(--admin-regular-bg)] text-[var(--admin-regular-text)]",
    Slot: "bg-[var(--admin-pending-bg)] text-[var(--admin-pending-text)]",
    Settings: "bg-[var(--admin-card-muted)] text-[var(--admin-muted)]",
    Admin: "bg-[var(--admin-rejected-bg)] text-[var(--admin-rejected-text)]",
    Login: "bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]",
  };
  return tones[type];
}

function exportCsv(entries: AdminLogEntry[]) {
  downloadCsv("kickzone-activity-log.csv", [
    ["Date and time", "Admin", "Action", "Details", "Before", "After", "Booking ID"],
    ...entries.map((entry) => [formatDateTime(entry.at), entry.admin, entry.actionType, entry.description, entry.before ?? "", entry.after ?? "", entry.bookingId ?? ""]),
  ]);
}

export default function ActivityLogPage() {
  const [entries, setEntries] = useState<AdminLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState("All admins");
  const [action, setAction] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expanded, setExpanded] = useState<string[]>([]);

  useEffect(() => {
    const refresh = () => setEntries(getLogEntries());
    refresh();
    setLoading(false);
    return subscribeToLogEntries(refresh);
  }, []);

  const admins = useMemo(() => [...new Set(entries.map((entry) => entry.admin))].sort(), [entries]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter((entry) => {
      const date = dayKey(new Date(entry.at));
      if (admin !== "All admins" && entry.admin !== admin) return false;
      if (action !== "All" && entry.actionType !== action) return false;
      if (from && date < from) return false;
      if (to && date > to) return false;
      if (query && !`${entry.description} ${entry.searchText ?? ""} ${entry.bookingId ?? ""} ${entry.admin}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [entries, admin, action, from, to, search]);

  const grouped = useMemo(() => {
    const groups = new Map<string, AdminLogEntry[]>();
    filtered.slice(0, visibleCount).forEach((entry) => {
      const key = dayKey(new Date(entry.at));
      groups.set(key, [...(groups.get(key) ?? []), entry]);
    });
    return [...groups.entries()];
  }, [filtered, visibleCount]);

  const resetFilters = () => {
    setAdmin("All admins"); setAction("All"); setFrom(""); setTo(""); setSearch(""); setVisibleCount(PAGE_SIZE);
  };

  const filterFields = (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <label className="block"><span className="admin-label">Admin</span><select className="admin-select" value={admin} onChange={(event) => setAdmin(event.target.value)}><option>All admins</option>{admins.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label className="block"><span className="admin-label">Action type</span><select className="admin-select" value={action} onChange={(event) => setAction(event.target.value)}><option>All</option>{ACTIONS.map((type) => <option key={type}>{type}</option>)}</select></label>
      <div><label className="admin-label" htmlFor="activity-from">From</label><DatePicker id="activity-from" value={from} clearable placeholder="Any date" onChange={(value) => { setFrom(value); setVisibleCount(PAGE_SIZE); }} /></div>
      <div><label className="admin-label" htmlFor="activity-to">To</label><DatePicker id="activity-to" value={to} min={from || undefined} clearable placeholder="Any date" onChange={(value) => { setTo(value); setVisibleCount(PAGE_SIZE); }} /></div>
      <label className="block"><span className="admin-label">Search</span><span className="relative block"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-faint)]" aria-hidden="true" /><input className="admin-input pl-9" placeholder="Booking, name, phone, TrxID" value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(PAGE_SIZE); }} /></span></label>
    </div>
  );

  if (loading) return <PageLoading cards={3} />;

  return (
    <div>
      <PageHeader title="Activity Log" description="A permanent record of actions in your admin panel." action={<button type="button" className="admin-btn admin-btn-secondary" onClick={() => exportCsv(filtered)} disabled={!filtered.length}><Download size={17} aria-hidden="true" />Download CSV</button>} />
      <div className="mb-5 flex items-start gap-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3.5 py-3 text-sm text-[var(--admin-muted)]"><LockKeyhole size={17} className="mt-0.5 shrink-0 text-[var(--admin-accent)]" aria-hidden="true" /><p>This record is permanent. Entries cannot be edited or deleted.</p></div>

      <section className="admin-card mb-4 hidden p-4 xl:block">{filterFields}</section>
      <div className="mb-4 xl:hidden"><button type="button" className="admin-btn admin-btn-secondary admin-btn-block" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}><SlidersHorizontal size={17} aria-hidden="true" />Filters<ChevronIcon open={filtersOpen} /></button>{filtersOpen ? <section className="admin-card mt-3 p-4">{filterFields}</section> : null}</div>
      <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm text-[var(--admin-muted)]">{filtered.length} entr{filtered.length === 1 ? "y" : "ies"}</p>{(admin !== "All admins" || action !== "All" || from || to || search) ? <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={resetFilters}><X size={15} aria-hidden="true" />Clear filters</button> : null}</div>

      {filtered.length === 0 ? <div className="admin-card px-4 py-12 text-center"><History size={28} className="mx-auto text-[var(--admin-faint)]" aria-hidden="true" /><p className="mt-3 text-base font-semibold text-[var(--admin-text)]">No activity found for these filters.</p><button type="button" className="admin-btn admin-btn-secondary mt-4" onClick={resetFilters}>Clear filters</button></div> : <div className="space-y-6">{grouped.map(([date, dayEntries]) => <section key={date}><h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-[var(--admin-text)]"><Clock3 size={16} className="text-[var(--admin-accent)]" aria-hidden="true" />{dayTitle(date)}</h2><ol className="space-y-2">{dayEntries.map((entry) => {
        const isExpanded = expanded.includes(entry.id);
        const hasDetails = Boolean(entry.before || entry.after);
        return <li key={entry.id} className="admin-card p-4 sm:p-4"><div className="flex items-start gap-3"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--admin-accent)]" aria-hidden="true" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-xs font-semibold ${actionTone(entry.actionType)}`}>{entry.actionType}</span><span className="text-xs font-medium text-[var(--admin-muted)]">{getTime(entry)}</span></div><p className="mt-2 text-sm leading-relaxed text-[var(--admin-text)] sm:text-base">{entry.description}</p><p className="mt-1 text-xs text-[var(--admin-muted)]">By <span className="font-semibold text-[var(--admin-text)]">{entry.admin}</span></p>{hasDetails ? <div className="mt-2"><button type="button" className="min-h-11 text-sm font-semibold text-[var(--admin-accent)]" aria-expanded={isExpanded} onClick={() => setExpanded((current) => isExpanded ? current.filter((id) => id !== entry.id) : [...current, entry.id])}>{isExpanded ? "Hide details" : "See details"}</button>{isExpanded ? <div className="mt-1 grid gap-2 rounded-lg bg-[var(--admin-card-muted)] p-3 sm:grid-cols-2"><div><p className="text-xs font-semibold text-[var(--admin-muted)]">Before</p><p className="mt-1 break-words text-sm text-[var(--admin-text)]">{entry.before || "—"}</p></div><div><p className="text-xs font-semibold text-[var(--admin-muted)]">After</p><p className="mt-1 break-words text-sm text-[var(--admin-text)]">{entry.after || "—"}</p></div></div> : null}</div> : null}</div>{entry.bookingId ? <span className="shrink-0 rounded-lg bg-[var(--admin-card-muted)] px-2 py-1 font-mono text-[11px] text-[var(--admin-muted)]">{entry.bookingId}</span> : null}</div></li>;
      })}</ol></section>)}</div>}
      {filtered.length > visibleCount ? <div className="mt-5 text-center"><button type="button" className="admin-btn admin-btn-secondary" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>Load more</button></div> : null}
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return <span className={`ml-auto text-lg leading-none transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">⌄</span>;
}
