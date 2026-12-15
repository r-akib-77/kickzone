export type PricingGroupId = "morning" | "night";
export type PricingGroupLabel = "Morning" | "Night";

export interface PricingGroup {
  id: PricingGroupId;
  label: PricingGroupLabel;
  startTime: string;
  endTime: string;
  basePrice: number;
}

export interface PricingCampaign {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  active: boolean;
  /** Flat BDT discount. null means the group is not discounted. */
  morningDiscount: number | null;
  nightDiscount: number | null;
  createdAt: string;
  updatedAt: string;
}

export type PricingOverrideScope = "Day" | "Slot";

export interface PricingOverride {
  id: string;
  scope: PricingOverrideScope;
  date: string;
  /** Present only when scope is "Slot". */
  startTime?: string;
  /** Flat BDT discount. 0 explicitly means "no discount". */
  discountAmount: number | null;
  /** When set, replaces the calculated price entirely. */
  customPrice: number | null;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PricingState {
  version: 1;
  groups: PricingGroup[];
  campaigns: PricingCampaign[];
  overrides: PricingOverride[];
  updatedAt: string;
}

export interface PricingSlot {
  startTime: string;
  endTime: string;
  group: PricingGroupId;
}

export type PricingSourceType =
  | "Base"
  | "Campaign"
  | "Day override"
  | "Slot override";

export interface PricingSource {
  type: PricingSourceType;
  label: string;
  id?: string;
  note?: string;
}

export interface FinalPrice {
  basePrice: number;
  discountAmount: number;
  finalPrice: number;
  percentage: number;
  source: PricingSource;
}

export type CampaignStatus = "Running" | "Upcoming" | "Expired" | "Paused";

export interface PricingCampaignInput {
  id?: string;
  name: string;
  startDate: string;
  endDate: string;
  active: boolean;
  morningDiscount: number | null;
  nightDiscount: number | null;
}

export interface PricingOverrideInput {
  id?: string;
  scope: PricingOverrideScope;
  date: string;
  startTime?: string;
  discountAmount: number | null;
  customPrice: number | null;
  note?: string;
}

export interface BasePricesInput {
  groups: PricingGroup[];
}
