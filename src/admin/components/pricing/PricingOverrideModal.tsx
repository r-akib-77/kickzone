"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Loader2, MousePointerClick } from "lucide-react";
import type {
  PricingGroup,
  PricingOverride,
  PricingOverrideInput,
  PricingOverrideScope,
  PricingSlot,
} from "@/admin/data/pricingTypes";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { FormField } from "@/admin/components/ui/Primitives";
import { Modal } from "@/admin/components/ui/Modal";
import {
  formatBDT,
  formatSlotRange,
  formatTime,
  todayISOInDhaka,
} from "@/admin/utils/format";
import {
  getDiscountPercentage,
  getGroupBasePrice,
  getSlotGroup,
} from "@/admin/utils/pricing";

export interface OverridePrefill {
  scope: PricingOverrideScope;
  date: string;
  startTime?: string;
}

type OverrideMode = "discount" | "none" | "custom";

function parseNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed);
}

function modeForOverride(override: PricingOverride | null): OverrideMode {
  if (!override) return "discount";
  if (override.customPrice !== null && override.customPrice !== undefined) {
    return "custom";
  }
  return override.discountAmount && override.discountAmount > 0
    ? "discount"
    : "none";
}

function previewPrice(
  mode: OverrideMode,
  basePrice: number,
  discount: number | null,
  customPrice: number | null,
): {
  finalPrice: number;
  discountAmount: number;
  percentage: number;
} {
  if (mode === "custom" && customPrice !== null) {
    const finalPrice = Math.max(0, Math.round(customPrice));
    const discountAmount = Math.max(0, basePrice - finalPrice);
    return {
      finalPrice,
      discountAmount,
      percentage: getDiscountPercentage(discountAmount, basePrice),
    };
  }
  if (mode === "discount" && discount !== null && discount > 0) {
    const discountAmount = Math.min(basePrice, Math.max(0, discount));
    return {
      finalPrice: Math.max(0, basePrice - discountAmount),
      discountAmount,
      percentage: getDiscountPercentage(discountAmount, basePrice),
    };
  }
  return {
    finalPrice: basePrice,
    discountAmount: 0,
    percentage: 0,
  };
}

export function PricingOverrideModal({
  open,
  onClose,
  initial,
  prefill,
  groups,
  slots,
  overrides,
  busy,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: PricingOverride | null;
  prefill: OverridePrefill;
  groups: PricingGroup[];
  slots: PricingSlot[];
  overrides: PricingOverride[];
  busy: boolean;
  onSave: (input: PricingOverrideInput) => Promise<void>;
}) {
  const [scope, setScope] = useState<PricingOverrideScope>("Day");
  const [date, setDate] = useState(todayISOInDhaka());
  const [startTime, setStartTime] = useState("");
  const [mode, setMode] = useState<OverrideMode>("discount");
  const [discount, setDiscount] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const nextScope = initial?.scope ?? prefill.scope;
    const nextDate = initial?.date ?? prefill.date ?? todayISOInDhaka();
    const nextStartTime =
      initial?.startTime ??
      prefill.startTime ??
      (nextScope === "Slot" ? slots[0]?.startTime ?? "" : "");
    setScope(nextScope);
    setDate(nextDate);
    setStartTime(nextStartTime);
    setMode(modeForOverride(initial));
    setDiscount(
      initial?.discountAmount && initial.discountAmount > 0
        ? String(initial.discountAmount)
        : "",
    );
    setCustomPrice(
      initial?.customPrice !== null && initial?.customPrice !== undefined
        ? String(initial.customPrice)
        : "",
    );
    setNote(initial?.note ?? "");
    setError("");
  }, [initial, open, prefill, slots]);

  const selectedGroupId = useMemo(() => {
    const selected = slots.find((slot) => slot.startTime === startTime);
    if (selected) return selected.group;
    if (startTime) return getSlotGroup(startTime, groups);
    return groups[0]?.id ?? "morning";
  }, [groups, slots, startTime]);

  const selectedGroup =
    groups.find((group) => group.id === selectedGroupId) ?? groups[0];

  const slotOptions = useMemo(() => {
    const map = new Map(slots.map((slot) => [slot.startTime, slot]));
    if (startTime && !map.has(startTime)) {
      map.set(startTime, {
        startTime,
        endTime: startTime,
        group: getSlotGroup(startTime, groups),
      });
    }
    return Array.from(map.values()).sort((first, second) =>
      first.startTime.localeCompare(second.startTime),
    );
  }, [groups, slots, startTime]);

  const selectedSlot = slotOptions.find((slot) => slot.startTime === startTime);
  const discountValue = parseNumber(discount);
  const customValue = parseNumber(customPrice);

  const dayItems = groups.map((group) => ({
    key: group.id,
    label: `${group.label} slots`,
    basePrice: group.basePrice,
  }));
  const slotItems = [
    {
      key: "slot",
      label: selectedSlot
        ? formatSlotRange(selectedSlot.startTime, selectedSlot.endTime)
        : formatTime(startTime || "06:00"),
      basePrice: selectedGroup
        ? selectedGroup.basePrice
        : getGroupBasePrice(selectedGroupId, groups),
    },
  ];
  const previewItems = scope === "Day" ? dayItems : slotItems;

  const maxDiscount =
    scope === "Day"
      ? Math.min(...groups.map((group) => group.basePrice))
      : selectedGroup?.basePrice ?? 0;

  const previewFor = (basePrice: number) =>
    previewPrice(
      mode,
      basePrice,
      mode === "discount" ? discountValue : null,
      mode === "custom" ? customValue : null,
    );

  const discountError =
    mode === "discount" && discountValue !== null
      ? discountValue <= 0
        ? "Discount must be greater than 0."
        : discountValue > maxDiscount
          ? `Cannot exceed the ${formatBDT(maxDiscount)} lowest affected base price.`
          : undefined
      : undefined;
  const customError =
    mode === "custom" && customValue !== null && customValue < 0
      ? "Custom price cannot be negative."
      : undefined;

  const handleSubmit = async () => {
    setError("");
    if (!date) {
      setError("Choose an override date.");
      return;
    }
    if (scope === "Slot" && !startTime) {
      setError("Choose a slot for this override.");
      return;
    }
    if (mode === "discount") {
      if (discountValue === null || discountValue <= 0) {
        setError("Enter a discount greater than 0, or choose No discount.");
        return;
      }
      if (discountValue > maxDiscount) {
        setError(
          `Discount cannot exceed the ${formatBDT(
            maxDiscount,
          )} lowest affected base price.`,
        );
        return;
      }
    }
    if (mode === "custom") {
      if (customValue === null) {
        setError("Enter a custom fixed price.");
        return;
      }
      if (customValue < 0) {
        setError("Custom price cannot be negative.");
        return;
      }
    }

    const duplicate = overrides.find(
      (override) =>
        override.id !== initial?.id &&
        override.scope === scope &&
        override.date === date &&
        (scope === "Day" || override.startTime === startTime),
    );
    if (duplicate) {
      setError(
        scope === "Day"
          ? "A day override already exists for this date. Edit it instead."
          : "A slot override already exists for this slot. Edit it instead.",
      );
      return;
    }

    try {
      await onSave({
        id: initial?.id,
        scope,
        date,
        startTime: scope === "Slot" ? startTime : undefined,
        discountAmount:
          mode === "discount"
            ? discountValue
            : mode === "none"
              ? 0
              : null,
        customPrice: mode === "custom" ? customValue : null,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save the override.",
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit override" : "New override"}
      description="Overrides apply before campaigns. A day override covers every slot; a single-slot override covers only that time."
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            onClick={() => void handleSubmit()}
            disabled={busy}
          >
            {busy ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : null}
            {initial ? "Save changes" : "Create override"}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        {error ? (
          <div className="admin-error-text mt-0" role="alert">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="admin-label">Applies to</span>
            <div
              className="admin-segmented w-full"
              role="group"
              aria-label="Override scope"
            >
              <button
                type="button"
                className="admin-segment flex-1"
                data-active={scope === "Day"}
                aria-pressed={scope === "Day"}
                onClick={() => {
                  setScope("Day");
                  if (error) setError("");
                }}
              >
                Whole day
              </button>
              <button
                type="button"
                className="admin-segment flex-1"
                data-active={scope === "Slot"}
                aria-pressed={scope === "Slot"}
                onClick={() => {
                  setScope("Slot");
                  setStartTime((value) => value || slots[0]?.startTime || "");
                  if (error) setError("");
                }}
              >
                Single slot
              </button>
            </div>
          </div>
          <FormField label="Date" htmlFor="pricing-override-date" required>
            <DatePicker
              id="pricing-override-date"
              value={date}
              onChange={(value) => {
                setDate(value);
                if (error) setError("");
              }}
            />
          </FormField>
        </div>

        {scope === "Slot" ? (
          <FormField
            label="Slot"
            htmlFor="pricing-override-slot"
            hint={
              selectedGroup
                ? `${selectedGroup.label} base price ${formatBDT(
                    selectedGroup.basePrice,
                  )}`
                : undefined
            }
            required
          >
            <select
              id="pricing-override-slot"
              className="admin-select"
              value={startTime}
              onChange={(event) => {
                setStartTime(event.target.value);
                if (error) setError("");
              }}
            >
              <option value="">Choose a slot</option>
              {slotOptions.map((slot) => (
                <option key={slot.startTime} value={slot.startTime}>
                  {slot.endTime && slot.endTime !== slot.startTime
                    ? formatSlotRange(slot.startTime, slot.endTime)
                    : formatTime(slot.startTime)}{" "}
                  · {slot.group === "morning" ? "Morning" : "Night"}
                </option>
              ))}
            </select>
          </FormField>
        ) : null}

        <div>
          <span className="admin-label">Pricing treatment</span>
          <div
            className="admin-segmented w-full"
            role="group"
            aria-label="Override pricing treatment"
          >
            <button
              type="button"
              className="admin-segment flex-1"
              data-active={mode === "discount"}
              aria-pressed={mode === "discount"}
              onClick={() => {
                setMode("discount");
                if (error) setError("");
              }}
            >
              Discount
            </button>
            <button
              type="button"
              className="admin-segment flex-1"
              data-active={mode === "none"}
              aria-pressed={mode === "none"}
              onClick={() => {
                setMode("none");
                if (error) setError("");
              }}
            >
              No discount
            </button>
            <button
              type="button"
              className="admin-segment flex-1"
              data-active={mode === "custom"}
              aria-pressed={mode === "custom"}
              onClick={() => {
                setMode("custom");
                if (error) setError("");
              }}
            >
              Custom price
            </button>
          </div>
        </div>

        {mode === "discount" ? (
          <FormField
            label="Discount amount (৳)"
            htmlFor="pricing-override-discount"
            hint={`Maximum ${formatBDT(
              maxDiscount,
            )} for the lowest affected base price.`}
            error={discountError}
            required
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--admin-muted)]">
                ৳
              </span>
              <input
                id="pricing-override-discount"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                className="admin-input pl-8"
                value={discount}
                onChange={(event) => {
                  setDiscount(event.target.value);
                  if (error) setError("");
                }}
                placeholder="e.g. 200"
                aria-invalid={discountError ? "true" : "false"}
              />
            </div>
          </FormField>
        ) : mode === "custom" ? (
          <FormField
            label="Custom fixed price (৳)"
            htmlFor="pricing-override-custom"
            hint="This replaces the base price for every slot this override matches."
            error={customError}
            required
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--admin-muted)]">
                ৳
              </span>
              <input
                id="pricing-override-custom"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                className="admin-input pl-8"
                value={customPrice}
                onChange={(event) => {
                  setCustomPrice(event.target.value);
                  if (error) setError("");
                }}
                placeholder="e.g. 1000"
                aria-invalid={customError ? "true" : "false"}
              />
            </div>
          </FormField>
        ) : (
          <div className="admin-warning" role="status">
            <MousePointerClick size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              No discount keeps the base price and suppresses any campaign
              discount for this {scope === "Day" ? "day" : "slot"}.
            </p>
          </div>
        )}

        <div className="admin-card-muted p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--admin-muted)]">
            Live preview
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {previewItems.map((item) => {
              const preview = previewFor(item.basePrice);
              return (
                <div
                  key={item.key}
                  className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] p-3"
                >
                  <p className="truncate text-xs font-medium text-[var(--admin-muted)]">
                    {item.label}
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span className="text-lg font-bold text-[var(--admin-text)]">
                      {formatBDT(preview.finalPrice)}
                    </span>
                    {preview.discountAmount > 0 ? (
                      <>
                        <span className="text-xs text-[var(--admin-faint)] line-through">
                          {formatBDT(item.basePrice)}
                        </span>
                        <span className="rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--admin-accent)]">
                          {preview.percentage}% off
                        </span>
                      </>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-[var(--admin-muted)]">
                    {preview.discountAmount > 0
                      ? `${formatBDT(preview.discountAmount)} off`
                      : mode === "custom"
                        ? "Custom price applied"
                        : "No discount"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <FormField
          label="Note (optional)"
          htmlFor="pricing-override-note"
          hint="Visible only to admins in the override list and activity log."
        >
          <textarea
            id="pricing-override-note"
            className="admin-textarea"
            rows={3}
            maxLength={160}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Corporate event rate approved by owner"
          />
        </FormField>

        <div className="flex items-start gap-2 rounded-[10px] border border-[var(--admin-border)] p-3 text-xs leading-relaxed text-[var(--admin-muted)]">
          <CalendarDays size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            Priority order: single-slot override → day override → active
            campaign → base price. Night slots that cross midnight use the date
            they start on.
          </p>
        </div>
      </div>
    </Modal>
  );
}
