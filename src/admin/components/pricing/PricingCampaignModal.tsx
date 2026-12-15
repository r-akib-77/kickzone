"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Loader2, Moon, Sunrise } from "lucide-react";
import type {
  PricingCampaign,
  PricingCampaignInput,
  PricingGroup,
  PricingOverride,
  PricingSlot,
  PricingState,
} from "@/admin/data/pricingTypes";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { FormField } from "@/admin/components/ui/Primitives";
import { Modal } from "@/admin/components/ui/Modal";
import {
  addDaysISO,
  cn,
  formatBDT,
  formatDateLong,
  todayISOInDhaka,
} from "@/admin/utils/format";
import {
  campaignsOverlap,
  getDiscountPercentage,
  getFinalPrice,
} from "@/admin/utils/pricing";

function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed);
}

function amountToInput(value: number | null): string {
  return value !== null && value > 0 ? String(value) : "";
}

export function PricingCampaignModal({
  open,
  onClose,
  initial,
  campaigns,
  groups,
  slots,
  overrides,
  busy,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: PricingCampaign | null;
  campaigns: PricingCampaign[];
  groups: PricingGroup[];
  slots: PricingSlot[];
  overrides: PricingOverride[];
  busy: boolean;
  onSave: (input: PricingCampaignInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(todayISOInDhaka());
  const [endDate, setEndDate] = useState(addDaysISO(todayISOInDhaka(), 29));
  const [morningAmount, setMorningAmount] = useState("");
  const [nightAmount, setNightAmount] = useState("");
  const [active, setActive] = useState(true);
  const [error, setError] = useState("");

  const morningGroup =
    groups.find((group) => group.id === "morning") ?? groups[0];
  const nightGroup =
    groups.find((group) => group.id === "night") ?? groups[1] ?? groups[0];

  useEffect(() => {
    if (!open) return;
    const today = todayISOInDhaka();
    const nextStart = initial?.startDate ?? today;
    setName(initial?.name ?? "");
    setStartDate(nextStart);
    setEndDate(initial?.endDate ?? addDaysISO(nextStart, 29));
    setMorningAmount(amountToInput(initial?.morningDiscount ?? null));
    setNightAmount(amountToInput(initial?.nightDiscount ?? null));
    setActive(initial?.active ?? true);
    setError("");
  }, [open, initial]);

  const morning = parseAmount(morningAmount);
  const night = parseAmount(nightAmount);
  const morningPercent =
    morning !== null && morning > 0 && morningGroup
      ? getDiscountPercentage(morning, morningGroup.basePrice)
      : null;
  const nightPercent =
    night !== null && night > 0 && nightGroup
      ? getDiscountPercentage(night, nightGroup.basePrice)
      : null;

  const overlaps = useMemo(() => {
    if (!active || !startDate || !endDate || endDate < startDate) return [];
    return campaigns
      .filter(
        (campaign) =>
          campaign.active &&
          campaign.id !== initial?.id &&
          campaignsOverlap(
            { startDate, endDate },
            {
              startDate: campaign.startDate,
              endDate: campaign.endDate,
            },
          ),
      )
      .map((campaign) => campaign.name);
  }, [active, campaigns, endDate, initial?.id, startDate]);

  const morningError =
    morning !== null && morningGroup && morning > morningGroup.basePrice
      ? `Cannot exceed the ${formatBDT(morningGroup.basePrice)} base price.`
      : morning !== null && morning < 0
        ? "Discount cannot be negative."
        : undefined;
  const nightError =
    night !== null && nightGroup && night > nightGroup.basePrice
      ? `Cannot exceed the ${formatBDT(nightGroup.basePrice)} base price.`
      : night !== null && night < 0
        ? "Discount cannot be negative."
        : undefined;
  const morningValue = morning && morning > 0 ? morning : null;
  const nightValue = night && night > 0 ? night : null;
  const previewDate = startDate || todayISOInDhaka();
  const previewTimestamp = new Date().toISOString();
  const previewCampaign: PricingCampaign = {
    id: initial?.id ?? "draft-campaign",
    name: name.trim() || "Draft campaign",
    startDate,
    endDate: endDate || startDate,
    active,
    morningDiscount: morningValue,
    nightDiscount: nightValue,
    createdAt: initial?.createdAt ?? previewTimestamp,
    updatedAt: previewTimestamp,
  };
  const previewState: PricingState = {
    version: 1,
    groups,
    campaigns: [
      previewCampaign,
      ...campaigns.filter((campaign) => campaign.id !== initial?.id),
    ],
    overrides,
    updatedAt: previewTimestamp,
  };
  const previewRows = groups.map((group) => {
    const slot: PricingSlot = slots.find(
      (candidate) => candidate.group === group.id,
    ) ?? {
      startTime: group.startTime,
      endTime: group.endTime,
      group: group.id,
    };
    return {
      group,
      result: getFinalPrice(previewDate, slot, previewState),
    };
  });

  const handleSubmit = async () => {
    setError("");
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Campaign name is required.");
      return;
    }
    if (!startDate || !endDate) {
      setError("Start and end dates are required.");
      return;
    }
    if (endDate < startDate) {
      setError("End date must be on or after the start date.");
      return;
    }
    if (morningError || nightError) {
      setError("Fix the discount amounts before saving.");
      return;
    }
    if (!morningValue && !nightValue) {
      setError("Add a discount for at least one group.");
      return;
    }

    try {
      await onSave({
        id: initial?.id,
        name: trimmedName,
        startDate,
        endDate,
        active,
        morningDiscount: morningValue,
        nightDiscount: nightValue,
      });
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save the campaign.",
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit campaign" : "New campaign"}
      description="Set flat BDT discounts for one group or both. Percentages are calculated from the current base prices."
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
            {initial ? "Save changes" : "Create campaign"}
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

        <FormField label="Campaign name" htmlFor="pricing-campaign-name" required>
          <input
            id="pricing-campaign-name"
            className="admin-input"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError("");
            }}
            placeholder="e.g. Ramadan 2027"
            maxLength={80}
            autoFocus
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Start date" htmlFor="pricing-campaign-start" required>
            <DatePicker
              id="pricing-campaign-start"
              value={startDate}
              onChange={(value) => {
                setStartDate(value);
                if (error) setError("");
              }}
            />
          </FormField>
          <FormField label="End date" htmlFor="pricing-campaign-end" required>
            <DatePicker
              id="pricing-campaign-end"
              value={endDate}
              min={startDate}
              onChange={(value) => {
                setEndDate(value);
                if (error) setError("");
              }}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Morning discount (৳)"
            htmlFor="pricing-campaign-morning"
            hint={
              morningPercent !== null
                ? `${morningPercent}% off the ${formatBDT(
                    morningGroup?.basePrice ?? 0,
                  )} base price`
                : `Base price ${formatBDT(
                    morningGroup?.basePrice ?? 0,
                  )}. Leave blank for no discount.`
            }
            error={morningError}
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--admin-muted)]">
                ৳
              </span>
              <input
                id="pricing-campaign-morning"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                className="admin-input pl-8"
                value={morningAmount}
                onChange={(event) => {
                  setMorningAmount(event.target.value);
                  if (error) setError("");
                }}
                placeholder="No discount"
                aria-invalid={morningError ? "true" : "false"}
              />
            </div>
          </FormField>
          <FormField
            label="Night discount (৳)"
            htmlFor="pricing-campaign-night"
            hint={
              nightPercent !== null
                ? `${nightPercent}% off the ${formatBDT(
                    nightGroup?.basePrice ?? 0,
                  )} base price`
                : `Base price ${formatBDT(
                    nightGroup?.basePrice ?? 0,
                  )}. Leave blank for no discount.`
            }
            error={nightError}
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--admin-muted)]">
                ৳
              </span>
              <input
                id="pricing-campaign-night"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                className="admin-input pl-8"
                value={nightAmount}
                onChange={(event) => {
                  setNightAmount(event.target.value);
                  if (error) setError("");
                }}
                placeholder="No discount"
                aria-invalid={nightError ? "true" : "false"}
              />
            </div>
          </FormField>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[10px] border border-[var(--admin-border)] p-3">
          <div>
            <p className="text-sm font-semibold text-[var(--admin-text)]">
              Campaign active
            </p>
            <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
              Active campaigns apply automatically to matching dates.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={active}
            aria-label="Campaign active"
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition",
              active
                ? "bg-[var(--admin-accent)]"
                : "bg-[var(--admin-border-strong)]",
            )}
            onClick={() => setActive((value) => !value)}
          >
            <span
              className={cn(
                "block h-6 w-6 rounded-full bg-white shadow transition",
                active ? "translate-x-5" : "translate-x-0",
              )}
            />
          </button>
        </div>

        <div className="admin-card-muted p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--admin-muted)]">
                Live price preview
              </p>
              <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                First campaign day · {formatDateLong(previewDate)}
              </p>
            </div>
            <span className="rounded-full bg-[var(--admin-accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--admin-accent)]">
              Shared engine
            </span>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {previewRows.map(({ group, result }) => (
              <div
                key={group.id}
                className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text)]">
                    {group.id === "morning" ? (
                      <Sunrise size={14} aria-hidden="true" />
                    ) : (
                      <Moon size={14} aria-hidden="true" />
                    )}
                    {group.label}
                  </span>
                  <span className="rounded-full bg-[var(--admin-card-muted)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--admin-muted)]">
                    {result.source.type}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  {result.discountAmount > 0 ? (
                    <span className="text-xs text-[var(--admin-faint)] line-through">
                      {formatBDT(result.basePrice)}
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "text-lg font-bold",
                      result.discountAmount > 0
                        ? "text-[var(--admin-accent)]"
                        : "text-[var(--admin-text)]",
                    )}
                  >
                    {formatBDT(result.finalPrice)}
                  </span>
                  {result.discountAmount > 0 ? (
                    <span className="rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--admin-accent)]">
                      {result.percentage}% off
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--admin-muted)]">
                  {result.source.type === "Base"
                    ? "Base price applies"
                    : result.source.label}
                  {result.source.note ? ` · ${result.source.note}` : ""}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--admin-muted)]">
            Calculated with the same final-price engine as the calendar and
            preview. Existing overrides still take priority.
          </p>
        </div>

        {overlaps.length > 0 ? (
          <div className="admin-warning" role="status">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              This active campaign overlaps with{" "}
              <strong>{overlaps.join(", ")}</strong>. Discounts never stack; the
              most recently updated matching campaign wins.
            </p>
          </div>
        ) : null}

        <div className="admin-card-muted flex items-start gap-2 p-3 text-sm text-[var(--admin-muted)]">
          <CalendarDays size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            Campaign dates are inclusive and use Dhaka calendar dates. Flat
            amounts are converted to percentages automatically.
          </p>
        </div>
      </div>
    </Modal>
  );
}
