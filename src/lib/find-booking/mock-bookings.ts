export type MockBookingStatus = "Confirmed" | "Pending" | "Cancelled" | "Completed";
export type MockSessionType = "Day" | "Night";

export interface MockBooking {
  token: string;
  customerName: string;
  phone: string;
  bookedAt: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  sessionType: MockSessionType;
  totalPrice: number;
  status: MockBookingStatus;
}

export const MOCK_BOOKINGS: MockBooking[] = [
  {
    token: "KZ-2026-AB1234",
    customerName: "Arif Hossain",
    phone: "01712345678",
    bookedAt: "2026-11-28",
    matchDate: "2026-12-12",
    startTime: "17:00",
    endTime: "18:30",
    sessionType: "Night",
    totalPrice: 4000,
    status: "Confirmed",
  },
  {
    token: "KZ-2026-CD5678",
    customerName: "Arif Hossain",
    phone: "01712345678",
    bookedAt: "2026-11-30",
    matchDate: "2026-12-19",
    startTime: "20:00",
    endTime: "21:30",
    sessionType: "Night",
    totalPrice: 4000,
    status: "Pending",
  },
  {
    token: "KZ-2026-EF9012",
    customerName: "Arif Hossain",
    phone: "01712345678",
    bookedAt: "2026-10-20",
    matchDate: "2026-11-05",
    startTime: "10:30",
    endTime: "12:00",
    sessionType: "Day",
    totalPrice: 2500,
    status: "Completed",
  },
  {
    token: "KZ-2026-GH3456",
    customerName: "Nabil Ahmed",
    phone: "01898765432",
    bookedAt: "2026-11-25",
    matchDate: "2026-12-08",
    startTime: "18:30",
    endTime: "20:00",
    sessionType: "Night",
    totalPrice: 4000,
    status: "Cancelled",
  },
  {
    token: "KZ-2026-IJ7890",
    customerName: "Sadia Rahman",
    phone: "01911223344",
    bookedAt: "2026-11-29",
    matchDate: "2026-12-21",
    startTime: "09:00",
    endTime: "10:30",
    sessionType: "Day",
    totalPrice: 2500,
    status: "Confirmed",
  },
];

export function normalizePhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("880") ? `0${digits.slice(3)}` : digits;
}

export function maskPhoneNumber(phone: string): string {
  const digits = normalizePhoneNumber(phone);
  if (digits.length < 7) return digits;
  return `${digits.slice(0, 3)}${"•".repeat(digits.length - 7)}${digits.slice(-4)}`;
}

export function formatBookingDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date(`${isoDate}T12:00:00+06:00`));
}

export function formatClockTime(time24: string): string {
  const [hours, minutes] = time24.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function findBookingByToken(token: string): MockBooking | undefined {
  const normalized = token.trim().toUpperCase();
  return MOCK_BOOKINGS.find((booking) => booking.token === normalized);
}

export function findBookingsByPhone(phone: string): MockBooking[] {
  const normalized = normalizePhoneNumber(phone);
  return MOCK_BOOKINGS.filter((booking) => booking.phone === normalized);
}
