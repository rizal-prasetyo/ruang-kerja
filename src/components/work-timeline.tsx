"use client";

import { ArrowRight, CalendarDays, Plus, RotateCw, Users } from "lucide-react";
import { UserChipList } from "@/components/user-chips";
import { activityKindOf, localDateKey, statusLabels, type Work, type WorkActivity } from "@/lib/work";

export type TimelineMode = "compact" | "card";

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
              <span className={`timeline-status tone-${previousStatus}`}>{statusLabels[previousStatus]}</span>
              <span className="sr-only"> ke </span>
              <ArrowRight size={13} aria-hidden="true" />
            </>
          )}
          <span className={`timeline-status tone-${status}`}>{statusLabels[status]}</span>
        </span>
      )}
      {initialAssignees.length > 0 && <UserChipList users={initialAssignees} limit={2} />}
    </>
  );
}

export function WorkTimeline({ work, mode, today, onOpen }: {
  work: Work[];
  mode: TimelineMode;
  today?: Date;
  onOpen: (work: Work, trigger: HTMLElement) => void;
}) {
  const entries: Entry[] = work.flatMap((item) => {
    const activity = item.activity ?? [];
    const events: Entry[] = activity.map((event) => ({ work: item, at: event.at, activity: event }));
    if (!activity.some((event) => activityKindOf(event) === "created")) {
      events.push({ work: item, at: item.createdAt });
    }
    return events;
  });
  entries.sort((a, b) => b.at.localeCompare(a.at) ||
    (b.activity?.id ?? 0) - (a.activity?.id ?? 0) || b.work.id.localeCompare(a.work.id));

  const byDay = new Map<string, Entry[]>();
  for (const entry of entries) {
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
                        <span className={`timeline-card-kind${toneStatus ? ` tone-${toneStatus}` : kind === "assignees" ? " kind-assignees" : ""}`}>
                          <Icon size={13} aria-hidden="true" />
                          <span>{label}</span>
                        </span>
                        <time className="timeline-time" dateTime={at}>{timeLabel.format(new Date(at))}</time>
                      </div>

                      <button type="button" className="timeline-card-title" onClick={(event) => onOpen(work, event.currentTarget)}>
                        {work.title}
                      </button>

                      <div className="timeline-card-event">
                        <EventPayload activity={activity} />
                      </div>

                      {work.notes && <p className="timeline-card-notes">{work.notes}</p>}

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
                      <button type="button" className="work-link" onClick={(event) => onOpen(work, event.currentTarget)}>{work.title}</button>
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
    </div>
  );
}
