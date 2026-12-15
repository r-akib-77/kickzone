"use client";

import { useEffect, useState } from "react";
import { CalendarOff, Check, Clock3, Loader2 } from "lucide-react";
import type {
  PaymentStatus,
  RegularBooking,
} from "@/admin/data/types";
import {
  endRegularBooking,
  setRegularPaymentStatus,
  skipRegularDate,
} from "@/admin/data/mockApi";
import {
  addDaysISO,
  formatBDT,
  formatDate,
  formatDateLong,
  formatWeekday,
  todayISOInDhaka,
  cn,
} from "@/admin/utils/format";
import { Modal } from "@/admin/components/ui/Modal";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { FormField, StatusBadge } from "@/admin/components/ui/Primitives";
import { useToast } from "@/admin/components/ui/Toast";

function nextDateForWeekday(day: string): string {
  const today = todayISOInDhaka();
  for (let index = 0; index < 8; index += 1) {
    const date = addDaysISO(today, index);
    if (formatWeekday(date) === day) return date;
  }
  return today;
}

export function SkipWeekModal({
  booking,
  open,
  onClose,
  onSaved,
}: {
  booking: RegularBooking | null;
  open: boolean;
  onClose: () => void;
  onSaved: (booking: RegularBooking) => void;
}) {
  const { toast } = useToast();
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !booking) return;
    setDate(nextDateForWeekday(booking.day));
    setError("");
    setSubmitting(false);
  }, [open, booking]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!booking) return;
    if (!date) {
      setError("Please choose the date to skip.");
      return;
    }
    if (formatWeekday(date) !== booking.day) {
      setError(`Please choose a ${booking.day}.`);
      return;
    }
    setSubmitting(true);
    try {
      const updated = await skipRegularDate(booking.id, date);
      if (!updated) {
        toast("Regular booking could not be found.", "error");
        return;
      }
      toast(`Skipped ${formatDate(date)} for ${booking.teamName}.`);
      onSaved(updated);
      onClose();
    } catch {
      toast("Could not skip this week.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={booking ? `Skip a week for ${booking.teamName}` : "Skip a week"}
      description="The regular booking stays active. Only the date you choose is skipped."
      footer={
        <>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="skip-week-form"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <CalendarOff size={17} aria-hidden="true" />
            )}
            {submitting ? "Skipping…" : "Skip this week"}
          </button>
        </>
      }
    >
      <form id="skip-week-form" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Date to skip"
          htmlFor="skip-date"
          error={error}
          hint={booking ? `Must be a ${booking.day}.` : undefined}
          required
        >
          <DatePicker
            id="skip-date"
            value={date}
            required
            onChange={(nextDate) => {
              setDate(nextDate);
              setError("");
            }}
            aria-invalid={Boolean(error)}
          />
        </FormField>
        {booking ? (
          <div className="mt-4 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3.5 py-3 text-sm text-[var(--admin-muted)]">
            Current slot: <span className="font-semibold text-[var(--admin-text)]">
              {booking.day}, {formatDateLong(date || booking.startDate)}
            </span>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}

export function EndRegularModal({
  booking,
  open,
  onClose,
  onSaved,
}: {
  booking: RegularBooking | null;
  open: boolean;
  onClose: () => void;
  onSaved: (booking: RegularBooking) => void;
}) {
  const { toast } = useToast();
  const [lastDate, setLastDate] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLastDate(todayISOInDhaka());
    setReason("");
    setError("");
    setReasonError("");
    setSubmitting(false);
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!booking) return;
    if (!lastDate) {
      setError("Please choose the last date.");
      return;
    }
    if (lastDate < booking.startDate) {
      setError("Last date cannot be before the start date.");
      return;
    }
    if (!reason.trim()) {
      setReasonError("Please write a reason before ending this booking.");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await endRegularBooking(
        booking.id,
        lastDate,
        reason.trim(),
      );
      if (!updated) {
        toast("Regular booking could not be found.", "error");
        return;
      }
      toast("Regular booking ended.");
      onSaved(updated);
      onClose();
    } catch {
      toast("Could not end the regular booking.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={booking ? `End ${booking.teamName}?` : "End regular booking"}
      description="Choose the final date this team should be booked. The booking will move to the Ended tab."
      footer={
        <>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
            onClick={onClose}
            disabled={submitting}
          >
            Keep active
          </button>
          <button
            type="submit"
            form="end-regular-form"
            className="admin-btn admin-btn-danger admin-btn-block sm:w-auto"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Clock3 size={17} aria-hidden="true" />
            )}
            {submitting ? "Ending…" : "End regular booking"}
          </button>
        </>
      }
    >
      <form id="end-regular-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-warning mb-4">
          <Clock3 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            The team will not be booked from the day after this date. This can be
            undone only in a real system.
          </p>
        </div>
        <FormField
          label="Last booked date"
          htmlFor="end-regular-date"
          error={error}
          required
        >
          <DatePicker
            id="end-regular-date"
            value={lastDate}
            min={booking?.startDate}
            required
            onChange={(nextDate) => {
              setLastDate(nextDate);
              setError("");
            }}
            aria-invalid={Boolean(error)}
          />
        </FormField>
        <div className="mt-4">
          <FormField
            label="Reason for ending"
            htmlFor="end-regular-reason"
            error={reasonError}
            hint="Saved with the booking for your records."
            required
          >
            <textarea
              id="end-regular-reason"
              className="admin-textarea"
              rows={3}
              placeholder="For example: Team is moving to another venue."
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError("");
              }}
              aria-invalid={reasonError ? "true" : "false"}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}

export function PaymentTrackingModal({
  booking,
  open,
  onClose,
  onUpdated,
}: {
  booking: RegularBooking | null;
  open: boolean;
  onClose: () => void;
  onUpdated: (booking: RegularBooking) => void;
}) {
  const { toast } = useToast();
  const [busyPayment, setBusyPayment] = useState<string | null>(null);

  const dueTotal =
    booking?.payments
      .filter((payment) => payment.status === "Due")
      .reduce((sum) => sum + booking.price, 0) ?? 0;

  const toggle = async (paymentId: string, status: PaymentStatus) => {
    if (!booking) return;
    setBusyPayment(paymentId);
    try {
      const updated = await setRegularPaymentStatus(
        booking.id,
        paymentId,
        status,
      );
      if (!updated) {
        toast("Payment record could not be found.", "error");
        return;
      }
      onUpdated(updated);
      toast(`Payment marked ${status.toLowerCase()}.`);
    } catch {
      toast("Could not update this payment.", "error");
    } finally {
      setBusyPayment(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={booking ? `Payments · ${booking.teamName}` : "Payments"}
      description="Mark each recent week as Paid or Due. This only updates your admin records."
      size="lg"
      footer={
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
          onClick={onClose}
        >
          Done
        </button>
      }
    >
      {booking ? (
        <div>
          <div className="mb-4 flex items-center justify-between gap-3 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3.5 py-3">
            <div>
              <p className="text-xs text-[var(--admin-muted)]">Outstanding</p>
              <p className="mt-0.5 text-lg font-bold text-[var(--admin-text)]">
                {formatBDT(dueTotal)}
              </p>
            </div>
            {dueTotal > 0 ? (
              <StatusBadge tone="due">Due</StatusBadge>
            ) : (
              <StatusBadge tone="paid">
                <Check size={12} aria-hidden="true" /> Paid
              </StatusBadge>
            )}
          </div>

          <div className="divide-y divide-[var(--admin-border)]">
            {booking.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--admin-text)]">
                    {payment.weekLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                    {formatBDT(booking.price)} per week
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    className={cn(
                      "admin-btn admin-btn-sm min-w-[74px]",
                      payment.status === "Paid"
                        ? "admin-btn-primary"
                        : "admin-btn-secondary",
                    )}
                    onClick={() => void toggle(payment.id, "Paid")}
                    disabled={busyPayment === payment.id || payment.status === "Paid"}
                  >
                    Paid
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "admin-btn admin-btn-sm min-w-[74px]",
                      payment.status === "Due"
                        ? "admin-btn-danger-outline"
                        : "admin-btn-secondary",
                    )}
                    onClick={() => void toggle(payment.id, "Due")}
                    disabled={busyPayment === payment.id || payment.status === "Due"}
                  >
                    Due
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
