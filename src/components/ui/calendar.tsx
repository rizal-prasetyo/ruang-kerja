"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateKey, parseDateKey } from "@/lib/date-filter";
import { localDateKey } from "@/lib/work";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const monthYearFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const fullDayFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

type SingleProps = {
  mode: "single";
  selected: string | null;
  onSelect: (date: string | null) => void;
  today?: Date;
};

type RangeProps = {
  mode: "range";
  selected: { from: string | null; to: string | null };
  onSelect?: (range: { from: string | null; to: string | null }) => void;
  onDayClick?: (date: string) => void;
  today?: Date;
};

export type CalendarProps = SingleProps | RangeProps;

function initialMonth(props: CalendarProps): { year: number; month: number } {
  const anchor = props.mode === "single"
    ? props.selected
    : (props.selected.from ?? props.selected.to);
  if (anchor) {
    const parsed = parseDateKey(anchor);
    return { year: parsed.getUTCFullYear(), month: parsed.getUTCMonth() };
  }
  const now = props.today ?? new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function Calendar(props: CalendarProps) {
  const [{ year, month }, setCursor] = useState(() => initialMonth(props));
  const todayKey = localDateKey(props.today ?? new Date());

  const { monthLabel, cells } = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(year, month, 1));
    const label = monthYearFmt.format(firstOfMonth);
    // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0, ..., Sat(6) -> 5
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const list: Array<{ key: string; day: number; outside: boolean; ariaLabel: string }> = [];
    for (let i = 0; i < totalCells; i += 1) {
      const date = new Date(Date.UTC(year, month, 1 - startOffset + i));
      const key = formatDateKey(date);
      list.push({
        key,
        day: date.getUTCDate(),
        outside: date.getUTCMonth() !== month,
        ariaLabel: fullDayFmt.format(date),
      });
    }
    return { monthLabel: label, cells: list };
  }, [year, month]);

  function stepMonth(delta: number) {
    setCursor((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  function handleDayClick(key: string) {
    if (props.mode === "single") {
      props.onSelect(key);
      return;
    }
    if (props.onDayClick) {
      props.onDayClick(key);
      return;
    }
    if (!props.onSelect) return;
    const { from, to } = props.selected;
    if (!from || (from && to)) {
      props.onSelect({ from: key, to: null });
    } else if (key < from) {
      props.onSelect({ from: key, to: from });
    } else {
      props.onSelect({ from, to: key });
    }
  }

  return (
    <div className="ui-calendar" role="application" aria-label="Kalender">
      <div className="ui-calendar-head">
        <Button
          size="icon"
          variant="ghost"
          className="ui-calendar-nav"
          aria-label="Bulan sebelumnya"
          onClick={() => stepMonth(-1)}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </Button>
        <span className="ui-calendar-month" aria-live="polite">{monthLabel}</span>
        <Button
          size="icon"
          variant="ghost"
          className="ui-calendar-nav"
          aria-label="Bulan berikutnya"
          onClick={() => stepMonth(1)}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>

      <div className="ui-calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
      </div>

      <div className="ui-calendar-grid" role="grid" aria-label={monthLabel}>
        {cells.map((cell) => {
          const isToday = cell.key === todayKey;
          let isSelected = false;
          let isRangeStart = false;
          let isRangeEnd = false;
          let isInRange = false;

          if (props.mode === "single") {
            isSelected = props.selected === cell.key;
          } else {
            const { from, to } = props.selected;
            isRangeStart = !!from && cell.key === from;
            isRangeEnd = !!to && cell.key === to;
            isSelected = isRangeStart || isRangeEnd;
            isInRange = !!from && !!to && cell.key > from && cell.key < to;
          }

          return (
            <Button
              key={cell.key}
              variant="unstyled"
              size="none"
              className={[
                "ui-calendar-day",
                cell.outside && "is-outside",
                isToday && "is-today",
                isSelected && "is-selected",
                isRangeStart && "is-range-start",
                isRangeEnd && "is-range-end",
                isInRange && "is-in-range",
              ].filter(Boolean).join(" ")}
              aria-label={cell.ariaLabel}
              aria-pressed={isSelected}
              onClick={() => handleDayClick(cell.key)}
            >
              {cell.day}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
