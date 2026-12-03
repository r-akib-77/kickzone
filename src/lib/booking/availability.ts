import { KICKZONE } from "@/config/kickzone";
import type { BookingSlot } from "@/types/booking";

export function timeStringToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTimeString(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function to12hDisplay(t24: string): string {
  const [hRaw, mRaw] = t24.split(":");
  let h = Number(hRaw);
  const m = mRaw;
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ampm}`;
}

export function addMinutes(t24: string, mins: number): string {
  return minutesToTimeString(timeStringToMinutes(t24) + mins);
}

/** YYYY-MM-DD in Asia/Dhaka */
export function getDhakaTodayISO(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: KICKZONE.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function toISODate(y: number, m0: number, d: number): string {
  return `${y}-${String(m0 + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseISODate(iso: string): { y: number; m0: number; d: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m0: m - 1, d };
}

function addDaysISO(iso: string, days: number): string {
  const { y, m0, d } = parseISODate(iso);
  const base = new Date(Date.UTC(y, m0, d + days));
  return toISODate(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate());
}

export function weekdayLong(iso: string): string {
  const { y, m0, d } = parseISODate(iso);
  return new Date(y, m0, d).toLocaleDateString("en-GB", { weekday: "long" });
}

export function dateDisplayLong(iso: string): string {
  const { y, m0, d } = parseISODate(iso);
  return new Date(y, m0, d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface TimetableSlot {
  number: number;
  start: string;
  end: string;
  startDisplay: string;
  endDisplay: string;
  startNextDay: boolean;
  endNextDay: boolean;
  isNight: boolean;
}

/** Official 14-slot daily timetable with display + next-day flags. */
export function getDailyTimetable(): TimetableSlot[] {
  const openMin = timeStringToMinutes(KICKZONE.openingTime);
  const nightMin = timeStringToMinutes(KICKZONE.nightStartsAt);
  return KICKZONE.dailySlots.map((s, i) => {
    const startMin = timeStringToMinutes(s.start);
    const endMin = timeStringToMinutes(s.end);
    // Early-morning starts (before opening) run after midnight of the selected date
    const startNextDay = startMin < openMin;
    // Ends at/before midnight wrap to the next day
    const endNextDay = endMin <= startMin;
    return {
      number: i + 1,
      start: s.start,
      end: s.end,
      startDisplay: to12hDisplay(s.start),
      endDisplay: to12hDisplay(s.end),
      startNextDay,
      endNextDay,
      isNight: startMin >= nightMin || startNextDay,
    };
  });
}

/**
 * Build a Date for a given ISO date + "HH:MM" start in Asia/Dhaka.
 * Bangladesh has a fixed UTC+06:00 offset and does not observe DST.
 */
function slotDateTime(iso: string, t24: string, nextDay = false): Date {
  const isoForSlot = nextDay ? addDaysISO(iso, 1) : iso;
  return new Date(`${isoForSlot}T${t24}:00+06:00`);
}

export function generateSlotsForDate(
  isoDate: string,
  now = new Date()
): BookingSlot[] {
  const timetable = getDailyTimetable();
  const todayISO = getDhakaTodayISO(now);

  return timetable.map((t) => {
    const startDt = slotDateTime(isoDate, t.start, t.startNextDay);
    let status: BookingSlot["status"] = "available";

    if (isoDate < todayISO) {
      status = "past";
    } else if (startDt.getTime() <= now.getTime()) {
      // A started slot cannot be requested for a new booking.
      status = "past";
    }

    return {
      number: t.number,
      start: t.start,
      end: t.end,
      startDisplay: t.startDisplay,
      endDisplay: t.endDisplay,
      startNextDay: t.startNextDay,
      endNextDay: t.endNextDay,
      status,
    };
  });
}
