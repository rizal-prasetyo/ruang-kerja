"use client";

import Link from "next/link";
import { useRef, useState, type DragEvent } from "react";
import {
  Building2, CalendarDays, Check, ChevronDown, Circle, CircleCheck, CirclePause, CirclePlay, CircleX, FilePen, GripVertical,
  Lock, MoreHorizontal, Plus, Trash2, UserRound, Users,
} from "lucide-react";
import { FeatureDetailsList, FeatureProgressMeter } from "@/components/feature-progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuItemIndicator,
  DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar, UserChipList } from "@/components/user-chips";
import { localDateKey, statusLabels, statuses, workFeatureProgressOf, type Status, type UserSummary, type Work, type WorkFeature } from "@/lib/work";

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };
const MOBILE_COLUMN_PREVIEW = 5;
const dueFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function WorkKanban({
  work,
  users,
  activeFilter,
  busy,
  today,
  onStatus,
  onFeatureStatus,
  onOpenAttachments,
  onToggleAssignee,
  onAddInStatus,
  onEdit,
  onDelete,
  onClearStatusFilter,
}: {
  work: Work[];
  users: UserSummary[];
  activeFilter: "all" | Status;
  busy: boolean;
  today?: Date;
  onStatus: (item: Work, status: Status) => void;
  onFeatureStatus: (item: Work, featureId: string, status: Status) => void;
  onOpenAttachments?: (item: Work, feature: WorkFeature) => void;
  onToggleAssignee: (item: Work, userId: string) => void;
  onAddInStatus: (status: Status, trigger: HTMLElement) => void;
  onEdit: (item: Work, trigger: HTMLElement) => void;
  onDelete: (item: Work, trigger: HTMLElement) => void;
  onClearStatusFilter: () => void;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<Status | null>(null);
  const [collapsedCols, setCollapsedCols] = useState<Partial<Record<Status, boolean>>>({});
  const [expandedCols, setExpandedCols] = useState<Partial<Record<Status, boolean>>>({});

  function toggleCollapse(status: Status) {
    setCollapsedCols((prev) => ({ ...prev, [status]: !prev[status] }));
  }

  function toggleExpand(status: Status) {
    setExpandedCols((prev) => ({ ...prev, [status]: !prev[status] }));
  }

  const visibleStatuses: readonly Status[] = activeFilter === "all" ? statuses : [activeFilter];
  const singleColumn = visibleStatuses.length === 1;
  const todayKey = today ? localDateKey(today) : null;
  const draggedItem = draggingId ? work.find((item) => item.id === draggingId) : undefined;

  const grouped: Record<Status, Work[]> = { todo: [], doing: [], pending: [], done: [], canceled: [] };
  for (const item of work) grouped[item.status].push(item);

  function handleDragStart(event: DragEvent<HTMLElement>, item: Work) {
    if (busy || workFeatureProgressOf(item) !== null) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.id);
    setDraggingId(item.id);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverStatus(null);
  }

  function handleColumnDragOver(event: DragEvent<HTMLElement>, status: Status) {
    if (busy) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (!draggedItem || draggedItem.status !== status) {
      if (dragOverStatus !== status) setDragOverStatus(status);
    } else if (dragOverStatus !== null) {
      setDragOverStatus(null);
    }
  }

  function handleColumnDragLeave(event: DragEvent<HTMLElement>, status: Status) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      if (dragOverStatus === status) setDragOverStatus(null);
    }
  }

  function handleColumnDrop(event: DragEvent<HTMLElement>, status: Status) {
    event.preventDefault();
    if (busy) return;
    const id = draggingId ?? event.dataTransfer.getData("text/plain");
    setDraggingId(null);
    setDragOverStatus(null);
    if (!id) return;
    const item = work.find((entry) => entry.id === id);
    if (item && workFeatureProgressOf(item) === null && item.status !== status) {
      onStatus(item, status);
    }
  }

  return (
    <div className="kanban-board-scroll" tabIndex={0} role="region" aria-label="Papan Kanban">
      <div className={`kanban-board${singleColumn ? " kanban-board-single" : ""}`}>
        {visibleStatuses.map((status) => {
          const Icon = statusIcons[status];
          const items = grouped[status];
          const isDropTarget = dragOverStatus === status && draggedItem?.status !== status;
          const isCollapsed = !!collapsedCols[status];
          const isExpanded = !!expandedCols[status] || singleColumn;
          const hiddenOnMobile = Math.max(0, items.length - MOBILE_COLUMN_PREVIEW);

          return (
            <section
              key={status}
              className={`kanban-column tone-${status}${isDropTarget ? " is-drop-target" : ""}${isCollapsed ? " is-collapsed" : ""}${isExpanded ? " is-expanded" : ""}`}
              aria-labelledby={`kanban-col-${status}`}
              onDragOver={(event) => handleColumnDragOver(event, status)}
              onDragLeave={(event) => handleColumnDragLeave(event, status)}
              onDrop={(event) => handleColumnDrop(event, status)}
            >
              <header className="kanban-column-head">
                <div className="kanban-column-title">
                  <span className="kanban-column-icon" aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  <h3 id={`kanban-col-${status}`}>{statusLabels[status]}</h3>
                  <Badge className="kanban-column-count" aria-label={`${items.length} pekerjaan`}>
                    {items.length}
                  </Badge>
                </div>
                <div className="kanban-column-actions">
                  {singleColumn && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="kanban-show-all"
                      onClick={onClearStatusFilter}
                    >
                      Semua kolom
                    </Button>
                  )}
                  <Button
                    variant="unstyled"
                    size="none"
                    className="kanban-add-btn"
                    disabled={busy}
                    aria-label={`Tambah pekerjaan di ${statusLabels[status]}`}
                    title={`Tambah pekerjaan di ${statusLabels[status]}`}
                    onClick={(event) => onAddInStatus(status, event.currentTarget)}
                  >
                    <Plus size={15} aria-hidden="true" />
                  </Button>
                  <Button
                    variant="unstyled"
                    size="none"
                    className="kanban-collapse-btn"
                    aria-expanded={!isCollapsed}
                    aria-controls={`kanban-list-${status}`}
                    aria-label={`${isCollapsed ? "Buka" : "Lipat"} kolom ${statusLabels[status]}`}
                    onClick={() => toggleCollapse(status)}
                  >
                    <ChevronDown size={15} aria-hidden="true" />
                  </Button>
                </div>
              </header>

              {isDropTarget && (
                <div className="kanban-drop-hint" role="status">
                  Lepaskan untuk pindah ke {statusLabels[status]}
                </div>
              )}

              {items.length > 0 ? (
                <div id={`kanban-list-${status}`} className="kanban-column-body">
                  <ul className="kanban-cards">
                    {items.map((item) => {
                      const overdue = !!todayKey && item.status !== "done" && item.status !== "canceled" && !!item.dueDate && item.dueDate < todayKey;
                      return (
                        <li key={item.id}>
                          <KanbanCard
                            item={item}
                            users={users}
                            busy={busy}
                            overdue={overdue}
                            dragging={draggingId === item.id}
                            onDragStart={(event) => handleDragStart(event, item)}
                            onDragEnd={handleDragEnd}
                            onStatus={(next) => onStatus(item, next)}
                            onFeatureStatus={(featureId, next) => onFeatureStatus(item, featureId, next)}
                            onOpenAttachments={onOpenAttachments ? (feature) => onOpenAttachments(item, feature) : undefined}
                            onToggleAssignee={(userId) => onToggleAssignee(item, userId)}
                            onEdit={(trigger) => onEdit(item, trigger)}
                            onDelete={(trigger) => onDelete(item, trigger)}
                          />
                        </li>
                      );
                    })}
                  </ul>
                  {hiddenOnMobile > 0 && (
                    <Button
                      variant="unstyled"
                      size="none"
                      className="kanban-more-btn"
                      onClick={() => toggleExpand(status)}
                    >
                      {isExpanded ? "Ringkas daftar" : `Tampilkan ${hiddenOnMobile} pekerjaan lainnya`}
                    </Button>
                  )}
                </div>
              ) : (
                <div id={`kanban-list-${status}`} className="kanban-column-empty">
                  <span>{isDropTarget ? "Lepaskan di sini" : busy ? "Kosong" : "Belum ada pekerjaan"}</span>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function KanbanCard({
  item,
  users,
  busy,
  overdue,
  dragging,
  onDragStart,
  onDragEnd,
  onStatus,
  onFeatureStatus,
  onOpenAttachments,
  onToggleAssignee,
  onEdit,
  onDelete,
}: {
  item: Work;
  users: UserSummary[];
  busy: boolean;
  overdue: boolean;
  dragging: boolean;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onStatus: (status: Status) => void;
  onFeatureStatus: (featureId: string, status: Status) => void;
  onOpenAttachments?: (feature: WorkFeature) => void;
  onToggleAssignee: (userId: string) => void;
  onEdit: (trigger: HTMLElement) => void;
  onDelete: (trigger: HTMLElement) => void;
}) {
  const menuButton = useRef<HTMLButtonElement>(null);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const assignees = item.assignees ?? [];
  const assigneeIds = new Set(assignees.map((user) => user.id));
  const features = item.features ?? [];
  const featureProgress = workFeatureProgressOf(item);
  const statusLocked = featureProgress !== null;
  const detailId = `kanban-features-${item.id}`;

  return (
    <article
      className={`kanban-card${dragging ? " is-dragging" : ""}${busy ? " is-readonly" : ""}`}
      draggable={!busy && !statusLocked}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="kanban-card-head">
        {!busy && !statusLocked && (
          <span className="kanban-drag-handle" aria-hidden="true">
            <GripVertical size={14} />
          </span>
        )}
        {statusLocked && (
          <span className="kanban-lock-indicator" title="Status otomatis dari fitur" aria-hidden="true">
            <Lock size={12} />
          </span>
        )}
        <Button
          variant="unstyled"
          size="none"
          className="kanban-card-title"
          onClick={(event) => onEdit(event.currentTarget)}
        >
          {item.title}
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              ref={menuButton}
              variant="unstyled"
              size="none"
              className="kanban-card-menu"
              aria-label={`Aksi untuk ${item.title}`}
            >
              <MoreHorizontal size={15} aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => { if (menuButton.current) onEdit(menuButton.current); }}>
              <FilePen size={15} />{busy ? "Lihat detail" : "Edit pekerjaan"}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="menu-separator" />
            <DropdownMenuLabel className="menu-label">
              {statusLocked ? "Status (otomatis dari fitur)" : "Pindah ke status"}
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={item.status}
              onValueChange={(value) => {
                if (!busy && !statusLocked && statuses.some((status) => status === value)) onStatus(value as Status);
              }}
            >
              {statuses.map((status) => {
                const Icon = statusIcons[status];
                return (
                  <DropdownMenuRadioItem
                    key={status}
                    value={status}
                    disabled={busy || statusLocked}
                    className={`tone-${status}`}
                  >
                    <Icon className="menu-status-icon" size={15} />
                    {statusLabels[status]}
                    <DropdownMenuItemIndicator className="menu-indicator">
                      <Check size={14} />
                    </DropdownMenuItemIndicator>
                  </DropdownMenuRadioItem>
                );
              })}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator className="menu-separator" />
            <DropdownMenuItem
              className="menu-danger"
              disabled={busy}
              onSelect={() => { if (menuButton.current) onDelete(menuButton.current); }}
            >
              <Trash2 size={15} />Hapus pekerjaan
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {item.client && (
        <Badge className="client-badge" title={`Client: ${item.client.name}`}>
          <Building2 size={11} aria-hidden="true" />
          <span>{item.client.name}</span>
        </Badge>
      )}

      {item.notes && <p className="kanban-card-notes">{item.notes}</p>}

      {featureProgress && (
        <div className="feature-meter-group">
          <FeatureProgressMeter
            progress={featureProgress}
            compact
            expanded={featuresOpen}
            controlsId={detailId}
            onToggle={() => setFeaturesOpen((open) => !open)}
          />
          {featuresOpen && features.length > 0 && (
            <FeatureDetailsList
              id={detailId}
              features={features}
              progress={featureProgress}
              busy={busy}
              compact
              onFeatureStatus={onFeatureStatus}
              onOpenAttachments={onOpenAttachments}
            />
          )}
        </div>
      )}

      <div className="kanban-card-footer">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="unstyled"
              size="none"
              className="kanban-assignee-trigger"
              disabled={busy}
              aria-label={assignees.length
                ? `${assignees.map((user) => user.name).join(", ")} — ubah penanggung jawab ${item.title}`
                : `Pilih user untuk ${item.title}`}
            >
              {assignees.length ? (
                <UserChipList users={assignees} limit={1} />
              ) : (
                <span className="assignee-placeholder">
                  <UserRound size={12} aria-hidden="true" />Pilih user
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="user-menu-content">
            <DropdownMenuLabel className="menu-label">Penanggung jawab</DropdownMenuLabel>
            {users.length ? users.map((user) => (
              <DropdownMenuCheckboxItem
                key={user.id}
                checked={assigneeIds.has(user.id)}
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={() => onToggleAssignee(user.id)}
              >
                <UserAvatar user={user} size="xs" />
                <span className="menu-user-name">{user.name}</span>
                <DropdownMenuItemIndicator className="menu-indicator">
                  <Check size={15} />
                </DropdownMenuItemIndicator>
              </DropdownMenuCheckboxItem>
            )) : (
              <div className="menu-empty-note">Belum ada user di Master User.</div>
            )}
            <DropdownMenuSeparator className="menu-separator" />
            <DropdownMenuItem asChild>
              <Link href="/users" className="menu-manage-link">
                <Users size={15} aria-hidden="true" />Kelola Master User
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {item.dueDate && (
          <span className={`kanban-card-due${overdue ? " overdue" : ""}`}>
            <CalendarDays size={12} aria-hidden="true" />
            <time dateTime={item.dueDate}>{dueFormat.format(new Date(`${item.dueDate}T00:00:00Z`))}</time>
            {overdue && <span className="sr-only">, lewat tenggat</span>}
          </span>
        )}
      </div>
    </article>
  );
}
