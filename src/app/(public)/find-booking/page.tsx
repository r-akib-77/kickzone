import type { Metadata } from "next";
import FindBooking from "@/components/find-booking/FindBooking";

export const metadata: Metadata = {
  title: "Find My Booking | Kick-Zone Mirpur 12",
  description:
    "Find your Kick-Zone booking details with your booking token or registered phone number.",
};

export default function FindBookingPage() {
  return <FindBooking />;
}
