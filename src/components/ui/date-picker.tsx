"use client";

import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatShortDate } from "@/lib/date-filter";
import { localDateKey } from "@/lib/work";

export function DatePicker({
  id,
  value,
  onChange,
  disabled,
  placeholder = "Pilih tanggal",
}: {
  id?: string;
  value: string | null;
  onChange: (next: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={(next) => { if (!disabled) setOpen(next); }}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="unstyled"
          size="none"
          disabled={disabled}
          className={`form-control ui-date-trigger${value ? "" : " is-placeholder"}`}
          aria-label={value ? `${formatShortDate(value)} — ubah tenggat` : `${placeholder} — pilih tenggat`}
        >
          <CalendarDays size={15} className="ui-date-icon" aria-hidden="true" />
          <span className="ui-date-text">{value ? formatShortDate(value) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="ui-date-popover">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
        <div className="ui-calendar-footer">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onChange(localDateKey(new Date()));
              setOpen(false);
            }}
          >
            Hari ini
          </Button>
          {value && (
            <Button
              size="sm"
              variant="ghost"
              className="ui-calendar-clear"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              <X size={14} aria-hidden="true" />Hapus
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
