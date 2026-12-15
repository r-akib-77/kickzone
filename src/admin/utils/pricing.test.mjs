import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPricingSlots,
  campaignsOverlap,
  getCampaignStatus,
  getFinalPrice,
  getSlotGroup,
} from "./pricing.ts";

const GROUPS = [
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

const MORNING_SLOT = {
  startTime: "06:00",
  endTime: "07:30",
  group: "morning",
};

const NIGHT_SLOT = {
  startTime: "22:00",
  endTime: "01:00",
  group: "night",
};

function makeCampaign(overrides = {}) {
  return {
    id: "camp-ramadan",
    name: "Ramadan 2027",
    startDate: "2027-02-18",
    endDate: "2027-03-19",
    active: true,
    morningDiscount: 150,
    nightDiscount: 200,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeState(overrides = {}) {
  return {
    version: 1,
    groups: GROUPS,
    campaigns: [],
    overrides: [],
    updatedAt: "2026-12-08T00:00:00.000Z",
    ...overrides,
  };
}

test("returns the group base price when nothing applies", () => {
  const result = getFinalPrice("2026-12-08", MORNING_SLOT, makeState());
  assert.deepEqual(result, {
    basePrice: 1500,
    discountAmount: 0,
    finalPrice: 1500,
    percentage: 0,
    source: { type: "Base", label: "Base price" },
  });
});

test("applies a campaign on inclusive start and end dates", () => {
  const state = makeState({ campaigns: [makeCampaign()] });

  const firstDay = getFinalPrice("2027-02-18", MORNING_SLOT, state);
  assert.equal(firstDay.finalPrice, 1350);
  assert.equal(firstDay.discountAmount, 150);
  assert.equal(firstDay.percentage, 10);
  assert.equal(firstDay.source.type, "Campaign");
  assert.equal(firstDay.source.label, "Ramadan 2027");

  const lastDay = getFinalPrice("2027-03-19", NIGHT_SLOT, state);
  assert.equal(lastDay.finalPrice, 1600);
  assert.equal(lastDay.percentage, 11.1);
});

test("ignores campaigns outside their date range or paused", () => {
  const state = makeState({ campaigns: [makeCampaign()] });

  assert.equal(
    getFinalPrice("2027-02-17", MORNING_SLOT, state).finalPrice,
    1500,
  );
  assert.equal(
    getFinalPrice("2027-03-20", MORNING_SLOT, state).finalPrice,
    1500,
  );

  const paused = makeState({
    campaigns: [makeCampaign({ active: false })],
  });
  assert.equal(getFinalPrice("2027-02-20", MORNING_SLOT, paused).finalPrice, 1500);
});

test("uses the latest updated active campaign when campaigns overlap", () => {
  const state = makeState({
    campaigns: [
      makeCampaign({
        id: "older",
        name: "Older campaign",
        morningDiscount: 100,
        updatedAt: "2026-12-01T00:00:00.000Z",
      }),
      makeCampaign({
        id: "newer",
        name: "Newer campaign",
        morningDiscount: 250,
        updatedAt: "2026-12-05T00:00:00.000Z",
      }),
    ],
  });

  const result = getFinalPrice("2027-02-20", MORNING_SLOT, state);
  assert.equal(result.finalPrice, 1250);
  assert.equal(result.source.label, "Newer campaign");
});

test("a day override beats a campaign and a slot override beats the day override", () => {
  const state = makeState({
    campaigns: [makeCampaign()],
    overrides: [
      {
        id: "day-1",
        scope: "Day",
        date: "2027-02-20",
        discountAmount: 300,
        customPrice: null,
        note: "Holiday special",
        createdAt: "2026-12-02T00:00:00.000Z",
        updatedAt: "2026-12-02T00:00:00.000Z",
      },
      {
        id: "slot-1",
        scope: "Slot",
        date: "2027-02-20",
        startTime: "22:00",
        discountAmount: 500,
        customPrice: null,
        note: "Corporate booking",
        createdAt: "2026-12-03T00:00:00.000Z",
        updatedAt: "2026-12-03T00:00:00.000Z",
      },
    ],
  });

  const morning = getFinalPrice("2027-02-20", MORNING_SLOT, state);
  assert.equal(morning.finalPrice, 1200);
  assert.equal(morning.source.type, "Day override");

  const night = getFinalPrice("2027-02-20", NIGHT_SLOT, state);
  assert.equal(night.finalPrice, 1300);
  assert.equal(night.source.type, "Slot override");
  assert.equal(night.source.note, "Corporate booking");
});

test("a zero-amount override explicitly removes a campaign discount", () => {
  const state = makeState({
    campaigns: [makeCampaign()],
    overrides: [
      {
        id: "day-none",
        scope: "Day",
        date: "2027-02-20",
        discountAmount: 0,
        customPrice: null,
        note: "No promotion today",
        createdAt: "2026-12-02T00:00:00.000Z",
        updatedAt: "2026-12-02T00:00:00.000Z",
      },
    ],
  });

  const result = getFinalPrice("2027-02-20", MORNING_SLOT, state);
  assert.equal(result.finalPrice, 1500);
  assert.equal(result.discountAmount, 0);
  assert.equal(result.source.type, "Day override");
});

test("supports a custom fixed price and derives the percentage", () => {
  const state = makeState({
    overrides: [
      {
        id: "slot-custom",
        scope: "Slot",
        date: "2026-12-31",
        startTime: "06:00",
        discountAmount: null,
        customPrice: 1000,
        createdAt: "2026-12-02T00:00:00.000Z",
        updatedAt: "2026-12-02T00:00:00.000Z",
      },
    ],
  });

  const result = getFinalPrice("2026-12-31", MORNING_SLOT, state);
  assert.equal(result.finalPrice, 1000);
  assert.equal(result.discountAmount, 500);
  assert.equal(result.percentage, 33.3);
  assert.equal(result.source.type, "Slot override");
});

test("never returns a negative final price when the discount exceeds the base", () => {
  const state = makeState({
    campaigns: [makeCampaign({ morningDiscount: 2000 })],
  });

  const result = getFinalPrice("2027-02-20", MORNING_SLOT, state);
  assert.equal(result.finalPrice, 0);
  assert.equal(result.discountAmount, 1500);
  assert.equal(result.percentage, 100);
});

test("a night slot crossing midnight belongs to its start date", () => {
  const state = makeState({
    campaigns: [
      makeCampaign({
        id: "new-year",
        name: "New Year",
        startDate: "2026-12-31",
        endDate: "2026-12-31",
        morningDiscount: null,
        nightDiscount: 300,
      }),
    ],
  });

  const startDate = getFinalPrice("2026-12-31", NIGHT_SLOT, state);
  assert.equal(startDate.finalPrice, 1500);
  assert.equal(startDate.source.label, "New Year");

  const nextDate = getFinalPrice("2027-01-01", NIGHT_SLOT, state);
  assert.equal(nextDate.finalPrice, 1800);
  assert.equal(nextDate.source.type, "Base");
});

test("derives campaign status from dates and the active toggle", () => {
  const campaign = makeCampaign();
  assert.equal(getCampaignStatus(campaign, "2027-02-18"), "Running");
  assert.equal(getCampaignStatus(campaign, "2027-02-17"), "Upcoming");
  assert.equal(getCampaignStatus(campaign, "2027-03-20"), "Expired");
  assert.equal(
    getCampaignStatus(makeCampaign({ active: false }), "2027-02-20"),
    "Paused",
  );
});

test("detects overlapping campaign dates", () => {
  const first = { startDate: "2027-02-01", endDate: "2027-02-10" };
  const second = { startDate: "2027-02-10", endDate: "2027-02-20" };
  const third = { startDate: "2027-02-11", endDate: "2027-02-20" };

  assert.equal(campaignsOverlap(first, second), true);
  assert.equal(campaignsOverlap(first, third), false);
});

test("classifies and builds pricing slots using the configured windows", () => {
  assert.equal(getSlotGroup("06:00", GROUPS), "morning");
  assert.equal(getSlotGroup("17:00", GROUPS), "morning");
  assert.equal(getSlotGroup("18:00", GROUPS), "night");
  assert.equal(getSlotGroup("00:30", GROUPS), "night");

  const slots = buildPricingSlots(
    [
      { startTime: "06:00", endTime: "07:30" },
      { startTime: "22:00", endTime: "23:30" },
    ],
    GROUPS,
  );
  assert.deepEqual(
    slots.map((slot) => slot.group),
    ["morning", "night"],
  );
});
