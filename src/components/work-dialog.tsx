"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import {
  Building2, CalendarDays, Check, Circle, CircleCheck, CirclePause, CirclePlay, CircleX, FilePen, Layers, Lock, Paperclip, Plus, RotateCcw, Trash2, X,
} from "lucide-react";
import { FeatureAttachmentsSection } from "@/components/feature-attachments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { UserAvatar } from "@/components/user-chips";
import { formatShortDate } from "@/lib/date-filter";
import {
  deriveWorkProgress,
  isStatus,
  statusLabels,
  statuses,
  workLimits,
  type ClientSummary,
  type FeatureKind,
  type Status,
  type UserSummary,
  type Work,
  type WorkFeature,
  type WorkFeatureInput,
  type WorkFeaturePatch,
  type WorkInput,
} from "@/lib/work";

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };

type DraftFeature = {
  tempId: string;
  title: string;
  notes: string;
  status: Status;
  kind: FeatureKind;
  parentFeatureId: string | null;
  startDate: string | null;
  dueDate: string | null;
};

const NO_CLIENT = "__none__";
const NO_PARENT_FEATURE = "__general__";

type EditorProps = {
  work?: Work;
  initialStatus: Status;
  clients: ClientSummary[];
  users: UserSummary[];
  saving: boolean;
  readOnly: boolean;
  onClose: () => void;
  onSave: (data: WorkInput) => Promise<void>;
  onFeatureMutate: (
    method: "POST" | "PATCH" | "DELETE",
    workId: string,
    featureId: string | null,
    body?: WorkFeatureInput | WorkFeaturePatch,
  ) => Promise<Work | undefined>;
  onUploadAttachment: (workId: string, featureId: string, file: File) => Promise<void>;
  onDeleteAttachment: (workId: string, featureId: string, attachmentId: string) => Promise<void>;
  returnFocus: RefObject<HTMLElement | null>;
};

export function WorkEditor({
  work,
  initialStatus,
  clients,
  users,
  saving,
  readOnly,
  onClose,
  onSave,
  onFeatureMutate,
  onUploadAttachment,
  onDeleteAttachment,
  returnFocus,
}: EditorProps) {
  const [error, setError] = useState("");
  const [manualStatus, setManualStatus] = useState<Status>(() => work?.status ?? initialStatus);
  const [dueDate, setDueDate] = useState<string | null>(() => work?.dueDate ?? null);
  const [clientId, setClientId] = useState<string | null>(() => work?.clientId ?? work?.client?.id ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => (work?.assignees ?? []).map((user) => user.id));

  // Draft features used only before a brand-new work item is created
  const [drafts, setDrafts] = useState<DraftFeature[]>([]);
  const [newFeatureTitle, setNewFeatureTitle] = useState("");
  const [newFeatureNotes, setNewFeatureNotes] = useState("");
  const [newFeatureStatus, setNewFeatureStatus] = useState<Status>("todo");
  const [newFeatureKind, setNewFeatureKind] = useState<FeatureKind>("feature");
  const [newFeatureParentId, setNewFeatureParentId] = useState<string | null>(null);
  const [newFeatureStartDate, setNewFeatureStartDate] = useState<string | null>(null);
  const [newFeatureDueDate, setNewFeatureDueDate] = useState<string | null>(null);
  const [showNewDetails, setShowNewDetails] = useState(false);
  const [featureError, setFeatureError] = useState("");
  const [featureKindFilter, setFeatureKindFilter] = useState<"all" | FeatureKind>("all");
  const [editingFeatureId, setEditingFeatureId] = useState<string | null>(null);
  const [editFeatureTitle, setEditFeatureTitle] = useState("");
  const [editFeatureNotes, setEditFeatureNotes] = useState("");
  const [editFeatureKind, setEditFeatureKind] = useState<FeatureKind>("feature");
  const [editFeatureParentId, setEditFeatureParentId] = useState<string | null>(null);
  const [editFeatureStartDate, setEditFeatureStartDate] = useState<string | null>(null);
  const [editFeatureDueDate, setEditFeatureDueDate] = useState<string | null>(null);
  const [openAttachmentIds, setOpenAttachmentIds] = useState<Set<string>>(() => new Set());

  const titleInput = useRef<HTMLInputElement>(null);
  const newFeatureInput = useRef<HTMLInputElement>(null);
  const isExisting = Boolean(work);
  const savedFeatures: WorkFeature[] = work?.features ?? [];
  const featureItems = isExisting ? savedFeatures : drafts;
  const featureProgress = deriveWorkProgress(featureItems);
  const hasFeatures = featureItems.length > 0;
  const savedMainFeatures = savedFeatures.filter((f) => (f.kind ?? "feature") === "feature");
  const featureNameById = new Map(savedFeatures.map((f) => [f.id, f.title]));
  const hasRevisions = (featureProgress?.revisionTotal ?? 0) > 0;
  const visibleFeatureItems = hasRevisions && featureKindFilter !== "all"
    ? featureItems.filter((item) => (item.kind ?? "feature") === featureKindFilter)
    : featureItems;
  const effectiveStatus = featureProgress ? featureProgress.status : manualStatus;
  const title = readOnly ? "Detail pekerjaan" : work ? "Edit pekerjaan" : "Tambah pekerjaan";

  function toggleUser(id: string) {
    if (readOnly) return;
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function handleAddFeature() {
    if (readOnly || saving) return;
    const cleanedTitle = newFeatureTitle.trim();
    const cleanedNotes = newFeatureNotes.trim();
    if (!cleanedTitle) {
      setFeatureError("Isi judul fitur terlebih dahulu.");
      newFeatureInput.current?.focus();
      return;
    }
    if (cleanedTitle.length > workLimits.featureTitle) {
      setFeatureError(`Judul fitur maksimal ${workLimits.featureTitle} karakter.`);
      return;
    }
    if (cleanedNotes.length > workLimits.featureNotes) {
      setFeatureError(`Catatan fitur maksimal ${workLimits.featureNotes} karakter.`);
      return;
    }
    if (newFeatureStartDate && newFeatureDueDate && newFeatureStartDate > newFeatureDueDate) {
      setFeatureError("Tanggal mulai fitur tidak boleh lebih besar dari tenggat fitur.");
      return;
    }
    setFeatureError("");

    if (!work) {
      setDrafts((current) => [
        ...current,
        {
          tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title: cleanedTitle,
          notes: cleanedNotes,
          status: newFeatureStatus,
          kind: newFeatureKind,
          parentFeatureId: null,
          startDate: newFeatureStartDate,
          dueDate: newFeatureDueDate,
        },
      ]);
      setNewFeatureTitle("");
      setNewFeatureNotes("");
      setNewFeatureStatus("todo");
      setNewFeatureKind("feature");
      setNewFeatureParentId(null);
      setNewFeatureStartDate(null);
      setNewFeatureDueDate(null);
      setShowNewDetails(false);
      newFeatureInput.current?.focus();
      return;
    }

    try {
      const updated = await onFeatureMutate("POST", work.id, null, {
        title: cleanedTitle,
        notes: cleanedNotes,
        status: newFeatureStatus,
        kind: newFeatureKind,
        parentFeatureId: newFeatureKind === "revision" ? newFeatureParentId : null,
        startDate: newFeatureStartDate,
        dueDate: newFeatureDueDate,
      });
      if (updated) {
        setManualStatus(updated.status);
        setNewFeatureTitle("");
        setNewFeatureNotes("");
        setNewFeatureStatus("todo");
        setNewFeatureKind("feature");
        setNewFeatureParentId(null);
        setNewFeatureStartDate(null);
        setNewFeatureDueDate(null);
        setShowNewDetails(false);
        newFeatureInput.current?.focus();
      }
    } catch (err) {
      setFeatureError(err instanceof Error ? err.message : "Fitur gagal ditambahkan. Coba lagi.");
    }
  }

  function toggleAttachments(featureId: string) {
    setOpenAttachmentIds((current) => {
      const next = new Set(current);
      if (next.has(featureId)) next.delete(featureId);
      else next.add(featureId);
      return next;
    });
  }

  async function handleFeatureStatus(featureId: string, nextStatus: Status) {
    if (readOnly || saving) return;
    setFeatureError("");
    if (!work) {
      setDrafts((current) => current.map((item) => (item.tempId === featureId ? { ...item, status: nextStatus } : item)));
      return;
    }
    try {
      const updated = await onFeatureMutate("PATCH", work.id, featureId, { status: nextStatus });
      if (updated) setManualStatus(updated.status);
    } catch (err) {
      setFeatureError(err instanceof Error ? err.message : "Status fitur gagal diperbarui.");
    }
  }

  function startEditFeature(item: WorkFeature | DraftFeature) {
    const id = "id" in item ? item.id : item.tempId;
    setEditingFeatureId(id);
    setEditFeatureTitle(item.title);
    setEditFeatureNotes(item.notes);
    setEditFeatureKind(item.kind ?? "feature");
    setEditFeatureParentId(item.parentFeatureId ?? null);
    setEditFeatureStartDate(item.startDate ?? null);
    setEditFeatureDueDate(item.dueDate ?? null);
    setFeatureError("");
  }

  async function saveEditFeature(featureId: string) {
    if (readOnly || saving) return;
    const cleanedTitle = editFeatureTitle.trim();
    const cleanedNotes = editFeatureNotes.trim();
    if (!cleanedTitle) {
      setFeatureError("Judul fitur wajib diisi.");
      return;
    }
    if (editFeatureStartDate && editFeatureDueDate && editFeatureStartDate > editFeatureDueDate) {
      setFeatureError("Tanggal mulai fitur tidak boleh lebih besar dari tenggat fitur.");
      return;
    }
    setFeatureError("");
    if (!work) {
      setDrafts((current) =>
        current.map((item) => (
          item.tempId === featureId
            ? {
                ...item,
                title: cleanedTitle,
                notes: cleanedNotes,
                kind: editFeatureKind,
                parentFeatureId: null,
                startDate: editFeatureStartDate,
                dueDate: editFeatureDueDate,
              }
            : item
        )),
      );
      setEditingFeatureId(null);
      return;
    }
    try {
      await onFeatureMutate("PATCH", work.id, featureId, {
        title: cleanedTitle,
        notes: cleanedNotes,
        kind: editFeatureKind,
        parentFeatureId: editFeatureKind === "revision" ? editFeatureParentId : null,
        startDate: editFeatureStartDate,
        dueDate: editFeatureDueDate,
      });
      setEditingFeatureId(null);
    } catch (err) {
      setFeatureError(err instanceof Error ? err.message : "Fitur gagal diperbarui.");
    }
  }

  async function handleDeleteFeature(featureId: string) {
    if (readOnly || saving) return;
    setFeatureError("");
    if (!work) {
      setDrafts((current) => current.filter((item) => item.tempId !== featureId));
      if (editingFeatureId === featureId) setEditingFeatureId(null);
      return;
    }
    try {
      const updated = await onFeatureMutate("DELETE", work.id, featureId);
      if (updated) setManualStatus(updated.status);
      if (editingFeatureId === featureId) setEditingFeatureId(null);
    } catch (err) {
      setFeatureError(err instanceof Error ? err.message : "Fitur gagal dihapus.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;

    const data = new FormData(event.currentTarget);
    const workTitle = String(data.get("title") ?? "").trim();
    if (!workTitle || !isStatus(effectiveStatus)) {
      setError("Isi judul dan pilih status pekerjaan.");
      titleInput.current?.focus();
      return;
    }

    setError("");
    try {
      await onSave({
        title: workTitle,
        status: effectiveStatus,
        notes: String(data.get("notes") ?? ""),
        dueDate,
        clientId,
        assigneeIds: selectedIds,
        ...(!work && drafts.length > 0
          ? {
              features: drafts.map(({ title: fTitle, notes, status, kind, startDate: fStart, dueDate: fDue }) => ({
                title: fTitle,
                notes,
                status,
                kind,
                startDate: fStart,
                dueDate: fDue,
              })),
            }
          : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Perubahan gagal disimpan. Coba lagi.");
      titleInput.current?.focus();
    }
  }

  const ActiveStatusIcon = statusIcons[effectiveStatus];

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent
        className="work-editor-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus.current?.isConnected) returnFocus.current.focus();
        }}
      >
        <div className="dialog-heading">
          <span className="dialog-icon">{work ? <FilePen size={21} aria-hidden="true" /> : <Plus size={21} aria-hidden="true" />}</span>
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          <DialogDescription className="dialog-description">
            {readOnly
              ? "Perubahan dapat disimpan setelah server terhubung."
              : hasFeatures
                ? "Status pekerjaan disinkronkan otomatis dari daftar fiturnya."
                : "Judul dan status wajib diisi."}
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
                <Label htmlFor="work-status">
                  Status
                  {hasFeatures && (
                    <span className="status-auto-note">
                      <Lock size={11} aria-hidden="true" />Otomatis dari fitur
                    </span>
                  )}
                </Label>
                <Select
                  value={effectiveStatus}
                  onValueChange={(value) => { if (!hasFeatures && isStatus(value)) setManualStatus(value); }}
                  disabled={readOnly || hasFeatures}
                >
                  <SelectTrigger
                    id="work-status"
                    className={`tone-${effectiveStatus}`}
                    aria-label={`Status: ${statusLabels[effectiveStatus]}${hasFeatures ? " (otomatis dari fitur)" : ""}`}
                  >
                    <SelectValue>
                      <span className="ui-select-status">
                        <ActiveStatusIcon size={15} className="menu-status-icon" aria-hidden="true" />
                        <span>{statusLabels[effectiveStatus]}</span>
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

            <div className="field">
              <Label htmlFor="work-client">
                Client <small>Opsional</small>
              </Label>
              {clients.length ? (
                <Select
                  value={clientId ?? NO_CLIENT}
                  onValueChange={(value) => setClientId(value === NO_CLIENT ? null : value)}
                  disabled={readOnly}
                >
                  <SelectTrigger id="work-client" aria-label={`Client: ${clientId ? (clients.find((c) => c.id === clientId)?.name ?? "Client") : "Tanpa client"}`}>
                    <SelectValue placeholder="Pilih client">
                      <span className="ui-select-status">
                        <Building2 size={14} className="menu-status-icon" aria-hidden="true" />
                        <span>{clientId ? (clients.find((c) => c.id === clientId)?.name ?? "Client") : "Tanpa client"}</span>
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_CLIENT}>
                      <span className="ui-select-status">Tanpa client</span>
                    </SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        <span className="ui-select-status">
                          <Building2 size={14} className="menu-status-icon" aria-hidden="true" />
                          <span>{client.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="assignee-empty">
                  <span>Belum ada client di Master Client.</span>
                  <Link href="/clients" className="inline-link" onClick={onClose}>Kelola Master Client</Link>
                </div>
              )}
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

            <div className="field features-panel" role="group" aria-labelledby="features-group-label">
              <div className="features-head">
                <div id="features-group-label" className="features-title-row">
                  <Layers size={15} aria-hidden="true" />
                  <span>Fitur & revisi <small>Opsional · sinkron otomatis</small></span>
                </div>
                {featureProgress && (
                  <Badge className={`features-summary-badge tone-${featureProgress.status}`}>
                    {featureProgress.activeTotal === 0
                      ? `Semua batal (${featureProgress.total})`
                      : `${featureProgress.done}/${featureProgress.activeTotal} selesai · ${featureProgress.percent}%`}
                  </Badge>
                )}
              </div>

              {featureProgress && hasRevisions && (
                <ToggleGroup
                  type="single"
                  value={featureKindFilter}
                  onValueChange={(next) => {
                    if (next === "all" || next === "feature" || next === "revision") setFeatureKindFilter(next);
                  }}
                  aria-label="Filter daftar fitur dan revisi"
                  className="feature-kind-filter"
                >
                  <ToggleGroupItem value="all">Semua ({featureProgress.total})</ToggleGroupItem>
                  <ToggleGroupItem value="feature">Fitur ({featureProgress.featureTotal})</ToggleGroupItem>
                  <ToggleGroupItem value="revision">Revisi ({featureProgress.revisionTotal})</ToggleGroupItem>
                </ToggleGroup>
              )}

              {featureProgress && (
                <div className="features-progress-wrap">
                  <Progress value={featureProgress.percent} aria-label={`Progres fitur ${featureProgress.percent}%`} />
                  {featureProgress.canceled > 0 && featureProgress.activeTotal > 0 && (
                    <span className="features-canceled-note">{featureProgress.canceled} fitur batal dikecualikan dari progres</span>
                  )}
                </div>
              )}

              {visibleFeatureItems.length > 0 && (
                <ul className="features-list">
                  {visibleFeatureItems.map((item) => {
                    const isSaved = "id" in item;
                    const id = isSaved ? item.id : item.tempId;
                    const Icon = statusIcons[item.status];
                    const isRevision = item.kind === "revision";
                    const parentTitle = isRevision && item.parentFeatureId
                      ? featureNameById.get(item.parentFeatureId)
                      : undefined;
                    const isEditing = editingFeatureId === id;
                    const hasLinkedRevisions = isSaved && savedFeatures.some((f) => f.parentFeatureId === id);
                    const attCount = isSaved ? (item.attachments?.length ?? 0) : 0;
                    const attOpen = isSaved && openAttachmentIds.has(id);
                    const dateLabel = item.startDate && item.dueDate
                      ? (item.startDate === item.dueDate
                          ? formatShortDate(item.startDate)
                          : `${formatShortDate(item.startDate)} – ${formatShortDate(item.dueDate)}`)
                      : item.startDate
                        ? `Mulai ${formatShortDate(item.startDate)}`
                        : item.dueDate
                          ? `Tenggat ${formatShortDate(item.dueDate)}`
                          : null;

                    return (
                      <li key={id} className={`feature-row${isEditing ? " is-editing" : ""}${attOpen ? " has-attachments-open" : ""}`}>
                        {isEditing ? (
                          <div className="feature-edit-form">
                            <div className="feature-edit-kind-row">
                              <ToggleGroup
                                type="single"
                                value={editFeatureKind}
                                onValueChange={(next) => {
                                  if (next === "feature" || next === "revision") {
                                    setEditFeatureKind(next);
                                    if (next === "feature") setEditFeatureParentId(null);
                                  }
                                }}
                                aria-label="Jenis item"
                                className="feature-kind-toggle"
                              >
                                <ToggleGroupItem value="feature">Fitur</ToggleGroupItem>
                                <ToggleGroupItem value="revision" disabled={hasLinkedRevisions}>Revisi</ToggleGroupItem>
                              </ToggleGroup>
                              {editFeatureKind === "revision" && isSaved && savedMainFeatures.length > 0 && (
                                <Select
                                  value={editFeatureParentId ?? NO_PARENT_FEATURE}
                                  onValueChange={(value) => setEditFeatureParentId(value === NO_PARENT_FEATURE ? null : value)}
                                  disabled={saving || readOnly}
                                >
                                  <SelectTrigger className="feature-parent-select" aria-label="Revisi untuk fitur">
                                    <SelectValue placeholder="Pilih fitur asal" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value={NO_PARENT_FEATURE}>Umum (proyek)</SelectItem>
                                    {savedMainFeatures
                                      .filter((f) => f.id !== id)
                                      .map((f) => (
                                        <SelectItem key={f.id} value={f.id}>{f.title}</SelectItem>
                                      ))}
                                  </SelectContent>
                                </Select>
                              )}
                            </div>
                            <Input
                              aria-label="Edit judul fitur"
                              value={editFeatureTitle}
                              onChange={(event) => setEditFeatureTitle(event.target.value)}
                              maxLength={workLimits.featureTitle}
                              placeholder={editFeatureKind === "revision" ? "Judul revisi" : "Judul fitur"}
                              disabled={saving || readOnly}
                            />
                            <Input
                              aria-label="Edit catatan fitur"
                              value={editFeatureNotes}
                              onChange={(event) => setEditFeatureNotes(event.target.value)}
                              maxLength={workLimits.featureNotes}
                              placeholder="Catatan singkat (opsional)"
                              disabled={saving || readOnly}
                            />
                            <div className="feature-date-grid">
                              <div className="feature-date-field">
                                <Label>Mulai <small>Opsional</small></Label>
                                <DatePicker
                                  value={editFeatureStartDate}
                                  onChange={setEditFeatureStartDate}
                                  disabled={saving || readOnly}
                                  placeholder="Tgl mulai"
                                />
                              </div>
                              <div className="feature-date-field">
                                <Label>Tenggat <small>Opsional</small></Label>
                                <DatePicker
                                  value={editFeatureDueDate}
                                  onChange={setEditFeatureDueDate}
                                  disabled={saving || readOnly}
                                  placeholder="Tgl tenggat"
                                />
                              </div>
                            </div>
                            <div className="feature-edit-actions">
                              <Button size="sm" variant="outline" onClick={() => setEditingFeatureId(null)} disabled={saving}>
                                Batal
                              </Button>
                              <Button size="sm" onClick={() => void saveEditFeature(id)} disabled={saving}>
                                <Check size={14} aria-hidden="true" />Simpan
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="feature-row-main">
                              <div className="feature-row-info">
                                <div className="feature-row-title-wrap">
                                  <span className="feature-row-title">{item.title}</span>
                                  {isRevision && (
                                    <Badge className="revision-badge">
                                      <RotateCcw size={10} aria-hidden="true" />
                                      <span>Revisi</span>
                                    </Badge>
                                  )}
                                </div>
                                {parentTitle && (
                                  <span className="feature-parent-ref">Revisi untuk: {parentTitle}</span>
                                )}
                                {item.notes && <span className="feature-row-notes">{item.notes}</span>}
                                <div className="feature-row-meta">
                                  {dateLabel && (
                                    <span className="feature-row-date">
                                      <CalendarDays size={11} aria-hidden="true" />
                                      <span>{dateLabel}</span>
                                    </span>
                                  )}
                                  {isSaved && work ? (
                                    <Button
                                      variant="unstyled"
                                      size="none"
                                      className={`feature-att-toggle${attOpen ? " is-open" : ""}`}
                                      aria-expanded={attOpen}
                                      onClick={() => toggleAttachments(id)}
                                    >
                                      <Paperclip size={11} aria-hidden="true" />
                                      <span>{attCount > 0 ? `${attCount} berkas` : "Berkas rujukan"}</span>
                                    </Button>
                                  ) : (
                                    <span className="feature-row-date is-muted">Simpan pekerjaan untuk unggah berkas</span>
                                  )}
                                </div>
                              </div>
                              <div className="feature-row-controls">
                                <Select
                                  value={item.status}
                                  onValueChange={(value) => { if (isStatus(value)) void handleFeatureStatus(id, value); }}
                                  disabled={readOnly || saving}
                                >
                                  <SelectTrigger
                                    className={`feature-status-trigger tone-${item.status}`}
                                    aria-label={`Status fitur ${item.title}: ${statusLabels[item.status]}`}
                                  >
                                    <SelectValue>
                                      <span className="ui-select-status">
                                        <Icon size={13} className="menu-status-icon" aria-hidden="true" />
                                        <span>{statusLabels[item.status]}</span>
                                      </span>
                                    </SelectValue>
                                  </SelectTrigger>
                                  <SelectContent>
                                    {statuses.map((itemStatus) => {
                                      const OptionIcon = statusIcons[itemStatus];
                                      return (
                                        <SelectItem key={itemStatus} value={itemStatus} className={`tone-${itemStatus}`}>
                                          <span className="ui-select-status">
                                            <OptionIcon size={14} className="menu-status-icon" aria-hidden="true" />
                                            <span>{statusLabels[itemStatus]}</span>
                                          </span>
                                        </SelectItem>
                                      );
                                    })}
                                  </SelectContent>
                                </Select>
                                {!readOnly && (
                                  <div className="feature-row-actions">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="feature-icon-btn"
                                      disabled={saving}
                                      aria-label={`Edit fitur ${item.title}`}
                                      onClick={() => startEditFeature(item)}
                                    >
                                      <FilePen size={14} aria-hidden="true" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="feature-icon-btn feature-delete-btn"
                                      disabled={saving}
                                      aria-label={`Hapus fitur ${item.title}`}
                                      onClick={() => void handleDeleteFeature(id)}
                                    >
                                      <Trash2 size={14} aria-hidden="true" />
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {attOpen && work && (
                              <FeatureAttachmentsSection
                                workId={work.id}
                                feature={item}
                                readOnly={readOnly}
                                saving={saving}
                                compact
                                onUpload={onUploadAttachment}
                                onDelete={onDeleteAttachment}
                              />
                            )}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {!readOnly && (
                <div className="feature-add-box">
                  <div className="feature-add-kind-row">
                    <ToggleGroup
                      type="single"
                      value={newFeatureKind}
                      onValueChange={(next) => {
                        if (next === "feature" || next === "revision") {
                          setNewFeatureKind(next);
                          if (next === "feature") setNewFeatureParentId(null);
                        }
                      }}
                      aria-label="Jenis item baru"
                      className="feature-kind-toggle"
                    >
                      <ToggleGroupItem value="feature">Fitur</ToggleGroupItem>
                      <ToggleGroupItem value="revision">Revisi</ToggleGroupItem>
                    </ToggleGroup>
                    {newFeatureKind === "revision" && work && savedMainFeatures.length > 0 && (
                      <Select
                        value={newFeatureParentId ?? NO_PARENT_FEATURE}
                        onValueChange={(value) => setNewFeatureParentId(value === NO_PARENT_FEATURE ? null : value)}
                        disabled={saving}
                      >
                        <SelectTrigger className="feature-parent-select" aria-label="Revisi untuk fitur">
                          <SelectValue placeholder="Pilih fitur asal" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_PARENT_FEATURE}>Umum (proyek)</SelectItem>
                          {savedMainFeatures.map((f) => (
                            <SelectItem key={f.id} value={f.id}>{f.title}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  <div className="feature-add-row">
                    <Input
                      ref={newFeatureInput}
                      aria-label={newFeatureKind === "revision" ? "Judul revisi baru" : "Judul fitur baru"}
                      placeholder={newFeatureKind === "revision" ? "Tambah poin revisi…" : "Tambah fitur baru…"}
                      value={newFeatureTitle}
                      onChange={(event) => setNewFeatureTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void handleAddFeature();
                        }
                      }}
                      maxLength={workLimits.featureTitle}
                      disabled={saving}
                    />
                    <Select
                      value={newFeatureStatus}
                      onValueChange={(value) => { if (isStatus(value)) setNewFeatureStatus(value); }}
                      disabled={saving}
                    >
                      <SelectTrigger
                        className={`feature-status-trigger tone-${newFeatureStatus}`}
                        aria-label={`Status fitur baru: ${statusLabels[newFeatureStatus]}`}
                      >
                        <SelectValue>
                          <span className="ui-select-status">
                            {(() => {
                              const NewIcon = statusIcons[newFeatureStatus];
                              return <NewIcon size={13} className="menu-status-icon" aria-hidden="true" />;
                            })()}
                            <span>{statusLabels[newFeatureStatus]}</span>
                          </span>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {statuses.map((itemStatus) => {
                          const OptionIcon = statusIcons[itemStatus];
                          return (
                            <SelectItem key={itemStatus} value={itemStatus} className={`tone-${itemStatus}`}>
                              <span className="ui-select-status">
                                <OptionIcon size={14} className="menu-status-icon" aria-hidden="true" />
                                <span>{statusLabels[itemStatus]}</span>
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      className="feature-add-btn"
                      disabled={saving}
                      onClick={() => void handleAddFeature()}
                    >
                      <Plus size={14} aria-hidden="true" />Tambah
                    </Button>
                  </div>

                  {showNewDetails ? (
                    <div className="feature-new-extra">
                      <div className="feature-new-notes">
                        <Input
                          aria-label="Catatan fitur baru"
                          placeholder="Catatan singkat fitur (opsional)"
                          value={newFeatureNotes}
                          onChange={(event) => setNewFeatureNotes(event.target.value)}
                          maxLength={workLimits.featureNotes}
                          disabled={saving}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="feature-icon-btn"
                          aria-label="Sembunyikan detail fitur baru"
                          onClick={() => {
                            setShowNewDetails(false);
                            setNewFeatureNotes("");
                            setNewFeatureStartDate(null);
                            setNewFeatureDueDate(null);
                          }}
                        >
                          <X size={14} aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="feature-date-grid">
                        <div className="feature-date-field">
                          <Label>Mulai <small>Opsional</small></Label>
                          <DatePicker
                            value={newFeatureStartDate}
                            onChange={setNewFeatureStartDate}
                            disabled={saving}
                            placeholder="Tgl mulai"
                          />
                        </div>
                        <div className="feature-date-field">
                          <Label>Tenggat <small>Opsional</small></Label>
                          <DatePicker
                            value={newFeatureDueDate}
                            onChange={setNewFeatureDueDate}
                            disabled={saving}
                            placeholder="Tgl tenggat"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="unstyled"
                      size="none"
                      className="feature-notes-toggle"
                      onClick={() => setShowNewDetails(true)}
                    >
                      + Tambah jadwal / catatan fitur
                    </Button>
                  )}
                </div>
              )}

              {featureError && <p className="form-error" role="alert">{featureError}</p>}
            </div>

            <div className="field">
              <Label htmlFor="work-notes">
                Catatan <small>Opsional</small>
              </Label>
              <Textarea
                id="work-notes"
                name="notes"
                rows={3}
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
            “{work.title}”{(work.features?.length ?? 0) > 0 ? ` beserta ${work.features!.length} fiturnya` : ""} akan dihapus secara permanen.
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
