import type { AdminLogAction, AdminLogEntry } from "./types";
import { getAdminName } from "@/admin/utils/auth";
import { uid } from "@/admin/utils/format";

const STORAGE_KEY = "kz_admin_activity_log_v1";
const CHANGE_EVENT = "kz-admin-activity-log-changed";

export interface AddLogEntryInput {
  admin?: string;
  actionType: AdminLogAction;
  description: string;
  before?: string;
  after?: string;
  bookingId?: string;
  searchText?: string;
  at?: string;
}

function readStoredEntries(): AdminLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is AdminLogEntry =>
        Boolean(entry) &&
        typeof entry.id === "string" &&
        typeof entry.at === "string" &&
        typeof entry.admin === "string" &&
        typeof entry.description === "string" &&
        ["Booking", "Regular", "Slot", "Settings", "Admin", "Login"].includes(
          entry.actionType,
        ),
    );
  } catch {
    return [];
  }
}

function seedEntries(): AdminLogEntry[] {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  return [
    { id: "seed-login", at: at(1), admin: "KickZone Owner", actionType: "Login", description: "KickZone Owner signed in.", searchText: "login" },
    { id: "seed-booking-approve", at: at(3), admin: "KickZone Owner", actionType: "Booking", description: "KickZone Owner approved booking KZ-1041 for Rakibul Islam (today, 4:30 PM – 6:00 PM, ৳1,500).", bookingId: "KZ-1041", searchText: "KZ-1041 Rakibul Islam 01715556677" },
    { id: "seed-regular-payment", at: at(8), admin: "Rafiq Hasan", actionType: "Regular", description: "Rafiq Hasan marked Mirpur United’s weekly payment Paid.", before: "Due", after: "Paid", searchText: "Mirpur United REG-001" },
    { id: "seed-slot-block", at: at(22), admin: "KickZone Owner", actionType: "Slot", description: "KickZone Owner blocked the full day for maintenance.", before: "Available slots", after: "Full day blocked · Maintenance" },
    { id: "seed-settings", at: at(29), admin: "KickZone Owner", actionType: "Settings", description: "KickZone Owner updated the bKash number.", before: "01712-345678", after: "01712-345679" },
    { id: "seed-regular-edit", at: at(50), admin: "Rafiq Hasan", actionType: "Regular", description: "Rafiq Hasan changed Mirpur United’s regular booking price.", before: "Price: ৳1,400", after: "Price: ৳1,500", searchText: "Mirpur United REG-001" },
    { id: "seed-booking-reject", at: at(72), admin: "KickZone Owner", actionType: "Booking", description: "KickZone Owner rejected booking KZ-1013 for Mahin Chowdhury.", before: "Pending", after: "Rejected · TrxID did not match the bKash statement.", bookingId: "KZ-1013", searchText: "KZ-1013 Mahin Chowdhury 01844556677 BKH0Q11ZZZ" },
    { id: "seed-admin-add", at: at(110), admin: "KickZone Owner", actionType: "Admin", description: "KickZone Owner added admin Rafiq Hasan.", before: "", after: "Rafiq Hasan · Manager", searchText: "Rafiq Hasan rafiq" },
    { id: "seed-regular-skip", at: at(137), admin: "Rafiq Hasan", actionType: "Regular", description: "Rafiq Hasan skipped the 5 Dec 2026 date for Mirpur United.", before: "Scheduled", after: "Skipped · Customer requested a week off", searchText: "Mirpur United REG-001" },
    { id: "seed-booking-cancel", at: at(170), admin: "KickZone Owner", actionType: "Booking", description: "KickZone Owner cancelled booking KZ-1012 for Nazmul Islam.", before: "Confirmed", after: "Cancelled · Team could not make it.", bookingId: "KZ-1012", searchText: "KZ-1012 Nazmul Islam 01822334455 BKH6P33KLM" },
    { id: "seed-manual", at: at(196), admin: "KickZone Owner", actionType: "Booking", description: "KickZone Owner added a manual booking for Adnan Chowdhury (৳1,800).", bookingId: "KZ-1036", searchText: "KZ-1036 Adnan Chowdhury 01744556699" },
    { id: "seed-regular-add", at: at(220), admin: "Rafiq Hasan", actionType: "Regular", description: "Rafiq Hasan added a regular booking for Star Eleven.", before: "", after: "Tuesday · 9:00 PM – 10:30 PM · ৳1,500", searchText: "Star Eleven REG-003 01933004455" },
    { id: "seed-slot-setup", at: at(240), admin: "KickZone Owner", actionType: "Slot", description: "KickZone Owner changed slot setup hours, duration and prices.", before: "6:00 AM–12:00 AM · 60 minutes · ৳1,400–৳1,700", after: "6:00 AM–12:00 AM · 90 minutes · ৳1,500–৳1,800" },
    { id: "seed-template", at: at(264), admin: "KickZone Owner", actionType: "Settings", description: "KickZone Owner updated the customer message templates.", before: "Previous confirmation and rejection messages", after: "Updated confirmation and rejection messages" },
    { id: "seed-regular-end", at: at(288), admin: "KickZone Owner", actionType: "Regular", description: "KickZone Owner ended Old Town FC’s regular booking.", before: "Active", after: "Ended · Team requested to stop" },
    { id: "seed-admin-password", at: at(312), admin: "KickZone Owner", actionType: "Admin", description: "KickZone Owner changed their demo password.", before: "Previous password", after: "Password updated" },
    { id: "seed-admin-remove", at: at(336), admin: "KickZone Owner", actionType: "Admin", description: "KickZone Owner removed a demo admin account.", before: "Ayesha Rahman · Manager", after: "Removed" },
    { id: "seed-unblock", at: at(360), admin: "Rafiq Hasan", actionType: "Slot", description: "Rafiq Hasan unblocked a single slot after maintenance.", before: "Blocked · Grass maintenance", after: "Available" },
    { id: "seed-logout", at: at(384), admin: "Rafiq Hasan", actionType: "Login", description: "Rafiq Hasan signed out.", searchText: "logout" },
  ];
}

function ensureSeeded(): AdminLogEntry[] {
  const entries = readStoredEntries();
  if (entries.length > 0 || typeof window === "undefined") return entries;
  const seeded = seedEntries();
  saveEntries(seeded);
  return seeded;
}

function saveEntries(entries: AdminLogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Keep the admin action usable if browser storage is unavailable.
  }
}

export function trackAdminChange(input: AddLogEntryInput): void {
  addLogEntry(input);
}

// BACKEND NOTE: the real API must expose only POST (create) and GET (read) for logs. No PUT, PATCH, or DELETE endpoints. Enforce append-only at the database level too.
export function addLogEntry(input: AddLogEntryInput): AdminLogEntry {
  const entry: AdminLogEntry = {
    id: uid("activity"),
    at: input.at ?? new Date().toISOString(),
    admin: input.admin?.trim() || getAdminName(),
    actionType: input.actionType,
    description: input.description,
    before: input.before,
    after: input.after,
    bookingId: input.bookingId,
    searchText: input.searchText,
  };
  saveEntries([entry, ...ensureSeeded()]);
  return entry;
}

export function getLogEntries(): AdminLogEntry[] {
  return ensureSeeded().sort((first, second) => second.at.localeCompare(first.at));
}

export function getLogEntriesForBooking(bookingId: string): AdminLogEntry[] {
  return getLogEntries().filter((entry) => entry.bookingId === bookingId);
}

export function subscribeToLogEntries(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
