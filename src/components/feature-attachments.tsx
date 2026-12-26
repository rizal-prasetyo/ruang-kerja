"use client";

import { useRef, useState, type DragEvent } from "react";
import {
  Download, Eye, File, FileArchive, FileImage, FileSpreadsheet, FileText, Loader2, Maximize2, Minimize2, Paperclip, Trash2, Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  attachmentTypeLabel,
  attachmentUrl,
  formatFileSize,
  isBlockedExtension,
  isPdfMime,
  isPreviewableImageMime,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/attachments";
import type { WorkFeature, WorkFeatureAttachment } from "@/lib/work";

const uploadedAtFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function AttachmentIcon({ attachment, size = 18 }: { attachment: Pick<WorkFeatureAttachment, "originalName" | "mimeType">; size?: number }) {
  const mime = attachment.mimeType.toLowerCase();
  const ext = attachment.originalName.toLowerCase();
  if (mime.startsWith("image/")) return <FileImage size={size} aria-hidden="true" />;
  if (mime.includes("spreadsheet") || mime.includes("excel") || /\.(xlsx?|csv|ods)$/.test(ext)) {
    return <FileSpreadsheet size={size} aria-hidden="true" />;
  }
  if (mime.includes("zip") || mime.includes("rar") || mime.includes("tar") || /\.(zip|rar|7z|tar|gz)$/.test(ext)) {
    return <FileArchive size={size} aria-hidden="true" />;
  }
  if (mime === "application/pdf" || mime.startsWith("text/") || mime.includes("document") || /\.(pdf|docx?|odt|md|txt)$/.test(ext)) {
    return <FileText size={size} aria-hidden="true" />;
  }
  return <File size={size} aria-hidden="true" />;
}

export function FeatureAttachmentsSection({
  workId,
  feature,
  readOnly,
  saving,
  onUpload,
  onDelete,
  compact = false,
}: {
  workId: string;
  feature: WorkFeature;
  readOnly: boolean;
  saving: boolean;
  onUpload: (workId: string, featureId: string, file: File) => Promise<void>;
  onDelete: (workId: string, featureId: string, attachmentId: string) => Promise<void>;
  compact?: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<WorkFeatureAttachment | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const attachments = feature.attachments ?? [];
  const busy = saving || uploading;

  async function processFiles(files: FileList | File[]) {
    if (readOnly || busy) return;
    const list = Array.from(files);
    if (!list.length) return;
    setError("");
    setUploading(true);
    try {
      for (const file of list) {
        if (file.size <= 0) {
          setError(`Berkas “${file.name}” kosong dan tidak dapat diunggah.`);
          continue;
        }
        if (file.size > MAX_ATTACHMENT_BYTES) {
          setError(`Berkas “${file.name}” melebihi batas maksimal 20 MB.`);
          continue;
        }
        if (isBlockedExtension(file.name)) {
          setError(`Jenis berkas executable berbahaya (“${file.name}”) tidak diizinkan.`);
          continue;
        }
        await onUpload(workId, feature.id, file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Berkas gagal diunggah. Coba lagi.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    if (readOnly || busy) return;
    if (event.dataTransfer.files?.length) {
      void processFiles(event.dataTransfer.files);
    }
  }

  async function handleConfirmDelete(attachmentId: string) {
    if (readOnly || busy) return;
    setError("");
    try {
      await onDelete(workId, feature.id, attachmentId);
      setConfirmDeleteId(null);
      if (preview?.id === attachmentId) setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Berkas gagal dihapus. Coba lagi.");
    }
  }

  return (
    <div
      className={`attachments-section${compact ? " is-compact" : ""}${dragging ? " is-drag-over" : ""}`}
      onDragOver={(event) => {
        if (readOnly || busy) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <div className="attachments-head">
        <span className="attachments-label">
          <Paperclip size={13} aria-hidden="true" />
          <span>Berkas rujukan</span>
          <Badge className="attachment-count-badge">{attachments.length}</Badge>
        </span>
        {!readOnly && (
          <>
            <Input
              ref={fileInput}
              type="file"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-label={`Pilih berkas rujukan untuk fitur ${feature.title}`}
              onChange={(event) => {
                if (event.target.files?.length) void processFiles(event.target.files);
              }}
            />
            <Button
              size="sm"
              variant="outline"
              className="attachment-upload-btn"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
            >
              {uploading ? <Loader2 size={13} className="spin" aria-hidden="true" /> : <Upload size={13} aria-hidden="true" />}
              <span>{uploading ? "Mengunggah…" : "Upload berkas"}</span>
            </Button>
          </>
        )}
      </div>

      {attachments.length > 0 ? (
        <ul className="attachments-grid" aria-label={`Daftar berkas rujukan untuk ${feature.title}`}>
          {attachments.map((attachment) => {
            const isImg = isPreviewableImageMime(attachment.mimeType);
            const downloadHref = attachmentUrl(workId, feature.id, attachment.id, false);
            const inlineHref = attachmentUrl(workId, feature.id, attachment.id, true);
            const confirming = confirmDeleteId === attachment.id;
            return (
              <li key={attachment.id} className="attachment-card">
                <Button
                  variant="unstyled"
                  size="none"
                  className="attachment-preview-trigger"
                  aria-label={`Pratinjau ${attachment.originalName}`}
                  disabled={readOnly}
                  onClick={() => setPreview(attachment)}
                >
                  {isImg && !readOnly ? (
                    <img
                      src={inlineHref}
                      alt={attachment.originalName}
                      className="attachment-thumb"
                      loading="lazy"
                    />
                  ) : (
                    <span className="attachment-thumb-placeholder">
                      <AttachmentIcon attachment={attachment} size={20} />
                      <span className="attachment-ext">{attachmentTypeLabel(attachment)}</span>
                    </span>
                  )}
                </Button>

                <div className="attachment-meta">
                  <span className="attachment-name" title={attachment.originalName}>
                    {attachment.originalName}
                  </span>
                  <span className="attachment-size">{formatFileSize(attachment.sizeBytes)}</span>
                </div>

                {confirming ? (
                  <div className="attachment-confirm">
                    <Button size="sm" variant="outline" className="attachment-confirm-btn" onClick={() => setConfirmDeleteId(null)} disabled={busy}>
                      Batal
                    </Button>
                    <Button size="sm" variant="destructive" className="attachment-confirm-btn" onClick={() => void handleConfirmDelete(attachment.id)} disabled={busy}>
                      Hapus
                    </Button>
                  </div>
                ) : (
                  <div className="attachment-actions">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="feature-icon-btn"
                      aria-label={`Lihat ${attachment.originalName}`}
                      disabled={readOnly}
                      onClick={() => setPreview(attachment)}
                    >
                      <Eye size={13} aria-hidden="true" />
                    </Button>
                    {!readOnly && (
                      <a
                        href={downloadHref}
                        download={attachment.originalName}
                        className="attachment-download-link"
                        aria-label={`Unduh ${attachment.originalName}`}
                        title="Unduh berkas"
                      >
                        <Download size={13} aria-hidden="true" />
                      </a>
                    )}
                    {!readOnly && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="feature-icon-btn feature-delete-btn"
                        aria-label={`Hapus ${attachment.originalName}`}
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(attachment.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="attachments-empty">
          {readOnly
            ? "Belum ada berkas rujukan tersimpan."
            : "Tarik & lepas gambar atau dokumen di sini, atau klik Upload berkas (maks. 20 MB)."}
        </div>
      )}

      {error && <p className="form-error attachment-error" role="alert">{error}</p>}

      {preview && (
        <AttachmentPreviewDialog
          workId={workId}
          featureId={feature.id}
          attachment={preview}
          readOnly={readOnly}
          busy={busy}
          onClose={() => setPreview(null)}
          onDelete={() => handleConfirmDelete(preview.id)}
        />
      )}
    </div>
  );
}

export function AttachmentPreviewDialog({
  workId,
  featureId,
  attachment,
  readOnly,
  busy,
  onClose,
  onDelete,
}: {
  workId: string;
  featureId: string;
  attachment: WorkFeatureAttachment;
  readOnly: boolean;
  busy: boolean;
  onClose: () => void;
  onDelete?: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const isImg = isPreviewableImageMime(attachment.mimeType);
  const isPdf = isPdfMime(attachment.mimeType);
  const inlineHref = attachmentUrl(workId, featureId, attachment.id, true);
  const downloadHref = attachmentUrl(workId, featureId, attachment.id, false);

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className={`attachment-preview-dialog${fullScreen ? " is-fullscreen" : ""}`}>
        <div className="dialog-heading attachment-preview-heading">
          <span className="dialog-icon"><AttachmentIcon attachment={attachment} size={20} /></span>
          <div className="attachment-preview-heading-copy">
            <DialogTitle className="dialog-title attachment-dialog-title">{attachment.originalName}</DialogTitle>
            <DialogDescription className="dialog-description">
              {attachmentTypeLabel(attachment)} · {formatFileSize(attachment.sizeBytes)} · {uploadedAtFmt.format(new Date(attachment.createdAt))}
            </DialogDescription>
          </div>
          {(isImg || isPdf) && (
            <Button
              variant="outline"
              size="sm"
              className="attachment-fullscreen-btn"
              aria-pressed={fullScreen}
              aria-label={fullScreen ? "Keluar layar penuh pratinjau" : "Lihat pratinjau layar penuh"}
              onClick={() => setFullScreen((current) => !current)}
            >
              {fullScreen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
              <span>{fullScreen ? "Perkecil" : "Layar penuh"}</span>
            </Button>
          )}
        </div>

        <div className="attachment-preview-body">
          {isImg ? (
            <img src={inlineHref} alt={attachment.originalName} className="attachment-preview-image" />
          ) : isPdf ? (
            <iframe
              src={inlineHref}
              title={`Pratinjau ${attachment.originalName}`}
              className="attachment-preview-pdf"
            />
          ) : (
            <div className="attachment-preview-doc">
              <span className="attachment-preview-doc-icon">
                <AttachmentIcon attachment={attachment} size={32} />
              </span>
              <p className="attachment-preview-doc-name">{attachment.originalName}</p>
              <p className="attachment-preview-doc-meta">
                Pratinjau langsung tidak tersedia untuk jenis berkas ini. Unduh untuk membukanya.
              </p>
            </div>
          )}
        </div>

        <div className="dialog-actions attachment-preview-actions">
          {onDelete && !readOnly && (
            confirming ? (
              <div className="attachment-preview-delete-confirm">
                <span>Hapus berkas?</span>
                <Button size="sm" variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Batal</Button>
                <Button size="sm" variant="destructive" onClick={() => void onDelete()} disabled={busy}>Hapus</Button>
              </div>
            ) : (
              <Button variant="outline" className="attachment-danger-btn" onClick={() => setConfirming(true)} disabled={busy}>
                <Trash2 size={14} aria-hidden="true" />Hapus berkas
              </Button>
            )
          )}
          <div className="attachment-preview-right">
            <Button variant="outline" onClick={onClose}>Tutup</Button>
            <a href={downloadHref} download={attachment.originalName} className="button button-primary inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold h-10 px-4 attachment-primary-link">
              <Download size={15} aria-hidden="true" />Unduh berkas
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function FeatureAttachmentsDialog({
  workId,
  workTitle,
  feature,
  readOnly,
  saving,
  onClose,
  onUpload,
  onDelete,
}: {
  workId: string;
  workTitle: string;
  feature: WorkFeature;
  readOnly: boolean;
  saving: boolean;
  onClose: () => void;
  onUpload: (workId: string, featureId: string, file: File) => Promise<void>;
  onDelete: (workId: string, featureId: string, attachmentId: string) => Promise<void>;
}) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="attachment-list-dialog">
        <div className="dialog-heading">
          <span className="dialog-icon"><Paperclip size={20} aria-hidden="true" /></span>
          <DialogTitle className="dialog-title">Berkas rujukan · {feature.title}</DialogTitle>
          <DialogDescription className="dialog-description">
            Pekerjaan: {workTitle}
          </DialogDescription>
        </div>

        <FeatureAttachmentsSection
          workId={workId}
          feature={feature}
          readOnly={readOnly}
          saving={saving}
          onUpload={onUpload}
          onDelete={onDelete}
        />

        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose}>Tutup</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
