import { isInlinePreviewable } from "@/lib/attachments";
import { deleteFeatureAttachment, getFeatureAttachment } from "@/lib/db";
import { readUploadedFile } from "@/lib/uploads";
import { endpoint, json, missingAttachment, requireSameOrigin } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string; featureId: string; attachmentId: string }> };

function buildContentDisposition(originalName: string, inline: boolean): string {
  const mode = inline ? "inline" : "attachment";
  const asciiFallback = originalName
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\;]/g, "_")
    .trim() || "berkas";
  const encoded = encodeURIComponent(originalName).replace(/['()*]/g, (ch) =>
    `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${mode}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export function GET(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id, featureId, attachmentId } = await params;
    const attachment = getFeatureAttachment(id, featureId, attachmentId);
    if (!attachment) return missingAttachment();

    const buffer = readUploadedFile(attachment.storedName);
    if (!buffer) return missingAttachment();

    const url = new URL(request.url);
    const wantsInline = url.searchParams.get("inline") === "1";
    const allowInline = wantsInline && isInlinePreviewable(attachment.mimeType);
    const contentType = allowInline ? attachment.mimeType : "application/octet-stream";

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": buildContentDisposition(attachment.originalName, allowInline),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        ...(allowInline ? { "Content-Security-Policy": "sandbox" } : {}),
      },
    });
  });
}

export function DELETE(request: Request, { params }: Context) {
  return endpoint(async () => {
    requireSameOrigin(request);
    const { id, featureId, attachmentId } = await params;
    const work = deleteFeatureAttachment(id, featureId, attachmentId);
    return work ? json(work) : missingAttachment();
  });
}
