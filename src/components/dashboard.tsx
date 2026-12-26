"use client";

import Link from "next/link";
import { Fragment, useDeferredValue, useEffect, useRef, useState } from "react";
import {
  ArrowDownUp, Building2, CalendarClock, CalendarDays, CalendarRange, Check, ChevronDown, ChevronRight, Circle, CircleCheck, CirclePause,
  CirclePlay, CircleX, ClipboardList, Columns3, FilePen, History, LayoutGrid, List, ListTodo, Lock, Maximize2, Minimize2, MoreHorizontal, Plus,
  Search, Trash2, UserRound, Users, WifiOff,
} from "lucide-react";
import { Badge, FilterPill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuItemIndicator,
  DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, ListSkeleton, StatusBanner, ToastRegion } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { InstallApp } from "@/components/install-app";
import { FeatureAttachmentsDialog } from "@/components/feature-attachments";
import { FeatureDetailsList, FeatureProgressMeter } from "@/components/feature-progress";
import { UserAvatar, UserChipList } from "@/components/user-chips";
import { DeleteWorkDialog, WorkEditor } from "@/components/work-dialog";
import { WorkKanban } from "@/components/work-kanban";
import { WorkTimetable } from "@/components/work-timetable";
import { collectTimelineEntries, WorkTimeline, type TimelineMode } from "@/components/work-timeline";
import { useClients } from "@/components/use-clients";
import { useUsers } from "@/components/use-users";
import { useWork } from "@/components/use-work";
import { withBasePath } from "@/lib/base-path";
import {
  dateKeyInRange,
  defaultDateFilter,
  formatPeriodLabel,
  isDateFilterActive,
  resolveDateRange,
  type DatePeriodFilter,
} from "@/lib/date-filter";
import { localDateKey, statusLabels, statuses, workFeatureProgressOf, type Status, type UserSummary, type Work, type WorkFeature } from "@/lib/work";

type Filter = "all" | Status;
type ClientFilter = "all" | "unassigned" | string;
type UserFilter = "all" | "unassigned" | string;
type Sort = keyof typeof sortLabels;
type EditState = { work?: Work; initialStatus: Status };

const statusIcons = { todo: Circle, doing: CirclePlay, pending: CirclePause, done: CircleCheck, canceled: CircleX };
const LIST_PAGE_SIZE = 30;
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
  const { work, state, saving, notice, mutate, mutateFeature, uploadAttachment, deleteAttachment, refresh } = useWork();
  const { clients, refresh: refreshClients } = useClients();
  const { users, refresh: refreshUsers } = useUsers();
  const [filter, setFilter] = useState<Filter>("all");
  const [clientFilter, setClientFilter] = useState<ClientFilter>("all");
  const [userFilter, setUserFilter] = useState<UserFilter>("all");
  const [dateFilter, setDateFilter] = useState<DatePeriodFilter>(defaultDateFilter);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<"list" | "kanban" | "timetable" | "timeline">("list");
  const [timelineMode, setTimelineMode] = useState<TimelineMode>("compact");
  const [listLimit, setListLimit] = useState(LIST_PAGE_SIZE);
  const [fullscreen, setFullscreen] = useState(false);
  const [editor, setEditor] = useState<EditState>();
  const [attachmentTarget, setAttachmentTarget] = useState<{ workId: string; featureId: string } | null>(null);
  const [deleting, setDeleting] = useState<Work>();
  const [actionError, setActionError] = useState("");
  const [today, setToday] = useState<Date>();
  const returnFocus = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateDate = () => setToday(new Date());
    updateDate();
    const timer = setInterval(updateDate, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramView = params.get("view");
    if (paramView === "timeline" || paramView === "kanban" || paramView === "timetable") setView(paramView);
    if (params.get("mode") === "card") setTimelineMode("card");
    if (params.get("fullscreen") === "1") setFullscreen(true);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (editor || deleting || attachmentTarget) return;
      if (document.querySelector('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]')) return;
      setFullscreen(false);
      requestAnimationFrame(() => fullscreenButton.current?.focus());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen, editor, deleting, attachmentTarget]);

  const list = work ?? [];
  const clientList = clients ?? [];
  const userList = users ?? [];
  const ready = state === "ready";
  const busy = saving || !ready;
  const counts = { todo: 0, doing: 0, pending: 0, done: 0, canceled: 0 };
  for (const item of list) counts[item.status] += 1;

  const percent = list.length ? Math.round(counts.done / list.length * 100) : 0;
  const deferredQuery = useDeferredValue(query);
  const searchTerm = deferredQuery.trim().toLocaleLowerCase("id");
  const selectedClient = clientFilter !== "all" && clientFilter !== "unassigned"
    ? clientList.find((client) => client.id === clientFilter)
    : undefined;
  const selectedUser = userFilter !== "all" && userFilter !== "unassigned"
    ? userList.find((user) => user.id === userFilter)
    : undefined;

  const hasDateFilter = isDateFilterActive(dateFilter);
  const activeDateRange = resolveDateRange(dateFilter, today);
  const periodLabel = formatPeriodLabel(dateFilter, today);

  useEffect(() => {
    setListLimit(LIST_PAGE_SIZE);
  }, [filter, clientFilter, userFilter, dateFilter, searchTerm, sort, view]);

  const baseFiltered = list.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    const itemClientId = item.clientId ?? item.client?.id ?? null;
    if (clientFilter === "unassigned" && itemClientId) return false;
    if (clientFilter !== "all" && clientFilter !== "unassigned" && itemClientId !== clientFilter) {
      return false;
    }
    const assignees = item.assignees ?? [];
    if (userFilter === "unassigned" && assignees.length > 0) return false;
    if (userFilter !== "all" && userFilter !== "unassigned" && !assignees.some((user) => user.id === userFilter)) {
      return false;
    }
    if (!searchTerm) return true;
    return [item.title, item.notes, item.client?.name ?? "", ...assignees.map((user) => user.name)]
      .some((text) => text.toLocaleLowerCase("id").includes(searchTerm));
  });

  const visible = view === "timeline"
    ? baseFiltered
    : baseFiltered.filter((item) => {
        if (!hasDateFilter) return true;
        const targetKey = dateFilter.basis === "due"
          ? item.dueDate
          : localDateKey(new Date(item.createdAt));
        return dateKeyInRange(targetKey, activeDateRange);
      });

  if (view === "list" || view === "kanban" || view === "timetable") visible.sort((a, b) => sortWork(a, b, sort));

  const timelineEntryCount = view === "timeline"
    ? collectTimelineEntries(visible, hasDateFilter ? activeDateRange : undefined).length
    : 0;
  const hasVisibleContent = view === "timeline" ? timelineEntryCount > 0 : visible.length > 0;

  function selectFilter(next: Filter) {
    setFilter(next);
    setActionError("");
  }

  function resetAllFilters() {
    setQuery("");
    selectFilter("all");
    setClientFilter("all");
    setUserFilter("all");
    setDateFilter(defaultDateFilter);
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

  async function updateFeatureStatus(item: Work, featureId: string, status: Status) {
    if (busy) return;
    setActionError("");
    try {
      await mutateFeature("PATCH", item.id, featureId, { status });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Status fitur gagal diperbarui. Coba lagi.");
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

  const hasFilters = filter !== "all" || clientFilter !== "all" || userFilter !== "all" || hasDateFilter;
  const emptyTitle = searchTerm ? "Pekerjaan tidak ditemukan" :
    list.length === 0 ? "Belum ada pekerjaan" : "Tidak ada pekerjaan yang cocok";
  const emptyDescription = searchTerm ? "Coba kata kunci lain atau hapus pencarian." :
    list.length === 0 ? "Tambahkan pekerjaan pertama untuk mulai mencatat progres." :
      "Ubah filter status, client, penanggung jawab, atau periode tanggal untuk melihat pekerjaan lain.";
  const clientFilterLabel = clientFilter === "all" ? "Semua client" :
    clientFilter === "unassigned" ? "Tanpa client" : (selectedClient?.name ?? "Client");
  const userFilterLabel = userFilter === "all" ? "Semua user" :
    userFilter === "unassigned" ? "Tanpa user" : (selectedUser?.name ?? "User");
  const periodPillPrefix = view === "timeline" ? "Aktivitas" : dateFilter.basis === "due" ? "Tenggat" : "Dibuat";

  return (
    <div className="workspace">
      <a className="skip-link" href="#work-list">Lewati ke daftar pekerjaan</a>
      <aside className="sidebar">
        <Button variant="unstyled" size="none" className="brand" onClick={resetAllFilters}>
          <img src={withBasePath("/logo.svg")} width="38" height="38" alt="" />
          <span>Ruangkerja</span>
        </Button>
        <div className="sidebar-body">
          <div className="sidebar-nav-groups">
            <nav className="navigation navigation-pages" aria-label="Menu utama">
              <p className="nav-label">Menu</p>
              <div className="nav-pages">
                <Link className="nav-choice" href="/" aria-current="page">
                  <ListTodo size={18} aria-hidden="true" />
                  <span>Pekerjaan</span>
                  <Badge className="nav-count">{work ? list.length : "–"}</Badge>
                </Link>
                <Link className="nav-choice" href="/clients">
                  <Building2 size={18} aria-hidden="true" />
                  <span>Master Client</span>
                  <Badge className="nav-count">{clients ? clientList.length : "–"}</Badge>
                </Link>
                <Link className="nav-choice" href="/users">
                  <Users size={18} aria-hidden="true" />
                  <span>Master User</span>
                  <Badge className="nav-count">{users ? userList.length : "–"}</Badge>
                </Link>
              </div>
            </nav>

            <nav className="navigation" aria-label="Filter pekerjaan">
              <p className="nav-label">Filter status</p>
              <Button variant="unstyled" size="none" aria-pressed={filter === "all"} className="nav-choice nav-all" onClick={() => selectFilter("all")}>
                <ClipboardList size={18} aria-hidden="true" />
                <span>Semua status</span>
                <Badge className="nav-count">{work ? list.length : "–"}</Badge>
              </Button>
              <div className="nav-statuses">
                {statuses.map((status) => {
                  const Icon = statusIcons[status];
                  return (
                    <Button
                      variant="unstyled"
                      size="none"
                      key={status}
                      aria-pressed={filter === status}
                      className={`nav-choice tone-${status}`}
                      onClick={() => selectFilter(status)}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span>{statusLabels[status]}</span>
                      <Badge className="nav-count">{work ? counts[status] : "–"}</Badge>
                    </Button>
                  );
                })}
              </div>
            </nav>
          </div>
          <div className="sidebar-progress">
            <div className="progress-name"><CircleCheck size={16} aria-hidden="true" />Progres keseluruhan</div>
            <Progress value={percent} aria-label="Pekerjaan selesai" />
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
            <Link href="/clients" className="mobile-nav-link">Client</Link>
            <Link href="/users" className="mobile-nav-link">User</Link>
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
                <Button
                  variant="unstyled"
                  size="none"
                  key={status}
                  aria-pressed={filter === status}
                  className={`status-card tone-${status}`}
                  onClick={() => selectFilter(filter === status ? "all" : status)}
                >
                  <span className="status-icon"><Icon size={21} aria-hidden="true" /></span>
                  <span className="status-card-data">
                    <span className="status-label">{statusLabels[status]}</span>
                    <strong>{work ? counts[status] : "–"}</strong>
                  </span>
                </Button>
              );
            })}
          </section>

          <section
            id="work-list"
            className={`list-section${fullscreen ? " is-fullscreen" : ""}`}
            aria-labelledby="list-heading"
            tabIndex={-1}
          >
            <div className="list-top">
              <div className="list-top-copy">
                <h2 id="list-heading">
                  {view === "timeline"
                    ? "Timeline pekerjaan"
                    : view === "kanban"
                      ? "Papan Kanban"
                      : view === "timetable"
                        ? "Time Table jadwal"
                        : "Daftar pekerjaan"}
                </h2>
                <p>{work ? `${list.length} pekerjaan tercatat` : "Catatan pekerjaan Anda"}</p>
              </div>
              <div className="list-top-actions">
                <Button
                  ref={fullscreenButton}
                  variant="outline"
                  className="fullscreen-toggle-btn"
                  aria-pressed={fullscreen}
                  title={fullscreen ? "Keluar layar penuh (Esc)" : "Tampilkan layar penuh"}
                  onClick={() => setFullscreen((current) => !current)}
                >
                  {fullscreen ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
                  <span>{fullscreen ? "Keluar layar penuh" : "Layar penuh"}</span>
                </Button>
                <Button ref={addButton} className="add-button" disabled={busy} onClick={(event) => openEditor(undefined, event.currentTarget)}>
                  <Plus aria-hidden="true" />Tambah pekerjaan
                </Button>
              </div>
            </div>

            {(state === "offline" || state === "error") && (
              <StatusBanner
                kind={state === "offline" ? "offline" : "error"}
                message={state === "offline"
                  ? (work ? "Server tidak terhubung. Menampilkan daftar terakhir yang tersimpan." : "Server tidak terhubung. Daftar belum tersimpan di browser ini.")
                  : "Daftar gagal dimuat. Coba sambungkan kembali ke penyimpanan."}
                onRetry={() => { void refresh(); void refreshClients(); void refreshUsers(); }}
              />
            )}
            {actionError && <StatusBanner kind="alert" message={actionError} />}

            <div className="list-panel" aria-busy={state === "loading"}>
              <div className="list-toolbar">
                <ToggleGroup
                  type="single"
                  value={view}
                  onValueChange={(next) => {
                    if (next === "list" || next === "kanban" || next === "timetable" || next === "timeline") setView(next);
                  }}
                  aria-label="Tampilan pekerjaan"
                >
                  <ToggleGroupItem value="list">
                    <ListTodo size={16} aria-hidden="true" />Daftar
                  </ToggleGroupItem>
                  <ToggleGroupItem value="kanban">
                    <Columns3 size={16} aria-hidden="true" />Kanban
                  </ToggleGroupItem>
                  <ToggleGroupItem value="timetable">
                    <CalendarClock size={16} aria-hidden="true" />Timetable
                  </ToggleGroupItem>
                  <ToggleGroupItem value="timeline">
                    <History size={16} aria-hidden="true" />Timeline
                  </ToggleGroupItem>
                </ToggleGroup>

                {view === "timeline" && (
                  <ToggleGroup
                    type="single"
                    value={timelineMode}
                    onValueChange={(next) => { if (next === "compact" || next === "card") setTimelineMode(next); }}
                    aria-label="Mode tampilan timeline"
                    className="timeline-switch"
                  >
                    <ToggleGroupItem value="compact">
                      <List size={15} aria-hidden="true" />Ringkas
                    </ToggleGroupItem>
                    <ToggleGroupItem value="card">
                      <LayoutGrid size={15} aria-hidden="true" />Card
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}

                <div className="search-box">
                  <Search size={17} aria-hidden="true" />
                  <Input
                    aria-label="Cari pekerjaan"
                    placeholder="Cari pekerjaan…"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>

                <div className="toolbar-right">
                  {filter !== "all" && (
                    <FilterPill
                      className={`tone-${filter}`}
                      label={statusLabels[filter]}
                      ariaLabel={`Hapus filter ${statusLabels[filter]}`}
                      onClear={() => selectFilter("all")}
                    />
                  )}
                  {clientFilter !== "all" && (
                    <FilterPill
                      className="filter-pill-client"
                      label={clientFilterLabel}
                      icon={<Building2 size={13} aria-hidden="true" />}
                      ariaLabel={`Hapus filter client ${clientFilterLabel}`}
                      onClear={() => setClientFilter("all")}
                    />
                  )}
                  {userFilter !== "all" && (
                    <FilterPill
                      className="filter-pill-user"
                      label={userFilterLabel}
                      icon={<UserRound size={13} aria-hidden="true" />}
                      ariaLabel={`Hapus filter user ${userFilterLabel}`}
                      onClear={() => setUserFilter("all")}
                    />
                  )}
                  {hasDateFilter && (
                    <FilterPill
                      className="filter-pill-user"
                      label={`${periodPillPrefix}: ${periodLabel}`}
                      icon={<CalendarRange size={13} aria-hidden="true" />}
                      ariaLabel={`Hapus filter periode ${periodLabel}`}
                      onClear={() => setDateFilter({ ...defaultDateFilter, basis: dateFilter.basis })}
                    />
                  )}

                  <DateRangePicker value={dateFilter} onChange={setDateFilter} view={view} today={today} />

                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" aria-label={`${clientFilterLabel} — filter client`} className="sort-button">
                        <Building2 aria-hidden="true" /><span className="user-filter-text">{clientFilterLabel}</span><ChevronDown className="sort-caret" aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="user-menu-content">
                      <DropdownMenuLabel className="menu-label">Filter client</DropdownMenuLabel>
                      <DropdownMenuRadioGroup value={clientFilter} onValueChange={(value) => setClientFilter(value)}>
                        <DropdownMenuRadioItem value="all">
                          Semua client<DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="unassigned">
                          Tanpa client<DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                        </DropdownMenuRadioItem>
                        {clientList.length > 0 && <DropdownMenuSeparator className="menu-separator" />}
                        {clientList.map((client) => (
                          <DropdownMenuRadioItem key={client.id} value={client.id}>
                            <Building2 size={14} className="menu-status-icon" aria-hidden="true" />
                            <span className="menu-user-name">{client.name}</span>
                            <DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                      <DropdownMenuSeparator className="menu-separator" />
                      <DropdownMenuItem asChild>
                        <Link href="/clients" className="menu-manage-link">
                          <Building2 size={15} aria-hidden="true" />Kelola Master Client
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" aria-label={`${userFilterLabel} — filter penanggung jawab`} className="sort-button">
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

                  {(view === "list" || view === "kanban") && (
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" aria-label={`${sortLabels[sort]} — urutkan pekerjaan`} className="sort-button">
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
                    </DropdownMenu>
                  )}
                </div>
              </div>

              {state === "loading" ? (
                <ListSkeleton label="Memuat daftar pekerjaan" />
              ) : hasVisibleContent && view === "timeline" ? (
                <WorkTimeline
                  work={visible}
                  mode={timelineMode}
                  today={today}
                  busy={busy}
                  dateRange={hasDateFilter ? activeDateRange : undefined}
                  onFeatureStatus={(item, featureId, status) => void updateFeatureStatus(item, featureId, status)}
                  onOpenAttachments={(item, feature) => setAttachmentTarget({ workId: item.id, featureId: feature.id })}
                  onOpen={openEditor}
                />
              ) : hasVisibleContent && view === "timetable" ? (
                <WorkTimetable
                  work={visible}
                  today={today}
                  onOpen={openEditor}
                  onOpenAttachments={(item, feature) => setAttachmentTarget({ workId: item.id, featureId: feature.id })}
                />
              ) : hasVisibleContent && view === "kanban" ? (
                <WorkKanban
                  work={visible}
                  users={userList}
                  activeFilter={filter}
                  busy={busy}
                  today={today}
                  onStatus={(item, status) => void updateStatus(item, status)}
                  onFeatureStatus={(item, featureId, status) => void updateFeatureStatus(item, featureId, status)}
                  onOpenAttachments={(item, feature) => setAttachmentTarget({ workId: item.id, featureId: feature.id })}
                  onToggleAssignee={(item, userId) => void toggleAssignee(item, userId)}
                  onAddInStatus={(status, trigger) => openEditor(undefined, trigger, status)}
                  onEdit={(item, trigger) => openEditor(item, trigger)}
                  onDelete={(item, trigger) => { returnFocus.current = trigger; setDeleting(item); }}
                  onClearStatusFilter={() => selectFilter("all")}
                />
              ) : hasVisibleContent ? (
                <>
                  <div className="work-table-scroll">
                    <Table className="work-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead scope="col" className="completion-column"><span className="sr-only">Tandai selesai</span></TableHead>
                        <TableHead scope="col">Pekerjaan</TableHead>
                        <TableHead scope="col" className="assignee-column">User</TableHead>
                        <TableHead scope="col" className="status-column">Status</TableHead>
                        <TableHead scope="col" className="due-column">Tenggat</TableHead>
                        <TableHead scope="col" className="action-column"><span className="sr-only">Aksi</span></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visible.slice(0, listLimit).map((item) => (
                        <WorkRow key={item.id} item={item} users={userList} busy={busy}
                          overdue={!!today && item.status !== "done" && item.status !== "canceled" && !!item.dueDate && item.dueDate < localDateKey(today)}
                          onStatus={(status) => void updateStatus(item, status)}
                          onFeatureStatus={(featureId, status) => void updateFeatureStatus(item, featureId, status)}
                          onOpenAttachments={(feature) => setAttachmentTarget({ workId: item.id, featureId: feature.id })}
                          onToggleAssignee={(userId) => void toggleAssignee(item, userId)}
                          onEdit={(trigger) => openEditor(item, trigger)}
                          onDelete={(trigger) => { returnFocus.current = trigger; setDeleting(item); }} />
                      ))}
                    </TableBody>
                    </Table>
                  </div>
                  {visible.length > listLimit && (
                    <div className="load-more-bar">
                      <Button size="sm" variant="outline" onClick={() => setListLimit((n) => n + LIST_PAGE_SIZE)}>
                        Tampilkan {Math.min(LIST_PAGE_SIZE, visible.length - listLimit)} berikutnya (tersisa {visible.length - listLimit})
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={searchTerm ? <Search size={28} /> : !work ? <WifiOff size={27} /> :
                    view === "timeline" ? <History size={29} /> :
                    view === "timetable" ? <CalendarClock size={29} /> :
                    view === "kanban" ? <Columns3 size={29} /> : <ClipboardList size={29} />}
                  title={work ? emptyTitle : "Daftar belum tersedia"}
                  description={work ? emptyDescription : "Coba lagi setelah server terhubung."}
                  actionLabel={query || hasFilters ? "Reset pencarian & filter" : undefined}
                  onAction={query || hasFilters ? resetAllFilters : undefined}
                />
              )}

              <div className="list-footer">
                <span>
                  {work
                    ? (view === "timeline"
                      ? `${timelineEntryCount} aktivitas dari ${list.length} pekerjaan`
                      : `${visible.length} dari ${list.length} pekerjaan`)
                    : "—"}
                </span>
                {!hasFilters && <span className="footer-filter">Semua status, client, user & periode</span>}
              </div>
            </div>
          </section>
        </main>
      </div>

      {editor && (
        <WorkEditor
          work={editor.work ? (list.find((item) => item.id === editor.work!.id) ?? editor.work) : undefined}
          initialStatus={editor.initialStatus}
          clients={clientList}
          users={userList}
          readOnly={!ready}
          saving={saving}
          onClose={() => {
            setEditor(undefined);
            requestAnimationFrame(() => {
              if (!returnFocus.current?.isConnected) addButton.current?.focus();
            });
          }}
          returnFocus={returnFocus}
          onFeatureMutate={mutateFeature}
          onUploadAttachment={async (workId, featureId, file) => { await uploadAttachment(workId, featureId, file); }}
          onDeleteAttachment={async (workId, featureId, attachmentId) => { await deleteAttachment(workId, featureId, attachmentId); }}
          onSave={async (input) => {
            setActionError("");
            await mutate(editor.work ? "PUT" : "POST", editor.work?.id ?? null, input);
            void refreshClients();
            void refreshUsers();
            if (!editor.work) {
              setQuery("");
              if (filter !== "all" && filter !== input.status) selectFilter(input.status);
              if (clientFilter === "unassigned" && input.clientId) setClientFilter("all");
              if (clientFilter !== "all" && clientFilter !== "unassigned" && input.clientId !== clientFilter) {
                setClientFilter("all");
              }
              if (userFilter === "unassigned" && (input.assigneeIds?.length ?? 0) > 0) setUserFilter("all");
              if (userFilter !== "all" && userFilter !== "unassigned" && !(input.assigneeIds ?? []).includes(userFilter)) {
                setUserFilter("all");
              }
              if (hasDateFilter) setDateFilter(defaultDateFilter);
            }
          }}
        />
      )}

      {deleting && (
        <DeleteWorkDialog
          work={deleting}
          saving={saving}
          onClose={() => {
            setDeleting(undefined);
            requestAnimationFrame(() => {
              if (returnFocus.current?.isConnected) returnFocus.current.focus();
              else addButton.current?.focus();
            });
          }}
          onDelete={async () => {
            await mutate("DELETE", deleting.id);
            void refreshClients();
            void refreshUsers();
          }}
        />
      )}

      {attachmentTarget && (() => {
        const targetWork = list.find((item) => item.id === attachmentTarget.workId);
        const targetFeature = targetWork?.features?.find((f) => f.id === attachmentTarget.featureId);
        if (!targetWork || !targetFeature) return null;
        return (
          <FeatureAttachmentsDialog
            workId={targetWork.id}
            workTitle={targetWork.title}
            feature={targetFeature}
            readOnly={!ready}
            saving={saving}
            onClose={() => setAttachmentTarget(null)}
            onUpload={async (workId, featureId, file) => { await uploadAttachment(workId, featureId, file); }}
            onDelete={async (workId, featureId, attachmentId) => { await deleteAttachment(workId, featureId, attachmentId); }}
          />
        );
      })()}

      <ToastRegion notice={notice} />
    </div>
  );
}

function WorkRow({ item, users, busy, overdue, onStatus, onFeatureStatus, onOpenAttachments, onToggleAssignee, onEdit, onDelete }: {
  item: Work;
  users: UserSummary[];
  busy: boolean;
  overdue: boolean;
  onStatus: (status: Status) => void;
  onFeatureStatus: (featureId: string, status: Status) => void;
  onOpenAttachments: (feature: WorkFeature) => void;
  onToggleAssignee: (userId: string) => void;
  onEdit: (trigger: HTMLElement) => void;
  onDelete: (trigger: HTMLElement) => void;
}) {
  const StatusIcon = statusIcons[item.status];
  const menuButton = useRef<HTMLButtonElement>(null);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const done = item.status === "done";
  const features = item.features ?? [];
  const featureProgress = workFeatureProgressOf(item);
  const statusLocked = featureProgress !== null;
  const assignees = item.assignees ?? [];
  const assigneeIds = new Set(assignees.map((user) => user.id));
  const detailId = `work-features-${item.id}`;

  return (
    <Fragment>
      <TableRow className={featuresOpen && featureProgress ? "has-open-details" : undefined}>
        <TableCell className="completion-cell">
          <Checkbox
            className="completion-button"
            aria-label={statusLocked
              ? `Status otomatis dari fitur untuk ${item.title}`
              : `Status selesai untuk ${item.title}`}
            title={statusLocked ? "Otomatis dari fitur — ubah melalui detail fitur" : undefined}
            checked={done}
            disabled={busy || statusLocked}
            onCheckedChange={(checked) => { if (!statusLocked) onStatus(checked ? "done" : "todo"); }}
          />
        </TableCell>
        <TableCell className="work-name">
          <div className="work-title-row">
            <Button variant="unstyled" size="none" className="work-link" title={item.title} onClick={(event) => onEdit(event.currentTarget)}>
              {item.title}
            </Button>
            {item.client && (
              <Badge className="client-badge" title={`Client: ${item.client.name}`}>
                <Building2 size={11} aria-hidden="true" />
                <span>{item.client.name}</span>
              </Badge>
            )}
          </div>
          {item.notes && <span className="work-notes" title={item.notes}>{item.notes}</span>}
          {featureProgress && (
            <FeatureProgressMeter
              progress={featureProgress}
              compact
              expanded={featuresOpen}
              controlsId={detailId}
              onToggle={() => setFeaturesOpen((open) => !open)}
            />
          )}
        </TableCell>
      <TableCell className="assignee-cell">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="unstyled"
              size="none"
              className="assignee-trigger"
              disabled={busy}
              aria-label={assignees.length
                ? `${assignees.map((user) => user.name).join(", ")} — ubah penanggung jawab ${item.title}`
                : `Pilih user untuk ${item.title}`}
            >
              {assignees.length ? (
                <UserChipList users={assignees} limit={2} />
              ) : (
                <span className="assignee-placeholder"><UserRound size={13} aria-hidden="true" />Pilih user</span>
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
      </TableCell>
      <TableCell className="status-cell">
        {statusLocked ? (
          <Button
            variant="unstyled"
            size="none"
            className={`status-trigger status-trigger-locked tone-${item.status}`}
            title="Otomatis dari fitur — klik untuk kelola fitur"
            aria-label={`Status ${item.title}: ${statusLabels[item.status]} (otomatis dari fitur)`}
            onClick={(event) => onEdit(event.currentTarget)}
          >
            <StatusIcon size={14} aria-hidden="true" />
            <span>{statusLabels[item.status]}</span>
            <Lock size={11} className="status-lock-icon" aria-hidden="true" />
          </Button>
        ) : (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="unstyled"
                size="none"
                className={`status-trigger tone-${item.status}`}
                disabled={busy}
                aria-label={`Ubah status ${item.title}: ${statusLabels[item.status]}`}
              >
                <StatusIcon size={14} aria-hidden="true" />{statusLabels[item.status]}<ChevronDown size={13} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel className="menu-label">Ubah status</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={item.status} onValueChange={(value) => { if (statuses.some((status) => status === value)) onStatus(value as Status); }}>
                {statuses.map((status) => {
                  const Icon = statusIcons[status];
                  return (
                    <DropdownMenuRadioItem key={status} value={status} className={`tone-${status}`}>
                      <Icon className="menu-status-icon" size={16} />{statusLabels[status]}
                      <DropdownMenuItemIndicator className="menu-indicator"><Check size={15} /></DropdownMenuItemIndicator>
                    </DropdownMenuRadioItem>
                  );
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </TableCell>
      <TableCell className={`due-cell${overdue ? " overdue" : ""}`}>
        {item.dueDate ? (
          <>
            <CalendarDays size={15} aria-hidden="true" />
            <time dateTime={item.dueDate}>{dueFormat.format(new Date(`${item.dueDate}T00:00:00Z`))}</time>
            {overdue && <span className="sr-only">, lewat tenggat</span>}
          </>
        ) : (
          <span aria-label="Tanpa tenggat">—</span>
        )}
      </TableCell>
      <TableCell className="action-cell">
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
      </TableCell>
    </TableRow>
    {featuresOpen && featureProgress && features.length > 0 && (
      <TableRow className="feature-detail-row">
        <TableCell colSpan={6} className="feature-detail-cell">
          <FeatureDetailsList
            id={detailId}
            features={features}
            progress={featureProgress}
            busy={busy}
            onFeatureStatus={onFeatureStatus}
            onOpenAttachments={onOpenAttachments}
          />
        </TableCell>
      </TableRow>
    )}
    </Fragment>
  );
}
