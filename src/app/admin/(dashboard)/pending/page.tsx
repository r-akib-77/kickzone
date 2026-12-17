"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CalendarDays, CheckCircle2, Clock3 } from "lucide-react";
import type { Booking, MessageTemplates } from "@/admin/data/types";
import {
  approveBooking,
  getPendingPayments,
  getSettings,
  rejectBooking,
} from "@/admin/data/mockApi";
import { formatBDT, formatDateLong, formatSlotRange } from "@/admin/utils/format";
import { PageHeader, PageLoading, EmptyState } from "@/admin/components/ui/Primitives";
import { ConfirmDialog } from "@/admin/components/ui/Modal";
import { useToast } from "@/admin/components/ui/Toast";
import { PendingPaymentCard } from "@/admin/components/pending/PendingPaymentCard";
import { CopyMessageDialog } from "@/admin/components/pending/CopyMessageDialog";

interface MessageState {
  booking: Booking;
  kind: "confirmation" | "rejection";
  success?: string;
}

export default function PendingPaymentsPage() {
  const { toast } = useToast();
  const [pending, setPending] = useState<Booking[]>([]);
  const [templates, setTemplates] = useState<MessageTemplates | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectBusy, setRejectBusy] = useState(false);
  const [approveTarget, setApproveTarget] = useState<Booking | null>(null);
  const [approveBusy, setApproveBusy] = useState(false);
  const [messageState, setMessageState] = useState<MessageState | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [bookings, settings] = await Promise.all([
        getPendingPayments(),
        getSettings(),
      ]);
      setPending(bookings);
      setTemplates(settings.templates);
    } catch {
      setLoadError("Could not load pending payments. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleApprove = async () => {
    if (!approveTarget) return;
    const booking = approveTarget;
    setApproveBusy(true);
    setBusyId(booking.id);
    try {
      const approved = await approveBooking(booking.id);
      if (!approved) {
        toast("Booking could not be found.", "error");
        return;
      }
      setPending((current) => current.filter((item) => item.id !== booking.id));
      setApproveTarget(null);
      setMessageState({
        booking: approved,
        kind: "confirmation",
        success: `Booking ${booking.id} approved. Send the customer a confirmation?`,
      });
      toast("Payment approved and booking confirmed.");
    } catch {
      toast("Could not approve this booking.", "error");
    } finally {
      setApproveBusy(false);
      setBusyId(null);
    }
  };

  const handleReject = async (reason: string) => {
    if (!rejectTarget) return;
    setRejectBusy(true);
    try {
      const rejected = await rejectBooking(rejectTarget.id, reason);
      if (!rejected) {
        toast("Booking could not be found.", "error");
        return;
      }
      setPending((current) =>
        current.filter((item) => item.id !== rejectTarget.id),
      );
      setRejectTarget(null);
      setMessageState({
        booking: rejected,
        kind: "rejection",
        success: `Booking ${rejected.id} rejected. Send the customer the rejection message?`,
      });
      toast("Booking rejected.", "info");
    } catch {
      toast("Could not reject this booking.", "error");
    } finally {
      setRejectBusy(false);
    }
  };

  if (loading) return <PageLoading cards={2} />;

  return (
    <div>
      <PageHeader
        title="Pending Payments"
        description="Check each bKash payment, then approve or reject the booking before its hold runs out."
        action={
          <Link href="/admin/bookings" className="admin-btn admin-btn-secondary">
            <CalendarDays size={17} aria-hidden="true" />
            All bookings
          </Link>
        }
      />

      {loadError ? (
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Something went wrong"
            description={loadError}
            action={
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => void load()}
              >
                Try again
              </button>
            }
          />
        </div>
      ) : pending.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            icon={CheckCircle2}
            title="No pending payments 🎉"
            description="Every payment has been checked. New booking requests will appear here."
            action={
              <Link href="/admin/bookings" className="admin-btn admin-btn-primary">
                View all bookings
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] px-4 py-3.5 text-sm text-[var(--admin-muted)]">
            <span className="flex items-center gap-1.5 font-semibold text-[var(--admin-text)]">
              <Clock3 size={16} aria-hidden="true" />
              {pending.length} payment request{pending.length === 1 ? "" : "s"} waiting
            </span>
            <span className="hidden sm:inline">Approve the real ones. Reject the rest.</span>
          </div>

          <div className="grid gap-5 xl:gap-4">
            {pending.map((booking) => (
              <PendingPaymentCard
                key={booking.id}
                booking={booking}
                busy={busyId === booking.id || rejectTarget?.id === booking.id}
                onApprove={() => setApproveTarget(booking)}
                onReject={() => setRejectTarget(booking)}
                onCopyMessage={() =>
                  setMessageState({ booking, kind: "confirmation" })
                }
              />
            ))}
          </div>

          <div className="mt-5 grid gap-3 text-xs leading-relaxed text-[var(--admin-muted)] sm:grid-cols-2">
            <p>
              Tip: tap the payment screenshot to check the TrxID and amount before
              approving.
            </p>
            <p>
              Held slots expire automatically after the pending timeout set in
              Settings.
            </p>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => {
          if (!approveBusy) setApproveTarget(null);
        }}
        onConfirm={handleApprove}
        title="Approve this booking?"
        description={
          approveTarget
            ? `${approveTarget.name} · ${formatDateLong(approveTarget.date)} · ${formatSlotRange(approveTarget.startTime, approveTarget.endTime)} · ${formatBDT(approveTarget.amount)}`
            : undefined
        }
        confirmLabel="Approve booking"
        tone="primary"
        busy={approveBusy}
      />

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!rejectBusy) setRejectTarget(null);
        }}
        onConfirm={handleReject}
        title="Reject this booking?"
        description={
          rejectTarget
            ? `${rejectTarget.name} · ${formatDateLong(
                rejectTarget.date,
              )} · ${formatSlotRange(
                rejectTarget.startTime,
                rejectTarget.endTime,
              )} · ${formatBDT(rejectTarget.amount)}`
            : undefined
        }
        confirmLabel="Reject booking"
        requireReason
        reasonLabel="Why are you rejecting it?"
        reasonPlaceholder="For example: TrxID does not match our bKash statement."
        busy={rejectBusy}
      />

      <CopyMessageDialog
        open={Boolean(messageState)}
        onClose={() => setMessageState(null)}
        booking={messageState?.booking ?? null}
        templates={
          templates ?? {
            confirmation: "",
            rejection: "",
          }
        }
        defaultKind={messageState?.kind}
        successMessage={messageState?.success}
      />
    </div>
  );
}
