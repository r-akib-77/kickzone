import type { Metadata } from "next";
import BookingFlow from "@/components/booking/BookingFlow";

export const metadata: Metadata = {
  title: "Book Your Slot | Kick-Zone Mirpur 12",
  description: "Pick a date, choose a 90-minute slot, and send your booking request to Kick-Zone on WhatsApp.",
};

export default function BookPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14]">Booking</p>
      <h1 className="font-sport mt-2 text-3xl font-black sm:text-4xl">BOOK YOUR SLOT.</h1>
      <div className="mt-8">
        <BookingFlow />
      </div>
    </div>
  );
}
