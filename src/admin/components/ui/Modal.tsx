"use client";

import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, X } from "lucide-react";
import { cn } from "@/admin/utils/format";

function renderOverlay(node: ReactNode): ReactNode {
  if (typeof document === "undefined") return node;
  return createPortal(node, document.body);
}

let bodyLockCount = 0;
let previousBodyOverflow = "";

function lockBodyScroll(): void {
  if (typeof document === "undefined") return;
  bodyLockCount += 1;
  if (bodyLockCount === 1) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
}

function unlockBodyScroll(): void {
  if (typeof document === "undefined") return;
  bodyLockCount = Math.max(0, bodyLockCount - 1);
  if (bodyLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow;
  }
}

function useDialogBehavior(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    const timeout = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 40);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timeout);
      unlockBodyScroll();
    };
  }, [open]);

  return panelRef;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
  className?: string;
}) {
  const titleId = useId();
  const panelRef = useDialogBehavior(open, onClose);

  if (!open) return null;

  return renderOverlay(
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={cn(
          "admin-modal",
          size === "lg" && "admin-modal-lg",
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="admin-modal-header">
          <div>
            <h2
              id={titleId}
              className="text-lg font-semibold leading-snug text-[var(--admin-text)]"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm leading-relaxed text-[var(--admin-muted)]">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="admin-icon-btn admin-icon-btn-sm -mr-1 -mt-1 shrink-0"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="admin-modal-body">{children}</div>
        {footer ? <div className="admin-modal-footer">{footer}</div> : null}
      </div>
    </div>,
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useDialogBehavior(open, onClose);

  if (!open) return null;

  return renderOverlay(
    <div
      className="admin-modal-backdrop"
      style={{ alignItems: "stretch", justifyContent: "flex-end", padding: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="admin-drawer-panel flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="admin-modal-header">
          <div>
            <h2
              id={titleId}
              className="text-lg font-semibold leading-snug text-[var(--admin-text)]"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-[var(--admin-muted)]">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="admin-icon-btn admin-icon-btn-sm -mr-1 -mt-1 shrink-0"
            onClick={onClose}
            aria-label="Close panel"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        {footer ? (
          <div className="admin-modal-footer">{footer}</div>
        ) : null}
      </div>
    </div>,
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Write a short reason…",
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open]);

  const handleConfirm = async () => {
    if (requireReason && !reason.trim()) {
      setError("Please write a reason before confirming.");
      return;
    }
    await onConfirm(reason.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-block sm:w-auto"
            onClick={onClose}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={cn(
              "admin-btn admin-btn-block sm:w-auto",
              tone === "danger"
                ? "admin-btn-danger"
                : "admin-btn-primary",
            )}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </>
      }
    >
      {tone === "danger" ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-[var(--admin-rejected-border)] bg-[var(--admin-rejected-bg)] p-3 text-sm text-[var(--admin-rejected-text)]">
          <AlertTriangle
            size={18}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <p>This action cannot be undone in this demo.</p>
        </div>
      ) : null}
      {requireReason ? (
        <div>
          <label className="admin-label" htmlFor="confirm-reason">
            {reasonLabel}
            <span className="ml-0.5 text-[var(--admin-rejected-text)]">*</span>
          </label>
          <textarea
            id="confirm-reason"
            className="admin-textarea"
            placeholder={reasonPlaceholder}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (error) setError("");
            }}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? "confirm-reason-error" : undefined}
            autoFocus
          />
          {error ? (
            <p className="admin-error-text" id="confirm-reason-error">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}

export function ImageLightbox({
  open,
  onClose,
  src,
  alt,
}: {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const timeout = window.setTimeout(() => closeRef.current?.focus(), 40);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timeout);
      unlockBodyScroll();
    };
  }, [open, onClose]);

  if (!open) return null;

  return renderOverlay(
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-[rgba(20,17,13,0.92)] p-4 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 pb-3">
        <p className="text-sm font-medium text-white/80">Payment screenshot</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          aria-label="Close image"
        >
          <X size={21} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-full max-w-full rounded-xl bg-white object-contain shadow-2xl"
        />
      </div>
    </div>,
  );
}

export function CopySuccessIcon() {
  return <Check size={16} aria-hidden="true" />;
}
