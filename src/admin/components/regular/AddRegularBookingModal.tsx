"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Plus } from "lucide-react";
import type { RegularBooking, Weekday } from "@/admin/data/types";
import {
  addRegularBooking,
  checkRegularConflict,
  getSlotConfig,
  getSlotOptions,
} from "@/admin/data/mockApi";
import {
  formatSlotRange,
  todayISOInDhaka,
} from "@/admin/utils/format";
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

interface FormState {
  teamName: string;
  phone: string;
  day: Weekday;
  startTime: string;
  endTime: string;
  price: string;
  startDate: string;
  endDate: string;
}

export function AddRegularBookingModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (booking: RegularBooking) => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>({
    teamName: "",
    phone: "",
    day: "Saturday",
    startTime: "",
    endTime: "",
    price: "1500",
    startDate: "",
    endDate: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slots, setSlots] = useState<Array<{ startTime: string; endTime: string }>>(
    [],
  );
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm({
      teamName: "",
      phone: "",
      day: "Saturday",
      startTime: "",
      endTime: "",
      price: "1500",
      startDate: todayISOInDhaka(),
      endDate: "",
    });
    setErrors({});
    setConflict("");
    setSubmitting(false);
    setSlotsLoading(true);
    Promise.all([getSlotOptions(), getSlotConfig()])
      .then(([options, config]) => {
        setSlots(options);
        setForm((current) => ({
          ...current,
          price: String(config.morningPrice),
        }));
      })
      .catch(() => {
        toast("Could not load available slot times.", "error");
      })
      .finally(() => setSlotsLoading(false));
  }, [open, toast]);

  useEffect(() => {
    if (!form.startTime || !form.endTime) {
      setConflict("");
      return;
    }
    const result = checkRegularConflict(
      form.day,
      form.startTime,
      form.endTime,
    );
    setConflict(result.exists ? result.message ?? "This slot is already in use." : "");
  }, [form.day, form.startTime, form.endTime]);

  const update = <Key extends keyof FormState>(
    key: Key,
    value: FormState[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  };

  const handleSlot = (startTime: string) => {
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
    if (!form.teamName.trim()) next.teamName = "Please enter a team or customer name.";
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      next.phone = "Use an 11-digit phone number like 01712345678.";
    }
    if (!form.startTime) next.startTime = "Please choose a slot.";
    const price = Number(form.price);
    if (!Number.isFinite(price) || price <= 0) {
      next.price = "Enter a price greater than zero.";
    }
    if (!form.startDate) next.startDate = "Please choose a start date.";
    if (form.endDate && form.endDate < form.startDate) {
      next.endDate = "End date cannot be before the start date.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const booking = await addRegularBooking({
        teamName: form.teamName.trim(),
        phone: form.phone.trim(),
        day: form.day,
        startTime: form.startTime,
        endTime: form.endTime,
        price: Number(form.price),
        startDate: form.startDate,
        endDate: form.endDate || undefined,
      });
      toast("Regular booking added.");
      onSaved(booking);
      onClose();
    } catch {
      toast("Could not add the regular booking.", "error");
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
      title="Add regular booking"
      description="For teams that play the same slot every week."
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
            form="add-regular-form"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus size={17} aria-hidden="true" />
            )}
            {submitting ? "Saving…" : "Add regular booking"}
          </button>
        </>
      }
    >
      <form id="add-regular-form" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Team or customer name"
            htmlFor="regular-team"
            error={errors.teamName}
            required
          >
            <input
              id="regular-team"
              className="admin-input"
              placeholder="e.g. Mirpur United"
              value={form.teamName}
              onChange={(event) => update("teamName", event.target.value)}
              aria-invalid={errors.teamName ? "true" : "false"}
            />
          </FormField>
          <FormField
            label="Phone number"
            htmlFor="regular-phone"
            error={errors.phone}
            hint="11 digits, starting with 01."
            required
          >
            <input
              id="regular-phone"
              type="tel"
              inputMode="tel"
              className="admin-input"
              placeholder="01712345678"
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              aria-invalid={errors.phone ? "true" : "false"}
            />
          </FormField>
          <FormField
            label="Day of week"
            htmlFor="regular-day"
            required
          >
            <select
              id="regular-day"
              className="admin-select"
              value={form.day}
              onChange={(event) => update("day", event.target.value as Weekday)}
            >
              {WEEKDAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Slot time"
            htmlFor="regular-slot"
            error={errors.startTime}
            hint={slotsLoading ? "Loading slots…" : "Choose a weekly slot."}
            required
          >
            <select
              id="regular-slot"
              className="admin-select"
              value={form.startTime}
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
            htmlFor="regular-price"
            error={errors.price}
            required
          >
            <input
              id="regular-price"
              type="number"
              inputMode="numeric"
              min="0"
              step="50"
              className="admin-input"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              aria-invalid={errors.price ? "true" : "false"}
            />
          </FormField>
          <FormField
            label="Start date"
            htmlFor="regular-start"
            error={errors.startDate}
            required
          >
            <DatePicker
              id="regular-start"
              value={form.startDate}
              required
              onChange={(nextDate) => update("startDate", nextDate)}
              aria-invalid={Boolean(errors.startDate)}
            />
          </FormField>
          <FormField
            label="End date (optional)"
            htmlFor="regular-end"
            error={errors.endDate}
            hint="Leave empty for an ongoing weekly booking."
            className="sm:col-span-2"
          >
            <DatePicker
              id="regular-end"
              value={form.endDate}
              min={form.startDate || undefined}
              clearable
              placeholder="No end date"
              onChange={(nextDate) => update("endDate", nextDate)}
              aria-invalid={Boolean(errors.endDate)}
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
                <p className="mt-1 text-xs">You can still save if this is intentional.</p>
              </div>
            </div>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
