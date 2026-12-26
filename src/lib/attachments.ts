import { withBasePath } from "@/lib/base-path";
import { workLimits, type WorkFeatureAttachment } from "@/lib/work";

export const MAX_ATTACHMENT_BYTES = workLimits.attachmentBytes;

export const BLOCKED_ATTACHMENT_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".com",
  ".msi",
  ".ps1",
  ".sh",
  ".scr",
  ".vbs",
  ".hta",
  ".pif",
  ".reg",
  ".jar",
  ".dll",
  ".cpl",
  ".msp",
  ".wsf",
  ".wsh",
  ".lnk",
]);

const INLINE_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/bmp",
]);

export function fileExtension(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "";
  return base.slice(dot).toLowerCase();
}

export function isBlockedExtension(name: string): boolean {
  return BLOCKED_ATTACHMENT_EXTENSIONS.has(fileExtension(name));
}

export function isPreviewableImageMime(mimeType: string): boolean {
  return INLINE_IMAGE_MIMES.has(mimeType.split(";")[0].trim().toLowerCase());
}

export function isPdfMime(mimeType: string): boolean {
  return mimeType.split(";")[0].trim().toLowerCase() === "application/pdf";
}

export function isInlinePreviewable(mimeType: string): boolean {
  return isPreviewableImageMime(mimeType) || isPdfMime(mimeType);
}

export function sanitizeOriginalName(rawName: string): string {
  const stripped = rawName
    .split(/[\\/]/)
    .pop()
    ?.replace(/[\u0000-\u001f\u007f]+/g, "")
    .trim() ?? "";
  if (!stripped) return "berkas";
  if (stripped.length <= workLimits.attachmentName) return stripped;
  const ext = fileExtension(stripped);
  if (ext && ext.length < 24) {
    const keep = workLimits.attachmentName - ext.length;
    return `${stripped.slice(0, Math.max(1, keep))}${ext}`;
  }
  return stripped.slice(0, workLimits.attachmentName);
}

export function sanitizeSafeExtension(name: string): string {
  const ext = fileExtension(name);
  if (!ext || ext.length > 16 || !/^\.[a-z0-9]+$/.test(ext)) return "";
  if (BLOCKED_ATTACHMENT_EXTENSIONS.has(ext)) return "";
  return ext;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1).replace(".", ",") : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1).replace(".", ",") : Math.round(mb)} MB`;
}

export function attachmentUrl(
  workId: string,
  featureId: string,
  attachmentId: string,
  inline = false,
): string {
  const path = `/api/work/${encodeURIComponent(workId)}/features/${encodeURIComponent(featureId)}/attachments/${encodeURIComponent(attachmentId)}`;
  return withBasePath(inline ? `${path}?inline=1` : path);
}

export function attachmentTypeLabel(attachment: Pick<WorkFeatureAttachment, "originalName" | "mimeType">): string {
  const ext = fileExtension(attachment.originalName).replace(".", "").toUpperCase();
  if (ext && ext.length <= 6) return ext;
  const mime = attachment.mimeType.toLowerCase();
  if (mime.startsWith("image/")) return "GAMBAR";
  if (mime === "application/pdf") return "PDF";
  return "BERKAS";
}
