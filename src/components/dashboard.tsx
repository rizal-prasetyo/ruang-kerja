"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownUp, CalendarDays, Check, ChevronDown, ChevronRight, Circle, CircleAlert, CircleCheck, CirclePause,
  CirclePlay, CircleX, ClipboardList, Columns3, FilePen, History, LayoutGrid, List, ListTodo, MoreHorizontal, Plus,
  Search, Trash2, UserRound, Users, WifiOff, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuItemIndicator,
  DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { InstallApp } from "@/components/install-app";
import { UserAvatar, UserChipList } from "@/components/user-chips";
import { DeleteWorkDialog, WorkEditor } from "@/components/work-dialog";
import { WorkKanban } from "@/components/work-kanban";
import { WorkTimeline, type TimelineMode } from "@/components/work-timeline";
import { useUsers } from "@/components/use-users";
import { useWork } from "@/components/use-work";
import { withBasePath } from "@/lib/base-path";
import { localDateKey, statusLabels, statuses, type Status, type UserSummary, type Work } from "@/lib/work";

type Filter = "all" | Status;
type UserFilter = "all" | "unassigned" | string;
type Sort = keyof typeof sortLabels;
type EditState = { work?: Work; initialStatus: Status };

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };
const sortLabels = { newest: "Terbaru", oldest: "Terlama", due: "Tenggat terdekat" };
const fullDate = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const dueFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function sortWork(a: Work, b: Work, sort: Sort) {
  const createdOrder = b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
  if (sort === "oldest") return -createdOrder;
  if (sort === "due") {
    if (!a.dueDate) return b.dueDate ? 1 : createdOrder;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate) || createdOrder;
  }
  return createdOrder;
}

function HeroArtwork() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-orbit orbit-outer" />
      <div className="hero-orbit orbit-middle" />
      <div className="hero-orbit orbit-inner" />
      <div className="hero-spark spark-one" />
      <div className="hero-spark spark-two" />
      <div className="hero-spark spark-three" />
      <div className="art-sheets">
        <div className="art-sheet art-sheet-back"><span /><i /><i /></div>
        <div className="art-sheet art-sheet-middle"><span /><i /><i /></div>
        <div className="art-sheet art-sheet-front"><span><Check size={24} strokeWidth={2.5} /></span><i /><i /></div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { work, state, saving, notice, mutate, refresh } = useWork();
  const { users, refresh: refreshUsers } = useUsers();
  const [filter, setFilter] = useState<Filter>("all");
  const [userFilter, setUserFilter] = useState<UserFilter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<"list" | "kanban" | "timeline">("list");
  const [timelineMode, setTimelineMode] = useState<TimelineMode>("compact");
  const [editor, setEditor] = useState<EditState>();
  const [deleting, setDeleting] = useState<Work>();
  const [actionError, setActionError] = useState("");
  const [today, setToday] = useState<Date>();
  const returnFocus = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateDate = () => setToday(new Date());
    updateDate();
    const timer = setInterval(updateDate, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramView = params.get("view");
    if (paramView === "timeline" || paramView === "kanban") setView(paramView);
    if (params.get("mode") === "card") setTimelineMode("card");
  }, []);

  const list = work ?? [];
  const userList = users ?? [];
  const ready = state === "ready";
  const busy = saving || !ready;
  const counts = { todo: 0, doing: 0, pending: 0, done: 0, canceled: 0 };
  for (const item of list) counts[item.status] += 1;

  const percent = list.length ? Math.round(counts.done / list.length * 100) : 0;
  const searchTerm = query.trim().toLocaleLowerCase("id");
  const selectedUser = userFilter !== "all" && userFilter !== "unassigned"
    ? userList.find((user) => user.id === userFilter)
    : undefined;

  const visible = list.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    const assignees = item.assignees ?? [];
    if (userFilter === "unassigned" && assignees.length > 0) return false;
    if (userFilter !== "all" && userFilter !== "unassigned" && !assignees.some((user) => user.id === userFilter)) {
      return false;
    }
    if (!searchTerm) return true;
    return [item.title, item.notes, ...assignees.map((user) => user.name)]
      .some((text) => text.toLocaleLowerCase("id").includes(searchTerm));
  });
  if (view === "list" || view === "kanban") visible.sort((a, b) => sortWork(a, b, sort));

  function selectFilter(next: Filter) {
    setFilter(next);
    setActionError("");
  }

  function openEditor(work?: Work, trigger?: HTMLElement, statusOverride?: Status) {
    returnFocus.current = trigger ?? addButton.current;
    setEditor({ work, initialStatus: statusOverride ?? (filter === "all" ? "todo" : filter) });
  }

  async function updateStatus(item: Work, status: Status) {
    if (status === item.status || busy) return;
    setActionError("");
    try {
      await mutate("PATCH", item.id, { status });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Status gagal diperbarui. Coba lagi.");
    }
  }

  async function toggleAssignee(item: Work, userId: string) {
    if (busy) return;
    setActionError("");
    const current = (item.assignees ?? []).map((user) => user.id);
    const next = current.includes(userId)
      ? current.filter((id) => id !== userId)
      : [...current, userId];
    try {
      await mutate("PATCH", item.id, { assigneeIds: next });
      void refreshUsers();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Penanggung jawab gagal diperbarui. Coba lagi.");
    }
  }

  const hasFilters = filter !== "all" || userFilter !== "all";
  const emptyTitle = searchTerm ? "Pekerjaan tidak ditemukan" :
    list.length === 0 ? "Belum ada pekerjaan" : "Tidak ada pekerjaan yang cocok";
  const emptyDescription = searchTerm ? "Coba kata kunci lain atau hapus pencarian." :
    list.length === 0 ? "Tambahkan pekerjaan pertama untuk mulai mencatat progres." :
      "Ubah filter status atau penanggung jawab untuk melihat pekerjaan lain.";
  const userFilterLabel = userFilter === "all" ? "Semua user" :
    userFilter === "unassigned" ? "Tanpa user" : (selectedUser?.name ?? "User");

  return (
    <div className="workspace">
      <a className="skip-link" href="#work-list">Lewati ke daftar pekerjaan</a>
      <aside className="sidebar">
        <button className="brand" onClick={() => { selectFilter("all"); setUserFilter("all"); setQuery(""); }}>
          <img src={withBasePath("/logo.svg")} width="38" height="38" alt="" />
          <span>Ruangkerja</span>
        </button>
        <div className="sidebar-body">
          <div className="sidebar-nav-groups">
            <nav className="navigation navigation-pages" aria-label="Menu utama">
              <p className="nav-label">Menu</p>
              <div className="nav-pages">
                <Link className="nav-choice" href="/" aria-current="page">
                  <ListTodo size={18} aria-hidden="true" />
                  <span>Pekerjaan</span>
                  <span className="nav-count">{work ? list.length : "–"}</span>
                </Link>
                <Link className="nav-choice" href="/users">
                  <Users size={18} aria-hidden="true" />
                  <span>Master User</span>
                  <span className="nav-count">{users ? userList.length : "–"}</span>
                </Link>
              </div>
            </nav>

            <nav className="navigation" aria-label="Filter pekerjaan">
              <p className="nav-label">Filter status</p>
              <button type="button" aria-pressed={filter === "all"} className="nav-choice nav-all" onClick={() => selectFilter("all")}>
                <ClipboardList size={18} aria-hidden="true" />
                <span>Semua status</span><span className="nav-count">{work ? list.length : "–"}</span>
              </button>
              <div className="nav-statuses">
                {statuses.map((status) => {
                  const Icon = statusIcons[status];
                  return <button type="button" key={status} aria-pressed={filter === status}
                    className={`nav-choice tone-${status}`} onClick={() => selectFilter(status)}>
                    <Icon size={18} aria-hidden="true" /><span>{statusLabels[status]}</span>
                    <span className="nav-count">{work ? counts[status] : "–"}</span>
                  </button>;
                })}
              </div>
            </nav>
          </div>
          <div className="sidebar-progress">
            <div className="progress-name"><CircleCheck size={16} aria-hidden="true" />Progres keseluruhan</div>
            <div className="progress-track" role="progressbar" aria-label="Pekerjaan selesai" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${percent}%` }} />
            </div>
            <span>{work ? `${counts.done} dari ${list.length} selesai` : "Memuat progres…"}</span>
          </div>
        </div>
      </aside>

      <div className="page">
        <header className="topbar">
          <div className="breadcrumb"><span>Ruangkerja</span><ChevronRight size={15} aria-hidden="true" /><strong>Pekerjaan</strong></div>
          <div className="top-actions">
            <span className="today"><CalendarDays size={16} aria-hidden="true" />{today ? fullDate.format(today) : ""}</span>
            <InstallApp />
          </div>
        </header>
        <div className="mobile-nav-bar">
          <nav className="mobile-nav" aria-label="Pindah halaman">
            <Link href="/" className="mobile-nav-link" aria-current="page">Pekerjaan</Link>
            <Link href="/users" className="mobile-nav-link">Master User</Link>
          </nav>
        </div>
        <main className="page-content">
          <section className="hero" aria-labelledby="main-heading">
            <div className="hero-copy">
              <h1 id="main-heading">Pekerjaan saya</h1>
              <p>Catat pekerjaan dan pantau progresnya dalam satu tempat.</p>
            </div>
            <HeroArtwork />
          </section>

          <section className="status-grid" aria-label="Ringkasan status">
            {statuses.map((status) => {
              const Icon = statusIcons[status];
              return (
                <button type="button" key={status} aria-pressed={filter === status} className={`status-card tone-${status}`}
                  onClick={() => selectFilter(filter === status ? "all" : status)}>
                  <span className="status-icon"><Icon size={21} aria-hidden="true" /></span>
                  <span className="status-card-data">
                    <span className="status-label">{statusLabels[status]}</span>
                    <strong>{work ? counts[status] : "–"}</strong>
                  </span>
                </button>
              );
            })}
          </section>

          <section id="work-list" className="list-section" aria-labelledby="list-heading" tabIndex={-1}>
            <div className="list-top">
              <div>
                <h2 id="list-heading">
                  {view === "timeline" ? "Timeline pekerjaan" : view === "kanban" ? "Papan Kanban" : "Daftar pekerjaan"}
                </h2>
                <p>{work ? `${list.length} pekerjaan tercatat` : "Catatan pekerjaan Anda"}</p>
              </div>
              <Button ref={addButton} className="add-button" disabled={busy} onClick={(event) => openEditor(undefined, event.currentTarget)}>
                <Plus aria-hidden="true" />Tambah pekerjaan
              </Button>
            </div>

            {(state === "offline" || state === "error") && (
              <div className="status-banner" role="status">
                {state === "offline" ? <WifiOff size={18} /> : <CircleAlert size={18} />}
                <span>{state === "offline"
                  ? (work ? "Server tidak terhubung. Menampilkan daftar terakhir yang tersimpan." : "Server tidak terhubung. Daftar belum tersimpan di browser ini.")
                  : "Daftar gagal dimuat. Coba sambungkan kembali ke penyimpanan."}</span>
                <Button size="sm" variant="outline" onClick={() => { void refresh(); void refreshUsers(); }}>Coba lagi</Button>
              </div>
            )}
            {actionError && <p className="status-banner" role="alert"><CircleAlert size={18} />{actionError}</p>}

            <div className="list-panel" aria-busy={state === "loading"}>
              <div className="list-toolbar">
                <div className="view-switch" role="group" aria-label="Tampilan pekerjaan">
                  <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
                    <ListTodo size={16} aria-hidden="true" />Daftar
                  </button>
                  <button type="button" aria-pressed={view === "kanban"} onClick={() => setView("kanban")}>
                    <Columns3 size={16} aria-hidden="true" />Kanban
                  </button>
                  <button type="button" aria-pressed={view === "timeline"} onClick={() => setView("timeline")}>
                    <History size={16} aria-hidden="true" />Timeline
                  </button>
                </div>
                {view === "timeline" && (
                  <div className="view-switch timeline-switch" role="group" aria-label="Mode tampilan timeline">
                    <button type="button" aria-pressed={timelineMode === "compact"} onClick={() => setTimelineMode("compact")}>
                      <List size={15} aria-hidden="true" />Ringkas
                    </button>
                    <button type="button" aria-pressed={timelineMode === "card"} onClick={() => setTimelineMode("card")}>
                      <LayoutGrid size={15} aria-hidden="true" />Card
                    </button>
                  </div>
                )}
                <div className="search-box">
                  <Search size={17} aria-hidden="true" />
                  <Input aria-label="Cari pekerjaan" placeholder="Cari pekerjaan…" type="search" value={query}
                    onChange={(event) => setQuery(event.target.value)} />
                </div>
                <div className="toolbar-right">
                  {filter !== "all" && <button type="button" className={`filter-pill tone-${filter}`}
                    onClick={() => selectFilter("all")} aria-label={`Hapus filter ${statusLabels[filter]}`}>
                    {statusLabels[filter]}<X size={14} aria-hidden="true" />
                  </button>}
                  {userFilter !== "all" && <button type="button" className="filter-pill filter-pill-user"
                    onClick={() => setUserFilter("all")} aria-label={`Hapus filter user ${userFilterLabel}`}>
                    <UserRound size={13} aria-hidden="true" />
                    <span className="filter-pill-text">{userFilterLabel}</span>
                    <X size={14} aria-hidden="true" />
                  </button>}
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" aria-label={`Filter user: ${userFilterLabel}`} className="sort-button">
                        <Users aria-hidden="true" /><span className="user-filter-text">{userFilterLabel}</span><ChevronDown className="sort-caret" aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="user-menu-content">
                      <DropdownMenuLabel className="menu-label">Filter penanggung jawab</DropdownMenuLabel>
                      <DropdownMenuRadioGroup value={userFilter} onValueChange={(value) => setUserFilter(value)}>
                        <DropdownMenuRadioItem value="all">
                          Semua user<DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="unassigned">
                          Tanpa user<DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                        </DropdownMenuRadioItem>
                        {userList.length > 0 && <DropdownMenuSeparator className="menu-separator" />}
                        {userList.map((user) => (
                          <DropdownMenuRadioItem key={user.id} value={user.id}>
                            <UserAvatar user={user} size="xs" />
                            <span className="menu-user-name">{user.name}</span>
                            <DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                      <DropdownMenuSeparator className="menu-separator" />
                      <DropdownMenuItem asChild>
                        <Link href="/users" className="menu-manage-link">
                          <Users size={15} aria-hidden="true" />Kelola Master User
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {(view === "list" || view === "kanban") && <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" aria-label={`Urutkan pekerjaan: ${sortLabels[sort]}`} className="sort-button">
                        <ArrowDownUp aria-hidden="true" /><span>{sortLabels[sort]}</span><ChevronDown className="sort-caret" aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel className="menu-label">Urutkan berdasarkan</DropdownMenuLabel>
                      <DropdownMenuRadioGroup value={sort} onValueChange={(value) => setSort(value as Sort)}>
                        {(Object.keys(sortLabels) as Sort[]).map((value) => (
                          <DropdownMenuRadioItem key={value} value={value}>
                            {sortLabels[value]}<DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>}
                </div>
              </div>

              {state === "loading" ? (
                <div className="list-loading" role="status">
                  <span className="sr-only">Memuat daftar pekerjaan</span>
                  {[1, 2, 3].map((row) => <div className="skeleton-row" key={row}><i /><i /><i /></div>)}
                </div>
              ) : visible.length && view === "timeline" ? (
                <WorkTimeline work={visible} mode={timelineMode} today={today} onOpen={openEditor} />
              ) : visible.length && view === "kanban" ? (
                <WorkKanban
                  work={visible}
                  users={userList}
                  activeFilter={filter}
                  busy={busy}
                  today={today}
                  onStatus={(item, status) => void updateStatus(item, status)}
                  onToggleAssignee={(item, userId) => void toggleAssignee(item, userId)}
                  onAddInStatus={(status, trigger) => openEditor(undefined, trigger, status)}
                  onEdit={(item, trigger) => openEditor(item, trigger)}
                  onDelete={(item, trigger) => { returnFocus.current = trigger; setDeleting(item); }}
                  onClearStatusFilter={() => selectFilter("all")}
                />
              ) : visible.length ? (
                <table className="work-table">
                  <thead>
                    <tr>
                      <th scope="col" className="completion-column"><span className="sr-only">Tandai selesai</span></th>
                      <th scope="col">Pekerjaan</th>
                      <th scope="col" className="assignee-column">User</th>
                      <th scope="col" className="status-column">Status</th>
                      <th scope="col" className="due-column">Tenggat</th>
                      <th scope="col" className="action-column"><span className="sr-only">Aksi</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((item) => (
                      <WorkRow key={item.id} item={item} users={userList} busy={busy}
                        overdue={!!today && item.status !== "done" && item.status !== "canceled" && !!item.dueDate && item.dueDate < localDateKey(today)}
                        onStatus={(status) => void updateStatus(item, status)}
                        onToggleAssignee={(userId) => void toggleAssignee(item, userId)}
                        onEdit={(trigger) => openEditor(item, trigger)}
                        onDelete={(trigger) => { returnFocus.current = trigger; setDeleting(item); }} />
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <div className="empty-visual" aria-hidden="true">
                    <span className="empty-tile tile-back" /><span className="empty-tile tile-front">
                      {searchTerm ? <Search size={28} /> : !work ? <WifiOff size={27} /> :
                        view === "timeline" ? <History size={29} /> :
                        view === "kanban" ? <Columns3 size={29} /> : <ClipboardList size={29} />}
                    </span>
                    <span className="empty-spark" />
                  </div>
                  <h3>{work ? emptyTitle : "Daftar belum tersedia"}</h3>
                  <p>{work ? emptyDescription : "Coba lagi setelah server terhubung."}</p>
                  {(query || hasFilters) && (
                    <Button size="sm" variant="outline" onClick={() => { setQuery(""); selectFilter("all"); setUserFilter("all"); }}>
                      Reset pencarian & filter
                    </Button>
                  )}
                </div>
              )}
              <div className="list-footer">
                <span>{work ? `${visible.length} dari ${list.length} pekerjaan` : "—"}</span>
                {!hasFilters && <span className="footer-filter">Semua status & user</span>}
              </div>
            </div>
          </section>
        </main>
      </div>

      {editor && <WorkEditor work={editor.work} initialStatus={editor.initialStatus} users={userList} readOnly={!ready} saving={saving}
        onClose={() => { setEditor(undefined); requestAnimationFrame(() => {
          if (!returnFocus.current?.isConnected) addButton.current?.focus();
        }); }}
        returnFocus={returnFocus} onSave={async (input) => {
          setActionError("");
          await mutate(editor.work ? "PUT" : "POST", editor.work?.id ?? null, input);
          void refreshUsers();
          if (!editor.work) {
            setQuery("");
            if (filter !== "all" && filter !== input.status) selectFilter(input.status);
            if (userFilter === "unassigned" && (input.assigneeIds?.length ?? 0) > 0) setUserFilter("all");
            if (userFilter !== "all" && userFilter !== "unassigned" && !(input.assigneeIds ?? []).includes(userFilter)) {
              setUserFilter("all");
            }
          }
        }} />}
      {deleting && <DeleteWorkDialog work={deleting} saving={saving} onClose={() => {
        setDeleting(undefined);
        requestAnimationFrame(() => {
          if (returnFocus.current?.isConnected) returnFocus.current.focus();
          else addButton.current?.focus();
        });
      }} onDelete={async () => {
        await mutate("DELETE", deleting.id);
        void refreshUsers();
      }} />}
      <div className="toast-area" role="status" aria-live="polite">
        {notice && <div className="toast"><CircleCheck size={19} aria-hidden="true" />{notice}</div>}
      </div>
    </div>
  );
}

function WorkRow({ item, users, busy, overdue, onStatus, onToggleAssignee, onEdit, onDelete }: {
  item: Work;
  users: UserSummary[];
  busy: boolean;
  overdue: boolean;
  onStatus: (status: Status) => void;
  onToggleAssignee: (userId: string) => void;
  onEdit: (trigger: HTMLElement) => void;
  onDelete: (trigger: HTMLElement) => void;
}) {
  const StatusIcon = statusIcons[item.status];
  const menuButton = useRef<HTMLButtonElement>(null);
  const done = item.status === "done";
  const assignees = item.assignees ?? [];
  const assigneeIds = new Set(assignees.map((user) => user.id));

  return (
    <tr>
      <td className="completion-cell">
        <button type="button" className="completion-button" aria-label={`Status selesai untuk ${item.title}`}
          aria-pressed={done} disabled={busy} onClick={() => onStatus(done ? "todo" : "done")}>
          {done && <Check size={13} strokeWidth={2.8} aria-hidden="true" />}
        </button>
      </td>
      <td className="work-name">
        <button type="button" className="work-link" onClick={(event) => onEdit(event.currentTarget)}>{item.title}</button>
        {item.notes && <span className="work-notes">{item.notes}</span>}
      </td>
      <td className="assignee-cell">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className="assignee-trigger" disabled={busy}
              aria-label={`Ubah penanggung jawab ${item.title}: ${assignees.length ? assignees.map((user) => user.name).join(", ") : "Tanpa user"}`}>
              {assignees.length ? (
                <UserChipList users={assignees} limit={2} />
              ) : (
                <span className="assignee-placeholder"><UserRound size={13} aria-hidden="true" />Pilih user</span>
              )}
            </button>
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
                <DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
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
      </td>
      <td className="status-cell">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className={`status-trigger tone-${item.status}`} disabled={busy}
              aria-label={`Ubah status ${item.title}: ${statusLabels[item.status]}`}>
              <StatusIcon size={14} aria-hidden="true" />{statusLabels[item.status]}<ChevronDown size={13} aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel className="menu-label">Ubah status</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={item.status} onValueChange={(value) => { if (statuses.some((status) => status === value)) onStatus(value as Status); }}>
              {statuses.map((status) => {
                const Icon = statusIcons[status];
                return <DropdownMenuRadioItem key={status} value={status} className={`tone-${status}`}>
                  <Icon className="menu-status-icon" size={16} />{statusLabels[status]}
                  <DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                </DropdownMenuRadioItem>;
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
      <td className={`due-cell${overdue ? " overdue" : ""}`}>
        {item.dueDate ? <><CalendarDays size={15} aria-hidden="true" /><time dateTime={item.dueDate}>{dueFormat.format(new Date(`${item.dueDate}T00:00:00Z`))}</time>
          {overdue && <span className="sr-only">, lewat tenggat</span>}</> : <span aria-label="Tanpa tenggat">—</span>}
      </td>
      <td className="action-cell">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button ref={menuButton} size="icon" variant="ghost" aria-label={`Aksi untuk ${item.title}`}>
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => { if (menuButton.current) onEdit(menuButton.current); }}>
              <FilePen size={16} />{busy ? "Lihat detail" : "Edit pekerjaan"}
            </DropdownMenuItem>
            <DropdownMenuItem className="menu-danger" disabled={busy} onSelect={() => { if (menuButton.current) onDelete(menuButton.current); }}>
              <Trash2 size={16} />Hapus pekerjaan
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}
