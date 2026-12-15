"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Phone,
  ShieldAlert,
  X,
} from "lucide-react";
import type { Booking } from "@/admin/data/types";
import {
  formatDateLong,
  formatSlotRange,
  getInitials,
  relativeMinutes,
  formatBDT,
} from "@/admin/utils/format";
import { copyText } from "@/admin/utils/clipboard";
import { StatusBadge } from "@/admin/components/ui/Primitives";
import { useToast } from "@/admin/components/ui/Toast";
import { ImageLightbox } from "@/admin/components/ui/Modal";

function HoldCountdown({ heldUntil }: { heldUntil?: string }) {
  const [minutesLeft, setMinutesLeft] = useState(() =>
    heldUntil
      ? Math.max(
          0,
          Math.ceil((new Date(heldUntil).getTime() - Date.now()) / 60000),
        )
      : 0,
  );

  useEffect(() => {
    if (!heldUntil) return;
    const update = () => {
      setMinutesLeft(
        Math.max(
          0,
          Math.ceil((new Date(heldUntil).getTime() - Date.now()) / 60000),
        ),
      );
    };
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, [heldUntil]);

  if (!heldUntil) return null;

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-pending-text)]"
      aria-live="polite"
    >
      <Clock3 size={13} aria-hidden="true" />
      {minutesLeft > 0
        ? `Slot held for ${minutesLeft} more min`
        : "Hold time almost over"}
    </span>
  );
}

export function PendingPaymentCard({
  booking,
  busy,
  onApprove,
  onReject,
  onCopyMessage,
}: {
  booking: Booking;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onCopyMessage: () => void;
}) {
  const { toast } = useToast();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedTrx, setCopiedTrx] = useState(false);

  const handleCopyTrx = async () => {
    if (!booking.trxId) return;
    const ok = await copyText(booking.trxId);
    if (ok) {
      setCopiedTrx(true);
      toast("TrxID copied.");
      window.setTimeout(() => setCopiedTrx(false), 1800);
    } else {
      toast("Could not copy the TrxID.", "error");
    }
  };

  return (
    <article className="admin-card overflow-hidden xl:flex xl:items-center">
      <div className="p-4 sm:p-5 xl:flex xl:min-w-0 xl:flex-1 xl:items-center xl:gap-4 xl:p-4">
        <div className="flex items-start justify-between gap-3 xl:w-[244px] xl:shrink-0">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--admin-accent-soft)] text-sm font-bold text-[var(--admin-accent)]">
              {getInitials(booking.name)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-[var(--admin-text)] sm:text-lg">
                {booking.name}
              </h2>
              <a
                href={`tel:${booking.phone}`}
                className="mt-1 inline-flex min-h-7 max-w-full items-center gap-1.5 text-sm font-medium text-[var(--admin-muted)] hover:text-[var(--admin-accent)]"
              >
                <Phone size={14} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{booking.phone}</span>
              </a>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
            <p className="text-xl font-bold tracking-tight text-[var(--admin-text)]">
              {formatBDT(booking.amount)}
            </p>
            <StatusBadge tone="pending">Pending</StatusBadge>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--admin-border)] pt-4 xl:mt-0 xl:w-[224px] xl:shrink-0 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
          <div>
            <p className="text-[11px] font-medium text-[var(--admin-muted)]">
              Booking date
            </p>
            <p className="mt-1 flex items-start gap-1.5 text-sm font-semibold leading-snug text-[var(--admin-text)]">
              <CalendarDays
                size={15}
                className="mt-0.5 shrink-0 text-[var(--admin-faint)]"
                aria-hidden="true"
              />
              {formatDateLong(booking.date)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[var(--admin-muted)]">
              Slot time
            </p>
            <p className="mt-1 text-sm font-semibold leading-snug text-[var(--admin-text)]">
              {formatSlotRange(booking.startTime, booking.endTime)}
            </p>
          </div>
          <div className="col-span-2 border-t border-[var(--admin-border)] sm:hidden" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-medium text-[var(--admin-muted)]">
              Payment method
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--admin-text)]">
              {booking.paymentMethod}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[var(--admin-muted)]">
              Submitted
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--admin-text)]">
              {relativeMinutes(booking.submittedAt)}
            </p>
          </div>
        </div>

        <div className="mt-4 min-w-0 flex-1 xl:mt-0 xl:border-l xl:border-[var(--admin-border)] xl:pl-4">
          <div className="flex items-center gap-3 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] p-3 sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-[var(--admin-muted)]">
                bKash TrxID
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <p className="truncate font-mono text-sm font-semibold text-[var(--admin-text)]">
                  {booking.trxId ?? "Not provided"}
                </p>
                {booking.trxId ? (
                  <button
                    type="button"
                    onClick={handleCopyTrx}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--admin-muted)] hover:bg-[var(--admin-card)] hover:text-[var(--admin-text)]"
                    aria-label="Copy TrxID"
                  >
                    {copiedTrx ? (
                      <Check size={15} aria-hidden="true" />
                    ) : (
                      <Copy size={15} aria-hidden="true" />
                    )}
                  </button>
                ) : null}
              </div>
              <div className="mt-2">
                <HoldCountdown heldUntil={booking.heldUntil} />
              </div>
            </div>

            {booking.screenshot ? (
              <button
                type="button"
                className="group relative h-[76px] w-[62px] shrink-0 overflow-hidden rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-card)] shadow-sm"
                onClick={() => setLightboxOpen(true)}
                aria-label={`Open payment screenshot for ${booking.name}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={booking.screenshot}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/60 py-1 text-[9px] font-semibold text-white">
                  <ImageIcon size={10} aria-hidden="true" />
                  View
                </span>
              </button>
            ) : null}
          </div>

          {booking.duplicateOf ? (
            <div className="mt-3" role="alert">
              <div className="admin-warning">
                <ShieldAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                  This TrxID was already used in booking{" "}
                  <span className="font-semibold">#{booking.duplicateOf}</span>.
                  Check with the customer before approving.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-[var(--admin-border)] p-4 sm:grid-cols-3 xl:w-[196px] xl:shrink-0 xl:grid-cols-2 xl:content-center xl:border-l xl:border-t-0">
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={onApprove}
          disabled={busy}
        >
          {busy ? (
            <Loader2 size={17} className="animate-spin" aria-hidden="true" />
          ) : (
            <Check size={17} aria-hidden="true" />
          )}
          Approve
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-danger-outline"
          onClick={onReject}
          disabled={busy}
        >
          <X size={17} aria-hidden="true" />
          Reject
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary col-span-2 sm:col-span-1 xl:col-span-2"
          onClick={onCopyMessage}
        >
          <MessageSquareText size={17} aria-hidden="true" />
          Copy message
        </button>
      </div>

      {booking.screenshot ? (
        <ImageLightbox
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          src={booking.screenshot}
          alt={`Payment screenshot submitted by ${booking.name}`}
        />
      ) : null}
    </article>
  );
}
