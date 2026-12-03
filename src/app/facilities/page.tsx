import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { KICKZONE } from "@/config/kickzone";
import { formatBDT } from "@/lib/booking/pricing";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "Facilities | Kick-Zone Mirpur 12",
  description: "Explore the outdoor turf, floodlights, changing rooms and match-day facilities at Kick-Zone, Mirpur 12, Dhaka.",
};

export default function FacilitiesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionHeading
        as="h1"
        kicker="Facilities"
        title={<>EVERYTHING YOUR SQUAD NEEDS.</>}
        sub="From floodlit night games to changing rooms, everything is set up for match day at Kick-Zone."
      />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {KICKZONE.facilities.map((f) => (
          <article key={f.title} className="card-hover overflow-hidden rounded-2xl border border-[#2B3237] bg-[#111416]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.image} alt={`${f.title} at Kick-Zone`} loading="lazy" className="h-48 w-full object-cover" />
            <div className="p-5">
              <h2 className="font-bold text-white">{f.title}</h2>
              <p className="mt-1 text-sm text-[#A5ADB4]">{f.description}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-8 rounded-2xl border border-[#39FF14]/30 bg-[#111416] p-6 text-center">
        <p className="font-sport text-xl font-black">MATCH DURATION: 1 HOUR 30 MINUTES</p>
        <p className="mt-1 text-sm text-[#A5ADB4]">All sessions are fixed 90-minute slots — day {formatBDT(KICKZONE.daySessionPriceBDT)}, night {formatBDT(KICKZONE.nightSessionPriceBDT)} per session.</p>
        <Link href="/book" className="btn-neon mt-4 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm">
          Book Your Slot <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
