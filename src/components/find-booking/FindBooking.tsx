"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  CreditCard,
  Info,
  Loader2,
  MoonStar,
  Phone,
  Printer,
  Search,
  SearchX,
  ShieldCheck,
  Sun,
  Ticket,
  Timer,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { KICKZONE } from "@/config/kickzone";
import { formatBDT } from "@/lib/booking/pricing";
import {
  findBookingByToken,
  findBookingsByPhone,
  formatBookingDate,
  formatClockTime,
  maskPhoneNumber,
  normalizePhoneNumber,
  type MockBooking,
  type MockBookingStatus,
} from "@/lib/find-booking/mock-bookings";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

type View = "search" | "otp" | "results" | "details";

const TOKEN_PATTERN = /^KZ-\d{4}-[A-Z0-9]{6}$/;
const PHONE_PATTERN = /^01[3-9]\d{8}$/;
const DEMO_OTP = "123456";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const STATUS_CONFIG: Record<
  MockBookingStatus,
  { className: string; Icon: LucideIcon }
> = {
  Confirmed: {
    className: "border-[#39FF14]/35 bg-[#39FF14]/10 text-[#39FF14]",
    Icon: CheckCircle2,
  },
  Pending: {
    className: "border-amber-400/35 bg-amber-400/10 text-amber-300",
    Icon: Clock3,
  },
  Cancelled: {
    className: "border-red-400/35 bg-red-400/10 text-red-300",
    Icon: XCircle,
  },
  Completed: {
    className: "border-sky-400/35 bg-sky-400/10 text-sky-300",
    Icon: BadgeCheck,
  },
};

function StatusBadge({ status }: { status: MockBookingStatus }) {
  const { className, Icon } = STATUS_CONFIG[status];
  return (
    <span
      className={`status-badge inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${className}`}
    >
      <Icon size={12} strokeWidth={2.5} aria-hidden="true" />
      {status}
    </span>
  );
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-2 flex items-start gap-2 rounded-xl border border-red-400/25 bg-red-400/10 px-3 py-2.5 text-xs leading-relaxed text-red-200"
    >
      <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

function inputClasses(hasError: boolean) {
  return `w-full rounded-2xl border bg-[#080A0B] py-3.5 pl-11 pr-4 text-sm font-semibold text-white outline-none transition-colors placeholder:font-normal placeholder:text-[#5D6870] ${
    hasError
      ? "border-red-400/60 focus:border-red-400"
      : "border-[#2B3237] focus:border-[#39FF14]"
  }`;
}

export default function FindBooking() {
  const [view, setView] = useState<View>("search");
  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [tokenLoading, setTokenLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [activePhone, setActivePhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [results, setResults] = useState<MockBooking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<MockBooking | null>(null);
  const [copied, setCopied] = useState(false);

  function changeView(next: View) {
    setView(next);
    window.requestAnimationFrame(() => {
      document
        .getElementById("find-booking-content")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function resetToSearch() {
    setTokenError("");
    setPhoneError("");
    setOtp("");
    setOtpError("");
    setResults([]);
    setSelectedBooking(null);
    setCopied(false);
    changeView("search");
  }

  async function handleTokenSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTokenError("");

    const normalized = token.trim().toUpperCase();
    if (!normalized) {
      setTokenError("Enter your booking token to continue.");
      return;
    }
    if (!TOKEN_PATTERN.test(normalized)) {
      setTokenError(
        "That token doesn’t look right. Use the format KZ-2026-AB1234.",
      );
      return;
    }

    setTokenLoading(true);
    await wait(750);
    const booking = findBookingByToken(normalized);
    setTokenLoading(false);

    if (!booking) {
      setTokenError(
        "No booking found for that token. Check the token in your confirmation message and try again.",
      );
      return;
    }

    setSelectedBooking(booking);
    setCopied(false);
    changeView("details");
  }

  async function handlePhoneSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPhoneError("");

    if (!phone.trim()) {
      setPhoneError("Enter your registered phone number.");
      return;
    }

    const normalized = normalizePhoneNumber(phone);
    if (!PHONE_PATTERN.test(normalized)) {
      setPhoneError(
        "Enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX).",
      );
      return;
    }

    setPhoneLoading(true);
    await wait(650);
    setPhoneLoading(false);
    setActivePhone(normalized);
    setOtp("");
    setOtpError("");
    changeView("otp");
  }

  async function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOtpError("");

    if (!otp) {
      setOtpError("Enter the 6-digit verification code.");
      return;
    }
    if (otp.length !== 6) {
      setOtpError("The verification code must be 6 digits.");
      return;
    }

    setOtpLoading(true);
    await wait(700);

    if (otp !== DEMO_OTP) {
      setOtpLoading(false);
      setOtpError("That code is incorrect. Check the digits and try again.");
      return;
    }

    const phoneResults = findBookingsByPhone(activePhone);
    setResults(phoneResults);
    setOtp("");
    setOtpLoading(false);
    changeView("results");
  }

  function handleViewDetails(booking: MockBooking) {
    setSelectedBooking(booking);
    setCopied(false);
    changeView("details");
  }

  async function copyToken() {
    if (!selectedBooking) return;

    let copiedOk = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(selectedBooking.token);
        copiedOk = true;
      }
    } catch {
      // Fall through to the legacy copy helper.
    }

    if (!copiedOk) {
      const textarea = document.createElement("textarea");
      textarea.value = selectedBooking.token;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copiedOk = document.execCommand("copy");
      } catch {
        copiedOk = false;
      }
      textarea.remove();
    }

    setCopied(copiedOk);
    if (copiedOk) {
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  function supportHref(bookingToken?: string) {
    return getWhatsAppUrl(
      bookingToken
        ? `Hi Kick-Zone! I need help with my booking ${bookingToken}.`
        : "Hi Kick-Zone! I need help finding my booking.",
    );
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-[#2B3237] bg-[#111416]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(57,255,20,0.13),transparent_38%),radial-gradient(circle_at_90%_80%,rgba(21,155,18,0.1),transparent_42%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#39FF14]/25 bg-[#39FF14]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#39FF14]">
                <Search size={12} aria-hidden="true" />
                Booking recovery
              </p>
              <h1 className="font-sport mt-4 text-3xl font-black leading-tight sm:text-4xl">
                FIND YOUR BOOKING
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A5ADB4] sm:text-base">
                Already booked your match? Find your booking details using your
                booking token or registered phone number.
              </p>
            </div>
            <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-[#39FF14]/20 bg-[#39FF14]/[0.06] text-[#39FF14] shadow-[0_0_40px_rgba(57,255,20,0.08)] sm:flex">
              <Ticket size={36} strokeWidth={1.6} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { icon: Ticket, label: "Token lookup" },
              { icon: ShieldCheck, label: "OTP protected" },
              { icon: Clock3, label: "Instant details" },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2B3237] bg-[#080A0B]/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#A5ADB4]"
              >
                <Icon size={12} className="text-[#39FF14]" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div
        id="find-booking-content"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 py-8 sm:px-6 lg:py-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          {view === "search" ? (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14]">
                  Two ways to find your slot
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2B3237] bg-[#111416] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#A5ADB4]">
                  <ShieldCheck size={13} className="text-[#39FF14]" aria-hidden="true" />
                  Secure lookup
                </span>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <article className="card-hover relative overflow-hidden rounded-3xl border border-[#2B3237] bg-[#111416] p-5 sm:p-7">
                  <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#39FF14]/10 blur-2xl" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#39FF14]/25 bg-[#39FF14]/10 text-[#39FF14]">
                        <Ticket size={22} aria-hidden="true" />
                      </div>
                      <span className="rounded-full border border-[#2B3237] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#A5ADB4]">
                        01 / Token
                      </span>
                    </div>
                    <h2 className="font-sport mt-5 text-xl font-black sm:text-2xl">
                      Find with Booking Token
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#A5ADB4]">
                      Enter the unique token you received after booking your slot.
                    </p>

                    <form className="mt-5" onSubmit={handleTokenSearch} noValidate>
                      <label
                        htmlFor="booking-token"
                        className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A5ADB4]"
                      >
                        Booking Token
                      </label>
                      <div className="relative mt-2">
                        <Search
                          size={17}
                          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#39FF14]"
                          aria-hidden="true"
                        />
                        <input
                          id="booking-token"
                          type="text"
                          value={token}
                          onChange={(event) => {
                            setToken(event.target.value.toUpperCase());
                            if (tokenError) setTokenError("");
                          }}
                          placeholder="KZ-2026-AB1234"
                          autoComplete="off"
                          spellCheck={false}
                          maxLength={20}
                          aria-invalid={Boolean(tokenError)}
                          aria-describedby="booking-token-help"
                          className={`${inputClasses(Boolean(tokenError))} font-mono uppercase tracking-wider`}
                        />
                      </div>
                      <p
                        id="booking-token-help"
                        className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-[#A5ADB4]"
                      >
                        <Info
                          size={14}
                          className="mt-0.5 shrink-0 text-[#39FF14]/80"
                          aria-hidden="true"
                        />
                        You can find your booking token in your booking confirmation.
                      </p>
                      {tokenError ? <FieldError>{tokenError}</FieldError> : null}
                      <button
                        type="submit"
                        disabled={tokenLoading}
                        aria-busy={tokenLoading}
                        className="btn-neon mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {tokenLoading ? (
                          <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Search size={17} aria-hidden="true" />
                        )}
                        {tokenLoading ? "Searching..." : "Find My Slot"}
                      </button>
                    </form>
                  </div>
                </article>

                <article className="card-hover relative overflow-hidden rounded-3xl border border-[#2B3237] bg-[#111416] p-5 sm:p-7">
                  <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#159B12]/10 blur-2xl" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2B3237] bg-[#171B1E] text-[#39FF14]">
                        <Phone size={22} aria-hidden="true" />
                      </div>
                      <span className="rounded-full border border-[#2B3237] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#A5ADB4]">
                        02 / Phone
                      </span>
                    </div>
                    <h2 className="font-sport mt-5 text-xl font-black sm:text-2xl">
                      Lost Your Booking Token?
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#A5ADB4]">
                      No worries! Find your booking using your registered phone
                      number.
                    </p>

                    <form className="mt-5" onSubmit={handlePhoneSearch} noValidate>
                      <label
                        htmlFor="registered-phone"
                        className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A5ADB4]"
                      >
                        Phone Number
                      </label>
                      <div className="relative mt-2">
                        <Phone
                          size={17}
                          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#39FF14]"
                          aria-hidden="true"
                        />
                        <input
                          id="registered-phone"
                          type="tel"
                          value={phone}
                          onChange={(event) => {
                            setPhone(event.target.value);
                            if (phoneError) setPhoneError("");
                          }}
                          placeholder="Enter your registered phone number"
                          autoComplete="tel"
                          inputMode="tel"
                          aria-invalid={Boolean(phoneError)}
                          aria-describedby="phone-help"
                          className={inputClasses(Boolean(phoneError))}
                        />
                      </div>
                      <p
                        id="phone-help"
                        className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-[#A5ADB4]"
                      >
                        <Info
                          size={14}
                          className="mt-0.5 shrink-0 text-[#39FF14]/80"
                          aria-hidden="true"
                        />
                        Use the phone number you provided during booking.
                      </p>
                      {phoneError ? <FieldError>{phoneError}</FieldError> : null}
                      <button
                        type="submit"
                        disabled={phoneLoading}
                        aria-busy={phoneLoading}
                        className="btn-neon mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {phoneLoading ? (
                          <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <ArrowRight size={17} aria-hidden="true" />
                        )}
                        {phoneLoading ? "Checking number..." : "Find Booking"}
                      </button>
                    </form>

                    <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#5D6870]">
                      <ShieldCheck size={12} className="text-[#39FF14]" aria-hidden="true" />
                      OTP verification protects your details
                    </p>
                  </div>
                </article>
              </div>
            </motion.div>
          ) : null}

          {view === "otp" ? (
            <motion.div
              key="otp"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="mx-auto max-w-xl"
            >
              <button
                type="button"
                onClick={resetToSearch}
                className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#A5ADB4] transition-colors hover:text-[#39FF14]"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to search
              </button>

              <div className="overflow-hidden rounded-3xl border border-[#39FF14]/25 bg-[#111416] shadow-[0_0_60px_rgba(57,255,20,0.06)]">
                <div className="relative overflow-hidden border-b border-[#2B3237] bg-[#0B0E10] p-6 text-center sm:p-8">
                  <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-40 -translate-x-1/2 rounded-full bg-[#39FF14]/10 blur-3xl" />
                  <div className="relative">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#39FF14]/30 bg-[#39FF14]/10 text-[#39FF14]">
                      <ShieldCheck size={27} aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#39FF14]">
                      Phone verification
                    </p>
                    <h2 className="font-sport mt-2 text-2xl font-black sm:text-3xl">
                      VERIFY YOUR NUMBER.
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#A5ADB4]">
                      We sent a 6-digit code to{" "}
                      <span className="font-semibold text-white">
                        {maskPhoneNumber(activePhone)}
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-dashed border-[#39FF14]/30 bg-[#39FF14]/[0.05] px-4 py-2.5 text-xs text-[#A5ADB4]">
                    <Info size={14} className="text-[#39FF14]" aria-hidden="true" />
                    Demo OTP:
                    <span className="font-mono font-bold tracking-[0.3em] text-[#39FF14]">
                      {DEMO_OTP}
                    </span>
                  </div>

                  <form className="mt-5" onSubmit={handleOtpSubmit} noValidate>
                    <label
                      htmlFor="otp-code"
                      className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A5ADB4]"
                    >
                      6-digit verification code
                    </label>
                    <input
                      id="otp-code"
                      type="text"
                      value={otp}
                      onChange={(event) => {
                        setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                        if (otpError) setOtpError("");
                      }}
                      placeholder="000000"
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      maxLength={6}
                      autoFocus
                      aria-invalid={Boolean(otpError)}
                      className={`mt-2 w-full rounded-2xl border bg-[#080A0B] px-4 py-3.5 text-center font-mono text-2xl font-black tracking-[0.45em] text-white outline-none transition-colors placeholder:text-[#5D6870] ${
                        otpError
                          ? "border-red-400/60 focus:border-red-400"
                          : "border-[#2B3237] focus:border-[#39FF14]"
                      }`}
                    />
                    {otpError ? <FieldError>{otpError}</FieldError> : null}
                    <button
                      type="submit"
                      disabled={otpLoading}
                      aria-busy={otpLoading}
                      className="btn-neon mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {otpLoading ? (
                        <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <ArrowRight size={17} aria-hidden="true" />
                      )}
                      {otpLoading ? "Verifying..." : "Verify & Find Bookings"}
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={resetToSearch}
                    className="mt-4 flex w-full items-center justify-center text-xs font-semibold text-[#A5ADB4] transition-colors hover:text-[#39FF14]"
                  >
                    Use a different number
                  </button>
                </div>
              </div>
            </motion.div>
          ) : null}

          {view === "results" ? (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14]">
                    Phone lookup
                  </p>
                  <h2 className="font-sport mt-2 text-2xl font-black sm:text-3xl">
                    {results.length > 0 ? "BOOKINGS FOUND." : "NO BOOKINGS FOUND."}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A5ADB4]">
                    {results.length > 0
                      ? `We found ${results.length} ${
                          results.length === 1 ? "booking" : "bookings"
                        } linked to ${maskPhoneNumber(activePhone)}.`
                      : `We couldn’t find a booking linked to ${maskPhoneNumber(
                          activePhone,
                        )}. Check the number and try again.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetToSearch}
                  className="inline-flex items-center gap-2 self-start rounded-full border border-[#2B3237] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:border-[#39FF14] hover:text-[#39FF14] sm:self-auto"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back to Search
                </button>
              </div>

              {results.length === 0 ? (
                <div className="mt-6 rounded-3xl border border-[#2B3237] bg-[#111416] px-6 py-10 text-center sm:px-10 sm:py-12">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2B3237] bg-[#0B0E10] text-[#5D6870]">
                    <SearchX size={30} aria-hidden="true" />
                  </div>
                  <h3 className="font-sport mt-4 text-xl font-black">
                    NOTHING ON THE BOOKS.
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#A5ADB4]">
                    Try another registered number, or contact the Kick-Zone team
                    on WhatsApp and we’ll help you track it down.
                  </p>
                  <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={resetToSearch}
                      className="btn-neon inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm"
                    >
                      <Search size={16} aria-hidden="true" />
                      Try another number
                    </button>
                    <a
                      href={supportHref()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-5 py-3 text-sm font-bold text-white transition-colors hover:border-[#39FF14] hover:text-[#39FF14]"
                    >
                      <WhatsAppIcon className="h-4 w-4 text-[#39FF14]" />
                      Contact Support
                    </a>
                  </div>
                </div>
              ) : (
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {results.map((booking) => (
                    <article
                      key={booking.token}
                      className="card-hover flex flex-col rounded-2xl border border-[#2B3237] bg-[#111416] p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A5ADB4]">
                            Booking token
                          </p>
                          <p className="mt-1 truncate font-mono text-sm font-bold tracking-wide text-white sm:text-base">
                            {booking.token}
                          </p>
                        </div>
                        <StatusBadge status={booking.status} />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[#2B3237] bg-[#0B0E10] p-3">
                          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#A5ADB4]">
                            <CalendarDays
                              size={12}
                              className="text-[#39FF14]"
                              aria-hidden="true"
                            />
                            Match date
                          </p>
                          <p className="mt-1.5 text-sm font-semibold text-white">
                            {formatBookingDate(booking.matchDate)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#2B3237] bg-[#0B0E10] p-3">
                          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#A5ADB4]">
                            <Clock3
                              size={12}
                              className="text-[#39FF14]"
                              aria-hidden="true"
                            />
                            Match time
                          </p>
                          <p className="mt-1.5 text-sm font-semibold text-white">
                            {formatClockTime(booking.startTime)}
                          </p>
                          <p className="text-[11px] text-[#A5ADB4]">
                            to {formatClockTime(booking.endTime)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleViewDetails(booking)}
                        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#2B3237] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:border-[#39FF14] hover:text-[#39FF14]"
                      >
                        View Details
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </motion.div>
          ) : null}

          {view === "details" && selectedBooking ? (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="mx-auto max-w-4xl"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={resetToSearch}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#A5ADB4] transition-colors hover:text-[#39FF14]"
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back to Search
                </button>
                {results.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => changeView("results")}
                    className="text-xs font-bold uppercase tracking-[0.12em] text-[#A5ADB4] transition-colors hover:text-[#39FF14]"
                  >
                    View all phone results
                  </button>
                ) : null}
              </div>

              <article
                id="booking-print-area"
                className="overflow-hidden rounded-3xl border border-[#2B3237] bg-[#111416] shadow-lg shadow-black/20"
              >
                <header className="relative border-b border-[#2B3237] p-4 sm:p-6 lg:p-7">
                  <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#39FF14]/70 to-transparent" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#39FF14]">
                      <Ticket size={13} aria-hidden="true" />
                      Kick-Zone match pass
                    </p>
                    <StatusBadge status={selectedBooking.status} />
                  </div>
                  <h2 className="font-sport mt-3 break-words text-2xl font-black leading-tight sm:text-3xl">
                    {selectedBooking.customerName}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#A5ADB4]">
                    Booking details · {KICKZONE.location.short}
                  </p>

                  <div className="mt-5 flex flex-col gap-3 border-t border-dashed border-[#2B3237] pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#8B969E]">Booking token</p>
                      <p className="mt-1 break-all font-mono text-lg font-bold tracking-[0.04em] text-white">
                        {selectedBooking.token}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={copyToken}
                      aria-label="Copy booking token"
                      className="btn-neon inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs sm:w-auto print:hidden"
                    >
                      {copied ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <Copy size={14} aria-hidden="true" />
                      )}
                      <span aria-live="polite">{copied ? "Copied" : "Copy token"}</span>
                    </button>
                  </div>
                </header>

                <div className="p-4 sm:p-6 lg:p-7">
                  <div className="mb-5 hidden print:block">
                    <p className="font-sport text-xl font-black">KICK-ZONE</p>
                    <p className="mt-1 text-xs text-[#A5ADB4]">
                      Booking details · {KICKZONE.location.short}
                    </p>
                  </div>

                  <section aria-labelledby="match-details-heading">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3
                        id="match-details-heading"
                        className="text-[13px] font-semibold text-[#A5ADB4]"
                      >
                        Match details
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#8B969E]">
                        {selectedBooking.sessionType === "Night" ? (
                          <MoonStar size={13} aria-hidden="true" />
                        ) : (
                          <Sun size={13} aria-hidden="true" />
                        )}
                        {selectedBooking.sessionType} session
                      </span>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 border-y border-[#2B3237] py-4 sm:grid-cols-4 sm:gap-x-5 sm:py-5">
                      <div>
                        <dt className="flex items-center gap-1.5 text-[11px] font-medium text-[#8B969E]">
                          <CalendarDays
                            size={13}
                            className="text-[#6F7A82]"
                            aria-hidden="true"
                          />
                          Match date
                        </dt>
                        <dd className="mt-1.5 text-[13px] font-semibold leading-snug text-white sm:text-sm">
                          {formatBookingDate(selectedBooking.matchDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1.5 text-[11px] font-medium text-[#8B969E]">
                          <Clock3
                            size={13}
                            className="text-[#6F7A82]"
                            aria-hidden="true"
                          />
                          Time
                        </dt>
                        <dd className="mt-1.5 text-[13px] font-semibold leading-snug text-white sm:text-sm">
                          <span className="whitespace-nowrap">
                            {formatClockTime(selectedBooking.startTime)}
                          </span>
                          <span className="text-[#5D6870]"> – </span>
                          <span className="whitespace-nowrap">
                            {formatClockTime(selectedBooking.endTime)}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1.5 text-[11px] font-medium text-[#8B969E]">
                          <Timer
                            size={13}
                            className="text-[#6F7A82]"
                            aria-hidden="true"
                          />
                          Duration
                        </dt>
                        <dd className="mt-1.5 text-[13px] font-semibold leading-snug text-white sm:text-sm">
                          {KICKZONE.bookingDurationLabel}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1.5 text-[11px] font-medium text-[#8B969E]">
                          <CreditCard
                            size={13}
                            className="text-[#6F7A82]"
                            aria-hidden="true"
                          />
                          Total price
                        </dt>
                        <dd className="mt-1.5 font-sport text-base font-black text-[#39FF14] sm:text-lg">
                          {formatBDT(selectedBooking.totalPrice)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section aria-labelledby="booking-info-heading" className="mt-6">
                    <h3
                      id="booking-info-heading"
                      className="text-[13px] font-semibold text-[#A5ADB4]"
                    >
                      Booking information
                    </h3>
                    <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-4 border-b border-[#2B3237] py-3.5">
                        <dt className="flex items-center gap-2 text-xs text-[#8B969E]">
                          <Phone
                            size={14}
                            className="text-[#6F7A82]"
                            aria-hidden="true"
                          />
                          Phone number
                        </dt>
                        <dd className="text-right text-sm font-semibold text-white">
                          {maskPhoneNumber(selectedBooking.phone)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 border-b border-[#2B3237] py-3.5">
                        <dt className="flex items-center gap-2 text-xs text-[#8B969E]">
                          <CalendarDays
                            size={14}
                            className="text-[#6F7A82]"
                            aria-hidden="true"
                          />
                          Booking date
                        </dt>
                        <dd className="text-right text-sm font-semibold text-white">
                          {formatBookingDate(selectedBooking.bookedAt)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <div className="mt-6 grid gap-2 border-t border-[#2B3237] pt-5 sm:grid-cols-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#2B3237] px-5 py-3 text-sm font-bold text-white transition-colors hover:border-[#39FF14] hover:text-[#39FF14]"
                    >
                      <Printer size={16} aria-hidden="true" />
                      Print booking details
                    </button>
                    <a
                      href={supportHref(selectedBooking.token)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#39FF14]/30 bg-[#39FF14]/10 px-5 py-3 text-sm font-bold text-[#39FF14] transition-colors hover:bg-[#39FF14] hover:text-black"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      Contact support
                    </a>
                  </div>
                </div>
              </article>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
