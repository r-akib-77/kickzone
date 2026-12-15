"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Booking, BookingStatus } from "@/admin/data/types";
import { cancelBooking, getBookings } from "@/admin/data/mockApi";
import {
  formatBDT,
  formatDateLong,
  formatSlotRange,
  cn,
} from "@/admin/utils/format";
import {
  EmptyState,
  PageHeader,
  PageLoading,
  Pagination,
  StatusBadge,
  type BadgeTone,
} from "@/admin/components/ui/Primitives";
import { ConfirmDialog } from "@/admin/components/ui/Modal";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { useToast } from "@/admin/components/ui/Toast";
import { BookingDetailsDrawer } from "@/admin/components/bookings/BookingDetailsDrawer";
import { ManualBookingModal } from "@/admin/components/bookings/ManualBookingModal";

const PAGE_SIZE = 8;

type StatusFilter = "All" | BookingStatus;

const STATUS_TONE: Record<BookingStatus, BadgeTone> = {
  Pending: "pending",
  Confirmed: "confirmed",
  Rejected: "rejected",
  Cancelled: "cancelled",
};

interface Filters {
  from: string;
  to: string;
  status: StatusFilter;
  search: string;
}

const DEFAULT_FILTERS: Filters = {
  from: "",
  to: "",
  status: "All",
  search: "",
};

export default function AllBookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setBookings(await getBookings());
    } catch {
      setLoadError("Could not load bookings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.from) count += 1;
    if (filters.to) count += 1;
    if (filters.status !== "All") count += 1;
    if (filters.search.trim()) count += 1;
    return count;
  }, [filters]);

  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (filters.from && booking.date < filters.from) return false;
      if (filters.to && booking.date > filters.to) return false;
      if (filters.status !== "All" && booking.status !== filters.status) {
        return false;
      }
      if (search) {
        const haystack =
          `${booking.id} ${booking.name} ${booking.phone} ${booking.trxId ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });
  }, [bookings, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const updateFilter = <Key extends keyof Filters>(
    key: Key,
    value: Filters[Key],
  ) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const handleCancel = async (reason: string) => {
    if (!cancelTarget) return;
    setCancelBusy(true);
    try {
      const cancelled = await cancelBooking(cancelTarget.id, reason);
      if (!cancelled) {
        toast("Booking could not be found.", "error");
        return;
      }
      setCancelTarget(null);
      setSelected(null);
      await load();
      toast("Booking cancelled.");
    } catch {
      toast("Could not cancel the booking.", "error");
    } finally {
      setCancelBusy(false);
    }
  };

  const handleManualSaved = (booking: Booking) => {
    setBookings((current) => [booking, ...current]);
    setFilters(DEFAULT_FILTERS);
    setPage(1);
    setManualOpen(false);
  };

  if (loading) return <PageLoading cards={4} />;

  const filterPanel = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label className="admin-label" htmlFor="booking-from">
          From date
        </label>
        <DatePicker
          id="booking-from"
          value={filters.from}
          clearable
          placeholder="Any date"
          onChange={(nextFrom) => updateFilter("from", nextFrom)}
        />
      </div>
      <div>
        <label className="admin-label" htmlFor="booking-to">
          To date
        </label>
        <DatePicker
          id="booking-to"
          value={filters.to}
          min={filters.from || undefined}
          clearable
          placeholder="Any date"
          onChange={(nextTo) => updateFilter("to", nextTo)}
        />
      </div>
      <div>
        <label className="admin-label" htmlFor="booking-status">
          Status
        </label>
        <select
          id="booking-status"
          className="admin-select"
          value={filters.status}
          onChange={(event) =>
            updateFilter("status", event.target.value as StatusFilter)
          }
        >
          <option value="All">All statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Rejected">Rejected</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>
      <div>
        <label className="admin-label" htmlFor="booking-search">
          Search
        </label>
        <div className="relative">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-faint)]"
            aria-hidden="true"
          />
          <input
            id="booking-search"
            type="search"
            className="admin-input admin-input-search pl-9"
            placeholder="Name, phone or TrxID"
            value={filters.search}
            onChange={(event) => updateFilter("search", event.target.value)}
          />
        </div>
      </div>
      {activeFilterCount > 0 ? (
        <div className="flex items-center sm:col-span-2 lg:col-span-4">
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            onClick={() => setFilters(DEFAULT_FILTERS)}
          >
            <X size={15} aria-hidden="true" />
            Clear filters
          </button>
        </div>
      ) : null}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="All Bookings"
        description="Find any booking, check its history, add a manual booking or cancel a slot."
        action={
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setManualOpen(true)}
          >
            <Plus size={18} aria-hidden="true" />
            Add manual booking
          </button>
        }
      />

      {loadError ? (
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load bookings"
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
          <section className="admin-card mb-4 hidden p-4 lg:block">
            {filterPanel}
          </section>

          <div className="mb-4 flex items-center gap-2 lg:hidden">
            <button
              type="button"
              className="admin-btn admin-btn-secondary flex-1"
              onClick={() => setFiltersOpen((value) => !value)}
              aria-expanded={filtersOpen}
              aria-controls="mobile-booking-filters"
            >
              <SlidersHorizontal size={17} aria-hidden="true" />
              Filters
              {activeFilterCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--admin-accent)] px-1.5 text-[10px] font-bold text-[var(--admin-accent-contrast)]">
                  {activeFilterCount}
                </span>
              ) : null}
              <ChevronDown
                size={16}
                className={cn(
                  "ml-auto transition-transform",
                  filtersOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>
            {activeFilterCount > 0 ? (
              <button
                type="button"
                className="admin-btn admin-btn-ghost px-3"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                aria-label="Clear filters"
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {filtersOpen ? (
            <section
              id="mobile-booking-filters"
              className="admin-card mb-4 p-4 lg:hidden"
            >
              {filterPanel}
            </section>
          ) : null}

          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-[var(--admin-muted)]">
              {filtered.length} booking{filtered.length === 1 ? "" : "s"}
              {activeFilterCount > 0 ? " match your filters" : ""}
            </p>
            <p className="hidden text-xs text-[var(--admin-faint)] sm:block">
              Updated just now
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="admin-card">
              <EmptyState
                icon={CalendarDays}
                title="No bookings found"
                description="Try changing the date range, status or search."
                action={
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                  >
                    Clear filters
                  </button>
                }
              />
            </div>
          ) : (
            <>
              <div className="admin-card hidden overflow-hidden xl:block">
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Slot time</th>
                        <th>Amount</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((booking) => {
                        const canCancel =
                          booking.status === "Pending" ||
                          booking.status === "Confirmed";
                        return (
                          <tr key={booking.id}>
                            <td className="whitespace-nowrap font-mono text-xs font-semibold">
                              {booking.id}
                            </td>
                            <td>
                              <p className="font-semibold">{booking.name}</p>
                              <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                                {booking.phone}
                              </p>
                              {booking.isRegular ? (
                                <StatusBadge tone="regular" className="mt-1">
                                  Regular
                                </StatusBadge>
                              ) : null}
                            </td>
                            <td className="whitespace-nowrap">
                              {formatDateLong(booking.date)}
                            </td>
                            <td className="whitespace-nowrap">
                              {formatSlotRange(
                                booking.startTime,
                                booking.endTime,
                              )}
                            </td>
                            <td className="whitespace-nowrap font-semibold">
                              {formatBDT(booking.amount)}
                            </td>
                            <td>
                              <p>{booking.paymentMethod}</p>
                              <p className="mt-0.5 max-w-[110px] truncate font-mono text-[11px] text-[var(--admin-muted)]">
                                {booking.trxId ?? "—"}
                              </p>
                            </td>
                            <td>
                              <StatusBadge tone={STATUS_TONE[booking.status]}>
                                {booking.status}
                              </StatusBadge>
                            </td>
                            <td>
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  className="admin-btn admin-btn-secondary admin-btn-sm"
                                  onClick={() => setSelected(booking)}
                                >
                                  View
                                </button>
                                {canCancel ? (
                                  <button
                                    type="button"
                                    className="admin-btn admin-btn-danger-outline admin-btn-sm"
                                    onClick={() => setCancelTarget(booking)}
                                  >
                                    Cancel
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 pb-4">
                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    totalItems={filtered.length}
                    onPageChange={setPage}
                  />
                </div>
              </div>

              <div className="grid gap-3 xl:hidden">
                {visible.map((booking) => {
                  const canCancel =
                    booking.status === "Pending" ||
                    booking.status === "Confirmed";
                  return (
                    <article key={booking.id} className="admin-card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-mono text-[11px] font-semibold text-[var(--admin-muted)]">
                              {booking.id}
                            </p>
                            <StatusBadge tone={STATUS_TONE[booking.status]}>
                              {booking.status}
                            </StatusBadge>
                            {booking.isRegular ? (
                              <StatusBadge tone="regular">Regular</StatusBadge>
                            ) : null}
                          </div>
                          <h2 className="mt-1.5 truncate text-base font-semibold">
                            {booking.name}
                          </h2>
                        </div>
                        <p className="shrink-0 text-right text-base font-bold">
                          {formatBDT(booking.amount)}
                        </p>
                      </div>

                      <a
                        href={`tel:${booking.phone}`}
                        className="mt-1 inline-flex min-h-7 items-center gap-1.5 text-sm text-[var(--admin-muted)]"
                      >
                        <Phone size={14} aria-hidden="true" />
                        {booking.phone}
                      </a>

                      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--admin-border)] pt-3">
                        <div>
                          <p className="text-[11px] text-[var(--admin-muted)]">
                            Date
                          </p>
                          <p className="mt-0.5 text-sm font-semibold">
                            {formatDateLong(booking.date)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[var(--admin-muted)]">
                            Slot
                          </p>
                          <p className="mt-0.5 text-sm font-semibold">
                            {formatSlotRange(
                              booking.startTime,
                              booking.endTime,
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[var(--admin-muted)]">
                            Payment
                          </p>
                          <p className="mt-0.5 text-sm font-semibold">
                            {booking.paymentMethod}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] text-[var(--admin-muted)]">
                            TrxID
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs font-semibold">
                            {booking.trxId ?? "—"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex gap-2 border-t border-[var(--admin-border)] pt-3">
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary admin-btn-sm flex-1"
                          onClick={() => setSelected(booking)}
                        >
                          View details
                        </button>
                        {canCancel ? (
                          <button
                            type="button"
                            className="admin-btn admin-btn-danger-outline admin-btn-sm flex-1"
                            onClick={() => setCancelTarget(booking)}
                          >
                            Cancel
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
                <div className="admin-card px-4 pb-4">
                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    totalItems={filtered.length}
                    onPageChange={setPage}
                  />
                </div>
              </div>
            </>
          )}
        </>
      )}

      <BookingDetailsDrawer
        booking={selected}
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      />

      <ManualBookingModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onSaved={handleManualSaved}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelBusy) setCancelTarget(null);
        }}
        onConfirm={handleCancel}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `${cancelTarget.name} · ${formatDateLong(
                cancelTarget.date,
              )} · ${formatSlotRange(
                cancelTarget.startTime,
                cancelTarget.endTime,
              )}`
            : undefined
        }
        confirmLabel="Cancel booking"
        requireReason
        reasonLabel="Why is this booking being cancelled?"
        reasonPlaceholder="For example: Customer called to cancel."
        busy={cancelBusy}
      />
    </div>
  );
}
