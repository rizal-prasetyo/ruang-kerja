import { isStatus, normalizeAssigneeIds, workLimits, type ClientInput, type UserInput, type WorkFeatureInput, type WorkFeaturePatch, type WorkInput, type WorkPatch } from "@/lib/work";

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

  const dueDate = value.dueDate ?? null;
  if (dueDate !== null) {
    if (typeof dueDate !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      throw new RequestError("Masukkan tenggat yang valid.");
    }
    const date = new Date(`${dueDate}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dueDate) {
      throw new RequestError("Masukkan tenggat yang valid.");
    }
  }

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
  return { title: value.title.trim(), notes: notes.trim(), status };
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
  if (patch.title === undefined && patch.notes === undefined && patch.status === undefined) {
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
