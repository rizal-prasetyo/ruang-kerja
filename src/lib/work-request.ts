import { isFeatureKind, isStatus, normalizeAssigneeIds, workLimits, type ClientInput, type UserInput, type WorkFeatureInput, type WorkFeaturePatch, type WorkInput, type WorkPatch } from "@/lib/work";

export class RequestError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function endpoint(action: () => Response | Promise<Response>) {
  try {
    return await action();
  } catch (error) {
    if (error instanceof RequestError) return json({ error: error.message }, error.status);
    console.error("Ruangkerja database request failed", error);
    return json({ error: "Penyimpanan sedang bermasalah. Coba lagi." }, 500);
  }
}

export function missingWork() {
  return json({ error: "Pekerjaan ini sudah tidak tersedia." }, 404);
}

export function missingFeature() {
  return json({ error: "Fitur ini sudah tidak tersedia." }, 404);
}

export function missingAttachment() {
  return json({ error: "Berkas lampiran ini sudah tidak tersedia." }, 404);
}

export function missingClient() {
  return json({ error: "Client ini sudah tidak tersedia." }, 404);
}

export function missingUser() {
  return json({ error: "User ini sudah tidak tersedia." }, 404);
}

export function requireSameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new RequestError("Permintaan harus berasal dari Ruangkerja.", 403);
  }
}

export async function readObject(request: Request): Promise<Record<string, unknown>> {
  requireSameOrigin(request);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new RequestError("Kirim data dalam format JSON.", 415);
  }

  const value: unknown = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RequestError("Format data tidak valid.");
  }
  return value as Record<string, unknown>;
}

function parseAssigneeIds(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.some((item) => typeof item !== "string" || !item.trim())) {
    throw new RequestError("Daftar penanggung jawab tidak valid.");
  }
  return normalizeAssigneeIds(raw as string[]);
}

function parseClientId(raw: unknown): string | null {
  if (raw === null) return null;
  if (typeof raw !== "string") throw new RequestError("Client tidak valid.");
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
}

function parseOptionalDate(raw: unknown, label: string): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") {
    throw new RequestError(`Masukkan ${label} yang valid.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new RequestError(`Masukkan ${label} yang valid.`);
  }
  const date = new Date(`${trimmed}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== trimmed) {
    throw new RequestError(`Masukkan ${label} yang valid.`);
  }
  return trimmed;
}

export function parseWork(value: Record<string, unknown>): WorkInput {
  const { status } = value;
  if (typeof value.title !== "string" || !value.title.trim() || value.title.trim().length > workLimits.title) {
    throw new RequestError(`Judul wajib diisi, maksimal ${workLimits.title} karakter.`);
  }
  const notes = value.notes ?? "";
  if (typeof notes !== "string" || notes.trim().length > workLimits.notes) {
    throw new RequestError(`Catatan maksimal ${workLimits.notes} karakter.`);
  }
  if (!isStatus(status)) throw new RequestError("Pilih status pekerjaan yang tersedia.");

  const dueDate = parseOptionalDate(value.dueDate ?? null, "tenggat");

  const result: WorkInput = { title: value.title.trim(), notes: notes.trim(), status, dueDate };
  if ("clientId" in value && value.clientId !== undefined) {
    result.clientId = parseClientId(value.clientId);
  }
  if ("assigneeIds" in value && value.assigneeIds !== undefined) {
    result.assigneeIds = parseAssigneeIds(value.assigneeIds);
  }
  if ("features" in value && value.features !== undefined) {
    if (!Array.isArray(value.features)) {
      throw new RequestError("Daftar fitur tidak valid.");
    }
    result.features = value.features.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new RequestError("Format fitur tidak valid.");
      }
      return parseFeature(item as Record<string, unknown>);
    });
  }
  return result;
}

function parseParentFeatureId(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") {
    throw new RequestError("Referensi fitur asal tidak valid.");
  }
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
}

export function parseFeature(value: Record<string, unknown>): WorkFeatureInput {
  if (typeof value.title !== "string" || !value.title.trim() || value.title.trim().length > workLimits.featureTitle) {
    throw new RequestError(`Judul fitur wajib diisi, maksimal ${workLimits.featureTitle} karakter.`);
  }
  const notes = value.notes ?? "";
  if (typeof notes !== "string" || notes.trim().length > workLimits.featureNotes) {
    throw new RequestError(`Catatan fitur maksimal ${workLimits.featureNotes} karakter.`);
  }
  const status = value.status ?? "todo";
  if (!isStatus(status)) {
    throw new RequestError("Pilih status fitur yang tersedia.");
  }
  const kind = value.kind ?? "feature";
  if (!isFeatureKind(kind)) {
    throw new RequestError("Pilih jenis item yang tersedia (Fitur atau Revisi).");
  }
  const parentFeatureId = kind === "revision" && "parentFeatureId" in value
    ? parseParentFeatureId(value.parentFeatureId)
    : null;
  const startDate = "startDate" in value ? parseOptionalDate(value.startDate, "tanggal mulai fitur") : null;
  const dueDate = "dueDate" in value ? parseOptionalDate(value.dueDate, "tenggat fitur") : null;
  if (startDate && dueDate && startDate > dueDate) {
    throw new RequestError("Tanggal mulai fitur tidak boleh lebih besar dari tenggat fitur.");
  }
  return { title: value.title.trim(), notes: notes.trim(), status, kind, parentFeatureId, startDate, dueDate };
}

export function parseFeaturePatch(value: Record<string, unknown>): WorkFeaturePatch {
  const patch: WorkFeaturePatch = {};
  if ("title" in value && value.title !== undefined) {
    if (typeof value.title !== "string" || !value.title.trim() || value.title.trim().length > workLimits.featureTitle) {
      throw new RequestError(`Judul fitur wajib diisi, maksimal ${workLimits.featureTitle} karakter.`);
    }
    patch.title = value.title.trim();
  }
  if ("notes" in value && value.notes !== undefined) {
    if (typeof value.notes !== "string" || value.notes.trim().length > workLimits.featureNotes) {
      throw new RequestError(`Catatan fitur maksimal ${workLimits.featureNotes} karakter.`);
    }
    patch.notes = value.notes.trim();
  }
  if ("status" in value && value.status !== undefined) {
    if (!isStatus(value.status)) {
      throw new RequestError("Pilih status fitur yang tersedia.");
    }
    patch.status = value.status;
  }
  if ("kind" in value && value.kind !== undefined) {
    if (!isFeatureKind(value.kind)) {
      throw new RequestError("Pilih jenis item yang tersedia (Fitur atau Revisi).");
    }
    patch.kind = value.kind;
  }
  if ("parentFeatureId" in value && value.parentFeatureId !== undefined) {
    patch.parentFeatureId = parseParentFeatureId(value.parentFeatureId);
  }
  if ("startDate" in value && value.startDate !== undefined) {
    patch.startDate = parseOptionalDate(value.startDate, "tanggal mulai fitur");
  }
  if ("dueDate" in value && value.dueDate !== undefined) {
    patch.dueDate = parseOptionalDate(value.dueDate, "tenggat fitur");
  }
  if (patch.startDate && patch.dueDate && patch.startDate > patch.dueDate) {
    throw new RequestError("Tanggal mulai fitur tidak boleh lebih besar dari tenggat fitur.");
  }
  if (
    patch.title === undefined &&
    patch.notes === undefined &&
    patch.status === undefined &&
    patch.kind === undefined &&
    patch.parentFeatureId === undefined &&
    patch.startDate === undefined &&
    patch.dueDate === undefined
  ) {
    throw new RequestError("Tidak ada perubahan fitur yang dikirim.");
  }
  return patch;
}

export function parseWorkPatch(value: Record<string, unknown>): WorkPatch {
  const patch: WorkPatch = {};
  if ("status" in value && value.status !== undefined) {
    if (!isStatus(value.status)) throw new RequestError("Pilih status pekerjaan yang tersedia.");
    patch.status = value.status;
  }
  if ("clientId" in value && value.clientId !== undefined) {
    patch.clientId = parseClientId(value.clientId);
  }
  if ("assigneeIds" in value && value.assigneeIds !== undefined) {
    patch.assigneeIds = parseAssigneeIds(value.assigneeIds);
  }
  if (patch.status === undefined && patch.clientId === undefined && patch.assigneeIds === undefined) {
    throw new RequestError("Tidak ada perubahan status, client, atau penanggung jawab yang dikirim.");
  }
  return patch;
}

export function parseClient(value: Record<string, unknown>): ClientInput {
  if (typeof value.name !== "string") {
    throw new RequestError(`Nama client wajib diisi, maksimal ${workLimits.clientName} karakter.`);
  }
  const name = value.name.trim();
  if (!name || name.length > workLimits.clientName) {
    throw new RequestError(`Nama client wajib diisi, maksimal ${workLimits.clientName} karakter.`);
  }
  return { name };
}

export function parseUser(value: Record<string, unknown>): UserInput {
  if (typeof value.name !== "string") {
    throw new RequestError(`Nama user wajib diisi, maksimal ${workLimits.userName} karakter.`);
  }
  const name = value.name.trim();
  if (!name || name.length > workLimits.userName) {
    throw new RequestError(`Nama user wajib diisi, maksimal ${workLimits.userName} karakter.`);
  }
  return { name };
}
