import type {
  ActivityEntry,
  AdminSettings,
  Booking,
  MockDatabase,
  RegularBooking,
  RegularPayment,
  SlotBlock,
} from "./types";
import {
  addDaysISO,
  formatDate,
  minutesAgo,
  minutesFromNow,
  todayISOInDhaka,
  uid,
} from "@/admin/utils/format";

export const PAYMENT_SCREENSHOTS = [
  "/admin/receipt-1.svg",
  "/admin/receipt-2.svg",
  "/admin/receipt-3.svg",
];

function activity(
  action: string,
  minutes: number,
  by = "KickZone Owner",
  note?: string,
): ActivityEntry {
  return {
    id: uid("log"),
    action,
    by,
    at: minutesAgo(minutes),
    note,
  };
}

function makeBooking(
  booking: Omit<Booking, "activity" | "duplicateOf" | "heldUntil"> & {
    activity?: ActivityEntry[];
    heldUntil?: string;
    duplicateOf?: string;
  },
): Booking {
  return {
    ...booking,
    activity: booking.activity ?? [activity("Booking request created", 30)],
    duplicateOf: booking.duplicateOf,
    heldUntil: booking.heldUntil,
  };
}

function recentPayments(
  price: number,
  dueIndexes: number[],
  weeks = 8,
): RegularPayment[] {
  const today = todayISOInDhaka();
  return Array.from({ length: weeks }, (_, index) => {
    const weekEnd = addDaysISO(today, -7 * index);
    const weekStart = addDaysISO(weekEnd, -6);
    return {
      id: `pay-${weekStart}`,
      weekLabel: `${formatDate(weekStart, {
        day: "numeric",
        month: "short",
      })} – ${formatDate(weekEnd, { day: "numeric", month: "short" })}`,
      weekStart,
      weekEnd,
      status: dueIndexes.includes(index) ? "Due" : "Paid",
      amount: price,
    } as RegularPayment;
  });
}

export function createSeedDatabase(): MockDatabase {
  const today = todayISOInDhaka();
  const tomorrow = addDaysISO(today, 1);
  const yesterday = addDaysISO(today, -1);

  const bookings: Booking[] = [
    makeBooking({
      id: "KZ-1042",
      name: "Arif Hossain",
      phone: "01712345678",
      date: today,
      startTime: "19:30",
      endTime: "21:00",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH8A21XYZ",
      status: "Pending",
      submittedAt: minutesAgo(8),
      heldUntil: minutesFromNow(12),
      screenshot: PAYMENT_SCREENSHOTS[0],
      paymentNote: "Sent from 01712-345678.",
      activity: [
        activity("Booking request created", 8, "Website"),
        activity("Payment screenshot uploaded", 8, "Website"),
      ],
    }),
    makeBooking({
      id: "KZ-1043",
      name: "Tanvir Ahmed",
      phone: "01898765432",
      date: today,
      startTime: "21:00",
      endTime: "22:30",
      amount: 1800,
      paymentMethod: "bKash",
      trxId: "BKH9C77QRS",
      status: "Pending",
      submittedAt: minutesAgo(14),
      heldUntil: minutesFromNow(5),
      screenshot: PAYMENT_SCREENSHOTS[1],
      paymentNote: "Sent from 01898-765432.",
      activity: [
        activity("Booking request created", 14, "Website"),
        activity("Payment screenshot uploaded", 13, "Website"),
      ],
    }),
    makeBooking({
      id: "KZ-1044",
      name: "Shahin Alam",
      phone: "01911223344",
      date: tomorrow,
      startTime: "18:00",
      endTime: "19:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH7F45LMN",
      status: "Pending",
      submittedAt: minutesAgo(32),
      heldUntil: minutesFromNow(15),
      screenshot: PAYMENT_SCREENSHOTS[2],
      paymentNote: "Sent from 01911-223344.",
      activity: [
        activity("Booking request created", 32, "Website"),
        activity("Payment screenshot uploaded", 30, "Website"),
      ],
    }),
    makeBooking({
      id: "KZ-1045",
      name: "Mehedi Hasan",
      phone: "01633445566",
      date: tomorrow,
      startTime: "19:30",
      endTime: "21:00",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH5D12ABC",
      status: "Pending",
      submittedAt: minutesAgo(55),
      heldUntil: minutesFromNow(3),
      screenshot: PAYMENT_SCREENSHOTS[0],
      paymentNote: "Sent from 01633-445566.",
      activity: [
        activity("Booking request created", 55, "Website"),
        activity("Payment screenshot uploaded", 54, "Website"),
      ],
    }),
    makeBooking({
      id: "KZ-1041",
      name: "Rakibul Islam",
      phone: "01715556677",
      date: today,
      startTime: "16:30",
      endTime: "18:00",
      amount: 1500,
      paymentMethod: "Cash",
      status: "Confirmed",
      submittedAt: minutesAgo(280),
      activity: [
        activity("Booking request created", 280, "Website"),
        activity("Marked as paid in cash", 240),
      ],
    }),
    makeBooking({
      id: "KZ-1039",
      name: "Farhan Kabir",
      phone: "01977889900",
      date: tomorrow,
      startTime: "21:00",
      endTime: "22:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH2X99QWE",
      status: "Confirmed",
      submittedAt: minutesAgo(320),
      screenshot: PAYMENT_SCREENSHOTS[1],
      activity: [
        activity("Booking request created", 320, "Website"),
        activity("Payment verified", 300),
      ],
    }),
    makeBooking({
      id: "KZ-1038",
      name: "Mirpur United",
      phone: "01711002233",
      date: today,
      startTime: "18:00",
      endTime: "19:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH6R22TYU",
      status: "Confirmed",
      isRegular: true,
      regularId: "REG-001",
      submittedAt: minutesAgo(1440),
      screenshot: PAYMENT_SCREENSHOTS[2],
      activity: [
        activity("Regular booking marked paid", 1200),
        activity("Weekly regular booking generated", 1440, "System"),
      ],
    }),
    makeBooking({
      id: "KZ-1037",
      name: "Sabbir Rahman",
      phone: "01611223355",
      date: yesterday,
      startTime: "19:30",
      endTime: "21:00",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH3T65WER",
      status: "Confirmed",
      submittedAt: minutesAgo(1700),
      screenshot: PAYMENT_SCREENSHOTS[0],
      activity: [
        activity("Booking request created", 1700, "Website"),
        activity("Payment verified", 1680),
      ],
    }),
    makeBooking({
      id: "KZ-1036",
      name: "Adnan Chowdhury",
      phone: "01744556699",
      date: addDaysISO(today, 2),
      startTime: "22:30",
      endTime: "00:00",
      amount: 1800,
      paymentMethod: "Cash",
      status: "Confirmed",
      submittedAt: minutesAgo(720),
      activity: [
        activity("Manual booking added", 720),
        activity("Cash payment recorded", 720),
      ],
    }),
    makeBooking({
      id: "KZ-1028",
      name: "Sajid Hasan",
      phone: "01855667788",
      date: addDaysISO(today, -5),
      startTime: "21:00",
      endTime: "22:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH9C77QRS",
      status: "Confirmed",
      submittedAt: minutesAgo(7700),
      screenshot: PAYMENT_SCREENSHOTS[1],
      activity: [
        activity("Booking request created", 7700, "Website"),
        activity("Payment verified", 7680),
      ],
    }),
    makeBooking({
      id: "KZ-1024",
      name: "Rifat Hossain",
      phone: "01766778899",
      date: addDaysISO(today, -12),
      startTime: "18:00",
      endTime: "19:30",
      amount: 1500,
      paymentMethod: "Cash",
      status: "Confirmed",
      submittedAt: minutesAgo(17300),
      activity: [
        activity("Manual booking added", 17300),
        activity("Cash payment recorded", 17300),
      ],
    }),
    makeBooking({
      id: "KZ-1019",
      name: "তরুণ ফুটবল ক্লাব",
      phone: "01822334455",
      date: addDaysISO(today, -20),
      startTime: "19:30",
      endTime: "21:00",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH1A23BCD",
      status: "Confirmed",
      isRegular: true,
      regularId: "REG-002",
      submittedAt: minutesAgo(28800),
      screenshot: PAYMENT_SCREENSHOTS[2],
      activity: [
        activity("Regular booking marked paid", 28000),
        activity("Weekly regular booking generated", 28800, "System"),
      ],
    }),
    makeBooking({
      id: "KZ-1014",
      name: "Imran Khan",
      phone: "01988990011",
      date: addDaysISO(today, -35),
      startTime: "21:00",
      endTime: "22:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH4M88JKL",
      status: "Confirmed",
      submittedAt: minutesAgo(50400),
      screenshot: PAYMENT_SCREENSHOTS[0],
      activity: [
        activity("Booking request created", 50400, "Website"),
        activity("Payment verified", 50380),
      ],
    }),
    makeBooking({
      id: "KZ-1009",
      name: "Shakil Ahmed",
      phone: "01699001122",
      date: addDaysISO(today, -70),
      startTime: "19:30",
      endTime: "21:00",
      amount: 1500,
      paymentMethod: "Cash",
      status: "Confirmed",
      submittedAt: minutesAgo(100800),
      activity: [
        activity("Manual booking added", 100800),
        activity("Cash payment recorded", 100800),
      ],
    }),
    makeBooking({
      id: "KZ-1012",
      name: "Nazmul Islam",
      phone: "01733445566",
      date: yesterday,
      startTime: "18:00",
      endTime: "19:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH6P33KLM",
      status: "Cancelled",
      submittedAt: minutesAgo(3600),
      screenshot: PAYMENT_SCREENSHOTS[1],
      activity: [
        activity("Booking request created", 3600, "Website"),
        activity("Booking cancelled", 3200, "KickZone Owner", "Team could not make it."),
      ],
    }),
    makeBooking({
      id: "KZ-1013",
      name: "Mahin Chowdhury",
      phone: "01844556677",
      date: addDaysISO(today, -3),
      startTime: "21:00",
      endTime: "22:30",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH0Q11ZZZ",
      status: "Rejected",
      submittedAt: minutesAgo(5000),
      screenshot: PAYMENT_SCREENSHOTS[2],
      activity: [
        activity("Booking request created", 5000, "Website"),
        activity("Payment rejected", 4900, "KickZone Owner", "TrxID did not match the bKash statement."),
      ],
    }),
    makeBooking({
      id: "KZ-1015",
      name: "Fahim Ahmed",
      phone: "01722336699",
      date: addDaysISO(today, 3),
      startTime: "19:30",
      endTime: "21:00",
      amount: 1500,
      paymentMethod: "bKash",
      trxId: "BKH8Y55NOP",
      status: "Cancelled",
      submittedAt: minutesAgo(1600),
      screenshot: PAYMENT_SCREENSHOTS[0],
      activity: [
        activity("Booking request created", 1600, "Website"),
        activity("Booking cancelled", 1200, "KickZone Owner", "Customer changed plans."),
      ],
    }),
    makeBooking({
      id: "KZ-1035",
      name: "Jahid Hasan",
      phone: "01655667700",
      date: addDaysISO(today, -2),
      startTime: "16:30",
      endTime: "18:00",
      amount: 1500,
      paymentMethod: "Cash",
      status: "Confirmed",
      submittedAt: minutesAgo(4100),
      activity: [
        activity("Manual booking added", 4100),
        activity("Cash payment recorded", 4100),
      ],
    }),
  ];

  const regularBookings: RegularBooking[] = [
    {
      id: "REG-001",
      teamName: "Mirpur United",
      phone: "01711002233",
      day: "Saturday",
      startTime: "18:00",
      endTime: "19:30",
      price: 1500,
      startDate: addDaysISO(today, -70),
      status: "Active",
      payments: recentPayments(1500, [0, 4]),
      skippedDates: [],
      note: "Weekly Saturday evening team.",
    },
    {
      id: "REG-002",
      teamName: "মিরপুর ইউনাইটেড",
      phone: "01822003344",
      day: "Sunday",
      startTime: "19:30",
      endTime: "21:00",
      price: 1500,
      startDate: addDaysISO(today, -42),
      status: "Active",
      payments: recentPayments(1500, [0, 3]),
      skippedDates: [],
    },
    {
      id: "REG-003",
      teamName: "Star Eleven",
      phone: "01933004455",
      day: "Tuesday",
      startTime: "21:00",
      endTime: "22:30",
      price: 1500,
      startDate: addDaysISO(today, -28),
      status: "Active",
      payments: recentPayments(1500, []),
      skippedDates: [],
    },
    {
      id: "REG-004",
      teamName: "Old Town FC",
      phone: "01755006677",
      day: "Thursday",
      startTime: "19:30",
      endTime: "21:00",
      price: 1500,
      startDate: addDaysISO(today, -180),
      endDate: addDaysISO(today, -30),
      status: "Ended",
      payments: recentPayments(1500, []),
      skippedDates: [],
    },
  ];

  const slotBlocks: SlotBlock[] = [
    {
      id: "block-1",
      date: tomorrow,
      startTime: "07:30",
      fullDay: false,
      note: "Grass maintenance",
      blockedAt: minutesAgo(200),
    },
    {
      id: "block-2",
      date: addDaysISO(today, 3),
      fullDay: true,
      note: "Corporate tournament",
      blockedAt: minutesAgo(1440),
    },
  ];

  const settings: AdminSettings = {
    turf: {
      name: "KickZone",
      address: "Block-M, Plot-7, Eastern Housing Phase-2, Pallabi, Mirpur-12, Dhaka",
      phone: "01973-613818",
      openingHours: "6:00 AM – 3:30 AM",
    },
    bkash: {
      number: "01712-345678",
      accountType: "Personal",
      instructions:
        "Send money to 01712-345678 (Personal) and write your phone number in the reference. Then submit the TrxID and a screenshot below.",
    },
    rules: {
      pendingTimeoutMinutes: 15,
      cancellationPolicy:
        "Free cancellation up to 6 hours before the slot. Cancellations after that are not refundable. To change a booking, please call KickZone.",
    },
    admins: [
      {
        id: "admin-owner",
        name: "KickZone Owner",
        username: "owner",
        role: "Owner",
      },
      {
        id: "admin-rafiq",
        name: "Rafiq Hasan",
        username: "rafiq",
        role: "Manager",
      },
    ],
    templates: {
      confirmation:
        "Hi {name}, your KickZone booking on {date} at {time} is confirmed. Amount: {amount}. See you on the pitch!",
      rejection:
        "Hi {name}, we could not verify your payment for {date} at {time} ({amount}). Please call KickZone at 01973-613818 so we can help.",
    },
    slotConfig: {
      openingTime: "06:00",
      closingTime: "00:00",
      duration: 90,
      morningPrice: 1500,
      nightPrice: 1800,
      weekendPrice: 1800,
      nightStart: "18:00",
      discount: { percent: 0, scope: "All" },
    },
  };

  return {
    version: 1,
    bookings,
    regularBookings,
    slotBlocks,
    settings,
  };
}
