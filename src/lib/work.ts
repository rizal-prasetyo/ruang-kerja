export const statuses = ["todo", "doing", "pending", "done", "canceled"] as const;
export type Status = (typeof statuses)[number];

export const statusLabels: Record<Status, string> = {
  todo: "Belum dikerjakan",
  doing: "Dikerjakan",
  pending: "Pending",
  done: "Selesai",
  canceled: "Batal",
};

export type ActivityKind = "created" | "status" | "assignees";

export type User = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type UserInput = {
  name: string;
};

export type UserSummary = User & {
  workCount: number;
  historyCount: number;
  canDelete: boolean;
};

export type WorkInput = {
  title: string;
  notes: string;
  status: Status;
  dueDate: string | null;
  assigneeIds?: string[];
};

export type WorkPatch = {
  status?: Status;
  assigneeIds?: string[];
};

export type Work = WorkInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
  assignees?: User[];
  activity?: WorkActivity[];
};

export type WorkActivity = {
  id: number;
  kind?: ActivityKind;
  previousStatus: Status | null;
  status: Status | null;
  previousAssignees?: User[];
  assignees?: User[];
  at: string;
};

export function isStatus(value: unknown): value is Status {
  return statuses.some((status) => status === value);
}

export const workLimits = { title: 140, notes: 2000, userName: 80 };

export function normalizeAssigneeIds(ids: string[]): string[] {
  return Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
}

export function sameIdSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((value, index) => value === sortedB[index]);
}

const graphemeSegmenter = typeof Intl !== "undefined" && "Segmenter" in Intl
  ? new Intl.Segmenter("id", { granularity: "grapheme" })
  : null;
const nameSuffixes = new Set(["jr", "sr", "ii", "iii", "iv"]);
const hasLetterOrDigit = /[\p{L}\p{N}]/u;

function firstGrapheme(text: string): string {
  if (graphemeSegmenter) {
    for (const seg of graphemeSegmenter.segment(text)) return seg.segment;
  }
  return Array.from(text)[0] ?? "";
}

function firstTwoGraphemes(text: string): string {
  if (graphemeSegmenter) {
    let out = "";
    let count = 0;
    for (const seg of graphemeSegmenter.segment(text)) {
      out += seg.segment;
      count += 1;
      if (count >= 2) break;
    }
    return out;
  }
  return Array.from(text).slice(0, 2).join("");
}

export function userInitials(name: string): string {
  const rawParts = name.trim().split(/\s+/).filter(Boolean);
  if (!rawParts.length) return "?";
  const meaningful = rawParts.filter((part) => hasLetterOrDigit.test(part));
  const base = meaningful.length ? meaningful : rawParts;
  const cleaned = base.length > 1
    ? base.filter((part, idx) => idx === 0 || !nameSuffixes.has(part.replace(/\.+$/, "").toLowerCase()))
    : base;
  const parts = cleaned.length ? cleaned : base;
  if (parts.length === 1) return firstTwoGraphemes(parts[0]).toLocaleUpperCase("id");
  return `${firstGrapheme(parts[0])}${firstGrapheme(parts[parts.length - 1])}`.toLocaleUpperCase("id");
}

export function userTone(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash % 5;
}

export function activityKindOf(activity: WorkActivity): ActivityKind {
  if (activity.kind) return activity.kind;
  return activity.previousStatus ? "status" : "created";
}

export function localDateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
