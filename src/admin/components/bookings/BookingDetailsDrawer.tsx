"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Image as ImageIcon, Phone, ShieldAlert } from "lucide-react";
import type { Booking } from "@/admin/data/types";
import {
  formatBDT,
  formatDateLong,
  formatDateTime,
  formatSlotRange,
} from "@/admin/utils/format";
import { copyText } from "@/admin/utils/clipboard";
import { Drawer, ImageLightbox } from "@/admin/components/ui/Modal";
import { StatusBadge } from "@/admin/components/ui/Primitives";
import { useToast } from "@/admin/components/ui/Toast";
import { getLogEntriesForBooking } from "@/admin/data/activityLog";
import type { AdminLogEntry } from "@/admin/data/types";

export function BookingDetailsDrawer({
  booking,
  open,
  onClose,
}: {
  booking: Booking | null;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<AdminLogEntry[]>([]);

  useEffect(() => {
    setHistory(booking ? getLogEntriesForBooking(booking.id) : []);
  }, [booking]);

  useEffect(() => {
    if (!open) {
      setLightboxOpen(false);
      setCopied(false);
    }
  }, [open]);

  const handleCopy = async () => {
    if (!booking?.trxId) return;
    const ok = await copyText(booking.trxId);
    if (ok) {
      setCopied(true);
      toast("TrxID copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast("Could not copy the TrxID.", "error");
    }
  };

  return (
    <Drawer
      open={open && Boolean(booking)}
      onClose={onClose}
      title={booking ? `Booking ${booking.id}` : "Booking details"}
      description={booking?.name}
      footer={
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
          onClick={onClose}
        >
          Close
        </button>
      }
    >
      {booking ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={
                booking.status === "Pending"
                  ? "pending"
                  : booking.status === "Confirmed"
                    ? "confirmed"
                    : booking.status === "Rejected"
                      ? "rejected"
                      : "cancelled"
              }
            >
              {booking.status}
            </StatusBadge>
            {booking.isRegular ? (
              <StatusBadge tone="regular">Regular</StatusBadge>
            ) : null}
            {booking.duplicateOf ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--admin-warning-text)]">
                <ShieldAlert size={14} aria-hidden="true" />
                Duplicate TrxID
              </span>
            ) : null}
          </div>

          {booking.duplicateOf ? (
            <div className="admin-warning">
              <ShieldAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                This TrxID was also used in booking #{booking.duplicateOf}.
              </p>
            </div>
          ) : null}

          <section>
            <h3 className="admin-section-title">Booking summary</h3>
            <dl className="mt-3 divide-y divide-[var(--admin-border)] text-sm">
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">Customer</dt>
                <dd className="text-right font-semibold">{booking.name}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">Phone</dt>
                <dd>
                  <a
                    href={`tel:${booking.phone}`}
                    className="inline-flex min-h-7 items-center gap-1.5 font-semibold text-[var(--admin-accent)]"
                  >
                    <Phone size={14} aria-hidden="true" />
                    {booking.phone}
                  </a>
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">Match date</dt>
                <dd className="text-right font-semibold">
                  {formatDateLong(booking.date)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">Slot time</dt>
                <dd className="text-right font-semibold">
                  {formatSlotRange(booking.startTime, booking.endTime)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">Amount</dt>
                <dd className="text-right font-bold">
                  {formatBDT(booking.amount)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">Payment</dt>
                <dd className="text-right font-semibold">
                  {booking.paymentMethod}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-[var(--admin-muted)]">TrxID</dt>
                <dd className="flex items-center justify-end gap-1 font-mono font-semibold">
                  {booking.trxId ?? "—"}
                  {booking.trxId ? (
                    <button
                      type="button"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--admin-muted)] hover:bg-[var(--admin-card-muted)]"
                      onClick={handleCopy}
                      aria-label="Copy TrxID"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  ) : null}
                </dd>
              </div>
            </dl>
          </section>

          {booking.paymentNote ? (
            <div className="admin-card-muted px-3.5 py-3 text-sm leading-relaxed text-[var(--admin-muted)]">
              {booking.paymentNote}
            </div>
          ) : null}

          {booking.screenshot ? (
            <section>
              <h3 className="admin-section-title">Payment screenshot</h3>
              <button
                type="button"
                className="mt-3 flex items-center gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card-muted)] p-2 text-left hover:border-[var(--admin-border-strong)]"
                onClick={() => setLightboxOpen(true)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={booking.screenshot}
                  alt=""
                  className="h-20 w-16 rounded-lg border border-[var(--admin-border)] bg-white object-cover"
                />
                <span className="text-sm font-medium text-[var(--admin-text)]">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon size={15} aria-hidden="true" />
                    View full screenshot
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--admin-muted)]">
                    Tap to zoom
                  </span>
                </span>
              </button>
            </section>
          ) : null}

          <section>
            <h3 className="admin-section-title">History</h3>
            {history.length ? (
              <ol className="mt-3 space-y-3">
                {history.map((entry) => (
                  <li key={entry.id} className="rounded-lg bg-[var(--admin-card-muted)] px-3 py-2.5">
                    <p className="text-sm font-medium text-[var(--admin-text)]">{entry.description}</p>
                    <p className="mt-1 text-xs text-[var(--admin-muted)]">{entry.admin} · {formatDateTime(entry.at)}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-[var(--admin-muted)]">No admin actions recorded for this booking yet.</p>
            )}
          </section>

          <section>
            <h3 className="admin-section-title">Activity log</h3>
            <ol className="mt-3 space-y-4">
              {booking.activity.map((entry, index) => (
                <li key={entry.id} className="relative pl-5">
                  <span
                    className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-[var(--admin-accent)]"
                    aria-hidden="true"
                  />
                  {index < booking.activity.length - 1 ? (
                    <span className="absolute bottom-[-16px] left-[3px] top-4 w-px bg-[var(--admin-border)]" />
                  ) : null}
                  <p className="text-sm font-medium text-[var(--admin-text)]">
                    {entry.action}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                    {entry.by} · {formatDateTime(entry.at)}
                  </p>
                  {entry.note ? (
                    <p className="mt-1 rounded-lg bg-[var(--admin-card-muted)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--admin-muted)]">
                      {entry.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>

          <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-3 py-2.5 text-xs text-[var(--admin-muted)]">
            Submitted {formatDateTime(booking.submittedAt)}
          </div>

          {lightboxOpen && booking.screenshot ? (
            <ImageLightbox
              open={lightboxOpen}
              onClose={() => setLightboxOpen(false)}
              src={booking.screenshot}
              alt={`Payment screenshot for ${booking.name}`}
            />
          ) : null}
        </div>
      ) : null}
    </Drawer>
  );
}
