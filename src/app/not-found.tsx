import Link from "next/link";
import { ArrowRight, Home, Phone } from "lucide-react";
import { KICKZONE } from "@/config/kickzone";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">404</p>
      <h1 className="font-sport mt-3 text-4xl font-black sm:text-5xl">OFF THE PITCH.</h1>
      <p className="mt-3 max-w-md text-[#A5ADB4]">
        That page doesn&apos;t exist. Head back to the home page or book your next
        session at Kick-Zone.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="btn-neon inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm">
          <Home size={16} /> Back home
        </Link>
        <Link href="/book" className="inline-flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-7 py-3.5 text-sm font-bold hover:border-[#39FF14]">
          <ArrowRight size={16} /> Book a slot
        </Link>
      </div>
      <a href={KICKZONE.phone.telHref} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#A5ADB4] hover:text-[#39FF14]">
        <Phone size={15} /> {KICKZONE.phone.display}
      </a>
    </div>
  );
}
