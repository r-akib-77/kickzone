"use client";

import { useEffect, useState } from "react";
import { Check, Copy, MessageSquareText } from "lucide-react";
import type { Booking, MessageTemplates } from "@/admin/data/types";
import { getBookingMessageValues } from "@/admin/data/mockApi";
import { cn, renderTemplate } from "@/admin/utils/format";
import { copyText } from "@/admin/utils/clipboard";
import { Modal } from "@/admin/components/ui/Modal";
import { useToast } from "@/admin/components/ui/Toast";

type MessageKind = "confirmation" | "rejection";

export function CopyMessageDialog({
  open,
  onClose,
  booking,
  templates,
  defaultKind = "confirmation",
  successMessage,
}: {
  open: boolean;
  onClose: () => void;
  booking: Booking | null;
  templates: MessageTemplates;
  defaultKind?: MessageKind;
  successMessage?: string;
}) {
  const { toast } = useToast();
  const [kind, setKind] = useState<MessageKind>(defaultKind);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setKind(defaultKind);
      setCopied(false);
    }
  }, [open, defaultKind]);

  if (!booking) return null;

  const template =
    kind === "confirmation" ? templates.confirmation : templates.rejection;
  const message = renderTemplate(template, getBookingMessageValues(booking));

  const handleCopy = async () => {
    const ok = await copyText(message);
    if (ok) {
      setCopied(true);
      toast("Message copied. Paste it into WhatsApp or SMS.");
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      toast("Could not copy. Please select the message and copy it.", "error");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={successMessage ?? "Copy message"}
      description="Ready to send to the customer. Placeholders are already filled in."
      footer={
        <>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
            onClick={onClose}
          >
            Done
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            onClick={handleCopy}
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
            {copied ? "Copied" : "Copy message"}
          </button>
        </>
      }
    >
      {successMessage ? (
        <div className="mb-4 rounded-[10px] border border-[var(--admin-confirmed-border)] bg-[var(--admin-confirmed-bg)] px-3 py-2.5 text-sm font-medium text-[var(--admin-confirmed-text)]">
          {successMessage}
        </div>
      ) : null}

      <div className="mb-3 flex gap-2">
        <button
          type="button"
          className={cn(
            "admin-btn admin-btn-sm flex-1",
            kind === "confirmation"
              ? "admin-btn-primary"
              : "admin-btn-secondary",
          )}
          onClick={() => {
            setKind("confirmation");
            setCopied(false);
          }}
        >
          Confirmation
        </button>
        <button
          type="button"
          className={cn(
            "admin-btn admin-btn-sm flex-1",
            kind === "rejection"
              ? "admin-btn-danger"
              : "admin-btn-secondary",
          )}
          onClick={() => {
            setKind("rejection");
            setCopied(false);
          }}
        >
          Rejection
        </button>
      </div>

      <div className="admin-card-muted p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-muted)]">
          <MessageSquareText size={14} aria-hidden="true" />
          Message preview
        </div>
        <p className="select-all whitespace-pre-wrap text-sm leading-relaxed text-[var(--admin-text)]">
          {message}
        </p>
      </div>
    </Modal>
  );
}
