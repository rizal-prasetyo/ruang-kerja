"use client";

import {
  Check, ChevronDown, Circle, CircleCheck, CirclePause, CirclePlay, CircleX, Lock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItemIndicator, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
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
    : `${progress.done}/${progress.activeTotal} fitur · ${progress.percent}%`;

  const inner = (
    <>
      <div className="feature-meter-row">
        <span className="feature-meter-label">
          <Lock size={11} aria-hidden="true" />
          <span>{summary}</span>
        </span>
        <span className="feature-meter-meta">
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
}: {
  id: string;
  features: WorkFeature[];
  progress: FeatureProgress;
  busy?: boolean;
  compact?: boolean;
  onFeatureStatus?: (featureId: string, status: Status) => void;
}) {
  const counts: Record<Status, number> = {
    todo: progress.todo,
    doing: progress.doing,
    pending: progress.pending,
    done: progress.done,
    canceled: progress.canceled,
  };
  const presentStatuses = statuses.filter((status) => counts[status] > 0);

  return (
    <div
      id={id}
      className={`feature-details-panel${compact ? " is-compact" : ""}`}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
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

      <ul className="feature-detail-list">
        {features.map((feature) => {
          const Icon = statusIcons[feature.status];
          return (
            <li key={feature.id} className="feature-detail-item">
              <div className="feature-detail-copy">
                <span className="feature-detail-title">{feature.title}</span>
                {feature.notes && <span className="feature-detail-notes">{feature.notes}</span>}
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
