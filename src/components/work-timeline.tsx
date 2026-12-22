"use client";

import { ArrowRight, Plus, RotateCw } from "lucide-react";
import { localDateKey, statusLabels, type Work, type WorkActivity } from "@/lib/work";

type Entry = {
  work: Work;
  at: string;
  activity?: WorkActivity;
};

const dayLabel = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
});
const timeLabel = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function WorkTimeline({ work, onOpen }: {
  work: Work[];
  onOpen: (work: Work, trigger: HTMLElement) => void;
}) {
  const entries: Entry[] = work.flatMap((item) => {
    const activity = item.activity ?? [];
    const events: Entry[] = activity.map((event) => ({ work: item, at: event.at, activity: event }));
    if (!activity.some((event) => event.previousStatus === null)) {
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

  return (
    <div className="timeline">
      {Array.from(byDay, ([day, group]) => (
        <section key={day} className="timeline-day" aria-labelledby={`timeline-${day}`}>
          <h3 id={`timeline-${day}`}>{dayLabel.format(new Date(group[0].at))}</h3>
          <ol className="timeline-events">
            {group.map(({ work, at, activity }) => {
              const previousStatus = activity?.previousStatus;
              const status = activity?.status;
              return (
                <li className="timeline-event" key={activity ? `event-${activity.id}` : `created-${work.id}`}>
                  <span className={`timeline-marker${status ? ` tone-${status}` : ""}`} aria-hidden="true">
                    {previousStatus ? <RotateCw size={15} /> : <Plus size={17} />}
                  </span>
                  <div className="timeline-copy">
                    <button type="button" className="work-link" onClick={(event) => onOpen(work, event.currentTarget)}>{work.title}</button>
                    <div className="timeline-description">
                      <span>{previousStatus ? "Status diubah" : "Pekerjaan ditambahkan"}</span>
                      {status && (
                        <span className="timeline-transition">
                          {previousStatus && <>
                            <span className={`timeline-status tone-${previousStatus}`}>{statusLabels[previousStatus]}</span>
                            <span className="sr-only"> ke </span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </>}
                          <span className={`timeline-status tone-${status}`}>{statusLabels[status]}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <time className="timeline-time" dateTime={at}>{timeLabel.format(new Date(at))}</time>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
