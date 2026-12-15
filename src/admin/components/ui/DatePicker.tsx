"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  addMonthsISO,
  cn,
  formatDateLong,
  formatMonth,
  todayISOInDhaka,
} from "@/admin/utils/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type DatePickerMode = "date" | "month";

function initialViewMonth(value: string, min?: string): string {
  if (value) return value.slice(0, 7);
  const today = todayISOInDhaka();
  if (min && min.slice(0, 7) > today.slice(0, 7)) return min.slice(0, 7);
  return today.slice(0, 7);
}

function daysInMonth(month: string): {
  blankCount: number;
  dayCount: number;
} {
  const [year, monthNumber] = month.split("-").map(Number);
  return {
    blankCount: new Date(Date.UTC(year, monthNumber - 1, 1, 12)).getUTCDay(),
    dayCount: new Date(Date.UTC(year, monthNumber, 0, 12)).getUTCDate(),
  };
}

function padDay(day: number): string {
  return String(day).padStart(2, "0");
}

export function DatePicker({
  id,
  value,
  onChange,
  mode = "date",
  min,
  max,
  disabled = false,
  required = false,
  clearable = false,
  placeholder,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  mode?: DatePickerMode;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  placeholder?: string;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() =>
    initialViewMonth(value, min),
  );
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const openPicker = () => {
    setViewMonth(initialViewMonth(value, min));
    setOpen(true);
  };

  const closePicker = (returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(344, window.innerWidth - 16);
      const popover = popoverRef.current;
      const estimatedHeight =
        popover?.offsetHeight || (mode === "month" ? 320 : 410);
      const left = Math.max(
        8,
        Math.min(rect.left, window.innerWidth - width - 8),
      );
      let top = rect.bottom + 8;
      if (top + estimatedHeight > window.innerHeight - 8) {
        top = Math.max(8, rect.top - estimatedHeight - 8);
      }
      top = Math.min(top, window.innerHeight - estimatedHeight - 8);
      setPosition({ top, left, width });
    };

    const positionFrame = window.requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      closePicker();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closePicker(true);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    const frame = window.requestAnimationFrame(() => {
      popoverRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(positionFrame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.cancelAnimationFrame(frame);
    };
  }, [open, mode]);

  const choose = (nextValue: string) => {
    onChange(nextValue);
    closePicker(true);
  };

  const isDateDisabled = (iso: string) =>
    Boolean((min && iso < min) || (max && iso > max));

  const isMonthDisabled = (month: string) =>
    Boolean(
      (min && month < min.slice(0, 7)) || (max && month > max.slice(0, 7)),
    );

  const changeView = (direction: -1 | 1) => {
    setViewMonth((current) =>
      addMonthsISO(
        `${current}-01`,
        mode === "month" ? direction * 12 : direction,
      ).slice(0, 7),
    );
  };

  const today = todayISOInDhaka();
  const todayMonth = today.slice(0, 7);
  const viewYear = Number(viewMonth.slice(0, 4));
  const { blankCount, dayCount } = daysInMonth(viewMonth);
  const cells: Array<number | null> = [
    ...Array.from({ length: blankCount }, () => null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const displayValue =
    mode === "month"
      ? value
        ? formatMonth(`${value}-01`)
        : placeholder || "Choose month"
      : value
        ? formatDateLong(value)
        : placeholder || "Choose date";

  const popover =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            className="admin-date-popover"
            style={{
              top: position?.top ?? 8,
              left: position?.left ?? 8,
              width: position?.width ?? 344,
              visibility: position ? "visible" : "hidden",
            }}
            role="dialog"
            aria-label={mode === "month" ? "Choose a month" : "Choose a date"}
            tabIndex={-1}
          >
            <div className="admin-date-head">
              <button
                type="button"
                className="admin-date-nav"
                onClick={() => changeView(-1)}
                aria-label={
                  mode === "month" ? "Previous year" : "Previous month"
                }
              >
                <ChevronLeft size={19} aria-hidden="true" />
              </button>
              <p className="admin-date-title">
                {mode === "month"
                  ? viewMonth.slice(0, 4)
                  : formatMonth(`${viewMonth}-01`)}
              </p>
              <button
                type="button"
                className="admin-date-nav"
                onClick={() => changeView(1)}
                aria-label={mode === "month" ? "Next year" : "Next month"}
              >
                <ChevronRight size={19} aria-hidden="true" />
              </button>
            </div>

            {mode === "month" ? (
              <div className="admin-date-months">
                {MONTHS.map((month, index) => {
                  const monthValue = `${viewYear}-${padDay(index + 1)}`;
                  const selected = value.slice(0, 7) === monthValue;
                  return (
                    <button
                      key={month}
                      type="button"
                      className="admin-date-month"
                      data-selected={selected}
                      data-today={monthValue === todayMonth}
                      aria-pressed={selected}
                      disabled={isMonthDisabled(monthValue)}
                      onClick={() => choose(monthValue)}
                    >
                      {month.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="admin-date-weekdays" aria-hidden="true">
                  {WEEKDAYS.map((day) => (
                    <span key={day}>{day.slice(0, 2)}</span>
                  ))}
                </div>
                <div className="admin-date-days">
                  {cells.map((day, index) => {
                    if (day === null) {
                      return <span key={`blank-${index}`} aria-hidden="true" />;
                    }
                    const iso = `${viewMonth}-${padDay(day)}`;
                    const selected = value === iso;
                    const dateDisabled = isDateDisabled(iso);
                    return (
                      <button
                        key={iso}
                        type="button"
                        className="admin-date-day"
                        data-selected={selected}
                        data-today={iso === today}
                        aria-pressed={selected}
                        aria-label={formatDateLong(iso)}
                        disabled={dateDisabled}
                        onClick={() => choose(iso)}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="admin-date-footer">
              <button
                type="button"
                className="admin-btn admin-btn-ghost admin-btn-sm"
                disabled={
                  mode === "month"
                    ? isMonthDisabled(todayMonth)
                    : isDateDisabled(today)
                }
                onClick={() => choose(mode === "month" ? todayMonth : today)}
              >
                {mode === "month" ? "This month" : "Today"}
              </button>
              {clearable ? (
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm text-[var(--admin-rejected-text)]"
                  onClick={() => choose("")}
                >
                  Clear
                </button>
              ) : (
                <span />
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={cn("admin-input admin-date-trigger", className)}
        data-empty={!value}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        data-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy}
        aria-label={required ? `${displayValue}, required` : undefined}
        onClick={() => {
          if (open) {
            closePicker();
          } else {
            openPicker();
          }
        }}
      >
        <span className="truncate">{displayValue}</span>
        <CalendarDays size={17} className="shrink-0" aria-hidden="true" />
      </button>
      {popover}
    </>
  );
}
