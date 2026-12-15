import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export default function WhatsAppFloat() {
  return (
    <a
      href={getWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Kick-Zone on WhatsApp"
      className="group fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#39FF14]/50 bg-[linear-gradient(135deg,#4DFF2E_0%,#39FF14_48%,#159B12_100%)] shadow-[0_0_0_6px_rgba(57,255,20,0.12),0_0_30px_rgba(57,255,20,0.45)] transition-all duration-200 hover:scale-105 hover:shadow-[0_0_0_8px_rgba(57,255,20,0.16),0_0_38px_rgba(57,255,20,0.65)] focus-visible:scale-105 sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:right-6 sm:h-14 sm:w-14"
    >
      <span
        className="animate-whatsapp-blink absolute inset-0 rounded-full bg-white/15 opacity-0 transition-opacity group-hover:animate-none group-hover:opacity-100"
        aria-hidden="true"
      />
      <WhatsAppIcon className="relative h-6 w-6 text-[#080A0B] sm:h-7 sm:w-7" />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg border border-[#39FF14]/40 bg-[#111416] px-3 py-2 text-xs font-bold text-[#39FF14] opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
        Chat on WhatsApp
      </span>
    </a>
  );
}
