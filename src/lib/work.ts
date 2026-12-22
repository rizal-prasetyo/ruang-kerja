export const statuses = ["todo", "doing", "pending", "done", "canceled"] as const;
export type Status = (typeof statuses)[number];

export const statusLabels: Record<Status, string> = {
  todo: "Belum dikerjakan",
  doing: "Dikerjakan",
  pending: "Pending",
  done: "Selesai",
  canceled: "Batal",
};

export type WorkInput = {
  title: string;
  notes: string;
  status: Status;
  dueDate: string | null;
};

export type Work = WorkInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
  activity?: WorkActivity[];
};

export type WorkActivity = {
  id: number;
  previousStatus: Status | null;
  status: Status;
  at: string;
};

export function isStatus(value: unknown): value is Status {
  return statuses.some((status) => status === value);
}

export const workLimits = { title: 140, notes: 2000 };

export function localDateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

