export type BookingStatus = "Pending" | "Confirmed" | "Rejected" | "Cancelled";
export type PaymentMethod = "bKash" | "Cash";
export type RegularStatus = "Active" | "Ended";
export type PaymentStatus = "Paid" | "Due";
export type SlotStatus =
  | "Available"
  | "Pending"
  | "Booked"
  | "Regular"
  | "Blocked";

export type Weekday =
  | "Saturday"
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday";

export interface ActivityEntry {
  id: string;
  action: string;
  by: string;
  at: string;
  note?: string;
}

export interface Booking {
  id: string;
  name: string;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
  amount: number;
  paymentMethod: PaymentMethod;
  trxId?: string;
  status: BookingStatus;
  isRegular?: boolean;
  regularId?: string;
  submittedAt: string;
  heldUntil?: string;
  screenshot?: string;
  paymentNote?: string;
  activity: ActivityEntry[];
  duplicateOf?: string;
}

export interface ManualBookingInput {
  name: string;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
  amount: number;
  paymentMethod: PaymentMethod;
  trxId?: string;
}

export interface RegularPayment {
  id: string;
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  amount: number;
  status: PaymentStatus;
}

export interface RegularBooking {
  id: string;
  teamName: string;
  phone: string;
  day: Weekday;
  startTime: string;
  endTime: string;
  price: number;
  startDate: string;
  endDate?: string;
  status: RegularStatus;
  payments: RegularPayment[];
  skippedDates: string[];
  endReason?: string;
  note?: string;
}

export interface AddRegularBookingInput {
  teamName: string;
  phone: string;
  day: Weekday;
  startTime: string;
  endTime: string;
  price: number;
  startDate: string;
  endDate?: string;
}

export interface EditRegularBookingInput {
  day: Weekday;
  startTime: string;
  endTime: string;
  price: number;
  applyFrom: string;
}

export interface SlotBlock {
  id: string;
  date: string;
  startTime?: string;
  fullDay: boolean;
  note?: string;
  blockedAt: string;
}

export type SlotDiscountScope =
  | "All"
  | "Morning"
  | "Night"
  | "Weekend"
  | "Single";

export interface SlotDiscount {
  percent: number;
  scope: SlotDiscountScope;
  date?: string;
  startTime?: string;
}

export interface SlotConfig {
  openingTime: string;
  closingTime: string;
  duration: 60 | 90;
  morningPrice: number;
  nightPrice: number;
  weekendPrice: number;
  nightStart: string;
  discount: SlotDiscount;
}

export interface Slot {
  date: string;
  startTime: string;
  endTime: string;
  status: SlotStatus;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  bookingId?: string;
  customerName?: string;
  note?: string;
}

export interface TurfSettings {
  name: string;
  address: string;
  phone: string;
  openingHours: string;
}

export interface BkashSettings {
  number: string;
  accountType: "Personal" | "Agent";
  instructions: string;
}

export interface RuleSettings {
  pendingTimeoutMinutes: number;
  cancellationPolicy: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  username: string;
  role: "Owner" | "Manager";
}

export interface MessageTemplates {
  confirmation: string;
  rejection: string;
}

export interface AdminSettings {
  turf: TurfSettings;
  bkash: BkashSettings;
  rules: RuleSettings;
  admins: AdminAccount[];
  templates: MessageTemplates;
  slotConfig: SlotConfig;
}

export interface MockDatabase {
  version: number;
  bookings: Booking[];
  regularBookings: RegularBooking[];
  slotBlocks: SlotBlock[];
  settings: AdminSettings;
}

export type AdminLogAction =
  | "Booking"
  | "Regular"
  | "Slot"
  | "Settings"
  | "Admin"
  | "Login";

export interface AdminLogEntry {
  id: string;
  at: string;
  admin: string;
  actionType: AdminLogAction;
  description: string;
  before?: string;
  after?: string;
  bookingId?: string;
  searchText?: string;
}

export interface RegularConflict {
  exists: boolean;
  message?: string;
}
