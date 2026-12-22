import { localDateKey } from "@/lib/work";

export type DatePreset = "all" | "today" | "last7" | "last30" | "thisMonth" | "custom";
export type DateBasis = "created" | "due";

export type DatePeriodFilter = {
  preset: DatePreset;
  basis: DateBasis;
  from: string | null;
  to: string | null;
};

export type ResolvedDateRange = {
  from: string | null;
  to: string | null;
};

export const defaultDateFilter: DatePeriodFilter = {
  preset: "all",
  basis: "created",
  from: null,
  to: null,
};

export const datePresetLabels: Record<Exclude<DatePreset, "custom">, string> = {
  all: "Semua periode",
  today: "Hari ini",
  last7: "7 hari terakhir",
  last30: "30 hari terakhir",
  thisMonth: "Bulan ini",
};

export const dateBasisLabels: Record<DateBasis, string> = {
  created: "Tanggal dibuat",
  due: "Tenggat",
};

const shortDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dayMonthFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatDateKey(date: Date): string {
  return [
    String(date.getUTCFullYear()).padStart(4, "0"),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export function shiftDateKey(key: string, deltaDays: number): string {
  const date = parseDateKey(key);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return formatDateKey(date);
}

export function formatShortDate(key: string): string {
  return shortDateFmt.format(parseDateKey(key));
}

export function resolveDateRange(filter: DatePeriodFilter, today?: Date): ResolvedDateRange {
  if (filter.preset === "all") return { from: null, to: null };
  if (filter.preset === "custom") {
    if (!filter.from && !filter.to) return { from: null, to: null };
    if (filter.from && filter.to && filter.from > filter.to) {
      return { from: filter.to, to: filter.from };
    }
    return { from: filter.from, to: filter.to };
  }

  const baseDate = today ?? new Date();
  const todayKey = localDateKey(baseDate);
  if (filter.preset === "today") return { from: todayKey, to: todayKey };
  if (filter.preset === "last7") return { from: shiftDateKey(todayKey, -6), to: todayKey };
  if (filter.preset === "last30") return { from: shiftDateKey(todayKey, -29), to: todayKey };

  // thisMonth
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const first = formatDateKey(new Date(Date.UTC(year, month, 1)));
  const last = formatDateKey(new Date(Date.UTC(year, month + 1, 0)));
  return { from: first, to: last };
}

export function isDateFilterActive(filter: DatePeriodFilter): boolean {
  if (filter.preset === "all") return false;
  if (filter.preset === "custom") return Boolean(filter.from || filter.to);
  return true;
}

export function dateKeyInRange(key: string | null | undefined, range: ResolvedDateRange): boolean {
  if (!range.from && !range.to) return true;
  if (!key) return false;
  if (range.from && key < range.from) return false;
  if (range.to && key > range.to) return false;
  return true;
}

export function formatPeriodLabel(filter: DatePeriodFilter, today?: Date): string {
  if (filter.preset === "all") return "Rentang tanggal";
  if (filter.preset !== "custom") return datePresetLabels[filter.preset];
  const range = resolveDateRange(filter, today);
  if (!range.from && !range.to) return "Rentang tanggal";
  if (range.from && !range.to) return `Mulai ${formatShortDate(range.from)}`;
  if (!range.from && range.to) return `Sampai ${formatShortDate(range.to)}`;
  if (range.from === range.to) return formatShortDate(range.from!);
  const sameYear = range.from!.slice(0, 4) === range.to!.slice(0, 4);
  if (sameYear) {
    return `${dayMonthFmt.format(parseDateKey(range.from!))} – ${formatShortDate(range.to!)}`;
  }
  return `${formatShortDate(range.from!)} – ${formatShortDate(range.to!)}`;
}
