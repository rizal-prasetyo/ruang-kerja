"use client";

import { useState } from "react";
import {
  CalendarDays, Check, ChevronDown, Circle, CircleCheck, CirclePause, CirclePlay, CircleX, Lock, Paperclip, RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItemIndicator, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatShortDate } from "@/lib/date-filter";
import { statusLabels, statuses, type FeatureProgress, type Status, type WorkFeature } from "@/lib/work";

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };

export function FeatureProgressMeter({
  progress,
  compact = false,
  expanded,
  onToggle,
  controlsId,
}: {
  progress: FeatureProgress;
  compact?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
  controlsId?: string;
}) {
  const summary = progress.activeTotal === 0
    ? `Semua batal (${progress.total})`
    : `${progress.done}/${progress.activeTotal} item · ${progress.percent}%`;
  const revNote = progress.revisionOpen > 0
    ? `${progress.revisionOpen} revisi`
    : progress.revisionTotal > 0
      ? `${progress.revisionTotal} revisi`
      : null;

  const inner = (
    <>
      <div className="feature-meter-row">
        <span className="feature-meter-label">
          <Lock size={11} aria-hidden="true" />
          <span>{summary}</span>
        </span>
        <span className="feature-meter-meta">
          {revNote && (
            <span className="feature-meter-revision">{revNote}</span>
          )}
          {progress.canceled > 0 && progress.activeTotal > 0 && (
            <span className="feature-meter-canceled">{progress.canceled} batal</span>
          )}
          {onToggle && (
            <span className="feature-meter-chevron-wrap">
              <span className="feature-meter-action">{expanded ? "Tutup" : "Detail"}</span>
              <ChevronDown
                size={13}
                className={`feature-meter-chevron${expanded ? " is-open" : ""}`}
                aria-hidden="true"
              />
            </span>
          )}
        </span>
      </div>
      <Progress
        value={progress.percent}
        className="feature-meter-bar"
        aria-label={`Progres fitur ${progress.percent}%`}
      />
    </>
  );

  if (!onToggle) {
    return <div className={`feature-meter${compact ? " is-compact" : ""}`}>{inner}</div>;
  }

  return (
    <Button
      variant="unstyled"
      size="none"
      className={`feature-meter feature-meter-toggle${compact ? " is-compact" : ""}${expanded ? " is-expanded" : ""}`}
      aria-expanded={Boolean(expanded)}
      aria-controls={controlsId}
      aria-label={`${expanded ? "Sembunyikan" : "Lihat"} detail ${progress.total} fitur (${summary})`}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {inner}
    </Button>
  );
}

export function FeatureDetailsList({
  id,
  features,
  progress,
  busy = false,
  compact = false,
  onFeatureStatus,
  onOpenAttachments,
}: {
  id: string;
  features: WorkFeature[];
  progress: FeatureProgress;
  busy?: boolean;
  compact?: boolean;
  onFeatureStatus?: (featureId: string, status: Status) => void;
  onOpenAttachments?: (feature: WorkFeature) => void;
}) {
  const [kindFilter, setKindFilter] = useState<"all" | "feature" | "revision">("all");
  const counts: Record<Status, number> = {
    todo: progress.todo,
    doing: progress.doing,
    pending: progress.pending,
    done: progress.done,
    canceled: progress.canceled,
  };
  const presentStatuses = statuses.filter((status) => counts[status] > 0);
  const hasRevisions = progress.revisionTotal > 0;
  const featureNameById = new Map(features.map((f) => [f.id, f.title]));
  const visibleFeatures = hasRevisions && kindFilter !== "all"
    ? features.filter((f) => (f.kind ?? "feature") === kindFilter)
    : features;

  return (
    <div
      id={id}
      className={`feature-details-panel${compact ? " is-compact" : ""}`}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="feature-breakdown-bar">
        <div className="feature-breakdown-pills" aria-label="Ringkasan status fitur">
          {presentStatuses.map((status) => {
            const Icon = statusIcons[status];
            return (
              <Badge key={status} className={`feature-breakdown-pill tone-${status}`}>
                <Icon size={11} aria-hidden="true" />
                <span>{counts[status]} {statusLabels[status]}</span>
              </Badge>
            );
          })}
        </div>
        {hasRevisions && (
          <ToggleGroup
            type="single"
            value={kindFilter}
            onValueChange={(next) => {
              if (next === "all" || next === "feature" || next === "revision") setKindFilter(next);
            }}
            aria-label="Filter fitur dan revisi"
            className="feature-kind-filter"
          >
            <ToggleGroupItem value="all">Semua</ToggleGroupItem>
            <ToggleGroupItem value="feature">Fitur ({progress.featureTotal})</ToggleGroupItem>
            <ToggleGroupItem value="revision">Revisi ({progress.revisionTotal})</ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>

      <ul className="feature-detail-list">
        {visibleFeatures.map((feature) => {
          const Icon = statusIcons[feature.status];
          const isRevision = feature.kind === "revision";
          const parentTitle = isRevision && feature.parentFeatureId
            ? featureNameById.get(feature.parentFeatureId)
            : undefined;
          const attCount = feature.attachments?.length ?? 0;
          const dateLabel = feature.startDate && feature.dueDate
            ? (feature.startDate === feature.dueDate
                ? formatShortDate(feature.startDate)
                : `${formatShortDate(feature.startDate)} – ${formatShortDate(feature.dueDate)}`)
            : feature.startDate
              ? `Mulai ${formatShortDate(feature.startDate)}`
              : feature.dueDate
                ? `Tenggat ${formatShortDate(feature.dueDate)}`
                : null;
          return (
            <li key={feature.id} className="feature-detail-item">
              <div className="feature-detail-copy">
                <div className="feature-detail-title-row">
                  <span className="feature-detail-title">{feature.title}</span>
                  {isRevision && (
                    <Badge className="revision-badge">
                      <RotateCcw size={10} aria-hidden="true" />
                      <span>Revisi</span>
                    </Badge>
                  )}
                </div>
                {parentTitle && (
                  <span className="feature-parent-ref">Revisi untuk: {parentTitle}</span>
                )}
                {feature.notes && <span className="feature-detail-notes">{feature.notes}</span>}
                {(dateLabel || onOpenAttachments || attCount > 0) && (
                  <div className="feature-detail-meta">
                    {dateLabel && (
                      <span className="feature-detail-date">
                        <CalendarDays size={11} aria-hidden="true" />
                        <span>{dateLabel}</span>
                      </span>
                    )}
                    {onOpenAttachments ? (
                      <Button
                        variant="unstyled"
                        size="none"
                        className="feature-detail-att-btn"
                        aria-label={`${attCount > 0 ? `${attCount} berkas rujukan` : "Kelola berkas rujukan"} untuk ${feature.title}`}
                        onClick={() => onOpenAttachments(feature)}
                      >
                        <Paperclip size={11} aria-hidden="true" />
                        <span>{attCount > 0 ? `${attCount} berkas` : "Berkas"}</span>
                      </Button>
                    ) : attCount > 0 ? (
                      <span className="feature-detail-date">
                        <Paperclip size={11} aria-hidden="true" />
                        <span>{attCount} berkas</span>
                      </span>
                    ) : null}
                  </div>
                )}
              </div>

              {onFeatureStatus ? (
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="unstyled"
                      size="none"
                      disabled={busy}
                      className={`feature-detail-status is-interactive tone-${feature.status}`}
                      aria-label={`Ubah status fitur ${feature.title}: ${statusLabels[feature.status]}`}
                    >
                      <Icon size={12} aria-hidden="true" />
                      <span>{statusLabels[feature.status]}</span>
                      <ChevronDown size={11} aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel className="menu-label">Status fitur</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={feature.status}
                      onValueChange={(value) => {
                        if (statuses.some((item) => item === value) && value !== feature.status) {
                          onFeatureStatus(feature.id, value as Status);
                        }
                      }}
                    >
                      {statuses.map((status) => {
                        const OptionIcon = statusIcons[status];
                        return (
                          <DropdownMenuRadioItem key={status} value={status} className={`tone-${status}`}>
                            <OptionIcon className="menu-status-icon" size={15} />
                            {statusLabels[status]}
                            <DropdownMenuItemIndicator className="menu-indicator">
                              <Check size={14} />
                            </DropdownMenuItemIndicator>
                          </DropdownMenuRadioItem>
                        );
                      })}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Badge className={`feature-detail-status tone-${feature.status}`}>
                  <Icon size={12} aria-hidden="true" />
                  <span>{statusLabels[feature.status]}</span>
                </Badge>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
