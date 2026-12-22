"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import { Circle, CircleCheck, CirclePause, CirclePlay, CircleX, FilePen, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-chips";
import { isStatus, statusLabels, statuses, workLimits, type Status, type UserSummary, type Work, type WorkInput } from "@/lib/work";

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };

type EditorProps = {
  work?: Work;
  initialStatus: Status;
  users: UserSummary[];
  saving: boolean;
  readOnly: boolean;
  onClose: () => void;
  onSave: (data: WorkInput) => Promise<void>;
  returnFocus: RefObject<HTMLElement | null>;
};

export function WorkEditor({ work, initialStatus, users, saving, readOnly, onClose, onSave, returnFocus }: EditorProps) {
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Status>(() => work?.status ?? initialStatus);
  const [dueDate, setDueDate] = useState<string | null>(() => work?.dueDate ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => (work?.assignees ?? []).map((user) => user.id));
  const titleInput = useRef<HTMLInputElement>(null);
  const title = readOnly ? "Detail pekerjaan" : work ? "Edit pekerjaan" : "Tambah pekerjaan";

  function toggleUser(id: string) {
    if (readOnly) return;
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;

    const data = new FormData(event.currentTarget);
    const workTitle = String(data.get("title") ?? "").trim();
    if (!workTitle || !isStatus(status)) {
      setError("Isi judul dan pilih status pekerjaan.");
      titleInput.current?.focus();
      return;
    }

    setError("");
    try {
      await onSave({
        title: workTitle,
        status,
        notes: String(data.get("notes") ?? ""),
        dueDate,
        assigneeIds: selectedIds,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Perubahan gagal disimpan. Coba lagi.");
      titleInput.current?.focus();
    }
  }

  const ActiveStatusIcon = statusIcons[status];

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent onCloseAutoFocus={(event) => {
        event.preventDefault();
        if (returnFocus.current?.isConnected) returnFocus.current.focus();
      }}>
        <div className="dialog-heading">
          <span className="dialog-icon">{work ? <FilePen size={21} aria-hidden="true" /> : <Plus size={21} aria-hidden="true" />}</span>
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          <DialogDescription className="dialog-description">
            {readOnly ? "Perubahan dapat disimpan setelah server terhubung." : "Judul dan status wajib diisi."}
          </DialogDescription>
        </div>
        <form onSubmit={submit}>
          <div className="editor-fields">
            <div className="field">
              <Label htmlFor="work-title">Judul pekerjaan</Label>
              <Input
                ref={titleInput}
                id="work-title"
                name="title"
                placeholder="Mis. Susun laporan mingguan"
                required
                maxLength={workLimits.title}
                defaultValue={work?.title ?? ""}
                readOnly={readOnly}
                aria-invalid={error ? "true" : undefined}
                aria-describedby={error ? "work-form-error" : undefined}
              />
            </div>

            <div className="editor-grid">
              <div className="field">
                <Label htmlFor="work-status">Status</Label>
                <Select
                  value={status}
                  onValueChange={(value) => { if (isStatus(value)) setStatus(value); }}
                  disabled={readOnly}
                >
                  <SelectTrigger id="work-status" className={`tone-${status}`} aria-label={`Status: ${statusLabels[status]}`}>
                    <SelectValue>
                      <span className="ui-select-status">
                        <ActiveStatusIcon size={15} className="menu-status-icon" aria-hidden="true" />
                        <span>{statusLabels[status]}</span>
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {statuses.map((itemStatus) => {
                      const Icon = statusIcons[itemStatus];
                      return (
                        <SelectItem key={itemStatus} value={itemStatus} className={`tone-${itemStatus}`}>
                          <span className="ui-select-status">
                            <Icon size={15} className="menu-status-icon" aria-hidden="true" />
                            <span>{statusLabels[itemStatus]}</span>
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="field">
                <Label htmlFor="work-due">
                  Tenggat <small>Opsional</small>
                </Label>
                <DatePicker
                  id="work-due"
                  value={dueDate}
                  onChange={setDueDate}
                  disabled={readOnly}
                  placeholder="Pilih tenggat"
                />
              </div>
            </div>

            <div className="field assignee-fieldset" role="group" aria-labelledby="assignee-group-label">
              <div id="assignee-group-label" className="assignee-legend">
                <span>Penanggung jawab <small>Opsional · bisa lebih dari 1</small></span>
                {selectedIds.length > 0 && <span className="assignee-count">{selectedIds.length} dipilih</span>}
              </div>
              {users.length ? (
                <div className="assignee-picker">
                  {users.map((user) => {
                    const checked = selectedIds.includes(user.id);
                    const checkId = `assignee-check-${user.id}`;
                    return (
                      <Label
                        key={user.id}
                        htmlFor={checkId}
                        className={`assignee-option${checked ? " is-selected" : ""}${readOnly ? " is-disabled" : ""}`}
                      >
                        <Checkbox
                          id={checkId}
                          checked={checked}
                          onCheckedChange={() => toggleUser(user.id)}
                          disabled={readOnly}
                          className="assignee-checkbox"
                        />
                        <UserAvatar user={user} size="xs" />
                        <span className="assignee-option-name">{user.name}</span>
                      </Label>
                    );
                  })}
                </div>
              ) : (
                <div className="assignee-empty">
                  <span>Belum ada user di Master User.</span>
                  <Link href="/users" className="inline-link" onClick={onClose}>Kelola Master User</Link>
                </div>
              )}
            </div>

            <div className="field">
              <Label htmlFor="work-notes">
                Catatan <small>Opsional</small>
              </Label>
              <Textarea
                id="work-notes"
                name="notes"
                rows={4}
                maxLength={workLimits.notes}
                placeholder="Tambahkan detail pekerjaan…"
                defaultValue={work?.notes ?? ""}
                readOnly={readOnly}
              />
            </div>

            {error && <p id="work-form-error" className="form-error" role="alert">{error}</p>}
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pekerjaan gagal dihapus. Coba lagi.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent>
        <div className="dialog-heading">
          <span className="dialog-icon danger"><Trash2 size={20} aria-hidden="true" /></span>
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
