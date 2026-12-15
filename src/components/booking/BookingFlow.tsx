"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  ClipboardCheck,
  Phone,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Home,
  Send,
} from "lucide-react";
import { KICKZONE } from "@/config/kickzone";
import {
  generateSlotsForDate,
  getDhakaTodayISO,
  toISODate,
  parseISODate,
  weekdayLong,
  dateDisplayLong,
  to12hDisplay,
} from "@/lib/booking/availability";
import {
  getSessionPrice,
  getSessionPriceForStart,
  getSlotRateLabel,
  formatBDT,
} from "@/lib/booking/pricing";
import { validateCustomer, type ValidationErrors } from "@/lib/booking/validation";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { BookingSlot, CustomerDetails, BookingStep } from "@/types/booking";

const EMPTY_CUSTOMER: CustomerDetails = {
  fullName: "",
  phone: "",
  bkashTrxId: "",
  paymentScreenshotName: "",
};

function BookingSkeleton() {
  return (
    <div
      className="rounded-2xl border border-[#2B3237] bg-[#111416] p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-[#2B3237] border-t-[#39FF14]" />
      <p className="mt-4 text-sm text-[#A5ADB4]">Loading booking calendar…</p>
    </div>
  );
}

function Stepper({ step }: { step: BookingStep }) {
  const steps = [
    { n: 1, icon: CalendarIcon, label: "Date" },
    { n: 2, icon: Clock, label: "Slot" },
    { n: 3, icon: User, label: "Details" },
    { n: 4, icon: ClipboardCheck, label: "Review" },
    { n: 5, icon: Send, label: "Send" },
  ];
  return (
    <ol className="flex w-full items-center justify-center gap-1 sm:gap-2" aria-label="Booking progress">
      {steps.map((s) => {
        const active = step === s.n;
        const done = step > s.n;
        return (
          <li key={s.n} className="flex min-w-0 items-center">
            <div
              className={`flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold sm:px-3.5 sm:py-2 ${
                active
                  ? "bg-[#39FF14] text-black"
                  : done
                    ? "bg-[#159B12]/25 text-[#39FF14]"
                    : "bg-[#171B1E] text-[#A5ADB4]"
              }`}
              aria-current={active ? "step" : undefined}
              aria-label={`Step ${s.n}: ${s.label}${
                active ? ", current step" : done ? ", completed" : ""
              }`}
            >
              <s.icon size={14} aria-hidden="true" />
              <span className="hidden sm:inline">{s.label}</span>
              <span className="sm:hidden" aria-hidden="true">{s.n}</span>
            </div>
            {s.n < 5 && (
              <span
                className="mx-0.5 h-px w-1 bg-[#2B3237] sm:mx-1 sm:w-6"
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Calendar({
  selectedISO,
  onSelect,
}: {
  selectedISO: string;
  onSelect: (iso: string) => void;
}) {
  const todayISO = getDhakaTodayISO();
  const [viewY, setViewY] = useState(() => parseISODate(selectedISO).y);
  const [viewM0, setViewM0] = useState(() => parseISODate(selectedISO).m0);

  const cells = useMemo(() => {
    const first = new Date(viewY, viewM0, 1);
    const startDay = first.getDay(); // 0 Sun
    const daysInMonth = new Date(viewY, viewM0 + 1, 0).getDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < startDay; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    return arr;
  }, [viewY, viewM0]);

  const monthLabel = new Date(viewY, viewM0, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  function prev() {
    const d = new Date(viewY, viewM0 - 1, 1);
    setViewY(d.getFullYear());
    setViewM0(d.getMonth());
  }
  function next() {
    const d = new Date(viewY, viewM0 + 1, 1);
    setViewY(d.getFullYear());
    setViewM0(d.getMonth());
  }

  return (
    <div className="rounded-2xl border border-[#2B3237] bg-[#111416] p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <button onClick={prev} aria-label="Previous month" className="-my-1 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[#171B1E]">
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="font-bold" aria-live="polite">{monthLabel}</p>
        <button onClick={next} aria-label="Next month" className="-my-1 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[#171B1E]">
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#A5ADB4]">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="py-1">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={`e-${i}`} />;
          const iso = toISODate(viewY, viewM0, d);
          const isPast = iso < todayISO;
          const isToday = iso === todayISO;
          const isSel = iso === selectedISO;
          return (
            <button
              key={iso}
              disabled={isPast}
              onClick={() => onSelect(iso)}
              aria-label={`${d} ${monthLabel}${isSel ? ", selected" : ""}`}
              aria-pressed={isSel}
              className={`aspect-square rounded-lg text-sm font-bold transition-colors ${
                isSel
                  ? "bg-[#39FF14] text-black"
                  : isPast
                    ? "cursor-not-allowed text-[#2B3237]"
                    : isToday
                      ? "border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14]/10"
                      : "text-white hover:bg-[#171B1E]"
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-[#A5ADB4]">
        Today (Asia/Dhaka) is highlighted. Past dates are disabled. All times shown in Asia/Dhaka.
      </p>
    </div>
  );
}

export default function BookingFlow() {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<BookingStep>(1);
  const [dateISO, setDateISO] = useState<string>(() => getDhakaTodayISO());
  const [slot, setSlot] = useState<BookingSlot | null>(null);
  const [customer, setCustomer] = useState<CustomerDetails>(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [triedNext, setTriedNext] = useState(false);

  const slots = useMemo(() => generateSlotsForDate(dateISO), [dateISO]);
  const selectableCount = slots.filter((s) => s.status === "available").length;

  useEffect(() => {
    // Static exports can be built on an earlier date, so sync to today's
    // Dhaka date after hydration rather than rendering a build-time date.
    setDateISO(getDhakaTodayISO());
    setMounted(true);
  }, []);

  // Clear the selected slot whenever the date changes.
  useEffect(() => {
    setSlot(null);
  }, [dateISO]);

  const price = slot ? getSessionPriceForStart(slot.start) : getSessionPrice();
  const rateLabel = slot ? getSlotRateLabel(slot.start) : null;

  function canGoStep2() {
    return !!dateISO;
  }
  function canGoStep3() {
    return !!slot && slot.status === "available";
  }

  function handleScreenshotChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setCustomer((prev) => ({ ...prev, paymentScreenshotName: "" }));
      return;
    }

    if (file.type && !file.type.startsWith("image/")) {
      e.target.value = "";
      setCustomer((prev) => ({ ...prev, paymentScreenshotName: "" }));
      setErrors((prev) => ({
        ...prev,
        paymentScreenshotName: "Upload an image file (PNG, JPG, or WebP).",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      e.target.value = "";
      setCustomer((prev) => ({ ...prev, paymentScreenshotName: "" }));
      setErrors((prev) => ({
        ...prev,
        paymentScreenshotName: "Screenshot must be 5 MB or smaller.",
      }));
      return;
    }

    setCustomer((prev) => ({ ...prev, paymentScreenshotName: file.name }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.paymentScreenshotName;
      return next;
    });
  }

  function handleDetailsNext() {
    const e = validateCustomer(customer);
    setErrors(e);
    setTriedNext(true);
    if (Object.keys(e).length === 0) setStep(4);
  }

  function handleGoToSend() {
    const e = validateCustomer(customer);
    if (Object.keys(e).length > 0) {
      setErrors(e);
      setStep(3);
      return;
    }
    if (!slot || !dateISO) return;
    setStep(5);
  }

  function resetAll() {
    setStep(1);
    setDateISO(getDhakaTodayISO());
    setSlot(null);
    setCustomer(EMPTY_CUSTOMER);
    setErrors({});
    setTriedNext(false);
  }

  function buildBookingMessage() {
    if (!slot) return KICKZONE.whatsapp.defaultMessage;
    const lines = [
      "Hi Kick-Zone! I'd like to request a football session.",
      "",
      `Date: ${dateDisplayLong(dateISO)} (${weekdayLong(dateISO)})`,
      `Time: Slot ${slot.number} · ${slot.startDisplay}${slot.startNextDay ? " (next day)" : ""} – ${slot.endDisplay}${slot.endNextDay ? " (next day)" : ""}`,
      `Duration: ${KICKZONE.bookingDurationLabel}`,
      `Price: ${formatBDT(price)} (${rateLabel ?? "Day slot"})`,
      `Name: ${customer.fullName.trim()}`,
      `Phone: ${customer.phone.trim()}`,
    ];
    if (customer.bkashTrxId.trim()) lines.push(`bKash TrxID: ${customer.bkashTrxId.trim()}`);
    if (customer.paymentScreenshotName.trim()) {
      lines.push(
        `Payment screenshot: ${customer.paymentScreenshotName.trim()} (I will attach it in this chat)`
      );
    }
    lines.push("", "Please confirm availability. Thank you!");
    return lines.join("\n");
  }

  const whatsappHref = getWhatsAppUrl(buildBookingMessage());

  if (!mounted) return <BookingSkeleton />;

  return (
    <div>
      <Stepper step={step} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <h2 className="font-sport text-xl font-black">STEP 1 — SELECT DATE</h2>
                <p className="mt-1 text-sm text-[#A5ADB4]">Choose your match day. You can request any available date.</p>
                <div className="mt-4">
                  <Calendar selectedISO={dateISO} onSelect={setDateISO} />
                </div>
                <button
                  disabled={!canGoStep2()}
                  onClick={() => setStep(2)}
                  className="btn-neon mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm disabled:opacity-40 sm:w-auto"
                >
                  Continue to slots <ArrowRight size={16} />
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <h2 className="font-sport text-xl font-black">STEP 2 — CHOOSE A 90-MIN SLOT</h2>
                <p className="mt-1 text-sm text-[#A5ADB4]">
                  {dateDisplayLong(dateISO)} · {weekdayLong(dateISO)} · Match Duration: 1 Hour 30 Minutes ·{" "}
                  {selectableCount} {selectableCount === 1 ? "time" : "times"} to request · Day {formatBDT(KICKZONE.daySessionPriceBDT)} / Night {formatBDT(KICKZONE.nightSessionPriceBDT)}
                </p>
                <p className="mt-2 rounded-lg border border-[#2B3237] bg-[#171B1E] px-3 py-2 text-xs text-[#A5ADB4]">
                  Times are in Asia/Dhaka. Your slot is confirmed after Kick-Zone replies on WhatsApp.
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Time slots">
                  {slots.map((s) => {
                    const disabled = s.status !== "available";
                    const selected = slot?.start === s.start;
                    return (
                      <button
                        key={s.start}
                        role="radio"
                        aria-checked={selected}
                        disabled={disabled}
                        onClick={() => setSlot(s)}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? "border-[#39FF14] bg-[#39FF14]/10 shadow-[0_0_18px_rgba(57,255,20,0.25)]"
                            : disabled
                              ? "cursor-not-allowed border-[#2B3237] bg-[#111416] opacity-50"
                              : "border-[#2B3237] bg-[#111416] hover:border-[#39FF14]/60"
                        }`}
                      >
                        <span className="flex items-center justify-between">
                          <span className={`text-sm font-black ${selected ? "text-[#39FF14]" : "text-white"}`}>
                            #{s.number} · {s.startDisplay} – {s.endDisplay}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              s.status === "available"
                                ? "bg-[#39FF14] text-black"
                                : "bg-[#2B3237] text-[#A5ADB4]"
                            }`}
                          >
                            {selected ? "Selected" : s.status === "available" ? "Select" : s.status === "past" ? "Past" : "Unavailable"}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs text-[#A5ADB4]">{s.startNextDay ? "90 min · next day" : s.endNextDay ? "90 min · ends next day" : "90 min"} · {formatBDT(getSessionPriceForStart(s.start))}</span>
                      </button>
                    );
                  })}
                </div>
                {selectableCount === 0 && (
                  <p className="mt-4 rounded-xl border border-[#2B3237] bg-[#111416] p-4 text-sm text-[#A5ADB4]">
                    All slots for this date have passed. Please choose another date.
                  </p>
                )}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button onClick={() => setStep(1)} className="flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-6 py-3 text-sm font-bold hover:border-white">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    disabled={!canGoStep3()}
                    onClick={() => setStep(3)}
                    className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm disabled:opacity-40"
                  >
                    Continue to details <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <h2 className="font-sport text-xl font-black">STEP 3 — YOUR DETAILS</h2>
                <p className="mt-1 text-sm text-[#A5ADB4]">
                  These details will be included in your WhatsApp booking request. You&apos;ll attach the payment screenshot in the chat.
                </p>
                <div className="mt-4 rounded-2xl border border-[#2B3237] bg-[#111416] p-4 sm:p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-sm font-bold">Full name *</span>
                      <input
                        value={customer.fullName}
                        onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                        placeholder="e.g. Tanvir Ahmed"
                        autoComplete="name"
                        aria-invalid={!!errors.fullName}
                        aria-describedby={errors.fullName ? "fullName-error" : undefined}
                        className="mt-1 w-full rounded-xl border border-[#2B3237] bg-[#171B1E] px-4 py-3 text-sm text-white placeholder:text-[#5b656d] focus:border-[#39FF14]"
                      />
                      {errors.fullName && <span id="fullName-error" className="mt-1 block text-xs text-red-400">{errors.fullName}</span>}
                    </label>
                    <label className="block">
                      <span className="text-sm font-bold">Phone *</span>
                      <input
                        value={customer.phone}
                        onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                        placeholder="01XXXXXXXXX"
                        inputMode="tel"
                        autoComplete="tel"
                        aria-invalid={!!errors.phone}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                        className="mt-1 w-full rounded-xl border border-[#2B3237] bg-[#171B1E] px-4 py-3 text-sm text-white placeholder:text-[#5b656d] focus:border-[#39FF14]"
                      />
                      {errors.phone && <span id="phone-error" className="mt-1 block text-xs text-red-400">{errors.phone}</span>}
                    </label>
                    <label className="block">
                      <span className="text-sm font-bold">bKash TrxID *</span>
                      <input
                        value={customer.bkashTrxId}
                        onChange={(e) => setCustomer({ ...customer, bkashTrxId: e.target.value })}
                        placeholder="e.g. 9F7A2C1B"
                        autoComplete="off"
                        aria-invalid={!!errors.bkashTrxId}
                        aria-describedby={errors.bkashTrxId ? "bkashTrxId-error" : undefined}
                        className="mt-1 w-full rounded-xl border border-[#2B3237] bg-[#171B1E] px-4 py-3 text-sm text-white placeholder:text-[#5b656d] focus:border-[#39FF14]"
                      />
                      {errors.bkashTrxId && <span id="bkashTrxId-error" className="mt-1 block text-xs text-red-400">{errors.bkashTrxId}</span>}
                    </label>
                    <label className="block">
                      <span className="text-sm font-bold">Payment screenshot *</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleScreenshotChange}
                        aria-invalid={!!errors.paymentScreenshotName}
                        aria-describedby={errors.paymentScreenshotName ? "paymentScreenshotName-error" : undefined}
                        className="mt-1 block w-full cursor-pointer rounded-xl border border-[#2B3237] bg-[#171B1E] px-4 py-3 text-sm text-[#A5ADB4] file:mr-3 file:rounded-full file:border-0 file:bg-[#39FF14]/15 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#39FF14] hover:file:bg-[#39FF14]/25"
                      />
                      {customer.paymentScreenshotName && (
                        <span className="mt-1 block truncate text-xs text-[#39FF14]">
                          Selected: {customer.paymentScreenshotName}
                        </span>
                      )}
                      <span className="mt-1 block text-xs text-[#A5ADB4]">
                        Attach this screenshot in the WhatsApp chat after sending.
                      </span>
                      {errors.paymentScreenshotName && <span id="paymentScreenshotName-error" className="mt-1 block text-xs text-red-400">{errors.paymentScreenshotName}</span>}
                    </label>
                  </div>
                  {triedNext && Object.keys(errors).length > 0 && (
                    <p className="mt-3 text-xs text-red-400">Please fix the highlighted fields.</p>
                  )}
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button onClick={() => setStep(2)} className="flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-6 py-3 text-sm font-bold hover:border-white">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button onClick={handleDetailsNext} className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm">
                    Review request <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <h2 className="font-sport text-xl font-black">STEP 4 — REVIEW</h2>
                <p className="mt-1 text-sm text-[#A5ADB4]">Check everything before sending your request.</p>
                <div className="mt-4 rounded-2xl border border-[#2B3237] bg-[#111416] p-5">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-[#A5ADB4]">Date</dt><dd className="font-bold">{slot ? dateDisplayLong(dateISO) : "—"}</dd></div>
                    <div><dt className="text-[#A5ADB4]">Weekday</dt><dd className="font-bold">{weekdayLong(dateISO)}</dd></div>
                    <div><dt className="text-[#A5ADB4]">Slot</dt><dd className="font-bold">Slot {slot?.number} of 14</dd></div>
                    <div><dt className="text-[#A5ADB4]">Start</dt><dd className="font-bold text-[#39FF14]">{slot?.startDisplay}{slot?.startNextDay ? " (next day)" : ""}</dd></div>
                    <div><dt className="text-[#A5ADB4]">End</dt><dd className="font-bold text-[#39FF14]">{slot?.endDisplay}{slot?.endNextDay ? " (next day)" : ""}</dd></div>
                    <div><dt className="text-[#A5ADB4]">Duration</dt><dd className="font-bold">1 hour 30 minutes (fixed)</dd></div>
                    <div><dt className="text-[#A5ADB4]">Price</dt><dd className="font-bold">{formatBDT(price)} <span className="font-normal text-[#A5ADB4]">{rateLabel ?? "Day slot"}</span></dd></div>
                    <div><dt className="text-[#A5ADB4]">Name</dt><dd className="font-bold">{customer.fullName || "—"}</dd></div>
                    <div><dt className="text-[#A5ADB4]">Phone</dt><dd className="font-bold">{customer.phone || "—"}</dd></div>
                    <div><dt className="text-[#A5ADB4]">bKash TrxID</dt><dd className="break-all font-bold">{customer.bkashTrxId || "—"}</dd></div>
                    <div><dt className="text-[#A5ADB4]">Payment screenshot</dt><dd className="break-all font-bold">{customer.paymentScreenshotName || "—"}</dd></div>
                  </dl>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button onClick={() => setStep(3)} className="flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-6 py-3 text-sm font-bold hover:border-white">
                    <ArrowLeft size={16} /> Edit details
                  </button>
                  <button
                    onClick={handleGoToSend}
                    className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm"
                  >
                    Continue to send <ArrowRight size={16} />
                  </button>
                </div>
                <p className="mt-2 text-xs text-[#A5ADB4]">Your request will open in WhatsApp. Kick-Zone will confirm availability there.</p>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
                <div className="mx-auto max-w-lg rounded-3xl border border-[#39FF14]/40 bg-[#111416] p-6 sm:p-8">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#39FF14]/50 bg-[linear-gradient(135deg,#4DFF2E_0%,#39FF14_48%,#159B12_100%)] shadow-[0_0_0_6px_rgba(57,255,20,0.12),0_0_28px_rgba(57,255,20,0.45)]">
                    <WhatsAppIcon className="h-7 w-7 text-[#080A0B]" />
                  </div>
                  <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14]">Final step</p>
                  <h2 className="font-sport mt-2 text-2xl font-black sm:text-3xl">SEND YOUR BOOKING REQUEST.</h2>
                  <p className="mt-2 text-sm text-[#A5ADB4]">
                    Your request is ready. Send it on WhatsApp and Kick-Zone will confirm availability and payment details.
                  </p>
                  <dl className="mt-5 grid gap-2 rounded-xl bg-[#171B1E] p-4 text-left text-sm">
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Date</dt><dd className="font-bold">{dateDisplayLong(dateISO)} ({weekdayLong(dateISO)})</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Time</dt><dd className="font-bold">Slot {slot?.number} · {slot?.startDisplay}{slot?.startNextDay ? " (+1d)" : ""} – {slot?.endDisplay}{slot?.endNextDay ? " (+1d)" : ""}</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Duration</dt><dd className="font-bold">1 hour 30 minutes</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Price</dt><dd className="font-bold">{formatBDT(price)} ({rateLabel ?? "Day slot"})</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Name</dt><dd className="break-words font-bold">{customer.fullName}</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Phone</dt><dd className="font-bold">{customer.phone}</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">bKash TrxID</dt><dd className="break-all font-bold">{customer.bkashTrxId}</dd></div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><dt className="text-[#A5ADB4]">Screenshot</dt><dd className="max-w-full truncate font-bold sm:max-w-[55%]">{customer.paymentScreenshotName}</dd></div>
                  </dl>
                  <div className="mt-5 flex flex-col gap-2">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-neon flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm shadow-[0_0_24px_rgba(57,255,20,0.3)]"
                    >
                      <WhatsAppIcon className="h-5 w-5" /> Send on WhatsApp
                    </a>
                    <button onClick={resetAll} className="flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-6 py-3 text-sm font-bold hover:border-white">
                      <RotateCcw size={16} /> Start another request
                    </button>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Link href="/" className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#2B3237] px-4 py-3 text-sm font-bold hover:border-white">
                        <Home size={16} /> Home
                      </Link>
                      <a href={KICKZONE.phone.telHref} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#2B3237] px-4 py-3 text-sm font-bold hover:border-[#39FF14] hover:text-[#39FF14]">
                        <Phone size={16} /> Call Kick-Zone
                      </a>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#A5ADB4]">
                    Your slot is confirmed only after Kick-Zone replies on WhatsApp. After WhatsApp opens, attach your bKash payment screenshot in the chat.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Summary sidebar */}
        <aside className="h-fit rounded-2xl border border-[#2B3237] bg-[#111416] p-5 lg:sticky lg:top-20" aria-label="Booking summary">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#A5ADB4]">Booking summary</h3>
          <div className="mt-3 space-y-2 text-sm">
            <p><span className="text-[#A5ADB4]">Date: </span><span className="font-bold">{dateDisplayLong(dateISO)}</span></p>
            <p><span className="text-[#A5ADB4]">Slot: </span><span className="font-bold">{slot ? `#${slot.number} · ${slot.startDisplay} – ${slot.endDisplay}` : "Not selected"}</span></p>
            <p><span className="text-[#A5ADB4]">Duration: </span><span className="font-bold">1 Hour 30 Minutes</span></p>
            <p><span className="text-[#A5ADB4]">Price: </span><span className="font-bold text-[#39FF14]">{formatBDT(price)}</span> <span className="text-xs text-[#A5ADB4]">{rateLabel ?? "Day slot"}</span></p>
          </div>
          <div className="mt-4 rounded-xl bg-[#171B1E] p-3 text-xs leading-relaxed text-[#A5ADB4]">
            14 fixed {KICKZONE.bookingDurationMinutes}-minute slots, daily {to12hDisplay(KICKZONE.openingTime)} – {to12hDisplay(KICKZONE.closingTime)}. Day (slots 1–7) {formatBDT(KICKZONE.daySessionPriceBDT)} · night (slots 8–14) {formatBDT(KICKZONE.nightSessionPriceBDT)}. Send your request on WhatsApp; we&apos;ll confirm availability.
          </div>
          <a href={KICKZONE.phone.telHref} className="mt-3 flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-4 py-2.5 text-sm font-bold hover:border-[#39FF14]">
            <Phone size={15} /> {KICKZONE.phone.display}
          </a>
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center justify-center gap-2 rounded-full border border-[#39FF14]/40 bg-[#39FF14]/10 px-4 py-2.5 text-sm font-bold text-[#39FF14] transition-colors hover:bg-[#39FF14]/15"
          >
            <WhatsAppIcon className="h-4 w-4" /> WhatsApp
          </a>
        </aside>
      </div>
    </div>
  );
}
