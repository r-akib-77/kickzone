"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgePercent,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  Edit3,
  Info,
  Loader2,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Sunrise,
  Tag,
  Trash2,
} from "lucide-react";
import type {
  CampaignStatus,
  FinalPrice,
  PricingCampaign,
  PricingCampaignInput,
  PricingGroup,
  PricingGroupId,
  PricingOverride,
  PricingOverrideInput,
  PricingSlot,
  PricingSourceType,
  PricingState,
} from "@/admin/data/pricingTypes";
import {
  deleteCampaign,
  deleteOverride,
  duplicateCampaign,
  getPricingState,
  saveBasePrices,
  saveCampaign,
  saveOverride,
  toggleCampaign,
} from "@/admin/data/pricingMock";
import { getSlotOptions } from "@/admin/data/mockApi";
import {
  buildPricingSlots,
  campaignsOverlap,
  getCampaignStatus,
  getDiscountPercentage,
  getFinalPrice,
  getGroupBasePrice,
  getSlotGroup,
} from "@/admin/utils/pricing";
import {
  addDaysISO,
  cn,
  formatBDT,
  formatDate,
  formatDateLong,
  formatSlotRange,
  formatTime,
  formatWeekday,
  parseISODate,
  timesOverlap,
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
import { ConfirmDialog, Drawer } from "@/admin/components/ui/Modal";
import { DatePicker } from "@/admin/components/ui/DatePicker";
import { useToast } from "@/admin/components/ui/Toast";
import { PricingCampaignModal } from "@/admin/components/pricing/PricingCampaignModal";
import {
  PricingOverrideModal,
  type OverridePrefill,
} from "@/admin/components/pricing/PricingOverrideModal";

const TABS = [
  "Base Prices",
  "Campaigns",
  "Overrides",
  "Price Preview",
] as const;
type Tab = (typeof TABS)[number];

const STATUS_TONE: Record<CampaignStatus, BadgeTone> = {
  Running: "confirmed",
  Upcoming: "pending",
  Expired: "cancelled",
  Paused: "blocked",
};

const SOURCE_TONE: Record<PricingSourceType, BadgeTone> = {
  Base: "available",
  Campaign: "active",
  "Day override": "regular",
  "Slot override": "confirmed",
};

function formatCalendarDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
  }).format(parseISODate(iso));
}

function GroupIcon({
  group,
  size = 16,
}: {
  group: PricingGroupId;
  size?: number;
}) {
  const Icon = group === "morning" ? Sunrise : Moon;
  return <Icon size={size} aria-hidden="true" />;
}

function SourceBadge({ source }: { source: PricingSourceType }) {
  return <StatusBadge tone={SOURCE_TONE[source]}>{source}</StatusBadge>;
}

function campaignAppliesOn(campaign: PricingCampaign, date: string): boolean {
  return (
    campaign.active &&
    date >= campaign.startDate &&
    date <= campaign.endDate &&
    Boolean(campaign.morningDiscount || campaign.nightDiscount)
  );
}

function getGroupSummary(
  date: string,
  group: PricingGroup,
  slots: PricingSlot[],
  state: PricingState,
): {
  basePrice: number;
  finalPrice: number;
  maxFinalPrice: number;
  hasDiscount: boolean;
} {
  const groupSlots = slots.filter((slot) => slot.group === group.id);
  const effectiveSlots = groupSlots.length
    ? groupSlots
    : [
        {
          startTime: group.startTime,
          endTime: group.endTime,
          group: group.id,
        },
      ];
  const results = effectiveSlots.map((slot) =>
    getFinalPrice(date, slot, state),
  );
  return {
    basePrice: getGroupBasePrice(group.id, state.groups),
    finalPrice: Math.min(...results.map((result) => result.finalPrice)),
    maxFinalPrice: Math.max(...results.map((result) => result.finalPrice)),
    hasDiscount: results.some((result) => result.discountAmount > 0),
  };
}

function SlotPriceCard({
  slot,
  result,
  onOverride,
}: {
  slot: PricingSlot;
  result: FinalPrice;
  onOverride?: () => void;
}) {
  const discounted = result.discountAmount > 0;
  return (
    <article className="admin-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug text-[var(--admin-text)]">
            {formatSlotRange(slot.startTime, slot.endTime)}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--admin-muted)]">
            <GroupIcon group={slot.group} size={14} />
            {slot.group === "morning" ? "Morning" : "Night"} group
          </p>
        </div>
        <SourceBadge source={result.source.type} />
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        {discounted ? (
          <span className="text-xs text-[var(--admin-faint)] line-through">
            {formatBDT(result.basePrice)}
          </span>
        ) : null}
        <span
          className={cn(
            "text-lg font-bold",
            discounted
              ? "text-[var(--admin-accent)]"
              : "text-[var(--admin-text)]",
          )}
        >
          {formatBDT(result.finalPrice)}
        </span>
        {discounted ? (
          <span className="rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--admin-accent)]">
            {result.percentage}% off
          </span>
        ) : null}
      </div>

      <p className="mt-1.5 text-xs text-[var(--admin-muted)]">
        {discounted
          ? `${formatBDT(result.discountAmount)} off · ${result.source.label}`
          : result.source.type === "Base"
            ? "Base price applies"
            : `${result.source.type} · no discount`}
      </p>
      {result.source.note ? (
        <p className="mt-1 text-xs text-[var(--admin-muted)]">
          Note: {result.source.note}
        </p>
      ) : null}

      {onOverride ? (
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-sm mt-3 w-full"
          onClick={onOverride}
        >
          <Edit3 size={15} aria-hidden="true" />
          Override slot
        </button>
      ) : null}
    </article>
  );
}

export default function PricingPage() {
  const { toast } = useToast();
  const today = useMemo(() => todayISOInDhaka(), []);
  const [tab, setTab] = useState<Tab>("Base Prices");
  const [state, setState] = useState<PricingState | null>(null);
  const [slotOptions, setSlotOptions] = useState<
    Array<{ startTime: string; endTime: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [baseDraft, setBaseDraft] = useState<PricingGroup[]>([]);
  const [baseErrors, setBaseErrors] = useState<Record<string, string>>({});
  const [baseBusy, setBaseBusy] = useState(false);

  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignEditing, setCampaignEditing] =
    useState<PricingCampaign | null>(null);
  const [campaignBusy, setCampaignBusy] = useState(false);
  const [campaignRowBusy, setCampaignRowBusy] = useState<string | null>(null);
  const [deleteCampaignTarget, setDeleteCampaignTarget] =
    useState<PricingCampaign | null>(null);
  const [deleteCampaignBusy, setDeleteCampaignBusy] = useState(false);

  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideEditing, setOverrideEditing] =
    useState<PricingOverride | null>(null);
  const [overridePrefill, setOverridePrefill] = useState<OverridePrefill>({
    scope: "Day",
    date: today,
  });
  const [overrideBusy, setOverrideBusy] = useState(false);
  const [deleteOverrideTarget, setDeleteOverrideTarget] =
    useState<PricingOverride | null>(null);
  const [deleteOverrideBusy, setDeleteOverrideBusy] = useState(false);

  const [previewDate, setPreviewDate] = useState(today);
  const [calendarStart, setCalendarStart] = useState(today);
  const [drawerDate, setDrawerDate] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getPricingState(), getSlotOptions()])
      .then(([pricing, options]) => {
        if (!active) return;
        setState(pricing);
        setBaseDraft(pricing.groups.map((group) => ({ ...group })));
        setSlotOptions(options);
      })
      .catch(() => {
        if (active) {
          setLoadError("Could not load pricing settings. Please try again.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pricingSlots = useMemo(
    () =>
      state ? buildPricingSlots(slotOptions, state.groups) : ([] as PricingSlot[]),
    [slotOptions, state],
  );

  const allSlots = useMemo<PricingSlot[]>(() => {
    if (pricingSlots.length > 0) return pricingSlots;
    if (!state) return [];
    return state.groups.map((group) => ({
      startTime: group.startTime,
      endTime: group.endTime,
      group: group.id,
    }));
  }, [pricingSlots, state]);

  const campaigns = useMemo(() => state?.campaigns ?? [], [state]);
  const overrides = useMemo(() => state?.overrides ?? [], [state]);

  const sortedCampaigns = useMemo(
    () =>
      [...campaigns].sort(
        (first, second) =>
          second.startDate.localeCompare(first.startDate) ||
          second.updatedAt.localeCompare(first.updatedAt),
      ),
    [campaigns],
  );

  const sortedOverrides = useMemo(
    () =>
      [...overrides].sort(
        (first, second) =>
          second.date.localeCompare(first.date) ||
          second.updatedAt.localeCompare(first.updatedAt),
      ),
    [overrides],
  );

  const overlapWarnings = useMemo(() => {
    const activeCampaigns = campaigns.filter((campaign) => campaign.active);
    const pairs: Array<{ first: PricingCampaign; second: PricingCampaign }> =
      [];
    for (let firstIndex = 0; firstIndex < activeCampaigns.length; firstIndex += 1) {
      for (
        let secondIndex = firstIndex + 1;
        secondIndex < activeCampaigns.length;
        secondIndex += 1
      ) {
        const first = activeCampaigns[firstIndex];
        const second = activeCampaigns[secondIndex];
        if (campaignsOverlap(first, second)) {
          pairs.push({ first, second });
        }
      }
    }
    return pairs;
  }, [campaigns]);

  const calendarDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDaysISO(calendarStart, index)),
    [calendarStart],
  );

  const previewEntries = state
    ? allSlots.map((slot) => ({
        slot,
        result: getFinalPrice(previewDate, slot, state),
      }))
    : [];
  const previewDiscountedCount = previewEntries.filter(
    (entry) => entry.result.discountAmount > 0,
  ).length;

  const acceptState = (next: PricingState) => {
    setState(next);
    setBaseDraft(next.groups.map((group) => ({ ...group })));
  };

  const updateBaseGroup = (
    id: PricingGroupId,
    patch: Partial<PricingGroup>,
  ) => {
    setBaseDraft((current) =>
      current.map((group) =>
        group.id === id ? { ...group, ...patch } : group,
      ),
    );
    if (Object.keys(baseErrors).length > 0) setBaseErrors({});
  };

  const handleSaveBasePrices = async () => {
    const errors: Record<string, string> = {};
    for (const group of baseDraft) {
      if (!group.startTime || !group.endTime) {
        errors[`${group.id}-time`] = "Start and end times are required.";
      } else if (group.startTime === group.endTime) {
        errors[`${group.id}-time`] = "Start and end times cannot be the same.";
      }
      if (!Number.isFinite(group.basePrice) || group.basePrice <= 0) {
        errors[`${group.id}-price`] =
          "Base price must be greater than 0.";
      }
    }
    const morning = baseDraft.find((group) => group.id === "morning");
    const night = baseDraft.find((group) => group.id === "night");
    if (
      morning &&
      night &&
      morning.startTime &&
      morning.endTime &&
      night.startTime &&
      night.endTime &&
      morning.startTime !== morning.endTime &&
      night.startTime !== night.endTime &&
      timesOverlap(
        morning.startTime,
        morning.endTime,
        night.startTime,
        night.endTime,
      )
    ) {
      errors.overlap = "Morning and night time ranges cannot overlap.";
    }
    if (Object.keys(errors).length > 0) {
      setBaseErrors(errors);
      toast("Check the highlighted pricing fields.", "error");
      return;
    }

    setBaseBusy(true);
    try {
      const next = await saveBasePrices({ groups: baseDraft });
      acceptState(next);
      setBaseErrors({});
      toast("Base prices saved.", "success");
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : "Could not save base prices.",
        "error",
      );
    } finally {
      setBaseBusy(false);
    }
  };

  const openNewCampaign = () => {
    setCampaignEditing(null);
    setCampaignOpen(true);
  };

  const openEditCampaign = (campaign: PricingCampaign) => {
    setCampaignEditing(campaign);
    setCampaignOpen(true);
  };

  const handleSaveCampaign = async (input: PricingCampaignInput) => {
    setCampaignBusy(true);
    try {
      const next = await saveCampaign(input);
      acceptState(next);
      toast(input.id ? "Campaign updated." : "Campaign created.", "success");
    } finally {
      setCampaignBusy(false);
    }
  };

  const handleToggleCampaign = async (campaign: PricingCampaign) => {
    setCampaignRowBusy(campaign.id);
    try {
      const next = await toggleCampaign(campaign.id, !campaign.active);
      acceptState(next);
      toast(
        campaign.active
          ? `“${campaign.name}” paused.`
          : `“${campaign.name}” resumed.`,
        "success",
      );
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : "Could not update the campaign.",
        "error",
      );
    } finally {
      setCampaignRowBusy(null);
    }
  };

  const handleDuplicateCampaign = async (campaign: PricingCampaign) => {
    setCampaignRowBusy(campaign.id);
    try {
      const next = await duplicateCampaign(campaign.id);
      acceptState(next);
      toast("Campaign duplicated as a paused copy.", "success");
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : "Could not duplicate the campaign.",
        "error",
      );
    } finally {
      setCampaignRowBusy(null);
    }
  };

  const handleDeleteCampaign = async () => {
    if (!deleteCampaignTarget) return;
    setDeleteCampaignBusy(true);
    try {
      const next = await deleteCampaign(deleteCampaignTarget.id);
      acceptState(next);
      setDeleteCampaignTarget(null);
      toast("Campaign deleted.", "success");
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : "Could not delete the campaign.",
        "error",
      );
    } finally {
      setDeleteCampaignBusy(false);
    }
  };

  const openNewOverride = (prefill: OverridePrefill) => {
    setOverrideEditing(null);
    setOverridePrefill(prefill);
    setOverrideOpen(true);
    setDrawerDate(null);
  };

  const openEditOverride = (override: PricingOverride) => {
    setOverrideEditing(override);
    setOverridePrefill({
      scope: override.scope,
      date: override.date,
      startTime: override.startTime,
    });
    setOverrideOpen(true);
    setDrawerDate(null);
  };

  const openDayOverride = (date: string) => {
    const existing = overrides.find(
      (override) => override.scope === "Day" && override.date === date,
    );
    if (existing) {
      openEditOverride(existing);
      return;
    }
    openNewOverride({ scope: "Day", date });
  };

  const openSlotOverride = (date: string, startTime: string) => {
    const existing = overrides.find(
      (override) =>
        override.scope === "Slot" &&
        override.date === date &&
        override.startTime === startTime,
    );
    if (existing) {
      openEditOverride(existing);
      return;
    }
    openNewOverride({ scope: "Slot", date, startTime });
  };

  const handleSaveOverride = async (input: PricingOverrideInput) => {
    setOverrideBusy(true);
    try {
      const next = await saveOverride(input);
      acceptState(next);
      toast(input.id ? "Override updated." : "Override created.", "success");
    } finally {
      setOverrideBusy(false);
    }
  };

  const handleDeleteOverride = async () => {
    if (!deleteOverrideTarget) return;
    setDeleteOverrideBusy(true);
    try {
      const next = await deleteOverride(deleteOverrideTarget.id);
      acceptState(next);
      setDeleteOverrideTarget(null);
      toast("Override deleted.", "success");
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : "Could not delete the override.",
        "error",
      );
    } finally {
      setDeleteOverrideBusy(false);
    }
  };

  if (loading) {
    return (
      <div>
        <PageHeader
          title="Pricing & Discounts"
          eyebrow="Revenue settings"
          description="Manage base prices, date-range campaigns, date and slot overrides, and a live price preview."
        />
        <PageLoading cards={4} />
      </div>
    );
  }

  if (loadError || !state) {
    return (
      <div>
        <PageHeader
          title="Pricing & Discounts"
          eyebrow="Revenue settings"
          description="Manage base prices, date-range campaigns, date and slot overrides, and a live price preview."
        />
        <div className="admin-card">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load pricing"
            description={loadError || "Pricing settings are unavailable."}
            action={
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => window.location.reload()}
              >
                <RotateCcw size={17} aria-hidden="true" />
                Try again
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const drawerDayOverride = drawerDate
    ? overrides.find(
        (override) =>
          override.scope === "Day" && override.date === drawerDate,
      )
    : undefined;
  const drawerEntries = drawerDate
    ? allSlots.map((slot) => ({
        slot,
        result: getFinalPrice(drawerDate, slot, state),
      }))
    : [];

  return (
    <div>
      <PageHeader
        title="Pricing & Discounts"
        eyebrow="Revenue settings"
        description="Set base prices, run date-range campaigns, and fine-tune specific days or slots. Every price is calculated through one shared preview engine."
      />

      <div
        className="admin-tabs mb-5"
        role="tablist"
        aria-label="Pricing sections"
      >
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            className="admin-tab"
            data-active={tab === item}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "Base Prices" ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <form
            className="admin-card p-4 sm:p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveBasePrices();
            }}
            noValidate
          >
            <div className="border-b border-[var(--admin-border)] pb-4">
              <h2 className="admin-section-title">Base prices</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--admin-muted)]">
                These are the 100% reference prices for each group. Campaign and
                override discounts subtract flat BDT amounts from here.
              </p>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {baseDraft.map((group) => (
                <div key={group.id} className="admin-card-muted p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
                      <GroupIcon group={group.id} size={19} />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--admin-text)]">
                        {group.label} group
                      </h3>
                      <p className="text-xs text-[var(--admin-muted)]">
                        Configure the group window and base price.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <FormField
                      label="Starts"
                      htmlFor={`base-${group.id}-start`}
                    >
                      <input
                        id={`base-${group.id}-start`}
                        type="time"
                        className="admin-input"
                        value={group.startTime}
                        onChange={(event) =>
                          updateBaseGroup(group.id, {
                            startTime: event.target.value,
                          })
                        }
                      />
                    </FormField>
                    <FormField
                      label="Ends"
                      htmlFor={`base-${group.id}-end`}
                    >
                      <input
                        id={`base-${group.id}-end`}
                        type="time"
                        className="admin-input"
                        value={group.endTime}
                        onChange={(event) =>
                          updateBaseGroup(group.id, {
                            endTime: event.target.value,
                          })
                        }
                      />
                    </FormField>
                  </div>
                  {baseErrors[`${group.id}-time`] ? (
                    <p className="admin-error-text">
                      {baseErrors[`${group.id}-time`]}
                    </p>
                  ) : (
                    <p className="admin-help">
                      A window can cross midnight, for example 18:00 to 01:00.
                    </p>
                  )}

                  <div className="mt-3">
                    <FormField
                      label="Base price"
                      htmlFor={`base-${group.id}-price`}
                      error={baseErrors[`${group.id}-price`]}
                      hint="Flat BDT amount. Percentages are always derived."
                    >
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--admin-muted)]">
                          ৳
                        </span>
                        <input
                          id={`base-${group.id}-price`}
                          type="number"
                          min={1}
                          step={1}
                          inputMode="numeric"
                          className="admin-input pl-8"
                          value={group.basePrice}
                          onChange={(event) =>
                            updateBaseGroup(group.id, {
                              basePrice: Number(event.target.value),
                            })
                          }
                          aria-invalid={
                            baseErrors[`${group.id}-price`] ? "true" : "false"
                          }
                        />
                      </div>
                    </FormField>
                  </div>
                </div>
              ))}
            </div>

            {baseErrors.overlap ? (
              <div className="admin-warning mt-4" role="alert">
                <AlertTriangle
                  size={17}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <p>{baseErrors.overlap}</p>
              </div>
            ) : null}

            <div className="mt-5 flex flex-col gap-2 border-t border-[var(--admin-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-[var(--admin-muted)]">
                Saving base prices does not change already confirmed booking
                amounts.
              </p>
              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={baseBusy}
              >
                {baseBusy ? (
                  <Loader2
                    size={17}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save size={17} aria-hidden="true" />
                )}
                Save base prices
              </button>
            </div>
          </form>

          <aside className="admin-card h-fit p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
                <Info size={18} aria-hidden="true" />
              </span>
              <h2 className="admin-section-title">How pricing resolves</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--admin-muted)]">
              Discounts never stack. The first matching rule wins.
            </p>
            <ol className="mt-4 grid gap-2">
              {[
                {
                  number: "1",
                  title: "Single-slot override",
                  text: "A specific date and start time.",
                },
                {
                  number: "2",
                  title: "Day override",
                  text: "Every slot on a chosen date.",
                },
                {
                  number: "3",
                  title: "Active campaign",
                  text: "Any date inside the campaign range.",
                },
                {
                  number: "4",
                  title: "Base price",
                  text: "The morning or night group price.",
                },
              ].map((item) => (
                <li
                  key={item.number}
                  className="flex gap-2.5 rounded-[10px] border border-[var(--admin-border)] p-2.5"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--admin-accent-soft)] text-xs font-bold text-[var(--admin-accent)]">
                    {item.number}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--admin-text)]">
                      {item.title}
                    </span>
                    <span className="block text-xs leading-relaxed text-[var(--admin-muted)]">
                      {item.text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-4 border-t border-[var(--admin-border)] pt-3">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-[var(--admin-muted)]">
                <Sparkles
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--admin-accent)]"
                  aria-hidden="true"
                />
                All percentages update automatically when base prices change.
                Dates use the Asia/Dhaka calendar.
              </p>
            </div>
          </aside>
        </div>
      ) : null}

      {tab === "Campaigns" ? (
        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="admin-section-title">Campaigns</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--admin-muted)]">
                Set flat BDT discounts for a date range. Campaigns run
                automatically and are visible in the slot preview.
              </p>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={openNewCampaign}
            >
              <Plus size={17} aria-hidden="true" />
              New campaign
            </button>
          </div>

          {overlapWarnings.length > 0 ? (
            <div className="admin-warning mb-4" role="status">
              <AlertTriangle
                size={17}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Overlapping active campaigns</p>
                <p className="mt-0.5">
                  {overlapWarnings
                    .map(
                      ({ first, second }) =>
                        `“${first.name}” and “${second.name}”`,
                    )
                    .join("; ")}
                  . Discounts do not stack; the most recently updated matching
                  campaign wins.
                </p>
              </div>
            </div>
          ) : null}

          {sortedCampaigns.length === 0 ? (
            <div className="admin-card">
              <EmptyState
                icon={BadgePercent}
                title="No campaigns yet"
                description="Create a campaign for holidays, Ramadan, or any date range. Flat amounts become percentages automatically."
                action={
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={openNewCampaign}
                  >
                    <Plus size={17} aria-hidden="true" />
                    Create campaign
                  </button>
                }
              />
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {sortedCampaigns.map((campaign) => {
                const status = getCampaignStatus(campaign, today);
                const morningGroup =
                  state.groups.find((group) => group.id === "morning") ??
                  state.groups[0];
                const nightGroup =
                  state.groups.find((group) => group.id === "night") ??
                  state.groups[1] ??
                  state.groups[0];
                const overlapNames = campaigns
                  .filter(
                    (other) =>
                      other.id !== campaign.id &&
                      other.active &&
                      campaign.active &&
                      campaignsOverlap(campaign, other),
                  )
                  .map((other) => other.name);
                const rowBusy = campaignRowBusy === campaign.id;
                return (
                  <article key={campaign.id} className="admin-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold leading-snug text-[var(--admin-text)]">
                          {campaign.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--admin-muted)]">
                          <CalendarDays
                            size={14}
                            aria-hidden="true"
                          />
                          {formatDate(campaign.startDate)} –{" "}
                          {formatDate(campaign.endDate)}
                        </p>
                      </div>
                      <StatusBadge tone={STATUS_TONE[status]}>
                        {status}
                      </StatusBadge>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {[
                        {
                          group: "morning" as const,
                          label: "Morning",
                          amount: campaign.morningDiscount,
                          basePrice: morningGroup?.basePrice ?? 0,
                        },
                        {
                          group: "night" as const,
                          label: "Night",
                          amount: campaign.nightDiscount,
                          basePrice: nightGroup?.basePrice ?? 0,
                        },
                      ].map((item) => {
                        const amount = item.amount ?? 0;
                        const aboveBase = amount > item.basePrice;
                        const percent =
                          amount > 0
                            ? getDiscountPercentage(
                                Math.min(amount, item.basePrice),
                                item.basePrice,
                              )
                            : 0;
                        return (
                          <div
                            key={item.group}
                            className="admin-card-muted p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text)]">
                                <GroupIcon group={item.group} size={14} />
                                {item.label}
                              </span>
                              <span className="text-sm font-bold text-[var(--admin-text)]">
                                {amount > 0 ? formatBDT(amount) : "—"}
                              </span>
                            </div>
                            <p
                              className={cn(
                                "mt-1 text-[11px] leading-relaxed",
                                aboveBase
                                  ? "text-[var(--admin-rejected-text)]"
                                  : "text-[var(--admin-muted)]",
                              )}
                            >
                              {amount <= 0
                                ? "No discount"
                                : aboveBase
                                  ? `Above the current ${formatBDT(
                                      item.basePrice,
                                    )} base price`
                                  : `${percent}% off ${formatBDT(
                                      item.basePrice,
                                    )}`}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {campaign.active && overlapNames.length > 0 ? (
                      <p className="mt-3 rounded-[10px] bg-[var(--admin-warning-bg)] px-2.5 py-2 text-xs leading-relaxed text-[var(--admin-warning-text)]">
                        Overlaps with {overlapNames.join(", ")}. The most
                        recently updated matching campaign wins.
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--admin-border)] pt-3">
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => openEditCampaign(campaign)}
                      >
                        <Edit3 size={15} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => void handleDuplicateCampaign(campaign)}
                        disabled={rowBusy}
                      >
                        {rowBusy ? (
                          <Loader2
                            size={15}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy size={15} aria-hidden="true" />
                        )}
                        Duplicate
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => void handleToggleCampaign(campaign)}
                        disabled={rowBusy}
                      >
                        {campaign.active ? (
                          <Pause size={15} aria-hidden="true" />
                        ) : (
                          <Play size={15} aria-hidden="true" />
                        )}
                        {campaign.active ? "Pause" : "Resume"}
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger-outline admin-btn-sm"
                        onClick={() => setDeleteCampaignTarget(campaign)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {tab === "Overrides" ? (
        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="admin-section-title">Overrides</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--admin-muted)]">
                Override a whole day or one slot with a flat discount, no
                discount, or a custom fixed price.
              </p>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() =>
                openNewOverride({ scope: "Day", date: previewDate })
              }
            >
              <Plus size={17} aria-hidden="true" />
              New override
            </button>
          </div>

          <div className="admin-card-muted mb-4 flex items-start gap-2.5 p-3 text-sm leading-relaxed text-[var(--admin-muted)]">
            <Tag size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              A slot override beats a day override, which beats a campaign.
              Overrides are optional; without one, the campaign or base price
              applies.
            </p>
          </div>

          {sortedOverrides.length === 0 ? (
            <div className="admin-card">
              <EmptyState
                icon={Tag}
                title="No overrides yet"
                description="Add a day or slot override when a specific booking needs a special price."
                action={
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() =>
                      openNewOverride({ scope: "Day", date: previewDate })
                    }
                  >
                    <Plus size={17} aria-hidden="true" />
                    Create override
                  </button>
                }
              />
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {sortedOverrides.map((override) => {
                const targetGroup =
                  override.scope === "Slot" && override.startTime
                    ? getSlotGroup(override.startTime, state.groups)
                    : null;
                const morningGroup =
                  state.groups.find((group) => group.id === "morning") ??
                  state.groups[0];
                const nightGroup =
                  state.groups.find((group) => group.id === "night") ??
                  state.groups[1] ??
                  state.groups[0];
                const priceText =
                  override.customPrice !== null
                    ? `Custom price ${formatBDT(override.customPrice)}`
                    : override.discountAmount && override.discountAmount > 0
                      ? override.scope === "Slot"
                        ? `${formatBDT(
                            override.discountAmount,
                          )} off · ${getDiscountPercentage(
                            override.discountAmount,
                            getGroupBasePrice(
                              targetGroup ?? "morning",
                              state.groups,
                            ),
                          )}%`
                        : `${formatBDT(
                            override.discountAmount,
                          )} off · ${getDiscountPercentage(
                            override.discountAmount,
                            morningGroup?.basePrice ?? 0,
                          )}% morning / ${getDiscountPercentage(
                            override.discountAmount,
                            nightGroup?.basePrice ?? 0,
                          )}% night`
                      : "No discount";
                return (
                  <article key={override.id} className="admin-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge
                            tone={
                              override.scope === "Day" ? "regular" : "active"
                            }
                          >
                            {override.scope}
                          </StatusBadge>
                          <span className="text-sm font-semibold text-[var(--admin-text)]">
                            {formatDateLong(override.date)}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--admin-muted)]">
                          <Clock3 size={14} aria-hidden="true" />
                          {override.scope === "Slot" && override.startTime
                            ? `Starts at ${formatTime(override.startTime)} · ${
                                targetGroup === "night" ? "Night" : "Morning"
                              } group`
                            : "Applies to every slot that day"}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[var(--admin-accent)]">
                        {priceText}
                      </span>
                    </div>

                    {override.note ? (
                      <p className="mt-2 rounded-[10px] bg-[var(--admin-card-muted)] px-2.5 py-2 text-xs leading-relaxed text-[var(--admin-muted)]">
                        Note: {override.note}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--admin-border)] pt-3">
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => openEditOverride(override)}
                      >
                        <Edit3 size={15} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger-outline admin-btn-sm"
                        onClick={() => setDeleteOverrideTarget(override)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {tab === "Price Preview" ? (
        <div>
          <section className="admin-card mb-5 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => setPreviewDate(addDaysISO(previewDate, -1))}
                    aria-label="Previous day"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => setPreviewDate(addDaysISO(previewDate, 1))}
                    aria-label="Next day"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                </div>
                <div>
                  <label className="admin-label" htmlFor="pricing-preview-date">
                    Preview date
                  </label>
                  <DatePicker
                    id="pricing-preview-date"
                    value={previewDate}
                    className="max-w-[220px]"
                    onChange={(value) => {
                      if (value) setPreviewDate(value);
                    }}
                  />
                  <p className="mt-1 text-xs text-[var(--admin-muted)]">
                    {formatDateLong(previewDate)}
                  </p>
                </div>
                {previewDate !== today ? (
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    onClick={() => setPreviewDate(today)}
                  >
                    Today
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-[var(--admin-muted)]">
                <span className="rounded-full bg-[var(--admin-card-muted)] px-2.5 py-1">
                  Morning base{" "}
                  {formatBDT(getGroupBasePrice("morning", state.groups))}
                </span>
                <span className="rounded-full bg-[var(--admin-card-muted)] px-2.5 py-1">
                  Night base{" "}
                  {formatBDT(getGroupBasePrice("night", state.groups))}
                </span>
              </div>
            </div>
          </section>

          <section className="mb-6">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="admin-section-title">7-day calendar</h2>
                <p className="mt-1 text-sm text-[var(--admin-muted)]">
                  {formatCalendarDate(calendarDays[0])} –{" "}
                  {formatCalendarDate(calendarDays[6])}. Click a day to inspect
                  every slot.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => setCalendarStart(addDaysISO(calendarStart, -7))}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => {
                    setCalendarStart(today);
                    setPreviewDate(today);
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Today
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => setCalendarStart(addDaysISO(calendarStart, 7))}
                >
                  Next
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {calendarDays.map((day) => {
                const morning = getGroupSummary(
                  day,
                  state.groups.find((group) => group.id === "morning") ??
                    state.groups[0],
                  allSlots,
                  state,
                );
                const night = getGroupSummary(
                  day,
                  state.groups.find((group) => group.id === "night") ??
                    state.groups[1] ??
                    state.groups[0],
                  allSlots,
                  state,
                );
                const dayOverride = overrides.find(
                  (override) =>
                    override.scope === "Day" && override.date === day,
                );
                const slotOverrides = overrides.filter(
                  (override) =>
                    override.scope === "Slot" && override.date === day,
                ).length;
                const campaignActive = campaigns.some((campaign) =>
                  campaignAppliesOn(campaign, day),
                );
                return (
                  <button
                    key={day}
                    type="button"
                    className={cn(
                      "admin-card p-3 text-left transition hover:border-[var(--admin-border-strong)] hover:shadow-[var(--admin-shadow-lg)]",
                      day === previewDate &&
                        "border-[var(--admin-accent)] ring-1 ring-[var(--admin-accent)]",
                    )}
                    onClick={() => {
                      setPreviewDate(day);
                      setDrawerDate(day);
                    }}
                    aria-label={`View prices for ${formatDateLong(day)}`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--admin-muted)]">
                          {formatWeekday(day).slice(0, 3)}
                        </p>
                        <p className="mt-0.5 text-lg font-bold leading-tight text-[var(--admin-text)]">
                          {Number(day.slice(8, 10))}
                        </p>
                        <p className="text-xs text-[var(--admin-muted)]">
                          {formatCalendarDate(day).split(" ")[1]}
                        </p>
                      </div>
                      {day === today ? (
                        <span className="rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--admin-accent)]">
                          Today
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 grid gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-[var(--admin-muted)]">
                          <GroupIcon group="morning" size={13} />
                          Morning
                        </span>
                        <span
                          className={cn(
                            "font-semibold",
                            morning.hasDiscount
                              ? "text-[var(--admin-accent)]"
                              : "text-[var(--admin-text)]",
                          )}
                        >
                          {morning.maxFinalPrice > morning.finalPrice
                            ? "from "
                            : ""}
                          {formatBDT(morning.finalPrice)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-[var(--admin-muted)]">
                          <GroupIcon group="night" size={13} />
                          Night
                        </span>
                        <span
                          className={cn(
                            "font-semibold",
                            night.hasDiscount
                              ? "text-[var(--admin-accent)]"
                              : "text-[var(--admin-text)]",
                          )}
                        >
                          {night.maxFinalPrice > night.finalPrice
                            ? "from "
                            : ""}
                          {formatBDT(night.finalPrice)}
                        </span>
                      </div>
                    </div>

                    {dayOverride || slotOverrides > 0 || campaignActive ? (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {dayOverride ? (
                          <span className="rounded-full bg-[var(--admin-regular-bg)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--admin-regular-text)]">
                            Day override
                          </span>
                        ) : null}
                        {slotOverrides > 0 ? (
                          <span className="rounded-full bg-[var(--admin-confirmed-bg)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--admin-confirmed-text)]">
                            {slotOverrides} slot
                          </span>
                        ) : null}
                        {campaignActive ? (
                          <span className="rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--admin-accent)]">
                            Campaign
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="admin-section-title">
                  Slot prices for {formatDateLong(previewDate)}
                </h2>
                <p className="mt-1 text-sm text-[var(--admin-muted)]">
                  {previewDiscountedCount} of {previewEntries.length} slots have
                  a discount. Base, final amount and source are shown per slot.
                </p>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDrawerDate(previewDate)}
              >
                <CalendarDays size={17} aria-hidden="true" />
                Open day detail
              </button>
            </div>

            {previewEntries.length === 0 ? (
              <div className="admin-card">
                <EmptyState
                  icon={Clock3}
                  title="No bookable slots"
                  description="Set up opening hours and slot duration in Slot Management to preview prices."
                  action={
                    <Link
                      href="/admin/slots"
                      className="admin-btn admin-btn-secondary"
                    >
                      Open Slot Management
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {previewEntries.map(({ slot, result }) => (
                  <SlotPriceCard
                    key={`${previewDate}-${slot.startTime}`}
                    slot={slot}
                    result={result}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      <PricingCampaignModal
        open={campaignOpen}
        onClose={() => {
          setCampaignOpen(false);
          setCampaignEditing(null);
        }}
        initial={campaignEditing}
        campaigns={campaigns}
        groups={state.groups}
        slots={allSlots}
        overrides={overrides}
        busy={campaignBusy}
        onSave={handleSaveCampaign}
      />

      <PricingOverrideModal
        open={overrideOpen}
        onClose={() => {
          setOverrideOpen(false);
          setOverrideEditing(null);
        }}
        initial={overrideEditing}
        prefill={overridePrefill}
        groups={state.groups}
        slots={allSlots}
        overrides={overrides}
        busy={overrideBusy}
        onSave={handleSaveOverride}
      />

      <ConfirmDialog
        open={Boolean(deleteCampaignTarget)}
        onClose={() => setDeleteCampaignTarget(null)}
        onConfirm={handleDeleteCampaign}
        title="Delete campaign?"
        description={
          deleteCampaignTarget
            ? `“${deleteCampaignTarget.name}” will be removed from pricing. Existing bookings are not affected.`
            : undefined
        }
        confirmLabel="Delete campaign"
        busy={deleteCampaignBusy}
      />

      <ConfirmDialog
        open={Boolean(deleteOverrideTarget)}
        onClose={() => setDeleteOverrideTarget(null)}
        onConfirm={handleDeleteOverride}
        title="Delete override?"
        description={
          deleteOverrideTarget
            ? `The ${deleteOverrideTarget.scope.toLowerCase()} override for ${formatDateLong(
                deleteOverrideTarget.date,
              )} will be removed.`
            : undefined
        }
        confirmLabel="Delete override"
        busy={deleteOverrideBusy}
      />

      <Drawer
        open={Boolean(drawerDate)}
        onClose={() => setDrawerDate(null)}
        title={drawerDate ? formatDateLong(drawerDate) : "Day detail"}
        description="Base and final prices for every slot. Add a day or slot override from here."
        footer={
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
            onClick={() => setDrawerDate(null)}
          >
            Done
          </button>
        }
      >
        {drawerDate ? (
          <>
            <div className="mb-4 flex flex-col gap-2">
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => openDayOverride(drawerDate)}
              >
                {drawerDayOverride ? (
                  <Edit3 size={17} aria-hidden="true" />
                ) : (
                  <Plus size={17} aria-hidden="true" />
                )}
                {drawerDayOverride
                  ? "Edit day override"
                  : "Add day override"}
              </button>
              {drawerDayOverride ? (
                <p className="rounded-[10px] bg-[var(--admin-card-muted)] px-2.5 py-2 text-xs leading-relaxed text-[var(--admin-muted)]">
                  {drawerDayOverride.note || "A day override is applied."}
                </p>
              ) : null}
            </div>

            <div className="mb-4 grid gap-2 sm:grid-cols-2">
              {state.groups.map((group) => {
                const summary = getGroupSummary(
                  drawerDate,
                  group,
                  allSlots,
                  state,
                );
                return (
                  <div key={group.id} className="admin-card-muted p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text)]">
                        <GroupIcon group={group.id} size={14} />
                        {group.label}
                      </span>
                      <span className="text-sm font-bold text-[var(--admin-text)]">
                        {summary.maxFinalPrice > summary.finalPrice
                          ? "from "
                          : ""}
                        {formatBDT(summary.finalPrice)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--admin-muted)]">
                      Base {formatBDT(summary.basePrice)}
                      {summary.hasDiscount ? " · discount active" : ""}
                    </p>
                  </div>
                );
              })}
            </div>

            {drawerEntries.length === 0 ? (
              <EmptyState
                icon={Clock3}
                title="No slots for this day"
                description="Set up opening hours in Slot Management."
              />
            ) : (
              <div className="grid gap-3">
                {drawerEntries.map(({ slot, result }) => (
                  <SlotPriceCard
                    key={`${drawerDate}-${slot.startTime}`}
                    slot={slot}
                    result={result}
                    onOverride={() =>
                      openSlotOverride(drawerDate, slot.startTime)
                    }
                  />
                ))}
              </div>
            )}
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
