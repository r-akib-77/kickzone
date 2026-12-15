"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Save } from "lucide-react";
import type { RegularBooking, Weekday } from "@/admin/data/types";
import {
  checkRegularConflict,
  getSlotOptions,
  updateRegularBooking,
} from "@/admin/data/mockApi";
import { formatSlotRange, todayISOInDhaka } from "@/admin/utils/format";
import { Modal } from "@/admin/components/ui/Modal";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { FormField } from "@/admin/components/ui/Primitives";
import { useToast } from "@/admin/components/ui/Toast";

const WEEKDAYS: Weekday[] = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

export function EditRegularBookingModal({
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
  const [day, setDay] = useState<Weekday>("Saturday");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [price, setPrice] = useState("1500");
  const [applyFrom, setApplyFrom] = useState("");
  const [slots, setSlots] = useState<Array<{ startTime: string; endTime: string }>>(
    [],
  );
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [conflict, setConflict] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !booking) return;
    setDay(booking.day);
    setStartTime(booking.startTime);
    setEndTime(booking.endTime);
    setPrice(String(booking.price));
    setApplyFrom(todayISOInDhaka());
    setErrors({});
    setConflict("");
    setSubmitting(false);
    setSlotsLoading(true);
    getSlotOptions()
      .then(setSlots)
      .catch(() => toast("Could not load slot times.", "error"))
      .finally(() => setSlotsLoading(false));
  }, [open, booking, toast]);

  useEffect(() => {
    if (!startTime || !endTime || !booking) {
      setConflict("");
      return;
    }
    const result = checkRegularConflict(day, startTime, endTime, booking.id);
    setConflict(result.exists ? result.message ?? "This slot is already in use." : "");
  }, [day, startTime, endTime, booking]);

  const handleSlot = (value: string) => {
    const slot = slots.find((item) => item.startTime === value);
    setStartTime(slot?.startTime ?? "");
    setEndTime(slot?.endTime ?? "");
    if (errors.startTime) {
      setErrors((current) => {
        const next = { ...current };
        delete next.startTime;
        return next;
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!booking) return;
    const next: Record<string, string> = {};
    if (!startTime) next.startTime = "Please choose a slot.";
    if (!applyFrom) next.applyFrom = "Please choose the date this change starts.";
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount <= 0) {
      next.price = "Enter a price greater than zero.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const updated = await updateRegularBooking(booking.id, {
        day,
        startTime,
        endTime,
        price: amount,
        applyFrom,
      });
      if (!updated) {
        toast("Regular booking could not be found.", "error");
        return;
      }
      toast("Regular booking updated.");
      onSaved(updated);
      onClose();
    } catch {
      toast("Could not update the regular booking.", "error");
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
      title={booking ? `Edit ${booking.teamName}` : "Edit regular booking"}
      description="Past weekly records stay unchanged. The new day, time and price apply from the date you choose."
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
            form="edit-regular-form"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={17} aria-hidden="true" />
            )}
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </>
      }
    >
      <form id="edit-regular-form" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Day of week" htmlFor="edit-regular-day" required>
            <select
              id="edit-regular-day"
              className="admin-select"
              value={day}
              onChange={(event) => setDay(event.target.value as Weekday)}
            >
              {WEEKDAYS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Slot time"
            htmlFor="edit-regular-slot"
            error={errors.startTime}
            hint={slotsLoading ? "Loading slots…" : undefined}
            required
          >
            <select
              id="edit-regular-slot"
              className="admin-select"
              value={startTime}
              onChange={(event) => handleSlot(event.target.value)}
              disabled={slotsLoading}
              aria-invalid={errors.startTime ? "true" : "false"}
            >
              <option value="">Choose a slot</option>
              {slots.map((slot) => (
                <option key={slot.startTime} value={slot.startTime}>
                  {formatSlotRange(slot.startTime, slot.endTime)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Price per slot (৳)"
            htmlFor="edit-regular-price"
            error={errors.price}
            required
          >
            <input
              id="edit-regular-price"
              type="number"
              inputMode="numeric"
              min="0"
              step="50"
              className="admin-input"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                if (errors.price) {
                  setErrors((current) => {
                    const next = { ...current };
                    delete next.price;
                    return next;
                  });
                }
              }}
              aria-invalid={errors.price ? "true" : "false"}
            />
          </FormField>
          <FormField
            label="Apply from date"
            htmlFor="edit-regular-from"
            error={errors.applyFrom}
            hint="Required. Past records stay unchanged."
            required
          >
            <DatePicker
              id="edit-regular-from"
              value={applyFrom}
              required
              onChange={(nextDate) => {
                setApplyFrom(nextDate);
                if (errors.applyFrom) {
                  setErrors((current) => {
                    const next = { ...current };
                    delete next.applyFrom;
                    return next;
                  });
                }
              }}
              aria-invalid={Boolean(errors.applyFrom)}
            />
          </FormField>
        </div>

        {conflict ? (
          <div className="mt-4">
            <div className="admin-warning">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Slot conflict</p>
                <p className="mt-0.5">{conflict}</p>
              </div>
            </div>
          </div>
        ) : null}

        <p className="mt-4 text-xs leading-relaxed text-[var(--admin-muted)]">
          Tip: if you only need to miss one week, use &quot;Skip week&quot; instead
          of editing the whole schedule.
        </p>
      </form>
    </Modal>
  );
}
