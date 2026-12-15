"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import type { Booking, PaymentMethod, Slot } from "@/admin/data/types";
import { addManualBooking, getSlotsForDate } from "@/admin/data/mockApi";
import {
  formatSlotRange,
  todayISOInDhaka,
} from "@/admin/utils/format";
import { Modal } from "@/admin/components/ui/Modal";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { FormField } from "@/admin/components/ui/Primitives";
import { useToast } from "@/admin/components/ui/Toast";

interface FormState {
  name: string;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
  amount: string;
  paymentMethod: PaymentMethod;
}

const EMPTY_FORM: FormState = {
  name: "",
  phone: "",
  date: "",
  startTime: "",
  endTime: "",
  amount: "1500",
  paymentMethod: "Cash",
};

export function ManualBookingModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (booking: Booking) => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY_FORM, date: todayISOInDhaka() });
    setErrors({});
    setSlots([]);
    setSubmitting(false);
  }, [open]);

  useEffect(() => {
    if (!open || !form.date) return;
    let active = true;
    setSlotsLoading(true);
    getSlotsForDate(form.date)
      .then((items) => {
        if (!active) return;
        setSlots(items.filter((slot) => slot.status === "Available"));
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, form.date]);

  const update = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  };

  const handleSlotChange = (startTime: string) => {
    const slot = slots.find((item) => item.startTime === startTime);
    if (!slot) {
      update("startTime", "");
      update("endTime", "");
      return;
    }
    setForm((current) => ({
      ...current,
      startTime: slot.startTime,
      endTime: slot.endTime,
      amount: String(slot.price),
    }));
    if (errors.startTime) {
      setErrors((current) => {
        const next = { ...current };
        delete next.startTime;
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Please enter the customer name.";
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      next.phone = "Use an 11-digit phone number like 01712345678.";
    }
    if (!form.date) next.date = "Please choose a date.";
    if (!form.startTime) next.startTime = "Please choose an available slot.";
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      next.amount = "Enter an amount greater than zero.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const booking = await addManualBooking({
        name: form.name.trim(),
        phone: form.phone.trim(),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
      });
      toast("Manual booking added and confirmed.");
      onSaved(booking);
      onClose();
    } catch {
      toast("Could not add the booking.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSlot = slots.find(
    (slot) => slot.startTime === form.startTime,
  );

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Add manual booking"
      description="Create a booking for a customer who paid in person or over the phone. It will be saved as Confirmed."
      size="lg"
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
            form="manual-booking-form"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <CalendarPlus size={17} aria-hidden="true" />
            )}
            {submitting ? "Saving…" : "Add booking"}
          </button>
        </>
      }
    >
      <form id="manual-booking-form" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Customer name"
            htmlFor="manual-name"
            error={errors.name}
            required
          >
            <input
              id="manual-name"
              className="admin-input"
              placeholder="Full name"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              aria-invalid={errors.name ? "true" : "false"}
              aria-describedby={errors.name ? "manual-name-error" : undefined}
            />
          </FormField>

          <FormField
            label="Phone number"
            htmlFor="manual-phone"
            error={errors.phone}
            hint="11 digits, starting with 01."
            required
          >
            <input
              id="manual-phone"
              type="tel"
              inputMode="tel"
              className="admin-input"
              placeholder="01712345678"
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              aria-invalid={errors.phone ? "true" : "false"}
              aria-describedby={errors.phone ? "manual-phone-error" : undefined}
            />
          </FormField>

          <FormField
            label="Booking date"
            htmlFor="manual-date"
            error={errors.date}
            required
          >
            <DatePicker
              id="manual-date"
              value={form.date}
              min={todayISOInDhaka()}
              required
              onChange={(nextDate) => {
                update("date", nextDate);
                update("startTime", "");
                update("endTime", "");
              }}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? "manual-date-error" : undefined}
            />
          </FormField>

          <FormField
            label="Available slot"
            htmlFor="manual-slot"
            error={errors.startTime}
            hint={
              slotsLoading
                ? "Checking availability…"
                : slots.length === 0
                  ? "No available slots on this date."
                  : "Only available slots are shown."
            }
            required
          >
            <select
              id="manual-slot"
              className="admin-select"
              value={form.startTime}
              onChange={(event) => handleSlotChange(event.target.value)}
              disabled={slotsLoading || slots.length === 0}
              aria-invalid={errors.startTime ? "true" : "false"}
              aria-describedby={
                errors.startTime ? "manual-slot-error" : undefined
              }
            >
              <option value="">
                {slotsLoading ? "Loading slots…" : "Choose a slot"}
              </option>
              {slots.map((slot) => (
                <option key={slot.startTime} value={slot.startTime}>
                  {formatSlotRange(slot.startTime, slot.endTime)} · ৳
                  {slot.price.toLocaleString("en-IN")}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Amount (৳)"
            htmlFor="manual-amount"
            error={errors.amount}
            required
          >
            <input
              id="manual-amount"
              type="number"
              inputMode="numeric"
              min="0"
              step="50"
              className="admin-input"
              value={form.amount}
              onChange={(event) => update("amount", event.target.value)}
              aria-invalid={errors.amount ? "true" : "false"}
              aria-describedby={errors.amount ? "manual-amount-error" : undefined}
            />
          </FormField>

          <FormField
            label="Payment method"
            htmlFor="manual-payment"
            hint="Cash or a bKash payment you have already checked."
            required
          >
            <select
              id="manual-payment"
              className="admin-select"
              value={form.paymentMethod}
              onChange={(event) =>
                update("paymentMethod", event.target.value as PaymentMethod)
              }
            >
              <option value="Cash">Cash</option>
              <option value="bKash">bKash</option>
            </select>
          </FormField>
        </div>

        {selectedSlot ? (
          <div className="mt-4 rounded-[10px] border border-[var(--admin-confirmed-border)] bg-[var(--admin-confirmed-bg)] px-3.5 py-3 text-sm text-[var(--admin-confirmed-text)]">
            <p className="font-semibold">
              {formatSlotRange(selectedSlot.startTime, selectedSlot.endTime)}
            </p>
            <p className="mt-0.5 text-xs">
              Slot price ৳{selectedSlot.price.toLocaleString("en-IN")} ·
              Booking will be saved as Confirmed.
            </p>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
