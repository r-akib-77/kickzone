"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BadgePercent,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Unlock,
} from "lucide-react";
import type { Slot, SlotBlock, SlotConfig, SlotStatus } from "@/admin/data/types";
import {
  blockFullDay,
  blockSlot,
  getFullDayBlock,
  getSlotConfig,
  getSlotsForDate,
  saveSlotConfig,
  unblockFullDay,
  unblockSlot,
} from "@/admin/data/mockApi";
import {
  addDaysISO,
  formatDateLong,
  formatSlotRange,
  formatWeekday,
  todayISOInDhaka,
} from "@/admin/utils/format";
import {
  EmptyState,
  FormField,
  PageHeader,
  PageLoading,
  StatusBadge,
  type BadgeTone,
} from "@/admin/components/ui/Primitives";
import { Modal } from "@/admin/components/ui/Modal";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { useToast } from "@/admin/components/ui/Toast";
import { cn } from "@/admin/utils/format";

type Tab = "Slots" | "Setup";

const SLOT_TONE: Record<SlotStatus, BadgeTone> = {
  Available: "available",
  Pending: "pending",
  Booked: "confirmed",
  Regular: "regular",
  Blocked: "blocked",
};

export default function SlotManagementPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("Slots");
  const [date, setDate] = useState(todayISOInDhaka());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [config, setConfig] = useState<SlotConfig | null>(null);
  const [fullDayBlock, setFullDayBlock] = useState<SlotBlock | null>(null);
  const [loading, setLoading] = useState(true);
  const [dayLoading, setDayLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [blockTarget, setBlockTarget] = useState<Slot | null>(null);
  const [blockNote, setBlockNote] = useState("");
  const [blockBusy, setBlockBusy] = useState(false);
  const [unblockTarget, setUnblockTarget] = useState<Slot | null>(null);
  const [unblockBusy, setUnblockBusy] = useState(false);
  const [fullDayOpen, setFullDayOpen] = useState(false);
  const [fullDayNote, setFullDayNote] = useState("");
  const [fullDayBusy, setFullDayBusy] = useState(false);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState("");

  const loadDay = useCallback(async (targetDate: string, showSkeleton = false) => {
    if (showSkeleton) setDayLoading(true);
    try {
      const [items, fullBlock] = await Promise.all([
        getSlotsForDate(targetDate),
        getFullDayBlock(targetDate),
      ]);
      setSlots(items);
      setFullDayBlock(fullBlock ?? null);
    } catch {
      toast("Could not load slots for this date.", "error");
    } finally {
      setDayLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    setDayLoading(true);
    setLoadError("");
    Promise.all([
      getSlotConfig(),
      getSlotsForDate(date),
      getFullDayBlock(date),
    ])
      .then(([loadedConfig, loadedSlots, loadedFullDay]) => {
        if (!active) return;
        setConfig(loadedConfig);
        setSlots(loadedSlots);
        setFullDayBlock(loadedFullDay ?? null);
      })
      .catch(() => {
        if (active) {
          setLoadError("Could not load slot management. Please try again.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setDayLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [date]);

  const counts = useMemo(() => {
    return slots.reduce<Record<SlotStatus, number>>(
      (accumulator, slot) => {
        accumulator[slot.status] += 1;
        return accumulator;
      },
      {
        Available: 0,
        Pending: 0,
        Booked: 0,
        Regular: 0,
        Blocked: 0,
      },
    );
  }, [slots]);

  const changeDate = (nextDate: string) => {
    setDate(nextDate);
  };

  const handleBlock = async () => {
    if (!blockTarget) return;
    setBlockBusy(true);
    try {
      await blockSlot(date, blockTarget.startTime, blockNote);
      setBlockTarget(null);
      setBlockNote("");
      await loadDay(date);
      toast("Slot blocked.");
    } catch {
      toast("Could not block this slot.", "error");
    } finally {
      setBlockBusy(false);
    }
  };

  const handleUnblock = async () => {
    if (!unblockTarget) return;
    setUnblockBusy(true);
    try {
      await unblockSlot(date, unblockTarget.startTime);
      setUnblockTarget(null);
      await loadDay(date);
      toast("Slot unblocked.");
    } catch {
      toast("Could not unblock this slot.", "error");
    } finally {
      setUnblockBusy(false);
    }
  };

  const handleFullDay = async () => {
    setFullDayBusy(true);
    try {
      await blockFullDay(date, fullDayNote);
      setFullDayOpen(false);
      setFullDayNote("");
      await loadDay(date);
      toast("Full day blocked.");
    } catch {
      toast("Could not block the full day.", "error");
    } finally {
      setFullDayBusy(false);
    }
  };

  const handleUnblockFullDay = async () => {
    try {
      await unblockFullDay(date);
      await loadDay(date);
      toast("Full day unblocked.");
    } catch {
      toast("Could not unblock the full day.", "error");
    }
  };

  const updateConfig = <Key extends keyof SlotConfig>(
    key: Key,
    value: SlotConfig[Key],
  ) => {
    setConfig((current) => (current ? { ...current, [key]: value } : current));
    if (setupError) setSetupError("");
  };

  const handleSaveSetup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!config) return;
    setSetupError("");
    if (!config.openingTime || !config.closingTime) {
      setSetupError("Choose both opening and closing times.");
      return;
    }
    if (config.openingTime === config.closingTime) {
      setSetupError("Opening time and closing time cannot be the same.");
      return;
    }
    setSetupBusy(true);
    try {
      const saved = await saveSlotConfig(config);
      setConfig(saved);
      await loadDay(date);
      toast("Slot schedule saved.");
    } catch {
      toast("Could not save slot schedule.", "error");
    } finally {
      setSetupBusy(false);
    }
  };

  if (loading) return <PageLoading cards={3} />;

  if (loadError || !config) {
    return (
      <div>
        <PageHeader title="Slot Management" />
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load slots"
            description={loadError || "Please refresh the page."}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Slot Management"
        description="See every slot for a day. Block anything that should not be bookable, or update your regular opening hours and slot duration."
        action={
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setTab(tab === "Slots" ? "Setup" : "Slots")}
          >
            {tab === "Slots" ? (
              <Clock3 size={17} aria-hidden="true" />
            ) : (
              <RotateCcw size={17} aria-hidden="true" />
            )}
            {tab === "Slots" ? "Slot setup" : "Back to slots"}
          </button>
        }
      />

      <div className="admin-tabs mb-5" role="tablist" aria-label="Slot pages">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "Slots"}
          className="admin-tab"
          data-active={tab === "Slots"}
          onClick={() => setTab("Slots")}
        >
          Slots
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "Setup"}
          className="admin-tab"
          data-active={tab === "Setup"}
          onClick={() => setTab("Setup")}
        >
          Setup
        </button>
      </div>

      {tab === "Slots" ? (
        <div>
          <section className="admin-card mb-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() =>
                      changeDate(addDaysISO(date, -1))
                    }
                    aria-label="Previous day"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() =>
                      changeDate(addDaysISO(date, 1))
                    }
                    aria-label="Next day"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                </div>
                <div>
                  <label className="admin-label" htmlFor="slot-date">
                    Slots for
                  </label>
                  <DatePicker
                    id="slot-date"
                    value={date}
                    className="max-w-[220px]"
                    onChange={(nextDate) => {
                      if (nextDate) changeDate(nextDate);
                    }}
                  />
                  <p className="mt-1 text-xs text-[var(--admin-muted)]">
                    {formatDateLong(date)}
                  </p>
                </div>
                {date !== todayISOInDhaka() ? (
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    onClick={() => changeDate(todayISOInDhaka())}
                  >
                    Today
                  </button>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                {fullDayBlock ? (
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => void handleUnblockFullDay()}
                  >
                    <Unlock size={17} aria-hidden="true" />
                    Unblock full day
                  </button>
                ) : (
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger-outline"
                    onClick={() => {
                      setFullDayNote("");
                      setFullDayOpen(true);
                    }}
                  >
                    <CalendarX2 size={17} aria-hidden="true" />
                    Block full day
                  </button>
                )}
              </div>
            </div>

            {fullDayBlock ? (
              <div className="mt-3 admin-warning">
                <Lock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                  This full day is blocked
                  {fullDayBlock.note ? `: ${fullDayBlock.note}` : "."}
                </p>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--admin-border)] pt-4">
              {(
                ["Available", "Pending", "Booked", "Regular", "Blocked"] as const
              ).map((status) => (
                <span
                  key={status}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-muted)]"
                >
                  <StatusBadge tone={SLOT_TONE[status]}>{status}</StatusBadge>
                  <span className="font-semibold text-[var(--admin-text)]">
                    {counts[status]}
                  </span>
                </span>
              ))}
            </div>
          </section>

          <div className="mb-3 flex items-start gap-2 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3.5 py-2.5 text-sm text-[var(--admin-muted)]">
            <BadgePercent
              size={17}
              className="mt-0.5 shrink-0 text-[var(--admin-accent)]"
              aria-hidden="true"
            />
            <p>
              Prices, campaigns, and overrides are managed in{" "}
              <Link
                href="/admin/pricing"
                className="font-semibold text-[var(--admin-accent)] underline-offset-2 hover:underline"
              >
                Pricing &amp; Discounts
              </Link>
              .
            </p>
          </div>

          {dayLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="admin-card p-4">
                  <div className="admin-skeleton h-5 w-28" />
                  <div className="admin-skeleton mt-3 h-4 w-20" />
                  <div className="admin-skeleton mt-2 h-3 w-32" />
                </div>
              ))}
            </div>
          ) : slots.length === 0 ? (
            <div className="admin-card">
              <EmptyState
                icon={Clock3}
                title="No slots for this date"
                description="Check your opening and closing times in Slot setup."
              />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {slots.map((slot) => {
                const interactive =
                  slot.status === "Available" || slot.status === "Blocked";
                const content = (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug text-[var(--admin-text)]">
                        {formatSlotRange(slot.startTime, slot.endTime)}
                      </span>
                      <StatusBadge tone={SLOT_TONE[slot.status]}>
                        {slot.status}
                      </StatusBadge>
                    </div>
                    {slot.customerName ? (
                      <p className="mt-1 truncate text-xs font-medium text-[var(--admin-text)]">
                        {slot.customerName}
                        {slot.bookingId ? ` · ${slot.bookingId}` : ""}
                      </p>
                    ) : slot.note ? (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--admin-muted)]">
                        {slot.note}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[var(--admin-muted)]">
                        {slot.status === "Available"
                          ? "Tap to block"
                          : slot.status === "Blocked"
                            ? "Tap to unblock"
                            : ""}
                      </p>
                    )}
                  </>
                );

                if (interactive) {
                  return (
                    <button
                      type="button"
                      key={slot.startTime}
                      className={cn(
                        "admin-card p-4 text-left transition hover:border-[var(--admin-border-strong)]",
                        slot.status === "Available" &&
                          "hover:shadow-[var(--admin-shadow-lg)]",
                      )}
                      onClick={() => {
                        if (slot.status === "Available") {
                          setBlockNote("");
                          setBlockTarget(slot);
                        } else {
                          setUnblockTarget(slot);
                        }
                      }}
                      aria-label={
                        slot.status === "Available"
                          ? `Block ${formatSlotRange(
                              slot.startTime,
                              slot.endTime,
                            )}`
                          : `Unblock ${formatSlotRange(
                              slot.startTime,
                              slot.endTime,
                            )}`
                      }
                    >
                      {content}
                    </button>
                  );
                }

                return (
                  <div key={slot.startTime} className="admin-card p-4">
                    {content}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <form
          className="admin-card p-4 sm:p-5"
          onSubmit={handleSaveSetup}
          noValidate
        >
          <div className="border-b border-[var(--admin-border)] pb-4">
            <h2 className="admin-section-title">Slot schedule</h2>
            <p className="mt-1 text-sm text-[var(--admin-muted)]">
              These times control the slot grid. Use 00:00 for midnight.
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Opening time" htmlFor="setup-opening" required>
              <input
                id="setup-opening"
                type="time"
                className="admin-input"
                value={config.openingTime}
                onChange={(event) =>
                  updateConfig("openingTime", event.target.value)
                }
              />
            </FormField>
            <FormField label="Closing time" htmlFor="setup-closing" required>
              <input
                id="setup-closing"
                type="time"
                className="admin-input"
                value={config.closingTime}
                onChange={(event) =>
                  updateConfig("closingTime", event.target.value)
                }
              />
            </FormField>
            <FormField
              label="Slot duration"
              htmlFor="setup-duration"
              hint="Applies to new slot grids."
              required
            >
              <select
                id="setup-duration"
                className="admin-select"
                value={config.duration}
                onChange={(event) =>
                  updateConfig(
                    "duration",
                    Number(event.target.value) as 60 | 90,
                  )
                }
              >
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </FormField>
            <div className="flex items-end pb-1">
              <p className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3 py-2 text-xs leading-relaxed text-[var(--admin-muted)]">
                {slots.length} slots are currently generated for this day.
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3.5 py-2.5 text-sm text-[var(--admin-muted)]">
            <BadgePercent
              size={17}
              className="mt-0.5 shrink-0 text-[var(--admin-accent)]"
              aria-hidden="true"
            />
            <p>
              Prices, campaigns, and overrides are managed in{" "}
              <Link
                href="/admin/pricing"
                className="font-semibold text-[var(--admin-accent)] underline-offset-2 hover:underline"
              >
                Pricing &amp; Discounts
              </Link>
              . This page only controls the slot schedule.
            </p>
          </div>

          {setupError ? (
            <div
              className="mt-4 rounded-[10px] border border-[var(--admin-rejected-border)] bg-[var(--admin-rejected-bg)] px-3 py-2.5 text-sm font-medium text-[var(--admin-rejected-text)]"
              role="alert"
            >
              {setupError}
            </div>
          ) : null}

          <div className="mt-5 flex justify-end border-t border-[var(--admin-border)] pt-4">
            <button
              type="submit"
              className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
              disabled={setupBusy}
            >
              {setupBusy ? (
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                <Save size={17} aria-hidden="true" />
              )}
              {setupBusy ? "Saving…" : "Save slot schedule"}
            </button>
          </div>
        </form>
      )}

      <Modal
        open={Boolean(unblockTarget)}
        onClose={() => {
          if (!unblockBusy) setUnblockTarget(null);
        }}
        title="Unblock this slot?"
        description={
          unblockTarget
            ? `${formatDateLong(date)} · ${formatSlotRange(unblockTarget.startTime, unblockTarget.endTime)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
              onClick={() => setUnblockTarget(null)}
              disabled={unblockBusy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
              onClick={() => void handleUnblock()}
              disabled={unblockBusy}
            >
              {unblockBusy ? (
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                <Unlock size={17} aria-hidden="true" />
              )}
              {unblockBusy ? "Unblocking…" : "Unblock slot"}
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[var(--admin-muted)]">
          This slot will become available for new bookings.
        </p>
      </Modal>

      <Modal
        open={Boolean(blockTarget)}
        onClose={() => {
          if (!blockBusy) setBlockTarget(null);
        }}
        title="Block this slot?"
        description={
          blockTarget
            ? `${formatDateLong(date)} · ${formatSlotRange(
                blockTarget.startTime,
                blockTarget.endTime,
              )}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
              onClick={() => setBlockTarget(null)}
              disabled={blockBusy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-danger admin-btn-block sm:w-auto"
              onClick={() => void handleBlock()}
              disabled={blockBusy}
            >
              {blockBusy ? (
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                <Lock size={17} aria-hidden="true" />
              )}
              {blockBusy ? "Blocking…" : "Block slot"}
            </button>
          </>
        }
      >
        <FormField
          label="Note (optional)"
          htmlFor="block-note"
          hint="For example: maintenance, private event, or repair."
        >
          <textarea
            id="block-note"
            className="admin-textarea"
            placeholder="Add a short note"
            value={blockNote}
            onChange={(event) => setBlockNote(event.target.value)}
          />
        </FormField>
      </Modal>

      <Modal
        open={fullDayOpen}
        onClose={() => {
          if (!fullDayBusy) setFullDayOpen(false);
        }}
        title="Block the full day?"
        description={`${formatWeekday(date)} · ${formatDateLong(date)}`}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
              onClick={() => setFullDayOpen(false)}
              disabled={fullDayBusy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-danger admin-btn-block sm:w-auto"
              onClick={() => void handleFullDay()}
              disabled={fullDayBusy}
            >
              {fullDayBusy ? (
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                <CalendarX2 size={17} aria-hidden="true" />
              )}
              {fullDayBusy ? "Blocking…" : "Block full day"}
            </button>
          </>
        }
      >
        <div className="admin-warning mb-4">
          <Lock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>Every slot on this day will stop accepting new bookings.</p>
        </div>
        <FormField
          label="Note (optional)"
          htmlFor="full-day-note"
          hint="For example: corporate tournament."
        >
          <textarea
            id="full-day-note"
            className="admin-textarea"
            placeholder="Add a short note"
            value={fullDayNote}
            onChange={(event) => setFullDayNote(event.target.value)}
          />
        </FormField>
      </Modal>
    </div>
  );
}
