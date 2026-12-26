import {
  isBlockedExtension,
  MAX_ATTACHMENT_BYTES,
  sanitizeOriginalName,
} from "@/lib/attachments";
import { addFeatureAttachment, featureExists } from "@/lib/db";
import { buildStoredFilename, removeUploadedFile, saveUploadedFile } from "@/lib/uploads";
import { endpoint, json, missingFeature, RequestError, requireSameOrigin } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string; featureId: string }> };

// Allow modest multipart boundary overhead above the 20 MB file limit.
const MAX_REQUEST_BYTES = MAX_ATTACHMENT_BYTES + 1024 * 1024;

export function POST(request: Request, { params }: Context) {
  return endpoint(async () => {
    requireSameOrigin(request);
    const { id, featureId } = await params;

    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.startsWith("multipart/form-data")) {
      throw new RequestError("Unggah berkas dengan format multipart/form-data.", 415);
    }

    const rawLength = request.headers.get("content-length");
    if (rawLength) {
      const length = Number(rawLength);
      if (Number.isFinite(length) && length > MAX_REQUEST_BYTES) {
        throw new RequestError("Ukuran berkas melebihi batas maksimal 20 MB.", 413);
      }
    }

    if (!featureExists(id, featureId)) return missingFeature();

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      throw new RequestError("Data unggahan tidak dapat dibaca.");
    }

    const entry = formData.get("file");
    if (!(entry instanceof File)) {
      throw new RequestError("Pilih berkas yang ingin diunggah.");
    }

    if (entry.size <= 0) {
      throw new RequestError("Berkas kosong tidak dapat diunggah.");
    }
    if (entry.size > MAX_ATTACHMENT_BYTES) {
      throw new RequestError("Ukuran berkas melebihi batas maksimal 20 MB.", 413);
    }

    const originalName = sanitizeOriginalName(entry.name);
    if (isBlockedExtension(originalName)) {
      throw new RequestError("Jenis berkas executable berbahaya tidak diizinkan untuk diunggah.", 400);
    }

    const mimeType = (entry.type || "application/octet-stream").split(";")[0].trim().toLowerCase() || "application/octet-stream";
    const storedName = buildStoredFilename(originalName);
    const bytes = new Uint8Array(await entry.arrayBuffer());

    saveUploadedFile(storedName, bytes);
    try {
      const work = addFeatureAttachment(id, featureId, {
        originalName,
        storedName,
        mimeType,
        sizeBytes: bytes.byteLength,
      });
      if (!work) {
        removeUploadedFile(storedName);
        return missingFeature();
      }
      return json(work, 201);
    } catch (error) {
      removeUploadedFile(storedName);
      throw error;
    }
  });
}
