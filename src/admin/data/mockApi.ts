import { createSeedDatabase } from "./mockData";
import type {
  AddRegularBookingInput,
  AdminSettings,
  Booking,
  BookingStatus,
  EditRegularBookingInput,
  ManualBookingInput,
  MockDatabase,
  PaymentStatus,
  RegularBooking,
  RegularConflict,
  Slot,
  SlotBlock,
  SlotConfig,
  SlotStatus,
} from "./types";
import { addLogEntry } from "./activityLog";
import { getAdminName } from "@/admin/utils/auth";
import {
  addDaysISO,
  formatBDT,
  formatDate,
  formatDateLong,
  formatSlotRange,
  formatTime,
  formatWeekday,
  minutesToTime,
  timeRange,
  timeToMinutes,
  timesOverlap,
  todayISOInDhaka,
  uid,
} from "@/admin/utils/format";

const STORAGE_KEY = "kz_admin_mock_db_v1";
export const ADMIN_DATA_EVENT = "kz-admin-data-changed";

const LATENCY = 220;

function wait(ms = LATENCY): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function notifyDataChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ADMIN_DATA_EVENT));
  }
}

function normalizeSlotConfig(
  config: Partial<SlotConfig> & {
    weekdayPrice?: number;
    peakPrice?: number;
    offPeakPrice?: number;
    peakStart?: string;
    discountPercent?: number;
  },
): SlotConfig {
  const legacyPercent = config.discountPercent;
  return {
    openingTime: config.openingTime ?? "06:00",
    closingTime: config.closingTime ?? "00:00",
    duration: config.duration ?? 90,
    morningPrice:
      config.morningPrice ?? config.weekdayPrice ?? config.offPeakPrice ?? 1500,
    nightPrice: config.nightPrice ?? config.peakPrice ?? config.weekdayPrice ?? 1800,
    weekendPrice: config.weekendPrice ?? 1800,
    nightStart: config.nightStart ?? config.peakStart ?? "18:00",
    discount: {
      percent: Math.min(
        100,
        Math.max(0, config.discount?.percent ?? legacyPercent ?? 0),
      ),
      scope: config.discount?.scope ?? "All",
      date: config.discount?.date,
      startTime: config.discount?.startTime,
    },
  };
}

function readDb(): MockDatabase {
  if (typeof window === "undefined") {
    return createSeedDatabase();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as MockDatabase;
    if (!parsed || parsed.version !== 1) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const normalizedConfig = normalizeSlotConfig(parsed.settings.slotConfig);
    if (JSON.stringify(normalizedConfig) !== JSON.stringify(parsed.settings.slotConfig)) {
      parsed.settings.slotConfig = normalizedConfig;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

function writeDb(db: MockDatabase): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
  notifyDataChanged();
}

function duplicateOf(bookings: Booking[], booking: Booking): string | undefined {
  if (!booking.trxId) return undefined;
  const normalized = booking.trxId.trim().toUpperCase();
  return bookings.find(
    (candidate) =>
      candidate.id !== booking.id &&
      candidate.trxId?.trim().toUpperCase() === normalized,
  )?.id;
}

function withDuplicateFlags(bookings: Booking[]): Booking[] {
  return bookings.map((booking) => ({
    ...booking,
    duplicateOf: duplicateOf(bookings, booking),
  }));
}

function nextNumericId(prefix: string, ids: string[], minimum = 0): string {
  const values = ids
    .map((id) => Number.parseInt(id.replace(/\D/g, ""), 10))
    .filter((value) => Number.isFinite(value));
  const next = Math.max(minimum, ...values) + 1;
  return `${prefix}-${next}`;
}

function addBookingActivity(
  booking: Booking,
  action: string,
  note?: string,
): void {
  booking.activity = [
    ...booking.activity,
    {
      id: uid("log"),
      action,
      by: "KickZone Owner",
      at: new Date().toISOString(),
      note,
    },
  ];
}

export async function getBookings(): Promise<Booking[]> {
  await wait();
  const db = readDb();
  return clone(
    withDuplicateFlags(
      [...db.bookings].sort((a, b) => {
        const byDate = b.date.localeCompare(a.date);
        if (byDate !== 0) return byDate;
        return b.submittedAt.localeCompare(a.submittedAt);
      }),
    ),
  );
}

export async function getPendingPayments(): Promise<Booking[]> {
  const bookings = await getBookings();
  return bookings.filter((booking) => booking.status === "Pending");
}

export async function getBooking(id: string): Promise<Booking | undefined> {
  await wait();
  const db = readDb();
  return clone(withDuplicateFlags(db.bookings).find((booking) => booking.id === id));
}

export async function approveBooking(id: string): Promise<Booking | undefined> {
  await wait(180);
  const db = readDb();
  const booking = db.bookings.find((item) => item.id === id);
  if (!booking) return undefined;
  booking.status = "Confirmed" satisfies BookingStatus;
  addBookingActivity(booking, "Booking approved and payment verified");
  addLogEntry({
    actionType: "Booking",
    bookingId: booking.id,
    description: `${getAdminName()} approved booking ${booking.id} for ${booking.name} (${formatDateLong(booking.date)}, ${formatSlotRange(booking.startTime, booking.endTime)}, ${formatBDT(booking.amount)}).`,
    before: "Pending",
    after: "Approved · Payment verified",
    searchText: `${booking.id} ${booking.name} ${booking.phone} ${booking.trxId ?? ""}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function rejectBooking(
  id: string,
  reason: string,
): Promise<Booking | undefined> {
  await wait(180);
  const db = readDb();
  const booking = db.bookings.find((item) => item.id === id);
  if (!booking) return undefined;
  booking.status = "Rejected" satisfies BookingStatus;
  addBookingActivity(booking, "Booking rejected", reason);
  addLogEntry({
    actionType: "Booking",
    bookingId: booking.id,
    description: `${getAdminName()} rejected booking ${booking.id} for ${booking.name}.`,
    before: "Pending",
    after: `Rejected · ${reason}`,
    searchText: `${booking.id} ${booking.name} ${booking.phone} ${booking.trxId ?? ""}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function cancelBooking(
  id: string,
  reason: string,
): Promise<Booking | undefined> {
  await wait(180);
  const db = readDb();
  const booking = db.bookings.find((item) => item.id === id);
  if (!booking) return undefined;
  booking.status = "Cancelled" satisfies BookingStatus;
  addBookingActivity(booking, "Booking cancelled", reason);
  addLogEntry({
    actionType: "Booking",
    bookingId: booking.id,
    description: `${getAdminName()} cancelled booking ${booking.id} for ${booking.name}.`,
    before: "Confirmed or pending",
    after: `Cancelled · ${reason}`,
    searchText: `${booking.id} ${booking.name} ${booking.phone} ${booking.trxId ?? ""}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function addManualBooking(
  input: ManualBookingInput,
): Promise<Booking> {
  await wait(180);
  const db = readDb();
  const id = nextNumericId(
    "KZ",
    db.bookings.map((booking) => booking.id),
    1045,
  );
  const booking: Booking = {
    id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    amount: input.amount,
    paymentMethod: input.paymentMethod,
    trxId: input.trxId?.trim() || undefined,
    status: "Confirmed",
    submittedAt: new Date().toISOString(),
    paymentNote:
      input.paymentMethod === "Cash"
        ? "Manual booking paid in cash."
        : "Manual booking added after bKash payment.",
    activity: [
      {
        id: uid("log"),
        action: "Manual booking added",
        by: "KickZone Owner",
        at: new Date().toISOString(),
      },
      {
        id: uid("log"),
        action:
          input.paymentMethod === "Cash"
            ? "Cash payment recorded"
            : "bKash payment recorded",
        by: "KickZone Owner",
        at: new Date().toISOString(),
      },
    ],
  };
  db.bookings.push(booking);
  addLogEntry({
    actionType: "Booking",
    bookingId: booking.id,
    description: `${getAdminName()} added a manual booking for ${booking.name} (${formatDateLong(booking.date)}, ${formatSlotRange(booking.startTime, booking.endTime)}, ${formatBDT(booking.amount)}).`,
    after: `${booking.paymentMethod}${booking.trxId ? ` · TrxID ${booking.trxId}` : ""}`,
    searchText: `${booking.id} ${booking.name} ${booking.phone} ${booking.trxId ?? ""}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function getRegularBookings(): Promise<RegularBooking[]> {
  await wait();
  const db = readDb();
  return clone(
    [...db.regularBookings].sort((a, b) => {
      if (a.status !== b.status) return a.status === "Active" ? -1 : 1;
      return a.teamName.localeCompare(b.teamName);
    }),
  );
}

function regularPayments(price: number): RegularBooking["payments"] {
  const today = todayISOInDhaka();
  const weekEnd = addDaysISO(today, 6);
  const weekStart = addDaysISO(today, 0);
  return [
    {
      id: uid("pay"),
      weekLabel: `${formatDate(weekStart, {
        day: "numeric",
        month: "short",
      })} – ${formatDate(weekEnd, { day: "numeric", month: "short" })}`,
      weekStart,
      weekEnd,
      amount: price,
      status: "Due",
    },
  ];
}

export async function addRegularBooking(
  input: AddRegularBookingInput,
): Promise<RegularBooking> {
  await wait(180);
  const db = readDb();
  const id = nextNumericId(
    "REG",
    db.regularBookings.map((booking) => booking.id),
    0,
  );
  const booking: RegularBooking = {
    id,
    teamName: input.teamName.trim(),
    phone: input.phone.trim(),
    day: input.day,
    startTime: input.startTime,
    endTime: input.endTime,
    price: input.price,
    startDate: input.startDate,
    endDate: input.endDate || undefined,
    status: "Active",
    payments: regularPayments(input.price),
    skippedDates: [],
  };
  db.regularBookings.push(booking);
  addLogEntry({
    actionType: "Regular",
    description: `${getAdminName()} added a regular booking for ${booking.teamName}.`,
    after: `${booking.day} · ${formatSlotRange(booking.startTime, booking.endTime)} · ${formatBDT(booking.price)}`,
    searchText: `${booking.id} ${booking.teamName} ${booking.phone}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function updateRegularBooking(
  id: string,
  input: EditRegularBookingInput,
): Promise<RegularBooking | undefined> {
  await wait(180);
  const db = readDb();
  const booking = db.regularBookings.find((item) => item.id === id);
  if (!booking) return undefined;
  const before = `${booking.day} · ${formatSlotRange(booking.startTime, booking.endTime)} · ${formatBDT(booking.price)}`;
  booking.day = input.day;
  booking.startTime = input.startTime;
  booking.endTime = input.endTime;
  booking.price = input.price;
  if (input.applyFrom < booking.startDate) {
    booking.startDate = input.applyFrom;
  }
  const after = `${booking.day} · ${formatSlotRange(booking.startTime, booking.endTime)} · ${formatBDT(booking.price)}`;
  addLogEntry({
    actionType: "Regular",
    description: `${getAdminName()} edited the regular booking for ${booking.teamName}.`,
    before,
    after,
    searchText: `${booking.id} ${booking.teamName} ${booking.phone}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function skipRegularDate(
  id: string,
  date: string,
): Promise<RegularBooking | undefined> {
  await wait(150);
  const db = readDb();
  const booking = db.regularBookings.find((item) => item.id === id);
  if (!booking) return undefined;
  if (!booking.skippedDates.includes(date)) {
    booking.skippedDates.push(date);
    addLogEntry({
      actionType: "Regular",
      description: `${getAdminName()} skipped ${formatDateLong(date)} for ${booking.teamName}.`,
      before: "Scheduled",
      after: "Skipped",
      searchText: `${booking.id} ${booking.teamName} ${booking.phone}`,
    });
  }
  writeDb(db);
  return clone(booking);
}

export async function endRegularBooking(
  id: string,
  lastDate: string,
  reason?: string,
): Promise<RegularBooking | undefined> {
  await wait(180);
  const db = readDb();
  const booking = db.regularBookings.find((item) => item.id === id);
  if (!booking) return undefined;
  booking.status = "Ended";
  booking.endDate = lastDate;
  booking.endReason = reason?.trim() || undefined;
  addLogEntry({
    actionType: "Regular",
    description: `${getAdminName()} ended the regular booking for ${booking.teamName}.`,
    before: "Active",
    after: `Ended on ${formatDateLong(lastDate)}${booking.endReason ? ` · ${booking.endReason}` : ""}`,
    searchText: `${booking.id} ${booking.teamName} ${booking.phone}`,
  });
  writeDb(db);
  return clone(booking);
}

export async function setRegularPaymentStatus(
  regularId: string,
  paymentId: string,
  status: PaymentStatus,
): Promise<RegularBooking | undefined> {
  await wait(120);
  const db = readDb();
  const booking = db.regularBookings.find((item) => item.id === regularId);
  if (!booking) return undefined;
  const payment = booking.payments.find((item) => item.id === paymentId);
  if (!payment) return undefined;
  payment.status = status;
  addLogEntry({
    actionType: "Regular",
    description: `${getAdminName()} marked ${booking.teamName}’s payment ${status}.`,
    before: status === "Paid" ? "Due" : "Paid",
    after: status,
    searchText: `${booking.id} ${booking.teamName} ${booking.phone}`,
  });
  writeDb(db);
  return clone(booking);
}

export function checkRegularConflict(
  day: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): RegularConflict {
  const db = readDb();
  const regularMatch = db.regularBookings.find(
    (booking) =>
      booking.status === "Active" &&
      booking.id !== excludeId &&
      booking.day === day &&
      timesOverlap(
        startTime,
        endTime,
        booking.startTime,
        booking.endTime,
      ),
  );
  if (regularMatch) {
    return {
      exists: true,
      message: `${regularMatch.teamName} already has this slot every ${regularMatch.day} at ${formatSlotRange(
        regularMatch.startTime,
        regularMatch.endTime,
      )}.`,
    };
  }

  const bookingMatch = db.bookings.find(
    (booking) =>
      (booking.status === "Pending" || booking.status === "Confirmed") &&
      formatWeekday(booking.date) === day &&
      timesOverlap(
        startTime,
        endTime,
        booking.startTime,
        booking.endTime,
      ),
  );
  if (bookingMatch) {
    return {
      exists: true,
      message: `Booking ${bookingMatch.id} already uses this time on ${formatDateLong(
        bookingMatch.date,
      )}.`,
    };
  }

  return { exists: false };
}

export function getRegularDueSummary(bookings: RegularBooking[]): {
  total: number;
  teams: Array<{ id: string; teamName: string; due: number }>;
} {
  const teams = bookings
    .filter((booking) => booking.status === "Active")
    .map((booking) => {
      const due = booking.payments
        .filter((payment) => payment.status === "Due")
        .reduce((sum) => sum + booking.price, 0);
      return { id: booking.id, teamName: booking.teamName, due };
    })
    .filter((team) => team.due > 0);

  return {
    total: teams.reduce((sum, team) => sum + team.due, 0),
    teams,
  };
}

export async function getSettings(): Promise<AdminSettings> {
  await wait(150);
  return clone(readDb().settings);
}

export async function saveSettings(
  settings: AdminSettings,
): Promise<AdminSettings> {
  await wait(180);
  const db = readDb();
  const before = db.settings;
  db.settings = clone(settings);
  const changed: string[] = [];
  if (before.turf.name !== settings.turf.name || before.turf.address !== settings.turf.address || before.turf.phone !== settings.turf.phone || before.turf.openingHours !== settings.turf.openingHours) changed.push("Turf information");
  if (before.bkash.number !== settings.bkash.number || before.bkash.accountType !== settings.bkash.accountType || before.bkash.instructions !== settings.bkash.instructions) changed.push("bKash details");
  if (before.rules.pendingTimeoutMinutes !== settings.rules.pendingTimeoutMinutes || before.rules.cancellationPolicy !== settings.rules.cancellationPolicy) changed.push("Booking rules");
  if (JSON.stringify(before.templates) !== JSON.stringify(settings.templates)) changed.push("Message templates");
  const beforeAdmins = new Map(before.admins.map((admin) => [admin.id, admin]));
  const afterAdmins = new Map(settings.admins.map((admin) => [admin.id, admin]));
  settings.admins.filter((admin) => !beforeAdmins.has(admin.id)).forEach((admin) => {
    addLogEntry({ actionType: "Admin", description: `${getAdminName()} added admin ${admin.name}.`, after: `${admin.name} · ${admin.role}`, searchText: `${admin.name} ${admin.username}` });
  });
  before.admins.filter((admin) => !afterAdmins.has(admin.id)).forEach((admin) => {
    addLogEntry({ actionType: "Admin", description: `${getAdminName()} removed admin ${admin.name}.`, before: `${admin.name} · ${admin.role}`, after: "Removed", searchText: `${admin.name} ${admin.username}` });
  });
  if (changed.length) {
    addLogEntry({
      actionType: "Settings",
      description: `${getAdminName()} changed ${changed.join(", ").toLowerCase()}.`,
      before: "Previous saved settings",
      after: changed.join(", "),
    });
  }
  writeDb(db);
  return clone(db.settings);
}

export async function getSlotConfig(): Promise<SlotConfig> {
  await wait(100);
  return clone(readDb().settings.slotConfig);
}

export async function getSlotOptions(): Promise<
  Array<{ startTime: string; endTime: string }>
> {
  await wait(100);
  const db = readDb();
  return clone(buildSlotTimes(db.settings.slotConfig));
}

export function getSlotOptionsFromConfig(
  config: SlotConfig,
): Array<{ startTime: string; endTime: string }> {
  return buildSlotTimes(config);
}

export async function saveSlotConfig(
  config: SlotConfig,
): Promise<SlotConfig> {
  await wait(160);
  const db = readDb();
  const before = db.settings.slotConfig;
  db.settings.slotConfig = clone(config);
  if (JSON.stringify(before) !== JSON.stringify(config)) {
    addLogEntry({
      actionType: "Slot",
      description: `${getAdminName()} changed the slot schedule.`,
      before: `${formatTime(before.openingTime)}–${formatTime(before.closingTime)} · ${before.duration} minutes`,
      after: `${formatTime(config.openingTime)}–${formatTime(config.closingTime)} · ${config.duration} minutes`,
    });
  }
  writeDb(db);
  return clone(config);
}

export type SlotPriceCategory = "Morning" | "Night" | "Weekend";

export function getSlotCategory(
  config: SlotConfig,
  date: string,
  startTime: string,
): SlotPriceCategory {
  const weekday = formatWeekday(date);
  if (weekday === "Friday" || weekday === "Saturday") return "Weekend";
  return timeToMinutes(startTime) >= timeToMinutes(config.nightStart)
    ? "Night"
    : "Morning";
}

function slotBasePrice(
  config: SlotConfig,
  date: string,
  startTime: string,
): number {
  const category = getSlotCategory(config, date, startTime);
  if (category === "Weekend") return config.weekendPrice;
  return category === "Night" ? config.nightPrice : config.morningPrice;
}

function slotDiscountPercent(
  config: SlotConfig,
  date: string,
  startTime: string,
): number {
  const discount = config.discount;
  if (!discount || !Number.isFinite(discount.percent)) return 0;
  const percent = Math.min(100, Math.max(0, discount.percent));
  if (percent <= 0) return 0;
  if (discount.scope === "All") return percent;
  if (discount.scope === "Single") {
    return discount.date === date && discount.startTime === startTime
      ? percent
      : 0;
  }
  return getSlotCategory(config, date, startTime) === discount.scope
    ? percent
    : 0;
}

function discountedPrice(price: number, percent: number): number {
  return Math.round(price * (1 - percent / 100));
}

function buildSlotTimes(config: SlotConfig): Array<{
  startTime: string;
  endTime: string;
}> {
  const opening = timeToMinutes(config.openingTime);
  let closing = timeToMinutes(config.closingTime);
  if (closing <= opening) closing += 1440;
  const duration = config.duration;
  const times: Array<{ startTime: string; endTime: string }> = [];
  for (let start = opening; start + duration <= closing; start += duration) {
    times.push({
      startTime: minutesToTime(start),
      endTime: minutesToTime(start + duration),
    });
  }
  return times;
}

export async function getSlotsForDate(date: string): Promise<Slot[]> {
  await wait(150);
  const db = readDb();
  const config = db.settings.slotConfig;
  const dayBookings = db.bookings.filter(
    (booking) =>
      booking.date === date &&
      (booking.status === "Pending" || booking.status === "Confirmed"),
  );
  const fullDayBlock = db.slotBlocks.find(
    (block) => block.date === date && block.fullDay,
  );
  const slots = buildSlotTimes(config).map(({ startTime, endTime }) => {
    const block = db.slotBlocks.find(
      (item) =>
        item.date === date &&
        !item.fullDay &&
        item.startTime === startTime,
    );
    const booking = dayBookings.find((item) =>
      timesOverlap(startTime, endTime, item.startTime, item.endTime),
    );
    let status: SlotStatus = "Available";
    let bookingId: string | undefined;
    let customerName: string | undefined;
    let note: string | undefined;

    if (booking) {
      status =
        booking.status === "Pending"
          ? "Pending"
          : booking.isRegular
            ? "Regular"
            : "Booked";
      bookingId = booking.id;
      customerName = booking.name;
    } else if (fullDayBlock) {
      status = "Blocked";
      note = fullDayBlock.note;
    } else if (block) {
      status = "Blocked";
      note = block.note;
    }

    const basePrice = slotBasePrice(config, date, startTime);
    const discountPercent = slotDiscountPercent(config, date, startTime);

    return {
      date,
      startTime,
      endTime,
      status,
      price: discountedPrice(basePrice, discountPercent),
      originalPrice: discountPercent > 0 ? basePrice : undefined,
      discountPercent: discountPercent > 0 ? discountPercent : undefined,
      bookingId,
      customerName,
      note,
    };
  });
  return clone(slots);
}

export async function getFullDayBlock(
  date: string,
): Promise<SlotBlock | undefined> {
  await wait(80);
  const db = readDb();
  const block = db.slotBlocks.find(
    (item) => item.date === date && item.fullDay,
  );
  return block ? clone(block) : undefined;
}

export async function blockSlot(
  date: string,
  startTime: string,
  note?: string,
): Promise<void> {
  await wait(140);
  const db = readDb();
  const existing = db.slotBlocks.find(
    (block) =>
      block.date === date && !block.fullDay && block.startTime === startTime,
  );
  if (existing) {
    const previousNote = existing.note;
    existing.note = note?.trim() || existing.note;
    addLogEntry({ actionType: "Slot", description: `${getAdminName()} updated the block note for ${formatDateLong(date)} at ${formatTime(startTime)}.`, before: previousNote || "No note", after: existing.note || "No note" });
  } else {
    db.slotBlocks.push({
      id: uid("block"),
      date,
      startTime,
      fullDay: false,
      note: note?.trim() || undefined,
      blockedAt: new Date().toISOString(),
    });
    addLogEntry({ actionType: "Slot", description: `${getAdminName()} blocked the slot on ${formatDateLong(date)} at ${formatTime(startTime)}.${note?.trim() ? ` Note: ${note.trim()}` : ""}`, after: "Blocked" });
  }
  writeDb(db);
}

export async function unblockSlot(
  date: string,
  startTime: string,
): Promise<void> {
  await wait(140);
  const db = readDb();
  const previous = db.slotBlocks.find((block) => block.date === date && !block.fullDay && block.startTime === startTime);
  db.slotBlocks = db.slotBlocks.filter(
    (block) =>
      !(block.date === date && !block.fullDay && block.startTime === startTime),
  );
  if (previous) addLogEntry({ actionType: "Slot", description: `${getAdminName()} unblocked the slot on ${formatDateLong(date)} at ${formatTime(startTime)}.${previous.note ? ` Note: ${previous.note}` : ""}`, before: "Blocked", after: "Available" });
  writeDb(db);
}

export async function blockFullDay(date: string, note?: string): Promise<void> {
  await wait(140);
  const db = readDb();
  db.slotBlocks = db.slotBlocks.filter(
    (block) => !(block.date === date && block.fullDay),
  );
  db.slotBlocks.push({
    id: uid("block"),
    date,
    fullDay: true,
    note: note?.trim() || undefined,
    blockedAt: new Date().toISOString(),
  });
  addLogEntry({ actionType: "Slot", description: `${getAdminName()} blocked the full day on ${formatDateLong(date)}.${note?.trim() ? ` Note: ${note.trim()}` : ""}`, before: "Available slots", after: "Full day blocked" });
  writeDb(db);
}

export async function unblockFullDay(date: string): Promise<void> {
  await wait(140);
  const db = readDb();
  const previous = db.slotBlocks.find((block) => block.date === date && block.fullDay);
  db.slotBlocks = db.slotBlocks.filter(
    (block) => !(block.date === date && block.fullDay),
  );
  if (previous) addLogEntry({ actionType: "Slot", description: `${getAdminName()} unblocked the full day on ${formatDateLong(date)}.${previous.note ? ` Note: ${previous.note}` : ""}`, before: "Full day blocked", after: "Available slots" });
  writeDb(db);
}

export async function getPendingCount(): Promise<number> {
  const db = readDb();
  return db.bookings.filter((booking) => booking.status === "Pending").length;
}

export function getBookingMessageValues(booking: Booking): {
  name: string;
  date: string;
  time: string;
  amount: string;
} {
  return {
    name: booking.name,
    date: formatDate(booking.date),
    time: formatSlotRange(booking.startTime, booking.endTime),
    amount: formatBDT(booking.amount),
  };
}

export function resetMockDatabase(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  notifyDataChanged();
}

export function getSlotRangeLabel(startTime: string, endTime: string): string {
  return formatSlotRange(startTime, endTime);
}

export function getTimeRange(startTime: string, endTime: string): [number, number] {
  return timeRange(startTime, endTime);
}
