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

export type Client = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type ClientInput = {
  name: string;
};

export type ClientSummary = Client & {
  workCount: number;
  canDelete: boolean;
};

export const featureKinds = ["feature", "revision"] as const;
export type FeatureKind = (typeof featureKinds)[number];

export const featureKindLabels: Record<FeatureKind, string> = {
  feature: "Fitur",
  revision: "Revisi",
};

export function isFeatureKind(value: unknown): value is FeatureKind {
  return featureKinds.some((kind) => kind === value);
}

export type WorkFeatureInput = {
  title: string;
  notes?: string;
  status?: Status;
  kind?: FeatureKind;
  parentFeatureId?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
};

export type WorkFeaturePatch = {
  title?: string;
  notes?: string;
  status?: Status;
  kind?: FeatureKind;
  parentFeatureId?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
};

export type WorkFeatureAttachment = {
  id: string;
  featureId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

export type WorkFeature = {
  id: string;
  title: string;
  notes: string;
  status: Status;
  kind: FeatureKind;
  parentFeatureId: string | null;
  startDate: string | null;
  dueDate: string | null;
  attachments: WorkFeatureAttachment[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type FeatureProgress = {
  total: number;
  activeTotal: number;
  done: number;
  doing: number;
  pending: number;
  todo: number;
  canceled: number;
  featureTotal: number;
  revisionTotal: number;
  revisionOpen: number;
  percent: number;
  status: Status;
};

export type WorkInput = {
  title: string;
  notes: string;
  status: Status;
  dueDate: string | null;
  clientId?: string | null;
  assigneeIds?: string[];
  features?: WorkFeatureInput[];
};

export type WorkPatch = {
  status?: Status;
  clientId?: string | null;
  assigneeIds?: string[];
};

export type Work = Omit<WorkInput, "features"> & {
  id: string;
  createdAt: string;
  updatedAt: string;
  client?: Client | null;
  assignees?: User[];
  features?: WorkFeature[];
  featureProgress?: FeatureProgress | null;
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

export const workLimits = {
  title: 140,
  notes: 2000,
  userName: 80,
  clientName: 80,
  featureTitle: 140,
  featureNotes: 1000,
  attachmentName: 255,
  attachmentBytes: 20 * 1024 * 1024,
};

export function deriveWorkProgress(features: ReadonlyArray<{ status: Status; kind?: FeatureKind }>): FeatureProgress | null {
  if (!features.length) return null;
  const counts = { todo: 0, doing: 0, pending: 0, done: 0, canceled: 0 };
  let featureTotal = 0;
  let revisionTotal = 0;
  let revisionOpen = 0;
  for (const feature of features) {
    counts[feature.status] += 1;
    if (feature.kind === "revision") {
      revisionTotal += 1;
      if (feature.status !== "done" && feature.status !== "canceled") revisionOpen += 1;
    } else {
      featureTotal += 1;
    }
  }

  const total = features.length;
  const activeTotal = total - counts.canceled;
  const percent = activeTotal > 0 ? Math.round((counts.done / activeTotal) * 100) : 0;

  let status: Status;
  if (activeTotal === 0) status = "canceled";
  else if (counts.done === activeTotal) status = "done";
  else if (counts.doing > 0 || counts.done > 0) status = "doing";
  else if (counts.pending > 0) status = "pending";
  else status = "todo";

  return { total, activeTotal, ...counts, featureTotal, revisionTotal, revisionOpen, percent, status };
}

export function workFeatureProgressOf(work: Pick<Work, "features" | "featureProgress">): FeatureProgress | null {
  if (work.features && work.features.length > 0) return deriveWorkProgress(work.features);
  return work.featureProgress ?? null;
}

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
