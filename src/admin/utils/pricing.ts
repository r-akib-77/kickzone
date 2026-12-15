import type {
  CampaignStatus,
  FinalPrice,
  PricingCampaign,
  PricingGroup,
  PricingGroupId,
  PricingOverride,
  PricingSlot,
  PricingSource,
  PricingState,
} from "@/admin/data/pricingTypes";

export function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export function timeToMinutes(time24: string): number {
  const [hour = 0, minute = 0] = time24.split(":").map(Number);
  return hour * 60 + minute;
}

/**
 * Checks a slot start time against a group window. Windows may cross midnight,
 * for example 18:00–01:00.
 */
export function isTimeInRange(
  time24: string,
  rangeStart: string,
  rangeEnd: string,
): boolean {
  const time = timeToMinutes(time24);
  const start = timeToMinutes(rangeStart);
  const end = timeToMinutes(rangeEnd);
  if (start === end) return true;
  if (end > start) return time >= start && time < end;
  return time >= start || time < end;
}

/**
 * Classifies a slot start into the configured morning/night window. Times in
 * the middle of the day fall back to morning; early-morning times before the
 * morning window belong to night. This keeps every slot priced with one of the
 * two base prices.
 */
export function getSlotGroup(
  startTime: string,
  groups: PricingGroup[],
): PricingGroupId {
  const morning = groups.find((group) => group.id === "morning");
  const night = groups.find((group) => group.id === "night");

  if (night && isTimeInRange(startTime, night.startTime, night.endTime)) {
    return "night";
  }
  if (morning && isTimeInRange(startTime, morning.startTime, morning.endTime)) {
    return "morning";
  }
  if (morning && timeToMinutes(startTime) < timeToMinutes(morning.startTime)) {
    return "night";
  }
  return "morning";
}

export function buildPricingSlots(
  options: Array<{ startTime: string; endTime: string }>,
  groups: PricingGroup[],
): PricingSlot[] {
  return options.map((option) => ({
    startTime: option.startTime,
    endTime: option.endTime,
    group: getSlotGroup(option.startTime, groups),
  }));
}

export function getGroupBasePrice(
  groupId: PricingGroupId,
  groups: PricingGroup[],
): number {
  const group =
    groups.find((candidate) => candidate.id === groupId) ?? groups[0];
  return Math.max(0, Math.round(group?.basePrice ?? 0));
}

export function getDiscountPercentage(
  discountAmount: number,
  basePrice: number,
): number {
  if (!Number.isFinite(discountAmount) || !Number.isFinite(basePrice)) return 0;
  if (basePrice <= 0 || discountAmount <= 0) return 0;
  return roundOne((Math.min(discountAmount, basePrice) / basePrice) * 100);
}

export function getCampaignAmount(
  campaign: PricingCampaign,
  groupId: PricingGroupId,
): number | null {
  return groupId === "morning"
    ? campaign.morningDiscount
    : campaign.nightDiscount;
}

export function getCampaignStatus(
  campaign: PricingCampaign,
  today: string,
): CampaignStatus {
  if (!campaign.active) return "Paused";
  if (campaign.endDate < today) return "Expired";
  if (campaign.startDate > today) return "Upcoming";
  return "Running";
}

export function campaignsOverlap(
  first: Pick<PricingCampaign, "startDate" | "endDate">,
  second: Pick<PricingCampaign, "startDate" | "endDate">,
): boolean {
  return first.startDate <= second.endDate && second.startDate <= first.endDate;
}

function selectCampaign(
  date: string,
  groupId: PricingGroupId,
  campaigns: PricingCampaign[],
): PricingCampaign | null {
  const matches = campaigns
    .filter((campaign) => {
      if (!campaign.active) return false;
      if (date < campaign.startDate || date > campaign.endDate) return false;
      const amount = getCampaignAmount(campaign, groupId);
      return amount !== null && Number.isFinite(amount) && amount > 0;
    })
    .sort((first, second) => {
      const updated = second.updatedAt.localeCompare(first.updatedAt);
      return updated !== 0
        ? updated
        : second.createdAt.localeCompare(first.createdAt);
    });
  return matches[0] ?? null;
}

function baseResult(basePrice: number): FinalPrice {
  return {
    basePrice,
    discountAmount: 0,
    finalPrice: basePrice,
    percentage: 0,
    source: { type: "Base", label: "Base price" },
  };
}

function overrideResult(
  basePrice: number,
  override: PricingOverride,
): FinalPrice {
  const source: PricingSource = {
    type: override.scope === "Slot" ? "Slot override" : "Day override",
    label: override.scope === "Slot" ? "Slot override" : "Day override",
    id: override.id,
    note: override.note,
  };

  if (override.customPrice !== null && override.customPrice !== undefined) {
    const finalPrice = Math.max(0, Math.round(override.customPrice));
    const discountAmount = Math.max(0, basePrice - finalPrice);
    return {
      basePrice,
      discountAmount,
      finalPrice,
      percentage: getDiscountPercentage(discountAmount, basePrice),
      source,
    };
  }

  const configuredDiscount =
    override.discountAmount !== null &&
    Number.isFinite(override.discountAmount) &&
    override.discountAmount > 0
      ? Math.round(override.discountAmount)
      : 0;
  const discountAmount = Math.min(basePrice, configuredDiscount);
  const finalPrice = Math.max(0, basePrice - discountAmount);
  return {
    basePrice,
    discountAmount,
    finalPrice,
    percentage: getDiscountPercentage(discountAmount, basePrice),
    source,
  };
}

function campaignResult(
  basePrice: number,
  campaign: PricingCampaign,
  amount: number,
): FinalPrice {
  const discountAmount = Math.min(
    basePrice,
    Math.max(0, Math.round(amount)),
  );
  return {
    basePrice,
    discountAmount,
    finalPrice: Math.max(0, basePrice - discountAmount),
    percentage: getDiscountPercentage(discountAmount, basePrice),
    source: {
      type: "Campaign",
      label: campaign.name,
      id: campaign.id,
    },
  };
}

/**
 * Single source of truth for slot pricing.
 *
 * Priority: slot override → day override → active campaign → base price.
 * Campaign dates are inclusive and all dates are Dhaka calendar dates (ISO
 * strings). A night slot crossing midnight belongs to the date it starts on,
 * because `date` is the slot's start date.
 */
export function getFinalPrice(
  date: string,
  slot: PricingSlot,
  state: PricingState,
): FinalPrice {
  const basePrice = getGroupBasePrice(slot.group, state.groups);

  const slotOverride = state.overrides.find(
    (override) =>
      override.scope === "Slot" &&
      override.date === date &&
      override.startTime === slot.startTime,
  );
  if (slotOverride) return overrideResult(basePrice, slotOverride);

  const dayOverride = state.overrides.find(
    (override) => override.scope === "Day" && override.date === date,
  );
  if (dayOverride) return overrideResult(basePrice, dayOverride);

  const campaign = selectCampaign(date, slot.group, state.campaigns);
  if (campaign) {
    const amount = getCampaignAmount(campaign, slot.group);
    if (amount !== null && amount > 0) {
      return campaignResult(basePrice, campaign, amount);
    }
  }

  return baseResult(basePrice);
}
