import { isStatus, workLimits, type WorkInput } from "@/lib/work";

class RequestError extends Error {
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
    throw new RequestError("Format pekerjaan tidak valid.");
  }
  return value as Record<string, unknown>;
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

  return { title: value.title.trim(), notes: notes.trim(), status, dueDate };
}

export function parseStatus(value: Record<string, unknown>) {
  if (!isStatus(value.status)) throw new RequestError("Pilih status pekerjaan yang tersedia.");
  return value.status;
}

