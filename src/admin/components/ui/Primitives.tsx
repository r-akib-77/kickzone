import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/admin/utils/format";

export type BadgeTone =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "regular"
  | "blocked"
  | "available"
  | "paid"
  | "due"
  | "active"
  | "ended";

export function StatusBadge({
  children,
  tone,
  className,
}: {
  children: ReactNode;
  tone: BadgeTone;
  className?: string;
}) {
  return (
    <span className={cn("admin-badge", `admin-badge-${tone}`, className)}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-[var(--admin-accent)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="admin-page-heading">{title}</h1>
        {description ? (
          <p className="mt-2.5 text-[0.95rem] leading-relaxed text-[var(--admin-muted)] sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div className="flex shrink-0 flex-col gap-2.5 [&>*]:w-full sm:[&>*]:w-auto">
          {action}
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("admin-empty", className)}>
      {Icon ? (
        <div className="admin-empty-icon">
          <Icon size={30} aria-hidden="true" />
        </div>
      ) : null}
      <h2 className="mt-5 text-lg font-bold tracking-tight text-[var(--admin-text)]">
        {title}
      </h2>
      {description ? (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--admin-muted)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="admin-label" htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="ml-0.5 text-[var(--admin-rejected-text)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p className="admin-error-text" id={`${htmlFor}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="admin-help" id={`${htmlFor}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  className,
}: {
  label: string;
  value: ReactNode;
  helper?: string;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={cn("admin-stat-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="admin-stat-label">{label}</p>
        {Icon ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
            <Icon size={18} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="admin-stat-value">{value}</p>
      {helper ? (
        <p className="mt-1 text-xs leading-relaxed text-[var(--admin-muted)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export function BarChart({
  title,
  description,
  data,
  emptyMessage = "No data for this period.",
  valueFormatter,
}: {
  title: string;
  description?: string;
  data: Array<{ label: string; value: number }>;
  emptyMessage?: string;
  valueFormatter?: (value: number) => string;
}) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <section className="admin-card p-5 sm:p-6">
      <h2 className="admin-section-title">{title}</h2>
      {description ? (
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--admin-muted)]">
          {description}
        </p>
      ) : null}
      {data.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--admin-muted)]">{emptyMessage}</p>
      ) : (
        <div className="mt-6 space-y-4">
          {data.map((item) => (
            <div key={item.label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[var(--admin-text)]">
                  {item.label}
                </span>
                <span className="text-[var(--admin-muted)]">
                  {valueFormatter ? valueFormatter(item.value) : item.value}
                </span>
              </div>
              <div className="admin-bar-track">
                <div
                  className="admin-bar-fill"
                  style={{
                    width:
                      item.value === 0
                        ? "0%"
                        : `${Math.max(4, (item.value / max) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function PageLoading({ cards = 3 }: { cards?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading page">
      <div className="mb-6 space-y-3">
        <div className="admin-skeleton h-8 w-52 max-w-full" />
        <div className="admin-skeleton h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="admin-stat-card space-y-3">
            <div className="admin-skeleton h-3 w-24" />
            <div className="admin-skeleton h-7 w-28" />
          </div>
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="admin-card space-y-4 p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="admin-skeleton h-5 w-40" />
              <div className="admin-skeleton h-6 w-20 rounded-full" />
            </div>
            <div className="admin-skeleton h-4 w-3/4" />
            <div className="admin-skeleton h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return (
      <p className="pt-3 text-xs text-[var(--admin-muted)]">
        Showing {totalItems} booking{totalItems === 1 ? "" : "s"}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3 border-t border-[var(--admin-border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-medium text-[var(--admin-muted)]">
        Page {page} of {totalPages} · {totalItems} bookings
      </p>
      <div className="flex gap-2.5">
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function FieldsetSection({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="admin-card p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="admin-section-title">{title}</h2>
          {description ? (
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--admin-muted)]">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
