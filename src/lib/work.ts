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

export function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase("id");
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase("id");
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
