"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Ban,
  CalendarCheck2,
  CalendarDays,
  FileDown,
  FileSpreadsheet,
  Printer,
  Repeat2,
  Smartphone,
  Wallet,
  XCircle,
} from "lucide-react";
import type {
  Booking,
  RegularBooking,
} from "@/admin/data/types";
import {
  getBookings,
  getRegularBookings,
  getRegularDueSummary,
  getSettings,
} from "@/admin/data/mockApi";
import {
  addDaysISO,
  formatBDT,
  formatDate,
  formatDateLong,
  formatMonth,
  formatSlotRange,
  formatTime,
  formatWeekday,
  getMonthEnd,
  todayISOInDhaka,
} from "@/admin/utils/format";
import { downloadCsv } from "@/admin/utils/csv";
import {
  BarChart,
  EmptyState,
  PageHeader,
  PageLoading,
  StatCard,
} from "@/admin/components/ui/Primitives";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { useToast } from "@/admin/components/ui/Toast";

type PeriodMode = "day" | "month" | "year" | "custom";

interface BreakdownRow {
  key: string;
  label: string;
  detail: string;
  count: number;
  income: number;
}

const DAY_ORDER = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function sumConfirmed(bookings: Booking[]): number {
  return bookings
    .filter((booking) => booking.status === "Confirmed")
    .reduce((sum, booking) => sum + booking.amount, 0);
}

export default function ReportsPage() {
  const { toast } = useToast();
  const today = todayISOInDhaka();
  const currentMonth = today.slice(0, 7);
  const currentYear = today.slice(0, 4);
  const [mode, setMode] = useState<PeriodMode>("month");
  const [dayDate, setDayDate] = useState(today);
  const [monthValue, setMonthValue] = useState(currentMonth);
  const [yearValue, setYearValue] = useState(currentYear);
  const [customFrom, setCustomFrom] = useState(addDaysISO(today, -30));
  const [customTo, setCustomTo] = useState(today);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [regularBookings, setRegularBookings] = useState<RegularBooking[]>([]);
  const [turfName, setTurfName] = useState("KickZone");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [loadedBookings, loadedRegulars, settings] = await Promise.all([
        getBookings(),
        getRegularBookings(),
        getSettings(),
      ]);
      setBookings(loadedBookings);
      setRegularBookings(loadedRegulars);
      setTurfName(settings.turf.name);
    } catch {
      setLoadError("Could not load report data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const range = useMemo(() => {
    if (mode === "day") {
      return { from: dayDate, to: dayDate, valid: Boolean(dayDate) };
    }
    if (mode === "month") {
      return {
        from: `${monthValue}-01`,
        to: getMonthEnd(`${monthValue}-01`),
        valid: Boolean(monthValue),
      };
    }
    if (mode === "year") {
      return {
        from: `${yearValue}-01-01`,
        to: `${yearValue}-12-31`,
        valid: Boolean(yearValue),
      };
    }
    return {
      from: customFrom,
      to: customTo,
      valid: Boolean(customFrom && customTo && customFrom <= customTo),
    };
  }, [mode, dayDate, monthValue, yearValue, customFrom, customTo]);

  const periodBookings = useMemo(() => {
    if (!range.valid) return [];
    return bookings
      .filter(
        (booking) =>
          booking.date >= range.from && booking.date <= range.to,
      )
      .sort((a, b) => {
        const byDate = a.date.localeCompare(b.date);
        if (byDate !== 0) return byDate;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [bookings, range]);

  const stats = useMemo(() => {
    const confirmed = periodBookings.filter(
      (booking) => booking.status === "Confirmed",
    );
    const totalIncome = sumConfirmed(periodBookings);
    const bkashIncome = confirmed
      .filter((booking) => booking.paymentMethod === "bKash")
      .reduce((sum, booking) => sum + booking.amount, 0);
    const cashIncome = confirmed
      .filter((booking) => booking.paymentMethod === "Cash")
      .reduce((sum, booking) => sum + booking.amount, 0);
    const regularIncome = confirmed
      .filter((booking) => booking.isRegular)
      .reduce((sum, booking) => sum + booking.amount, 0);
    const dueSummary = getRegularDueSummary(regularBookings);

    return {
      totalIncome,
      totalBookings: periodBookings.length,
      cancelled: periodBookings.filter(
        (booking) => booking.status === "Cancelled",
      ).length,
      rejected: periodBookings.filter(
        (booking) => booking.status === "Rejected",
      ).length,
      bkashIncome,
      cashIncome,
      regularIncome,
      totalDues: dueSummary.total,
    };
  }, [periodBookings, regularBookings]);

  const busiestSlots = useMemo(() => {
    const counts = new Map<string, number>();
    periodBookings
      .filter((booking) => booking.status === "Confirmed")
      .forEach((booking) => {
        counts.set(booking.startTime, (counts.get(booking.startTime) ?? 0) + 1);
      });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([startTime, value]) => ({
        label: formatTime(startTime),
        value,
      }));
  }, [periodBookings]);

  const busiestDays = useMemo(() => {
    const counts = new Map<string, number>();
    periodBookings
      .filter((booking) => booking.status === "Confirmed")
      .forEach((booking) => {
        const day = formatWeekday(booking.date);
        counts.set(day, (counts.get(day) ?? 0) + 1);
      });
    return DAY_ORDER.map((day) => ({
      label: day,
      value: counts.get(day) ?? 0,
    }));
  }, [periodBookings]);

  const breakdown = useMemo<BreakdownRow[]>(() => {
    if (mode === "day") {
      return periodBookings.map((booking) => ({
        key: booking.id,
        label: booking.name,
        detail: `#${booking.id} · ${formatSlotRange(
          booking.startTime,
          booking.endTime,
        )} · ${booking.status}`,
        count: 1,
        income: booking.status === "Confirmed" ? booking.amount : 0,
      }));
    }

    if (mode === "year") {
      return MONTHS.map((month, index) => {
        const monthKey = `${yearValue}-${String(index + 1).padStart(2, "0")}`;
        const monthBookings = periodBookings.filter((booking) =>
          booking.date.startsWith(monthKey),
        );
        return {
          key: monthKey,
          label: month,
          detail: yearValue,
          count: monthBookings.length,
          income: sumConfirmed(monthBookings),
        };
      });
    }

    const groups = new Map<string, Booking[]>();
    periodBookings.forEach((booking) => {
      groups.set(booking.date, [
        ...(groups.get(booking.date) ?? []),
        booking,
      ]);
    });
    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, dayBookings]) => ({
        key: date,
        label: formatDate(date),
        detail: formatWeekday(date),
        count: dayBookings.length,
        income: sumConfirmed(dayBookings),
      }));
  }, [mode, periodBookings, yearValue]);

  const periodLabel = useMemo(() => {
    if (mode === "day") return formatDateLong(dayDate);
    if (mode === "month") return formatMonth(`${monthValue}-01`);
    if (mode === "year") return yearValue;
    if (!range.valid) return "Choose a valid date range";
    return `${formatDate(customFrom)} – ${formatDate(customTo)}`;
  }, [mode, dayDate, monthValue, yearValue, customFrom, customTo, range.valid]);

  const firstColumnLabel =
    mode === "day" ? "Booking" : mode === "year" ? "Month" : "Date";

  const handleExportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ["KickZone booking report"],
      ["Period", periodLabel],
      [],
      ["Total income (BDT)", stats.totalIncome],
      ["Total bookings", stats.totalBookings],
      ["Cancelled", stats.cancelled],
      ["Rejected", stats.rejected],
      ["bKash income (BDT)", stats.bkashIncome],
      ["Cash income (BDT)", stats.cashIncome],
      ["Regular income (BDT)", stats.regularIncome],
      ["Total dues (BDT)", stats.totalDues],
      [],
      [firstColumnLabel, "Details", "Bookings", "Income (BDT)"],
      ...breakdown.map((row) => [
        row.label,
        row.detail,
        row.count,
        row.income,
      ]),
      ["Grand total", "", stats.totalBookings, stats.totalIncome],
    ];
    downloadCsv(
      `kickzone-report-${mode}-${range.from || "all"}.csv`,
      rows,
    );
    toast("CSV report downloaded.");
  };

  const years = useMemo(
    () =>
      Array.from({ length: 5 }, (_, index) =>
        String(Number(currentYear) - index),
      ),
    [currentYear],
  );

  if (loading) return <PageLoading cards={4} />;

  if (loadError) {
    return (
      <div>
        <PageHeader title="Reports" />
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load reports"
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
      </div>
    );
  }

  return (
    <div>
      <div className="admin-no-print">
        <PageHeader
          title="Reports"
          description="Income, bookings and busy times for the period you choose."
          action={
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={handleExportCsv}
              >
                <FileSpreadsheet size={17} aria-hidden="true" />
                Download CSV
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() =>
                  toast(
                    "PDF export is a placeholder. Use Print → Save as PDF.",
                    "info",
                  )
                }
              >
                <FileDown size={17} aria-hidden="true" />
                Download PDF
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary col-span-2 sm:col-span-1"
                onClick={() => window.print()}
              >
                <Printer size={17} aria-hidden="true" />
                Print
              </button>
            </div>
          }
        />

        <section className="admin-card mb-5 p-4">
          <p className="admin-label">Period</p>
          <div
            className="admin-segmented flex-wrap"
            role="group"
            aria-label="Report period"
          >
            {(
              [
                ["day", "Day"],
                ["month", "Month"],
                ["year", "Year"],
                ["custom", "Custom range"],
              ] as Array<[PeriodMode, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="admin-segment"
                data-active={mode === value}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            {mode === "day" ? (
              <div>
                <label className="admin-label" htmlFor="report-day">
                  Choose a day
                </label>
                <DatePicker
                  id="report-day"
                  value={dayDate}
                  className="max-w-[240px]"
                  onChange={setDayDate}
                />
              </div>
            ) : mode === "month" ? (
              <div>
                <label className="admin-label" htmlFor="report-month">
                  Choose a month
                </label>
                <DatePicker
                  id="report-month"
                  mode="month"
                  value={monthValue}
                  className="max-w-[240px]"
                  onChange={setMonthValue}
                />
              </div>
            ) : mode === "year" ? (
              <div>
                <label className="admin-label" htmlFor="report-year">
                  Choose a year
                </label>
                <select
                  id="report-year"
                  className="admin-select max-w-[160px]"
                  value={yearValue}
                  onChange={(event) => setYearValue(event.target.value)}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="admin-label" htmlFor="report-from">
                    From
                  </label>
                  <DatePicker
                    id="report-from"
                    value={customFrom}
                    className="max-w-[240px]"
                    clearable
                    onChange={setCustomFrom}
                  />
                </div>
                <div>
                  <label className="admin-label" htmlFor="report-to">
                    To
                  </label>
                  <DatePicker
                    id="report-to"
                    value={customTo}
                    min={customFrom || undefined}
                    className="max-w-[240px]"
                    clearable
                    onChange={setCustomTo}
                  />
                </div>
              </>
            )}
            <div className="flex min-h-11 items-center gap-2 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3 text-sm text-[var(--admin-muted)]">
              <CalendarDays size={16} aria-hidden="true" />
              {periodLabel}
            </div>
          </div>

          {!range.valid ? (
            <div className="mt-4 admin-warning" role="alert">
              <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>Please choose a valid date range to see the report.</p>
            </div>
          ) : null}
        </section>
      </div>

      <div id="admin-report-print">
        <div className="admin-print-only mb-5">
          <h1 className="admin-page-heading">
            {turfName} · Booking report
          </h1>
          <p className="mt-1 text-sm text-[var(--admin-muted)]">{periodLabel}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Total income"
            value={formatBDT(stats.totalIncome)}
            icon={Wallet}
            helper="Confirmed bookings"
          />
          <StatCard
            label="Total bookings"
            value={stats.totalBookings}
            icon={CalendarCheck2}
            helper="All statuses"
          />
          <StatCard
            label="Cancelled"
            value={stats.cancelled}
            icon={Ban}
          />
          <StatCard
            label="Rejected"
            value={stats.rejected}
            icon={XCircle}
          />
          <StatCard
            label="bKash income"
            value={formatBDT(stats.bkashIncome)}
            icon={Smartphone}
          />
          <StatCard
            label="Cash income"
            value={formatBDT(stats.cashIncome)}
            icon={Wallet}
          />
          <StatCard
            label="Regular income"
            value={formatBDT(stats.regularIncome)}
            icon={Repeat2}
          />
          <StatCard
            label="Total dues"
            value={formatBDT(stats.totalDues)}
            icon={AlertCircle}
            helper="Active regular teams"
          />
        </div>

        <section className="admin-card mt-5 overflow-hidden">
          <div className="flex flex-col gap-1 border-b border-[var(--admin-border)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="admin-section-title">Breakdown</h2>
              <p className="mt-1 text-sm text-[var(--admin-muted)]">
                {periodLabel}
              </p>
            </div>
            <span className="text-xs text-[var(--admin-faint)]">
              {breakdown.length} row{breakdown.length === 1 ? "" : "s"}
            </span>
          </div>

          {periodBookings.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No bookings in this period"
              description="Try another day, month, year or custom range."
            />
          ) : (
            <>
              <div className="admin-table-wrap hidden sm:block">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{firstColumnLabel}</th>
                      <th>Bookings</th>
                      <th>Income</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.map((row) => (
                      <tr key={row.key}>
                        <td>
                          <p className="font-semibold">{row.label}</p>
                          {row.detail ? (
                            <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                              {row.detail}
                            </p>
                          ) : null}
                        </td>
                        <td>{row.count}</td>
                        <td className="font-semibold">
                          {row.income > 0 ? formatBDT(row.income) : "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-[var(--admin-card-muted)] font-semibold">
                      <td>Grand total</td>
                      <td>{stats.totalBookings}</td>
                      <td>{formatBDT(stats.totalIncome)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-[var(--admin-border)] sm:hidden">
                {breakdown.map((row) => (
                  <div
                    key={row.key}
                    className="flex items-start justify-between gap-3 p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {row.label}
                      </p>
                      {row.detail ? (
                        <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                          {row.detail}
                        </p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold">
                        {row.income > 0 ? formatBDT(row.income) : "—"}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                        {row.count} booking{row.count === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 bg-[var(--admin-card-muted)] p-4">
                  <p className="text-sm font-bold">Grand total</p>
                  <div className="text-right">
                    <p className="text-sm font-bold">
                      {formatBDT(stats.totalIncome)}
                    </p>
                    <p className="text-xs text-[var(--admin-muted)]">
                      {stats.totalBookings} booking
                      {stats.totalBookings === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <BarChart
            title="Busiest slot times"
            description="Based on confirmed bookings in this period."
            data={busiestSlots}
            emptyMessage="No confirmed bookings in this period."
            valueFormatter={(value) =>
              `${value} booking${value === 1 ? "" : "s"}`
            }
          />
          <BarChart
            title="Busiest days of the week"
            description="Confirmed bookings by weekday."
            data={busiestDays}
            emptyMessage="No confirmed bookings in this period."
            valueFormatter={(value) =>
              `${value} booking${value === 1 ? "" : "s"}`
            }
          />
        </div>
      </div>
    </div>
  );
}
