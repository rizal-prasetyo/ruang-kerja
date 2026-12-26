"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Building2, CalendarDays, Plus, RotateCw, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FeatureDetailsList, FeatureProgressMeter } from "@/components/feature-progress";
import { UserChipList } from "@/components/user-chips";
import { dateKeyInRange, type ResolvedDateRange } from "@/lib/date-filter";
import { activityKindOf, localDateKey, statusLabels, workFeatureProgressOf, type Status, type Work, type WorkActivity, type WorkFeature } from "@/lib/work";

export type TimelineMode = "compact" | "card";
const TIMELINE_PAGE_SIZE = 30;

type Entry = {
  work: Work;
  at: string;
  activity?: WorkActivity;
};

const dayLabel = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
});
const timeLabel = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dueFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function collectTimelineEntries(work: Work[], dateRange?: ResolvedDateRange): Entry[] {
  const entries: Entry[] = work.flatMap((item) => {
    const activity = item.activity ?? [];
    const events: Entry[] = activity.map((event) => ({ work: item, at: event.at, activity: event }));
    if (!activity.some((event) => activityKindOf(event) === "created")) {
      events.push({ work: item, at: item.createdAt });
    }
    return events;
  });

  const filtered = dateRange && (dateRange.from || dateRange.to)
    ? entries.filter((entry) => dateKeyInRange(localDateKey(new Date(entry.at)), dateRange))
    : entries;

  filtered.sort((a, b) => b.at.localeCompare(a.at) ||
    (b.activity?.id ?? 0) - (a.activity?.id ?? 0) || b.work.id.localeCompare(a.work.id));
  return filtered;
}

function entryMeta(activity?: WorkActivity) {
  const kind = activity ? activityKindOf(activity) : "created";
  if (kind === "assignees") {
    return { kind, label: "Penanggung jawab diubah", Icon: Users };
  }
  if (kind === "status") {
    return { kind, label: "Status diubah", Icon: RotateCw };
  }
  return { kind, label: "Pekerjaan ditambahkan", Icon: Plus };
}

function EventPayload({ activity }: { activity?: WorkActivity }) {
  const kind = activity ? activityKindOf(activity) : "created";

  if (kind === "assignees") {
    const previous = activity?.previousAssignees ?? [];
    const next = activity?.assignees ?? [];
    return (
      <span className="timeline-transition">
        <UserChipList users={previous} limit={2} emptyLabel="Belum ada" />
        <span className="sr-only"> ke </span>
        <ArrowRight size={13} aria-hidden="true" />
        <UserChipList users={next} limit={2} emptyLabel="Belum ada" />
      </span>
    );
  }

  const previousStatus = activity?.previousStatus;
  const status = activity?.status;
  const initialAssignees = kind === "created" ? (activity?.assignees ?? []) : [];

  return (
    <>
      {status && (
        <span className="timeline-transition">
          {previousStatus && (
            <>
              <Badge className={`timeline-status tone-${previousStatus}`}>{statusLabels[previousStatus]}</Badge>
              <span className="sr-only"> ke </span>
              <ArrowRight size={13} aria-hidden="true" />
            </>
          )}
          <Badge className={`timeline-status tone-${status}`}>{statusLabels[status]}</Badge>
        </span>
      )}
      {initialAssignees.length > 0 && <UserChipList users={initialAssignees} limit={2} />}
    </>
  );
}

export function WorkTimeline({ work, mode, today, busy = false, dateRange, onFeatureStatus, onOpenAttachments, onOpen }: {
  work: Work[];
  mode: TimelineMode;
  today?: Date;
  busy?: boolean;
  dateRange?: ResolvedDateRange;
  onFeatureStatus?: (work: Work, featureId: string, status: Status) => void;
  onOpenAttachments?: (work: Work, feature: WorkFeature) => void;
  onOpen: (work: Work, trigger: HTMLElement) => void;
}) {
  const [limit, setLimit] = useState(TIMELINE_PAGE_SIZE);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const workSignature = `${work.length}:${work[0]?.id ?? ""}:${mode}:${dateRange?.from ?? ""}:${dateRange?.to ?? ""}`;

  useEffect(() => {
    setLimit(TIMELINE_PAGE_SIZE);
  }, [workSignature]);

  function toggleCardFeatures(key: string) {
    setExpandedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const entries = collectTimelineEntries(work, dateRange);
  const visibleEntries = entries.slice(0, limit);
  const remaining = entries.length - visibleEntries.length;

  const byDay = new Map<string, Entry[]>();
  for (const entry of visibleEntries) {
    const key = localDateKey(new Date(entry.at));
    const group = byDay.get(key);
    if (group) group.push(entry);
    else byDay.set(key, [entry]);
  }

  const todayKey = today ? localDateKey(today) : null;

  return (
    <div className={`timeline${mode === "card" ? " timeline-mode-card" : ""}`}>
      {Array.from(byDay, ([day, group]) => (
        <section key={day} className="timeline-day" aria-labelledby={`timeline-${day}`}>
          <div className="timeline-day-head">
            <h3 id={`timeline-${day}`}>{dayLabel.format(new Date(group[0].at))}</h3>
            <span className="timeline-day-count">{group.length} aktivitas</span>
          </div>

          {mode === "card" ? (
            <ol className="timeline-cards">
              {group.map(({ work, at, activity }) => {
                const { kind, label, Icon } = entryMeta(activity);
                const toneStatus = activity?.status;
                const assignees = work.assignees ?? [];
                const overdue = !!todayKey && work.status !== "done" && work.status !== "canceled" && !!work.dueDate && work.dueDate < todayKey;
                const key = activity ? `card-event-${activity.id}` : `card-created-${work.id}`;

                return (
                  <li key={key}>
                    <article className="timeline-card">
                      <div className="timeline-card-top">
                        <Badge className={`timeline-card-kind${toneStatus ? ` tone-${toneStatus}` : kind === "assignees" ? " kind-assignees" : ""}`}>
                          <Icon size={13} aria-hidden="true" />
                          <span>{label}</span>
                        </Badge>
                        <time className="timeline-time" dateTime={at}>{timeLabel.format(new Date(at))}</time>
                      </div>

                      <Button variant="unstyled" size="none" className="timeline-card-title" onClick={(event) => onOpen(work, event.currentTarget)}>
                        {work.title}
                      </Button>

                      <div className="timeline-card-event">
                        <EventPayload activity={activity} />
                      </div>

                      {work.client && (
                        <Badge className="client-badge" title={`Client: ${work.client.name}`}>
                          <Building2 size={11} aria-hidden="true" />
                          <span>{work.client.name}</span>
                        </Badge>
                      )}

                      {work.notes && <p className="timeline-card-notes">{work.notes}</p>}

                      {(() => {
                        const featureProgress = workFeatureProgressOf(work);
                        const features = work.features ?? [];
                        if (!featureProgress) return null;
                        const expanded = Boolean(expandedCards[key]);
                        const detailId = `timeline-features-${key}`;
                        return (
                          <div className="feature-meter-group">
                            <FeatureProgressMeter
                              progress={featureProgress}
                              compact
                              expanded={expanded}
                              controlsId={detailId}
                              onToggle={() => toggleCardFeatures(key)}
                            />
                            {expanded && features.length > 0 && (
                              <FeatureDetailsList
                                id={detailId}
                                features={features}
                                progress={featureProgress}
                                busy={busy}
                                compact
                                onFeatureStatus={onFeatureStatus
                                  ? (featureId, status) => onFeatureStatus(work, featureId, status)
                                  : undefined}
                                onOpenAttachments={onOpenAttachments
                                  ? (feature) => onOpenAttachments(work, feature)
                                  : undefined}
                              />
                            )}
                          </div>
                        );
                      })()}

                      <div className="timeline-card-footer">
                        <div className="timeline-card-users">
                          {assignees.length ? (
                            <UserChipList users={assignees} limit={2} />
                          ) : (
                            <span className="user-empty">Tanpa user</span>
                          )}
                        </div>
                        <span className={`timeline-card-due${overdue ? " overdue" : ""}`}>
                          {work.dueDate ? (
                            <>
                              <CalendarDays size={13} aria-hidden="true" />
                              <time dateTime={work.dueDate}>{dueFormat.format(new Date(`${work.dueDate}T00:00:00Z`))}</time>
                              {overdue && <span className="sr-only">, lewat tenggat</span>}
                            </>
                          ) : (
                            <span aria-label="Tanpa tenggat">Tanpa tenggat</span>
                          )}
                        </span>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ol>
          ) : (
            <ol className="timeline-events">
              {group.map(({ work, at, activity }) => {
                const { kind, label, Icon } = entryMeta(activity);
                const toneStatus = activity?.status;
                const key = activity ? `event-${activity.id}` : `created-${work.id}`;

                return (
                  <li className="timeline-event" key={key}>
                    <span className={`timeline-marker${toneStatus ? ` tone-${toneStatus}` : kind === "assignees" ? " kind-assignees" : ""}`} aria-hidden="true">
                      <Icon size={kind === "created" ? 16 : 14} />
                    </span>
                    <div className="timeline-copy">
                      <Button variant="unstyled" size="none" className="work-link" title={work.title} onClick={(event) => onOpen(work, event.currentTarget)}>
                        {work.title}
                      </Button>
                      <div className="timeline-description">
                        <span>{label}</span>
                        <EventPayload activity={activity} />
                      </div>
                    </div>
                    <time className="timeline-time" dateTime={at}>{timeLabel.format(new Date(at))}</time>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      ))}
      {remaining > 0 && (
        <div className="load-more-bar">
          <Button size="sm" variant="outline" onClick={() => setLimit((n) => n + TIMELINE_PAGE_SIZE)}>
            Tampilkan {Math.min(TIMELINE_PAGE_SIZE, remaining)} aktivitas berikutnya (tersisa {remaining})
          </Button>
        </div>
      )}
    </div>
  );
}
