"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  Repeat2,
  SkipForward,
  Square,
} from "lucide-react";
import type { RegularBooking } from "@/admin/data/types";
import {
  getRegularBookings,
  getRegularDueSummary,
} from "@/admin/data/mockApi";
import {
  formatBDT,
  formatDateLong,
  formatSlotRange,
} from "@/admin/utils/format";
import {
  EmptyState,
  PageHeader,
  PageLoading,
  StatusBadge,
} from "@/admin/components/ui/Primitives";
import { useToast } from "@/admin/components/ui/Toast";
import { AddRegularBookingModal } from "@/admin/components/regular/AddRegularBookingModal";
import { EditRegularBookingModal } from "@/admin/components/regular/EditRegularBookingModal";
import {
  EndRegularModal,
  PaymentTrackingModal,
  SkipWeekModal,
} from "@/admin/components/regular/RegularActionDialogs";

type Tab = "Active" | "Ended";

export default function RegularBookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<RegularBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<Tab>("Active");
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<RegularBooking | null>(null);
  const [skipTarget, setSkipTarget] = useState<RegularBooking | null>(null);
  const [endTarget, setEndTarget] = useState<RegularBooking | null>(null);
  const [paymentsTarget, setPaymentsTarget] =
    useState<RegularBooking | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setBookings(await getRegularBookings());
    } catch {
      setLoadError("Could not load regular bookings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      setBookings(await getRegularBookings());
    } catch {
      toast("Could not refresh regular bookings.", "error");
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeBookings = useMemo(
    () => bookings.filter((booking) => booking.status === "Active"),
    [bookings],
  );
  const endedBookings = useMemo(
    () => bookings.filter((booking) => booking.status === "Ended"),
    [bookings],
  );
  const dueSummary = useMemo(
    () => getRegularDueSummary(bookings),
    [bookings],
  );
  const visible = tab === "Active" ? activeBookings : endedBookings;

  const closeDetailsMenu = (
    event: React.MouseEvent<HTMLButtonElement>,
  ): void => {
    event.currentTarget.closest("details")?.removeAttribute("open");
  };

  const handlePaymentUpdated = (updated: RegularBooking) => {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === updated.id ? updated : booking,
      ),
    );
    setPaymentsTarget(updated);
  };

  if (loading) return <PageLoading cards={3} />;

  return (
    <div>
      <PageHeader
        title="Regular Bookings"
        description="Weekly teams, their due payments, and every change to their standing slot."
        action={
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setAddOpen(true)}
          >
            <Plus size={18} aria-hidden="true" />
            Add regular booking
          </button>
        }
      />

      {loadError ? (
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load regular bookings"
            description={loadError}
            action={
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => void load()}
              >
                Try again
              </button>
            }
          />
        </div>
      ) : (
        <>
          <section
            className="admin-card mb-5 p-4 sm:p-5"
            style={{
              background: "var(--admin-accent-soft)",
              borderColor: "var(--admin-confirmed-border)",
            }}
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--admin-accent)]">
                  Regular payments
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--admin-text)] sm:text-2xl">
                  Total due: {formatBDT(dueSummary.total)}
                </h2>
                <p className="mt-1 text-sm text-[var(--admin-muted)]">
                  {dueSummary.teams.length > 0
                    ? `from ${dueSummary.teams.length} team${
                        dueSummary.teams.length === 1 ? "" : "s"
                      }`
                    : "Every active team is up to date."}
                </p>
              </div>
              {dueSummary.teams.length > 0 ? (
                <StatusBadge tone="due">Payment due</StatusBadge>
              ) : (
                <StatusBadge tone="paid">
                  <CheckCircle2 size={12} aria-hidden="true" />
                  All paid
                </StatusBadge>
              )}
            </div>

            {dueSummary.teams.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {dueSummary.teams.map((team) => (
                  <span
                    key={team.id}
                    className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[var(--admin-confirmed-border)] bg-[var(--admin-card)] px-3 text-xs font-medium text-[var(--admin-text)]"
                  >
                    {team.teamName}
                    <span className="font-bold text-[var(--admin-pending-text)]">
                      {formatBDT(team.due)}
                    </span>
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <div className="mb-4 flex items-center justify-between gap-3">
            <div
              className="admin-segmented"
              role="tablist"
              aria-label="Regular booking status"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "Active"}
                className="admin-segment"
                data-active={tab === "Active"}
                onClick={() => setTab("Active")}
              >
                Active ({activeBookings.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "Ended"}
                className="admin-segment"
                data-active={tab === "Ended"}
                onClick={() => setTab("Ended")}
              >
                Ended ({endedBookings.length})
              </button>
            </div>
            <p className="hidden text-xs text-[var(--admin-faint)] sm:block">
              {tab === "Active" ? "Ongoing weekly slots" : "Past regular slots"}
            </p>
          </div>

          {visible.length === 0 ? (
            <div className="admin-card">
              <EmptyState
                icon={tab === "Active" ? Repeat2 : CalendarDays}
                title={
                  tab === "Active"
                    ? "No regular bookings yet"
                    : "No ended regular bookings"
                }
                description={
                  tab === "Active"
                    ? "Add a team that plays the same slot every week."
                    : "Regular bookings you end will appear here."
                }
                action={
                  tab === "Active" ? (
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={() => setAddOpen(true)}
                    >
                      <Plus size={17} aria-hidden="true" />
                      Add regular booking
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {visible.map((booking) => {
                const due = booking.payments
                  .filter((payment) => payment.status === "Due")
                  .reduce((sum) => sum + booking.price, 0);
                const hasDue = due > 0;

                return (
                  <article key={booking.id} className="admin-card p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--admin-regular-bg)] text-sm font-bold text-[var(--admin-regular-text)]">
                          {booking.teamName.slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-semibold text-[var(--admin-text)] sm:text-lg">
                            {booking.teamName}
                          </h2>
                          <a
                            href={`tel:${booking.phone}`}
                            className="mt-1 inline-flex min-h-7 items-center gap-1.5 text-sm text-[var(--admin-muted)] hover:text-[var(--admin-accent)]"
                          >
                            <Phone size={14} aria-hidden="true" />
                            {booking.phone}
                          </a>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        {booking.status === "Ended" ? (
                          <StatusBadge tone="ended">Ended</StatusBadge>
                        ) : hasDue ? (
                          <StatusBadge tone="due">Due</StatusBadge>
                        ) : (
                          <StatusBadge tone="paid">Paid</StatusBadge>
                        )}
                        {hasDue ? (
                          <span className="text-xs font-semibold text-[var(--admin-pending-text)]">
                            {formatBDT(due)} due
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--admin-border)] pt-4 text-sm">
                      <div>
                        <p className="text-[11px] font-medium text-[var(--admin-muted)]">
                          Day
                        </p>
                        <p className="mt-0.5 font-semibold">{booking.day}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-[var(--admin-muted)]">
                          Time
                        </p>
                        <p className="mt-0.5 font-semibold">
                          {formatSlotRange(booking.startTime, booking.endTime)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-[var(--admin-muted)]">
                          Price per slot
                        </p>
                        <p className="mt-0.5 font-semibold">
                          {formatBDT(booking.price)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-[var(--admin-muted)]">
                          Started
                        </p>
                        <p className="mt-0.5 font-semibold">
                          {formatDateLong(booking.startDate)}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-[11px] font-medium text-[var(--admin-muted)]">
                          End date
                        </p>
                        <p className="mt-0.5 font-semibold">
                          {booking.endDate
                            ? formatDateLong(booking.endDate)
                            : "No end date"}
                        </p>
                      </div>
                    </div>

                    {booking.endReason ? (
                      <p className="mt-3 text-xs leading-relaxed text-[var(--admin-muted)]">
                        <span className="font-semibold text-[var(--admin-text)]">
                          Ending reason:
                        </span>{" "}
                        {booking.endReason}
                      </p>
                    ) : null}

                    {booking.skippedDates.length > 0 ? (
                      <p className="mt-3 text-xs text-[var(--admin-muted)]">
                        {booking.skippedDates.length} skipped date
                        {booking.skippedDates.length === 1 ? "" : "s"} on record.
                      </p>
                    ) : null}

                    {booking.status === "Active" ? (
                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--admin-border)] pt-4 sm:grid-cols-3">
                        <button
                          type="button"
                          className="admin-btn admin-btn-soft admin-btn-sm"
                          onClick={() => setPaymentsTarget(booking)}
                        >
                          <ReceiptText size={16} aria-hidden="true" />
                          Payments
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => setEditTarget(booking)}
                        >
                          <Pencil size={16} aria-hidden="true" />
                          Edit
                        </button>
                        <details className="relative col-span-2 sm:col-span-1">
                          <summary className="admin-btn admin-btn-secondary admin-btn-sm flex w-full cursor-pointer list-none items-center justify-center gap-2 [&::-webkit-details-marker]:hidden">
                            <MoreHorizontal size={16} aria-hidden="true" />
                            More
                            <ChevronDown size={14} aria-hidden="true" />
                          </summary>
                          <div className="absolute bottom-full left-0 right-0 z-20 mb-1 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-1 shadow-[var(--admin-shadow-lg)] sm:left-auto sm:right-0 sm:w-52">
                            <button
                              type="button"
                              className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium hover:bg-[var(--admin-card-muted)]"
                              onClick={(event) => {
                                closeDetailsMenu(event);
                                setSkipTarget(booking);
                              }}
                            >
                              <SkipForward size={16} aria-hidden="true" />
                              Skip a week
                            </button>
                            <button
                              type="button"
                              className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-[var(--admin-rejected-text)] hover:bg-[var(--admin-rejected-bg)]"
                              onClick={(event) => {
                                closeDetailsMenu(event);
                                setEndTarget(booking);
                              }}
                            >
                              <Square size={15} aria-hidden="true" />
                              End booking
                            </button>
                          </div>
                        </details>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <AddRegularBookingModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={() => {
          setTab("Active");
          void refresh();
        }}
      />
      <EditRegularBookingModal
        booking={editTarget}
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        onSaved={() => void refresh()}
      />
      <SkipWeekModal
        booking={skipTarget}
        open={Boolean(skipTarget)}
        onClose={() => setSkipTarget(null)}
        onSaved={() => void refresh()}
      />
      <EndRegularModal
        booking={endTarget}
        open={Boolean(endTarget)}
        onClose={() => setEndTarget(null)}
        onSaved={() => {
          setTab("Active");
          void refresh();
        }}
      />
      <PaymentTrackingModal
        booking={paymentsTarget}
        open={Boolean(paymentsTarget)}
        onClose={() => setPaymentsTarget(null)}
        onUpdated={handlePaymentUpdated}
      />
    </div>
  );
}
