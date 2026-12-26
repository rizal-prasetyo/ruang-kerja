"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange, Check, ChevronDown, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  dateBasisLabels,
  datePresetLabels,
  defaultDateFilter,
  formatPeriodLabel,
  formatShortDate,
  isDateFilterActive,
  resolveDateRange,
  type DateBasis,
  type DatePeriodFilter,
  type DatePreset,
} from "@/lib/date-filter";

const PRESETS: Exclude<DatePreset, "custom">[] = ["all", "today", "last7", "last30", "thisMonth"];

export function DateRangePicker({
  value,
  onChange,
  view,
  today,
}: {
  value: DatePeriodFilter;
  onChange: (next: DatePeriodFilter) => void;
  view: "list" | "kanban" | "timetable" | "timeline";
  today?: Date;
}) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<"from" | "to">("from");
  const active = isDateFilterActive(value);
  const label = formatPeriodLabel(value, today);
  const resolved = resolveDateRange(value, today);
  const isTimeline = view === "timeline";

  function selectPreset(preset: Exclude<DatePreset, "custom">) {
    onChange({
      ...value,
      preset,
      from: null,
      to: null,
    });
    setPicking("from");
    if (preset === "all") setOpen(false);
  }

  function handleCalendarDay(key: string) {
    const currentFrom = resolved.from;
    const currentTo = resolved.to;

    if (picking === "from") {
      const nextTo = currentTo && key > currentTo ? null : currentTo;
      onChange({ ...value, preset: "custom", from: key, to: nextTo });
      setPicking("to");
      return;
    }

    // picking === "to"
    if (currentFrom && key < currentFrom) {
      onChange({ ...value, preset: "custom", from: key, to: currentFrom });
    } else {
      onChange({ ...value, preset: "custom", from: currentFrom, to: key });
    }
    setPicking("from");
  }

  function clearBoundary(which: "from" | "to") {
    const nextFrom = which === "from" ? null : resolved.from;
    const nextTo = which === "to" ? null : resolved.to;
    if (!nextFrom && !nextTo) {
      onChange({ ...defaultDateFilter, basis: value.basis });
    } else {
      onChange({ ...value, preset: "custom", from: nextFrom, to: nextTo });
    }
    setPicking(which);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setPicking("from");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={`sort-button date-range-trigger${active ? " is-active" : ""}`}
          aria-label={`${label} — filter rentang tanggal`}
        >
          <CalendarRange aria-hidden="true" />
          <span className="date-filter-text">{label}</span>
          <ChevronDown className="sort-caret" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="date-range-popover">
        <div className="date-range-header">
          <span className="date-range-heading">Filter rentang tanggal</span>
          {isTimeline ? (
            <span className="date-range-context">Berdasarkan tanggal aktivitas</span>
          ) : (
            <ToggleGroup
              type="single"
              value={value.basis}
              onValueChange={(next) => {
                if (next === "created" || next === "due") {
                  onChange({ ...value, basis: next as DateBasis });
                }
              }}
              aria-label="Dasar tanggal filter"
              className="date-basis-toggle"
            >
              <ToggleGroupItem value="created">{dateBasisLabels.created}</ToggleGroupItem>
              <ToggleGroupItem value="due">{dateBasisLabels.due}</ToggleGroupItem>
            </ToggleGroup>
          )}
        </div>

        <div className="date-range-slots" role="group" aria-label="Tanggal awal dan tanggal akhir">
          <div className="date-slot-field">
            <span className="date-slot-label">Tanggal awal</span>
            <div className={`date-slot-control${picking === "from" ? " is-targeting" : ""}`}>
              <Button
                variant="unstyled"
                size="none"
                className={`date-slot-btn${resolved.from ? "" : " is-placeholder"}`}
                aria-pressed={picking === "from"}
                aria-label={resolved.from ? `Tanggal awal: ${formatShortDate(resolved.from)}` : "Pilih tanggal awal"}
                onClick={() => setPicking("from")}
              >
                <CalendarDays size={14} aria-hidden="true" />
                <span>{resolved.from ? formatShortDate(resolved.from) : "Pilih tgl awal"}</span>
              </Button>
              {resolved.from && (
                <Button
                  variant="unstyled"
                  size="none"
                  className="date-slot-clear"
                  aria-label="Hapus tanggal awal"
                  onClick={() => clearBoundary("from")}
                >
                  <X size={13} aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>

          <div className="date-slot-field">
            <span className="date-slot-label">Tanggal akhir</span>
            <div className={`date-slot-control${picking === "to" ? " is-targeting" : ""}`}>
              <Button
                variant="unstyled"
                size="none"
                className={`date-slot-btn${resolved.to ? "" : " is-placeholder"}`}
                aria-pressed={picking === "to"}
                aria-label={resolved.to ? `Tanggal akhir: ${formatShortDate(resolved.to)}` : "Pilih tanggal akhir"}
                onClick={() => setPicking("to")}
              >
                <CalendarDays size={14} aria-hidden="true" />
                <span>{resolved.to ? formatShortDate(resolved.to) : "Pilih tgl akhir"}</span>
              </Button>
              {resolved.to && (
                <Button
                  variant="unstyled"
                  size="none"
                  className="date-slot-clear"
                  aria-label="Hapus tanggal akhir"
                  onClick={() => clearBoundary("to")}
                >
                  <X size={13} aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="date-range-body">
          <div className="date-preset-list" role="group" aria-label="Preset periode cepat">
            {PRESETS.map((preset) => {
              const selected = value.preset === preset;
              return (
                <Button
                  key={preset}
                  variant="unstyled"
                  size="none"
                  className={`date-preset-item${selected ? " is-selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => selectPreset(preset)}
                >
                  <span>{datePresetLabels[preset]}</span>
                  {selected && <Check size={14} aria-hidden="true" />}
                </Button>
              );
            })}
          </div>

          <div className="date-range-calendar-wrap">
            <Calendar
              mode="range"
              selected={{ from: resolved.from, to: resolved.to }}
              onDayClick={handleCalendarDay}
              today={today}
            />
          </div>
        </div>

        <div className="date-range-footer">
          <span className="date-range-summary">
            {picking === "from" ? "Klik kalender untuk tanggal awal" : "Klik kalender untuk tanggal akhir"}
          </span>
          <div className="date-range-actions">
            {active && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  onChange({ ...defaultDateFilter, basis: value.basis });
                  setPicking("from");
                  setOpen(false);
                }}
              >
                <RotateCcw size={13} aria-hidden="true" />Reset
              </Button>
            )}
            <Button size="sm" variant="default" onClick={() => setOpen(false)}>
              Terapkan
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
