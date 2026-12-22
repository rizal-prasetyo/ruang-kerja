"use client";

import { useState, type FormEvent, type RefObject } from "react";
import { FilePen, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { isStatus, statusLabels, statuses, workLimits, type Status, type Work, type WorkInput } from "@/lib/work";

type EditorProps = {
  work?: Work;
  initialStatus: Status;
  saving: boolean;
  readOnly: boolean;
  onClose: () => void;
  onSave: (data: WorkInput) => Promise<void>;
  returnFocus: RefObject<HTMLElement | null>;
};

export function WorkEditor({ work, initialStatus, saving, readOnly, onClose, onSave, returnFocus }: EditorProps) {
  const [error, setError] = useState("");
  const title = readOnly ? "Detail pekerjaan" : work ? "Edit pekerjaan" : "Tambah pekerjaan";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;

    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    const status = data.get("status");
    if (!title || !isStatus(status)) {
      setError("Isi judul dan pilih status pekerjaan.");
      return;
    }

    setError("");
    try {
      await onSave({
        title,
        status,
        notes: String(data.get("notes") ?? ""),
        dueDate: String(data.get("dueDate") ?? "") || null,
      });
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Perubahan gagal disimpan. Coba lagi.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent onCloseAutoFocus={(event) => {
        event.preventDefault();
        if (returnFocus.current?.isConnected) returnFocus.current.focus();
      }}>
        <div className="dialog-heading">
          <span className="dialog-icon">{work ? <FilePen size={21} /> : <Plus size={21} />}</span>
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          <DialogDescription className="dialog-description">
            {readOnly ? "Perubahan dapat disimpan setelah server terhubung." : "Judul dan status wajib diisi."}
          </DialogDescription>
        </div>
        <form onSubmit={submit}>
          <div className="editor-fields">
            <label className="field" htmlFor="work-title">
              Judul pekerjaan
              <Input id="work-title" name="title" placeholder="Mis. Susun laporan mingguan" required maxLength={workLimits.title}
                defaultValue={work?.title ?? ""} readOnly={readOnly} />
            </label>
            <div className="editor-grid">
              <div className="field">
                <label htmlFor="work-status">Status</label>
                <select id="work-status" name="status" className="form-control" defaultValue={work?.status ?? initialStatus} disabled={readOnly}>
                  {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                </select>
              </div>
              <label className="field" htmlFor="work-due">
                Tenggat <small>Opsional</small>
                <Input id="work-due" name="dueDate" type="date" min="0001-01-01" max="9999-12-31" defaultValue={work?.dueDate ?? ""} readOnly={readOnly} />
              </label>
            </div>
            <label className="field" htmlFor="work-notes">
              Catatan <small>Opsional</small>
              <textarea id="work-notes" className="form-control" name="notes" rows={4} maxLength={workLimits.notes}
                placeholder="Tambahkan detail pekerjaan…" defaultValue={work?.notes ?? ""} readOnly={readOnly} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
          <div className="dialog-actions">
            <Button variant={readOnly ? "default" : "outline"} onClick={onClose} disabled={saving}>{readOnly ? "Tutup" : "Batal"}</Button>
            {!readOnly && <Button type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan pekerjaan"}</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteWorkDialog({ work, saving, onClose, onDelete }: {
  work: Work;
  saving: boolean;
  onClose: () => void;
  onDelete: () => Promise<void>;
}) {
  const [error, setError] = useState("");

  async function confirm() {
    setError("");
    try {
      await onDelete();
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Pekerjaan gagal dihapus. Coba lagi.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent>
        <div className="dialog-heading">
          <span className="dialog-icon danger"><Trash2 size={20} /></span>
          <DialogTitle className="dialog-title">Hapus pekerjaan?</DialogTitle>
          <DialogDescription className="dialog-description">
            “{work.title}” akan dihapus secara permanen.
          </DialogDescription>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button variant="destructive" disabled={saving} onClick={confirm}>{saving ? "Menghapus…" : "Hapus pekerjaan"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

