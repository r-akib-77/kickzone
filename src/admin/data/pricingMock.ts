import type {
  BasePricesInput,
  PricingCampaign,
  PricingCampaignInput,
  PricingGroup,
  PricingOverride,
  PricingOverrideInput,
  PricingState,
} from "./pricingTypes";
import { addLogEntry } from "./activityLog";
import { getAdminName } from "@/admin/utils/auth";
import { getSlotGroup } from "@/admin/utils/pricing";
import {
  formatBDT,
  formatDate,
  formatDateLong,
  formatTime,
  uid,
} from "@/admin/utils/format";

const STORAGE_KEY = "kz_admin_pricing_v1";
export const PRICING_DATA_EVENT = "kz-admin-pricing-changed";
const LATENCY = 140;

function wait(ms = LATENCY): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function notifyDataChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PRICING_DATA_EVENT));
  }
}

function nowISO(): string {
  return new Date().toISOString();
}

function defaultGroups(): PricingGroup[] {
  return [
    {
      id: "morning",
      label: "Morning",
      startTime: "06:00",
      endTime: "12:00",
      basePrice: 1500,
    },
    {
      id: "night",
      label: "Night",
      startTime: "18:00",
      endTime: "01:00",
      basePrice: 1800,
    },
  ];
}

function createSeedState(): PricingState {
  const now = nowISO();
  return {
    version: 1,
    groups: defaultGroups(),
    campaigns: [
      {
        id: "camp-ramadan-2027",
        name: "Ramadan 2027",
        startDate: "2027-02-18",
        endDate: "2027-03-19",
        active: true,
        morningDiscount: 150,
        nightDiscount: 200,
        createdAt: now,
        updatedAt: now,
      },
    ],
    overrides: [
      {
        id: "override-christmas-2026",
        scope: "Day",
        date: "2026-12-25",
        discountAmount: 200,
        customPrice: null,
        note: "Holiday special",
        createdAt: now,
        updatedAt: now,
      },
    ],
    updatedAt: now,
  };
}

function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeMoney(value: unknown, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.round(value));
}

function normalizeGroups(value: unknown): PricingGroup[] {
  const source = Array.isArray(value) ? value : [];
  return defaultGroups().map((fallback) => {
    const candidate = source.find(
      (item): item is Partial<PricingGroup> =>
        Boolean(item) &&
        typeof item === "object" &&
        (item as { id?: unknown }).id === fallback.id,
    );
    return {
      ...fallback,
      startTime:
        candidate && isValidTime(candidate.startTime)
          ? candidate.startTime
          : fallback.startTime,
      endTime:
        candidate && isValidTime(candidate.endTime)
          ? candidate.endTime
          : fallback.endTime,
      basePrice:
        candidate &&
        typeof candidate.basePrice === "number" &&
        candidate.basePrice > 0
          ? normalizeMoney(candidate.basePrice, fallback.basePrice)
          : fallback.basePrice,
    };
  });
}

function normalizeCampaign(value: unknown): PricingCampaign | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<PricingCampaign>;
  if (
    typeof candidate.name !== "string" ||
    !candidate.name.trim() ||
    !isValidDate(candidate.startDate) ||
    !isValidDate(candidate.endDate) ||
    candidate.endDate < candidate.startDate
  ) {
    return null;
  }
  const createdAt =
    typeof candidate.createdAt === "string" ? candidate.createdAt : nowISO();
  return {
    id:
      typeof candidate.id === "string" && candidate.id
        ? candidate.id
        : uid("camp"),
    name: candidate.name.trim(),
    startDate: candidate.startDate,
    endDate: candidate.endDate,
    active: Boolean(candidate.active),
    morningDiscount:
      candidate.morningDiscount === null ||
      candidate.morningDiscount === undefined
        ? null
        : normalizeMoney(candidate.morningDiscount),
    nightDiscount:
      candidate.nightDiscount === null ||
      candidate.nightDiscount === undefined
        ? null
        : normalizeMoney(candidate.nightDiscount),
    createdAt,
    updatedAt:
      typeof candidate.updatedAt === "string" ? candidate.updatedAt : createdAt,
  };
}

function normalizeOverride(value: unknown): PricingOverride | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<PricingOverride>;
  if (
    (candidate.scope !== "Day" && candidate.scope !== "Slot") ||
    !isValidDate(candidate.date)
  ) {
    return null;
  }
  if (candidate.scope === "Slot" && !isValidTime(candidate.startTime)) {
    return null;
  }
  const customPrice =
    candidate.customPrice === null || candidate.customPrice === undefined
      ? null
      : normalizeMoney(candidate.customPrice);
  const discountAmount =
    candidate.discountAmount === null ||
    candidate.discountAmount === undefined
      ? null
      : normalizeMoney(candidate.discountAmount);
  if (customPrice === null && discountAmount === null) return null;
  const createdAt =
    typeof candidate.createdAt === "string" ? candidate.createdAt : nowISO();
  return {
    id:
      typeof candidate.id === "string" && candidate.id
        ? candidate.id
        : uid("override"),
    scope: candidate.scope,
    date: candidate.date,
    startTime:
      candidate.scope === "Slot" ? candidate.startTime : undefined,
    discountAmount: customPrice === null ? discountAmount : null,
    customPrice,
    note:
      typeof candidate.note === "string" && candidate.note.trim()
        ? candidate.note.trim()
        : undefined,
    createdAt,
    updatedAt:
      typeof candidate.updatedAt === "string" ? candidate.updatedAt : createdAt,
  };
}

function normalizeState(value: unknown): PricingState {
  if (!value || typeof value !== "object") return createSeedState();
  const candidate = value as Partial<PricingState>;
  if (candidate.version !== 1) return createSeedState();
  return {
    version: 1,
    groups: normalizeGroups(candidate.groups),
    campaigns: Array.isArray(candidate.campaigns)
      ? candidate.campaigns
          .map(normalizeCampaign)
          .filter((campaign): campaign is PricingCampaign => campaign !== null)
      : [],
    overrides: Array.isArray(candidate.overrides)
      ? candidate.overrides
          .map(normalizeOverride)
          .filter((override): override is PricingOverride => override !== null)
      : [],
    updatedAt:
      typeof candidate.updatedAt === "string"
        ? candidate.updatedAt
        : nowISO(),
  };
}

function readPricingState(): PricingState {
  if (typeof window === "undefined") return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (JSON.stringify(normalized) !== JSON.stringify(parsed)) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return createSeedState();
  }
}

function writePricingState(state: PricingState): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  notifyDataChanged();
}

function groupById(groups: PricingGroup[], id: "morning" | "night"): PricingGroup {
  return groups.find((group) => group.id === id) ?? defaultGroups()[id === "morning" ? 0 : 1];
}

function campaignSummary(campaign: PricingCampaign): string {
  const morning = campaign.morningDiscount
    ? `${formatBDT(campaign.morningDiscount)} off`
    : "no discount";
  const night = campaign.nightDiscount
    ? `${formatBDT(campaign.nightDiscount)} off`
    : "no discount";
  return `${formatDate(campaign.startDate)} – ${formatDate(
    campaign.endDate,
  )} · Morning ${morning} · Night ${night} · ${
    campaign.active ? "Active" : "Paused"
  }`;
}

function overrideSummary(override: PricingOverride): string {
  const slot =
    override.scope === "Slot" && override.startTime
      ? ` · ${formatTime(override.startTime)}`
      : "";
  const pricing =
    override.customPrice !== null
      ? `custom price ${formatBDT(override.customPrice)}`
      : override.discountAmount
        ? `${formatBDT(override.discountAmount)} off`
        : "no discount";
  return `${override.scope} override · ${formatDateLong(override.date)}${slot} · ${pricing}${
    override.note ? ` · ${override.note}` : ""
  }`;
}

function logPricing(
  description: string,
  before: string,
  after: string,
  searchText: string,
): void {
  addLogEntry({
    actionType: "Slot",
    description: `${getAdminName()} ${description}`,
    before,
    after,
    searchText,
  });
}

function validateGroups(input: BasePricesInput): PricingGroup[] {
  if (!Array.isArray(input.groups) || input.groups.length !== 2) {
    throw new Error("Both morning and night pricing groups are required.");
  }
  const groups = normalizeGroups(input.groups);
  for (const group of groups) {
    if (!isValidTime(group.startTime) || !isValidTime(group.endTime)) {
      throw new Error(`${group.label} needs valid start and end times.`);
    }
    if (group.startTime === group.endTime) {
      throw new Error(`${group.label} start and end times cannot be the same.`);
    }
    if (group.basePrice <= 0) {
      throw new Error(`${group.label} base price must be greater than 0.`);
    }
  }
  return groups;
}

export async function getPricingState(): Promise<PricingState> {
  await wait();
  return clone(readPricingState());
}

export async function saveBasePrices(
  input: BasePricesInput,
): Promise<PricingState> {
  await wait();
  const groups = validateGroups(input);
  const state = readPricingState();
  const before = state.groups
    .map((group) => `${group.label} ${formatBDT(group.basePrice)}`)
    .join(" · ");
  const next: PricingState = {
    ...state,
    groups,
    updatedAt: nowISO(),
  };
  const after = groups
    .map((group) => `${group.label} ${formatBDT(group.basePrice)}`)
    .join(" · ");
  writePricingState(next);
  logPricing(
    "updated slot base prices.",
    before,
    after,
    "pricing base price morning night",
  );
  return clone(next);
}

export async function saveCampaign(
  input: PricingCampaignInput,
): Promise<PricingState> {
  await wait();
  const name = input.name.trim();
  if (!name) throw new Error("Campaign name is required.");
  if (!isValidDate(input.startDate) || !isValidDate(input.endDate)) {
    throw new Error("Campaign start and end dates are required.");
  }
  if (input.endDate < input.startDate) {
    throw new Error("Campaign end date must be on or after the start date.");
  }

  const state = readPricingState();
  const morningGroup = groupById(state.groups, "morning");
  const nightGroup = groupById(state.groups, "night");
  const morningDiscount =
    input.morningDiscount === null || input.morningDiscount === undefined
      ? null
      : normalizeMoney(input.morningDiscount);
  const nightDiscount =
    input.nightDiscount === null || input.nightDiscount === undefined
      ? null
      : normalizeMoney(input.nightDiscount);

  if (morningDiscount !== null && morningDiscount > morningGroup.basePrice) {
    throw new Error(
      `Morning discount cannot exceed the ${formatBDT(
        morningGroup.basePrice,
      )} morning base price.`,
    );
  }
  if (nightDiscount !== null && nightDiscount > nightGroup.basePrice) {
    throw new Error(
      `Night discount cannot exceed the ${formatBDT(
        nightGroup.basePrice,
      )} night base price.`,
    );
  }
  if (!morningDiscount && !nightDiscount) {
    throw new Error("Add a discount for at least one group.");
  }

  const existing = input.id
    ? state.campaigns.find((campaign) => campaign.id === input.id)
    : undefined;
  if (input.id && !existing) throw new Error("Campaign not found.");

  const timestamp = nowISO();
  const campaign: PricingCampaign = {
    id: existing?.id ?? uid("camp"),
    name,
    startDate: input.startDate,
    endDate: input.endDate,
    active: Boolean(input.active),
    morningDiscount,
    nightDiscount,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  const campaigns = existing
    ? state.campaigns.map((item) =>
        item.id === existing.id ? campaign : item,
      )
    : [campaign, ...state.campaigns];
  const next: PricingState = {
    ...state,
    campaigns,
    updatedAt: timestamp,
  };
  writePricingState(next);
  logPricing(
    existing
      ? `updated campaign “${campaign.name}”.`
      : `created campaign “${campaign.name}”.`,
    existing ? campaignSummary(existing) : "",
    campaignSummary(campaign),
    `${campaign.name} campaign ${campaign.startDate} ${campaign.endDate}`,
  );
  return clone(next);
}

export async function deleteCampaign(id: string): Promise<PricingState> {
  await wait();
  const state = readPricingState();
  const campaign = state.campaigns.find((item) => item.id === id);
  if (!campaign) throw new Error("Campaign not found.");
  const next: PricingState = {
    ...state,
    campaigns: state.campaigns.filter((item) => item.id !== id),
    updatedAt: nowISO(),
  };
  writePricingState(next);
  logPricing(
    `deleted campaign “${campaign.name}”.`,
    campaignSummary(campaign),
    "Deleted",
    `${campaign.name} campaign deleted`,
  );
  return clone(next);
}

export async function toggleCampaign(
  id: string,
  active: boolean,
): Promise<PricingState> {
  await wait();
  const state = readPricingState();
  const campaign = state.campaigns.find((item) => item.id === id);
  if (!campaign) throw new Error("Campaign not found.");
  const updated: PricingCampaign = {
    ...campaign,
    active,
    updatedAt: nowISO(),
  };
  const next: PricingState = {
    ...state,
    campaigns: state.campaigns.map((item) =>
      item.id === id ? updated : item,
    ),
    updatedAt: updated.updatedAt,
  };
  writePricingState(next);
  logPricing(
    `${active ? "resumed" : "paused"} campaign “${campaign.name}”.`,
    campaign.active ? "Active" : "Paused",
    active ? "Active" : "Paused",
    `${campaign.name} campaign ${active ? "resumed" : "paused"}`,
  );
  return clone(next);
}

export async function duplicateCampaign(id: string): Promise<PricingState> {
  await wait();
  const state = readPricingState();
  const campaign = state.campaigns.find((item) => item.id === id);
  if (!campaign) throw new Error("Campaign not found.");
  const timestamp = nowISO();
  const copy: PricingCampaign = {
    ...campaign,
    id: uid("camp"),
    name: `${campaign.name} (copy)`,
    active: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  const next: PricingState = {
    ...state,
    campaigns: [copy, ...state.campaigns],
    updatedAt: timestamp,
  };
  writePricingState(next);
  logPricing(
    `duplicated campaign “${campaign.name}”.`,
    campaignSummary(campaign),
    campaignSummary(copy),
    `${campaign.name} campaign duplicated`,
  );
  return clone(next);
}

export async function saveOverride(
  input: PricingOverrideInput,
): Promise<PricingState> {
  await wait();
  if (!isValidDate(input.date)) throw new Error("Override date is required.");
  if (input.scope === "Slot" && !isValidTime(input.startTime)) {
    throw new Error("Choose a slot for this override.");
  }
  const state = readPricingState();
  const customPrice =
    input.customPrice === null || input.customPrice === undefined
      ? null
      : normalizeMoney(input.customPrice);
  const discountAmount =
    input.discountAmount === null || input.discountAmount === undefined
      ? null
      : normalizeMoney(input.discountAmount);
  if (customPrice !== null && discountAmount !== null) {
    throw new Error("Choose either a discount or a custom price, not both.");
  }
  if (customPrice === null && discountAmount === null) {
    throw new Error("Add a discount or a custom price.");
  }

  if (discountAmount !== null) {
    const maxDiscount =
      input.scope === "Slot"
        ? groupById(
            state.groups,
            getSlotGroup(input.startTime ?? "", state.groups),
          ).basePrice
        : Math.min(
            groupById(state.groups, "morning").basePrice,
            groupById(state.groups, "night").basePrice,
          );
    if (discountAmount > maxDiscount) {
      throw new Error(
        `Discount cannot exceed the ${formatBDT(
          maxDiscount,
        )} base price for this ${
          input.scope === "Slot" ? "slot" : "day"
        }.`,
      );
    }
  }

  const existing = input.id
    ? state.overrides.find((override) => override.id === input.id)
    : undefined;
  if (input.id && !existing) throw new Error("Override not found.");

  const duplicate = state.overrides.find(
    (override) =>
      override.id !== existing?.id &&
      override.scope === input.scope &&
      override.date === input.date &&
      (input.scope === "Day" || override.startTime === input.startTime),
  );
  if (duplicate) {
    throw new Error(
      input.scope === "Day"
        ? "A day override already exists for this date. Edit it instead."
        : "A slot override already exists for this slot. Edit it instead.",
    );
  }

  const timestamp = nowISO();
  const override: PricingOverride = {
    id: existing?.id ?? uid("override"),
    scope: input.scope,
    date: input.date,
    startTime: input.scope === "Slot" ? input.startTime : undefined,
    discountAmount: customPrice === null ? discountAmount : null,
    customPrice,
    note: input.note?.trim() || undefined,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  const overrides = existing
    ? state.overrides.map((item) =>
        item.id === existing.id ? override : item,
      )
    : [override, ...state.overrides];
  const next: PricingState = {
    ...state,
    overrides,
    updatedAt: timestamp,
  };
  writePricingState(next);
  logPricing(
    existing
      ? `updated a ${override.scope.toLowerCase()} override.`
      : `created a ${override.scope.toLowerCase()} override.`,
    existing ? overrideSummary(existing) : "",
    overrideSummary(override),
    `${override.scope} override ${override.date} ${override.note ?? ""}`,
  );
  return clone(next);
}

export async function deleteOverride(id: string): Promise<PricingState> {
  await wait();
  const state = readPricingState();
  const override = state.overrides.find((item) => item.id === id);
  if (!override) throw new Error("Override not found.");
  const next: PricingState = {
    ...state,
    overrides: state.overrides.filter((item) => item.id !== id),
    updatedAt: nowISO(),
  };
  writePricingState(next);
  logPricing(
    `deleted a ${override.scope.toLowerCase()} override.`,
    overrideSummary(override),
    "Deleted",
    `${override.scope} override ${override.date} deleted`,
  );
  return clone(next);
}
