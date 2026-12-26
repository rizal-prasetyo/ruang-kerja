"use client";

import { Fragment, useMemo, useState } from "react";
import {
  AlertCircle, Building2, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Circle, CircleCheck,
  CirclePause, CirclePlay, CircleX, Paperclip, RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatDateKey, parseDateKey, shiftDateKey } from "@/lib/date-filter";
import { localDateKey, statusLabels, workFeatureProgressOf, type Status, type Work, type WorkFeature } from "@/lib/work";

export type TimetableScale = "day" | "week" | "month";

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };

const monthShortFmt = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });
const monthYearFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const dayShortFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const weekdayFmt = new Intl.DateTimeFormat("id-ID", { weekday: "narrow", timeZone: "UTC" });

type TickColumn = {
  key: string;
  startKey: string;
  endKey: string;
  label: string;
  subLabel?: string;
  groupLabel: string;
  isWeekend: boolean;
  isToday: boolean;
};

type ScheduleRange = {
  start: string | null;
  end: string | null;
  isSingleDay: boolean;
  derivedFromFeatures: boolean;
  unscheduled: boolean;
  overdue: boolean;
};

function startOfWeekMonday(key: string): string {
  const date = parseDateKey(key);
  const dow = date.getUTCDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  date.setUTCDate(date.getUTCDate() + offset);
  return formatDateKey(date);
}

function startOfMonthKey(key: string): string {
  return `${key.slice(0, 7)}-01`;
}

function endOfMonthKey(key: string): string {
  const d = parseDateKey(startOfMonthKey(key));
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return formatDateKey(d);
}

function addMonthsKey(key: string, delta: number): string {
  const d = parseDateKey(startOfMonthKey(key));
  d.setUTCMonth(d.getUTCMonth() + delta);
  return formatDateKey(d);
}

function diffDays(a: string, b: string): number {
  return Math.round((parseDateKey(b).getTime() - parseDateKey(a).getTime()) / 86_400_000);
}

function buildColumns(anchorKey: string, scale: TimetableScale, todayKey: string): {
  columns: TickColumn[];
  windowStart: string;
  windowEnd: string;
  windowLabel: string;
} {
  const columns: TickColumn[] = [];

  if (scale === "day") {
    const start = shiftDateKey(anchorKey, -3);
    for (let i = 0; i < 21; i += 1) {
      const k = shiftDateKey(start, i);
      const d = parseDateKey(k);
      const dow = d.getUTCDay();
      columns.push({
        key: k,
        startKey: k,
        endKey: k,
        label: String(d.getUTCDate()),
        subLabel: weekdayFmt.format(d),
        groupLabel: monthYearFmt.format(d),
        isWeekend: dow === 0 || dow === 6,
        isToday: k === todayKey,
      });
    }
    const windowStart = columns[0].startKey;
    const windowEnd = columns[columns.length - 1].endKey;
    const label = `${dayShortFmt.format(parseDateKey(windowStart))} – ${dayShortFmt.format(parseDateKey(windowEnd))} ${windowEnd.slice(0, 4)}`;
    return { columns, windowStart, windowEnd, windowLabel: label };
  }

  if (scale === "week") {
    const start = shiftDateKey(startOfWeekMonday(anchorKey), -7);
    for (let i = 0; i < 10; i += 1) {
      const weekStart = shiftDateKey(start, i * 7);
      const weekEnd = shiftDateKey(weekStart, 6);
      const dStart = parseDateKey(weekStart);
      columns.push({
        key: weekStart,
        startKey: weekStart,
        endKey: weekEnd,
        label: `${dStart.getUTCDate()} ${monthShortFmt.format(dStart)}`,
        subLabel: `M${i + 1}`,
        groupLabel: monthYearFmt.format(dStart),
        isWeekend: false,
        isToday: todayKey >= weekStart && todayKey <= weekEnd,
      });
    }
    const windowStart = columns[0].startKey;
    const windowEnd = columns[columns.length - 1].endKey;
    const label = `${dayShortFmt.format(parseDateKey(windowStart))} – ${dayShortFmt.format(parseDateKey(windowEnd))} ${windowEnd.slice(0, 4)}`;
    return { columns, windowStart, windowEnd, windowLabel: label };
  }

  // scale === "month"
  const start = addMonthsKey(anchorKey, -1);
  for (let i = 0; i < 6; i += 1) {
    const mStart = addMonthsKey(start, i);
    const mEnd = endOfMonthKey(mStart);
    const d = parseDateKey(mStart);
    columns.push({
      key: mStart,
      startKey: mStart,
      endKey: mEnd,
      label: monthShortFmt.format(d),
      subLabel: mStart.slice(0, 4),
      groupLabel: mStart.slice(0, 4),
      isWeekend: false,
      isToday: todayKey >= mStart && todayKey <= mEnd,
    });
  }
  const windowStart = columns[0].startKey;
  const windowEnd = columns[columns.length - 1].endKey;
  const label = `${monthShortFmt.format(parseDateKey(windowStart))} ${windowStart.slice(0, 4)} – ${monthShortFmt.format(parseDateKey(windowEnd))} ${windowEnd.slice(0, 4)}`;
  return { columns, windowStart, windowEnd, windowLabel: label };
}

function deriveFeatureRange(feature: WorkFeature, todayKey: string): ScheduleRange {
  const s = feature.startDate ?? null;
  const e = feature.dueDate ?? null;
  if (!s && !e) {
    return { start: null, end: null, isSingleDay: false, derivedFromFeatures: false, unscheduled: true, overdue: false };
  }
  const start = s ?? e!;
  const end = e ?? s!;
  const overdue = feature.status !== "done" && feature.status !== "canceled" && end < todayKey;
  return { start, end, isSingleDay: start === end, derivedFromFeatures: false, unscheduled: false, overdue };
}

function deriveWorkRange(item: Work, todayKey: string): ScheduleRange {
  const features = item.features ?? [];
  const featureStarts: string[] = [];
  const featureEnds: string[] = [];
  for (const f of features) {
    if (f.startDate) featureStarts.push(f.startDate);
    if (f.dueDate) featureEnds.push(f.dueDate);
    if (f.startDate && !f.dueDate) featureEnds.push(f.startDate);
    if (!f.startDate && f.dueDate) featureStarts.push(f.dueDate);
  }

  let start: string | null = null;
  let end: string | null = null;
  let derivedFromFeatures = false;

  if (featureStarts.length > 0 || featureEnds.length > 0) {
    derivedFromFeatures = true;
    start = featureStarts.sort()[0] ?? null;
    end = featureEnds.sort()[featureEnds.length - 1] ?? null;
    if (item.dueDate && (!end || item.dueDate > end)) end = item.dueDate;
  } else {
    const createdKey = localDateKey(new Date(item.createdAt));
    if (item.dueDate) {
      start = createdKey <= item.dueDate ? createdKey : item.dueDate;
      end = item.dueDate;
    } else {
      start = createdKey;
      end = createdKey;
    }
  }

  if (!start || !end) {
    return { start: null, end: null, isSingleDay: false, derivedFromFeatures, unscheduled: true, overdue: false };
  }
  const overdue = item.status !== "done" && item.status !== "canceled" && end < todayKey;
  return { start, end, isSingleDay: start === end, derivedFromFeatures, unscheduled: false, overdue };
}

function dateToColumnFraction(key: string, columns: TickColumn[]): number {
  if (!columns.length) return 0;
  const first = columns[0].startKey;
  const last = columns[columns.length - 1].endKey;
  if (key < first) return 0;
  if (key > last) return columns.length;
  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    if (key >= col.startKey && key <= col.endKey) {
      const len = diffDays(col.startKey, col.endKey) + 1;
      const offset = diffDays(col.startKey, key);
      return i + offset / len;
    }
  }
  return columns.length;
}

function dateEndToColumnFraction(key: string, columns: TickColumn[]): number {
  if (!columns.length) return 0;
  const first = columns[0].startKey;
  const last = columns[columns.length - 1].endKey;
  if (key < first) return 0;
  if (key > last) return columns.length;
  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    if (key >= col.startKey && key <= col.endKey) {
      const len = diffDays(col.startKey, col.endKey) + 1;
      const offset = diffDays(col.startKey, key) + 1;
      return i + offset / len;
    }
  }
  return columns.length;
}

function computeBarPlacement(
  start: string,
  end: string,
  windowStart: string,
  windowEnd: string,
  columns: TickColumn[],
): {
  leftPct: number;
  widthPct: number;
  clippedStart: boolean;
  clippedEnd: boolean;
  isNarrow: boolean;
} | null {
  if (end < windowStart || start > windowEnd || !columns.length) return null;
  const clampedStart = start < windowStart ? windowStart : start;
  const clampedEnd = end > windowEnd ? windowEnd : end;
  const startFrac = dateToColumnFraction(clampedStart, columns);
  const endFrac = dateEndToColumnFraction(clampedEnd, columns);
  const leftPct = (startFrac / columns.length) * 100;
  const rawWidthPct = ((endFrac - startFrac) / columns.length) * 100;
  const widthPct = Math.max(rawWidthPct, 2.2);
  return {
    leftPct,
    widthPct: Math.min(widthPct, 100 - leftPct),
    clippedStart: start < windowStart,
    clippedEnd: end > windowEnd,
    isNarrow: widthPct < 7.5,
  };
}

function formatCompactRange(range: ScheduleRange): string {
  if (range.unscheduled || !range.start || !range.end) return "Belum terjadwal";
  if (range.isSingleDay) return dayShortFmt.format(parseDateKey(range.start));
  return `${dayShortFmt.format(parseDateKey(range.start))} – ${dayShortFmt.format(parseDateKey(range.end))}`;
}

export function WorkTimetable({
  work,
  today,
  onOpen,
  onOpenAttachments,
}: {
  work: Work[];
  today?: Date;
  onOpen: (item: Work, trigger?: HTMLElement) => void;
  onOpenAttachments?: (item: Work, feature: WorkFeature) => void;
}) {
  const todayKey = localDateKey(today ?? new Date());
  const [scale, setScale] = useState<TimetableScale>("week");
  const [anchorKey, setAnchorKey] = useState<string>(todayKey);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const { columns, windowStart, windowEnd, windowLabel } = useMemo(
    () => buildColumns(anchorKey, scale, todayKey),
    [anchorKey, scale, todayKey],
  );

  const todayPlacement = todayKey >= windowStart && todayKey <= windowEnd
    ? (((dateToColumnFraction(todayKey, columns) + dateEndToColumnFraction(todayKey, columns)) / 2) / columns.length) * 100
    : null;

  const projectsWithFeatures = work.filter((item) => (item.features?.length ?? 0) > 0);
  const allCollapsed = projectsWithFeatures.length > 0 && projectsWithFeatures.every((item) => collapsed.has(item.id));

  function shiftWindow(direction: -1 | 1) {
    if (scale === "day") setAnchorKey((k) => shiftDateKey(k, direction * 14));
    else if (scale === "week") setAnchorKey((k) => shiftDateKey(k, direction * 28));
    else setAnchorKey((k) => addMonthsKey(k, direction * 3));
  }

  function toggleExpand(workId: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(workId)) next.delete(workId);
      else next.add(workId);
      return next;
    });
  }

  function toggleAll() {
    if (allCollapsed) {
      setCollapsed(new Set());
    } else {
      setCollapsed(new Set(projectsWithFeatures.map((item) => item.id)));
    }
  }

  // Group headers (month-year for day/week, year for month)
  const groupHeaders: Array<{ label: string; span: number }> = [];
  for (const col of columns) {
    const prev = groupHeaders[groupHeaders.length - 1];
    if (prev && prev.label === col.groupLabel) prev.span += 1;
    else groupHeaders.push({ label: col.groupLabel, span: 1 });
  }

  const colWidthPx = scale === "day" ? 44 : scale === "week" ? 86 : 124;
  const gridMinWidth = columns.length * colWidthPx;

  return (
    <div className="timetable-view">
      <div className="timetable-toolbar">
        <div className="timetable-nav">
          <div className="timetable-step-group" role="group" aria-label="Navigasi periode">
            <Button variant="outline" size="icon" className="timetable-nav-btn" aria-label="Periode sebelumnya" onClick={() => shiftWindow(-1)}>
              <ChevronLeft size={16} aria-hidden="true" />
            </Button>
            <Button variant="outline" size="sm" className="timetable-today-btn" onClick={() => setAnchorKey(todayKey)}>
              Hari ini
            </Button>
            <Button variant="outline" size="icon" className="timetable-nav-btn" aria-label="Periode berikutnya" onClick={() => shiftWindow(1)}>
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
          <span className="timetable-period-label">{windowLabel}</span>
        </div>

        <div className="timetable-controls-right">
          {projectsWithFeatures.length > 0 && (
            <Button variant="outline" size="sm" onClick={toggleAll}>
              {allCollapsed ? "Tampilkan semua fitur" : "Lipat semua fitur"}
            </Button>
          )}
          <ToggleGroup
            type="single"
            value={scale}
            onValueChange={(next) => {
              if (next === "day" || next === "week" || next === "month") setScale(next);
            }}
            aria-label="Skala waktu time table"
          >
            <ToggleGroupItem value="day">Hari</ToggleGroupItem>
            <ToggleGroupItem value="week">Minggu</ToggleGroupItem>
            <ToggleGroupItem value="month">Bulan</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div className="timetable-scroll" role="region" aria-label="Grid jadwal time table">
        <div className="timetable-board" style={{ ["--tt-grid-min" as string]: `${gridMinWidth}px` }}>
          <div className="timetable-header-row">
            <div className="timetable-sticky timetable-corner">
              <span>Proyek & fitur</span>
            </div>
            <div className="timetable-axis-wrap">
              <div className="timetable-group-row">
                {groupHeaders.map((group, index) => (
                  <div
                    key={`${group.label}-${index}`}
                    className="timetable-group-cell"
                    style={{ flex: group.span }}
                  >
                    {group.label}
                  </div>
                ))}
              </div>
              <div className="timetable-tick-row">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className={`timetable-tick-cell${col.isWeekend ? " is-weekend" : ""}${col.isToday ? " is-today" : ""}`}
                  >
                    {col.subLabel && <span className="timetable-tick-sub">{col.subLabel}</span>}
                    <span className="timetable-tick-main">{col.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="timetable-body">
            {work.map((item) => {
              const features = item.features ?? [];
              const hasFeatures = features.length > 0;
              const isExpanded = hasFeatures && !collapsed.has(item.id);
              const progress = workFeatureProgressOf(item);
              const workRange = deriveWorkRange(item, todayKey);
              const workPlacement = workRange.start && workRange.end
                ? computeBarPlacement(workRange.start, workRange.end, windowStart, windowEnd, columns)
                : null;
              const StatusIcon = statusIcons[item.status];
              const totalAttachments = features.reduce((sum, f) => sum + (f.attachments?.length ?? 0), 0);

              return (
                <Fragment key={item.id}>
                  <div className="timetable-row is-project">
                    <div className="timetable-sticky timetable-row-label">
                      {hasFeatures ? (
                        <Button
                          variant="unstyled"
                          size="none"
                          className="timetable-expand-btn"
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? "Lipat" : "Tampilkan"} fitur ${item.title}`}
                          onClick={() => toggleExpand(item.id)}
                        >
                          <ChevronDown size={14} className={`feature-meter-chevron${isExpanded ? " is-open" : ""}`} aria-hidden="true" />
                        </Button>
                      ) : (
                        <span className="timetable-expand-spacer" aria-hidden="true" />
                      )}
                      <Button
                        variant="unstyled"
                        size="none"
                        className="timetable-item-btn"
                        onClick={(event) => onOpen(item, event.currentTarget)}
                      >
                        <span className="timetable-item-title" title={item.title}>{item.title}</span>
                        <span className="timetable-item-meta">
                          <span className={`timetable-status-dot tone-${item.status}`} aria-hidden="true">
                            <StatusIcon size={11} />
                          </span>
                          <span>{statusLabels[item.status]}</span>
                          {item.client && (
                            <span className="timetable-client-tag" title={`Client: ${item.client.name}`}>
                              <Building2 size={10} aria-hidden="true" />
                              {item.client.name}
                            </span>
                          )}
                          {totalAttachments > 0 && (
                            <span className="timetable-att-count" title={`${totalAttachments} berkas rujukan`}>
                              <Paperclip size={10} aria-hidden="true" />{totalAttachments}
                            </span>
                          )}
                          {progress && progress.revisionTotal > 0 && (
                            <span className="timetable-rev-count" title={`${progress.revisionTotal} revisi`}>
                              <RotateCcw size={10} aria-hidden="true" />{progress.revisionTotal}
                            </span>
                          )}
                        </span>
                      </Button>
                    </div>

                    <div className="timetable-track">
                      <div className="timetable-grid-lines" aria-hidden="true">
                        {columns.map((col) => (
                          <div
                            key={col.key}
                            className={`timetable-grid-cell${col.isWeekend ? " is-weekend" : ""}${col.isToday ? " is-today" : ""}`}
                          />
                        ))}
                      </div>
                      {todayPlacement !== null && (
                        <div className="timetable-today-line" style={{ left: `${todayPlacement}%` }} aria-hidden="true" />
                      )}
                      {workPlacement ? (
                        <Button
                          variant="unstyled"
                          size="none"
                          className={`timetable-bar is-project tone-${item.status}${workRange.overdue ? " is-overdue" : ""}${workPlacement.clippedStart ? " is-clip-start" : ""}${workPlacement.clippedEnd ? " is-clip-end" : ""}${workPlacement.isNarrow ? " is-narrow" : ""}`}
                          style={{ left: `${workPlacement.leftPct}%`, width: `${workPlacement.widthPct}%` }}
                          title={`${item.title} · ${statusLabels[item.status]} · ${formatCompactRange(workRange)}${progress ? ` · ${progress.percent}%` : ""}`}
                          aria-label={`${item.title}, ${statusLabels[item.status]}, ${formatCompactRange(workRange)}`}
                          onClick={(event) => onOpen(item, event.currentTarget)}
                        >
                          {progress && (
                            <span
                              className="timetable-bar-progress"
                              style={{ width: `${progress.percent}%` }}
                              aria-hidden="true"
                            />
                          )}
                          <span className="timetable-bar-content">
                            {workRange.overdue ? <AlertCircle size={12} aria-hidden="true" /> : <StatusIcon size={12} aria-hidden="true" />}
                            {!workPlacement.isNarrow && (
                              <span className="timetable-bar-label">
                                {progress ? `${progress.done}/${progress.activeTotal} · ${progress.percent}%` : item.title}
                              </span>
                            )}
                          </span>
                        </Button>
                      ) : (
                        <span className="timetable-out-of-window">
                          <CalendarDays size={11} aria-hidden="true" />
                          <span>{formatCompactRange(workRange)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {isExpanded && features.map((feature) => {
                    const fRange = deriveFeatureRange(feature, todayKey);
                    const fPlacement = fRange.start && fRange.end
                      ? computeBarPlacement(fRange.start, fRange.end, windowStart, windowEnd, columns)
                      : null;
                    const FIcon = statusIcons[feature.status];
                    const isRevision = feature.kind === "revision";
                    const attCount = feature.attachments?.length ?? 0;

                    return (
                      <div key={feature.id} className="timetable-row is-feature">
                        <div className="timetable-sticky timetable-row-label is-feature">
                          <Button
                            variant="unstyled"
                            size="none"
                            className="timetable-item-btn is-feature"
                            onClick={(event) => onOpen(item, event.currentTarget)}
                          >
                            <span className="timetable-item-title-row">
                              <span className="timetable-item-title" title={feature.title}>{feature.title}</span>
                              {isRevision && (
                                <Badge className="revision-badge is-micro" title="Revisi">
                                  <RotateCcw size={9} aria-hidden="true" />
                                  <span>Rev</span>
                                </Badge>
                              )}
                            </span>
                            <span className="timetable-item-meta">
                              <span className={`timetable-status-dot tone-${feature.status}`} aria-hidden="true">
                                <FIcon size={10} />
                              </span>
                              <span>{formatCompactRange(fRange)}</span>
                            </span>
                          </Button>
                          {attCount > 0 && onOpenAttachments && (
                            <Button
                              variant="unstyled"
                              size="none"
                              className="timetable-att-chip"
                              aria-label={`${attCount} berkas rujukan untuk ${feature.title}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                onOpenAttachments(item, feature);
                              }}
                            >
                              <Paperclip size={11} aria-hidden="true" />
                              <span>{attCount}</span>
                            </Button>
                          )}
                        </div>

                        <div className="timetable-track">
                          <div className="timetable-grid-lines" aria-hidden="true">
                            {columns.map((col) => (
                              <div
                                key={col.key}
                                className={`timetable-grid-cell${col.isWeekend ? " is-weekend" : ""}${col.isToday ? " is-today" : ""}`}
                              />
                            ))}
                          </div>
                          {todayPlacement !== null && (
                            <div className="timetable-today-line" style={{ left: `${todayPlacement}%` }} aria-hidden="true" />
                          )}
                          {fPlacement ? (
                            <Button
                              variant="unstyled"
                              size="none"
                              className={`timetable-bar is-feature tone-${feature.status}${fRange.overdue ? " is-overdue" : ""}${fPlacement.clippedStart ? " is-clip-start" : ""}${fPlacement.clippedEnd ? " is-clip-end" : ""}${fPlacement.isNarrow ? " is-narrow" : ""}`}
                              style={{ left: `${fPlacement.leftPct}%`, width: `${fPlacement.widthPct}%` }}
                              title={`${feature.title} · ${statusLabels[feature.status]} · ${formatCompactRange(fRange)}`}
                              aria-label={`Fitur ${feature.title}, ${statusLabels[feature.status]}, ${formatCompactRange(fRange)}`}
                              onClick={(event) => onOpen(item, event.currentTarget)}
                            >
                              <span className="timetable-bar-content">
                                {fRange.overdue ? <AlertCircle size={11} aria-hidden="true" /> : <FIcon size={11} aria-hidden="true" />}
                                {!fPlacement.isNarrow && <span className="timetable-bar-label">{feature.title}</span>}
                              </span>
                            </Button>
                          ) : (
                            <span className={`timetable-out-of-window${fRange.unscheduled ? " is-unscheduled" : ""}`}>
                              <CalendarDays size={11} aria-hidden="true" />
                              <span>{formatCompactRange(fRange)}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>

      <div className="timetable-legend" aria-label="Keterangan status">
        {(Object.keys(statusLabels) as Status[]).map((status) => {
          const Icon = statusIcons[status];
          return (
            <Badge key={status} className={`timetable-legend-pill tone-${status}`}>
              <Icon size={11} aria-hidden="true" />
              <span>{statusLabels[status]}</span>
            </Badge>
          );
        })}
        <span className="timetable-legend-today">
          <i aria-hidden="true" />
          Hari ini
        </span>
      </div>
    </div>
  );
}
