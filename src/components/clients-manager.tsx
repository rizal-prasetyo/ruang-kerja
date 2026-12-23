"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  Building2, ChevronRight, FilePen, ListTodo, Lock, Plus, Search, Trash2, Users, WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ListSkeleton, StatusBanner, ToastRegion } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { InstallApp } from "@/components/install-app";
import { useClients } from "@/components/use-clients";
import { withBasePath } from "@/lib/base-path";
import { userInitials, userTone, workLimits, type ClientInput, type ClientSummary } from "@/lib/work";

type ClientEditState = { client?: ClientSummary };

export function ClientsManager() {
  const { clients, state, saving, notice, mutate, refresh } = useClients();
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<ClientEditState>();
  const [deleting, setDeleting] = useState<ClientSummary>();
  const [actionError, setActionError] = useState("");
  const returnFocus = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const list = clients ?? [];
  const ready = state === "ready";
  const busy = saving || !ready;
  const searchTerm = query.trim().toLocaleLowerCase("id");
  const visible = list.filter((client) => !searchTerm || client.name.toLocaleLowerCase("id").includes(searchTerm));

  function openEditor(client?: ClientSummary, trigger?: HTMLElement) {
    returnFocus.current = trigger ?? addButton.current;
    setActionError("");
    setEditor({ client });
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#clients-list">Lewati ke daftar client</a>
      <aside className="sidebar">
        <Link className="brand" href="/">
          <img src={withBasePath("/logo.svg")} width="38" height="38" alt="" />
          <span>Ruangkerja</span>
        </Link>
        <div className="sidebar-body">
          <nav className="navigation" aria-label="Menu utama">
            <p className="nav-label">Menu</p>
            <div className="nav-pages">
              <Link className="nav-choice" href="/">
                <ListTodo size={18} aria-hidden="true" />
                <span>Pekerjaan</span>
              </Link>
              <Link className="nav-choice" href="/clients" aria-current="page">
                <Building2 size={18} aria-hidden="true" />
                <span>Master Client</span>
                <Badge className="nav-count">{clients ? list.length : "–"}</Badge>
              </Link>
              <Link className="nav-choice" href="/users">
                <Users size={18} aria-hidden="true" />
                <span>Master User</span>
              </Link>
            </div>
          </nav>
          <div className="sidebar-progress">
            <div className="progress-name"><Building2 size={16} aria-hidden="true" />Data proyek</div>
            <p className="sidebar-note">Daftar ini dipakai untuk mengelompokkan pekerjaan/proyek per client. Client yang masih dipakai hanya dapat diubah namanya.</p>
          </div>
        </div>
      </aside>

      <div className="page">
        <header className="topbar">
          <div className="breadcrumb">
            <Link href="/">Ruangkerja</Link>
            <ChevronRight size={15} aria-hidden="true" />
            <strong>Master Client</strong>
          </div>
          <div className="top-actions">
            <InstallApp />
          </div>
        </header>
        <div className="mobile-nav-bar">
          <nav className="mobile-nav" aria-label="Pindah halaman">
            <Link href="/" className="mobile-nav-link">Pekerjaan</Link>
            <Link href="/clients" className="mobile-nav-link" aria-current="page">Client</Link>
            <Link href="/users" className="mobile-nav-link">User</Link>
          </nav>
        </div>

        <main className="page-content">
          <section className="users-header" aria-labelledby="clients-heading">
            <div>
              <h1 id="clients-heading">Master Client</h1>
              <p>Kelola daftar nama client untuk proyek dan pekerjaan. Perubahan nama langsung diperbarui pada seluruh pekerjaan terkait.</p>
            </div>
            <Button ref={addButton} className="add-button" disabled={busy} onClick={(event) => openEditor(undefined, event.currentTarget)}>
              <Plus aria-hidden="true" />Tambah client
            </Button>
          </section>

          {(state === "offline" || state === "error") && (
            <StatusBanner
              kind={state === "offline" ? "offline" : "error"}
              message={state === "offline"
                ? (clients ? "Server tidak terhubung. Menampilkan daftar client terakhir yang tersimpan." : "Server tidak terhubung. Daftar client belum tersimpan di browser ini.")
                : "Daftar client gagal dimuat. Coba sambungkan kembali ke penyimpanan."}
              onRetry={() => void refresh()}
            />
          )}
          {actionError && <StatusBanner kind="alert" message={actionError} />}

          <section id="clients-list" className="list-section" aria-label="Daftar client" tabIndex={-1}>
            <div className="list-panel" aria-busy={state === "loading"}>
              <div className="list-toolbar">
                <div className="search-box">
                  <Search size={17} aria-hidden="true" />
                  <Input
                    aria-label="Cari client"
                    placeholder="Cari nama client…"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
                <div className="toolbar-right">
                  <span className="toolbar-meta">{clients ? `${list.length} client terdaftar` : "Memuat…"}</span>
                </div>
              </div>

              {state === "loading" ? (
                <ListSkeleton label="Memuat daftar client" />
              ) : visible.length ? (
                <Table className="users-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">Nama client</TableHead>
                      <TableHead scope="col" className="usage-column">Penggunaan</TableHead>
                      <TableHead scope="col" className="user-action-column">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((client) => {
                      const usageLabel = client.workCount > 0 ? `${client.workCount} pekerjaan` : "Belum dipakai";
                      const deleteLabel = client.canDelete
                        ? `Hapus ${client.name}`
                        : `Hapus ${client.name} (tidak tersedia: masih dipakai di pekerjaan)`;

                      return (
                        <TableRow key={client.id}>
                          <TableCell className="user-name-cell">
                            <div className="user-identity">
                              <span className={`client-monogram user-tone-${userTone(client.id)}`} aria-hidden="true">
                                {userInitials(client.name)}
                              </span>
                              <Button
                                variant="unstyled"
                                size="none"
                                className="work-link"
                                title={client.name}
                                onClick={(event) => openEditor(client, event.currentTarget)}
                              >
                                {client.name}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="user-usage-cell">
                            <Badge className={`usage-badge${client.canDelete ? "" : " usage-locked"}`}>
                              {!client.canDelete && <Lock size={12} aria-hidden="true" />}
                              <span>{usageLabel}</span>
                            </Badge>
                            {!client.canDelete && (
                              <span id={`client-lock-${client.id}`} className="sr-only">
                                Tidak dapat dihapus karena masih dipakai pada pekerjaan.
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="user-action-cell">
                            <div className="user-row-actions">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={(event) => openEditor(client, event.currentTarget)}
                                aria-label={`Edit nama ${client.name}`}
                              >
                                <FilePen size={14} aria-hidden="true" />Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="delete-inline-button"
                                disabled={busy || !client.canDelete}
                                aria-label={deleteLabel}
                                aria-describedby={!client.canDelete ? `client-lock-${client.id}` : undefined}
                                onClick={(event) => {
                                  returnFocus.current = event.currentTarget;
                                  setActionError("");
                                  setDeleting(client);
                                }}
                              >
                                <Trash2 size={14} aria-hidden="true" />Hapus
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  icon={searchTerm ? <Search size={28} /> : !clients ? <WifiOff size={27} /> : <Building2 size={28} />}
                  title={clients ? (searchTerm ? "Client tidak ditemukan" : "Belum ada client") : "Daftar client belum tersedia"}
                  description={clients
                    ? (searchTerm ? "Coba kata kunci lain atau hapus pencarian." : "Tambahkan nama client pertama agar bisa dipilih pada proyek.")
                    : "Coba lagi setelah server terhubung."}
                  actionLabel={query ? "Hapus pencarian" : undefined}
                  onAction={query ? () => setQuery("") : undefined}
                />
              )}

              <div className="list-footer">
                <span>{clients ? `${visible.length} dari ${list.length} client` : "—"}</span>
                <span className="footer-filter">Client terpakai hanya dapat diedit namanya</span>
              </div>
            </div>
          </section>
        </main>
      </div>

      {editor && (
        <ClientEditor
          client={editor.client}
          readOnly={!ready}
          saving={saving}
          returnFocus={returnFocus}
          onClose={() => {
            setEditor(undefined);
            requestAnimationFrame(() => {
              if (!returnFocus.current?.isConnected) addButton.current?.focus();
            });
          }}
          onSave={async (input) => {
            setActionError("");
            await mutate(editor.client ? "PUT" : "POST", editor.client?.id ?? null, input);
          }}
        />
      )}

      {deleting && (
        <DeleteClientDialog
          client={deleting}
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
          }}
        />
      )}

      <ToastRegion notice={notice} />
    </div>
  );
}

function ClientEditor({ client, saving, readOnly, onClose, onSave, returnFocus }: {
  client?: ClientSummary;
  saving: boolean;
  readOnly: boolean;
  onClose: () => void;
  onSave: (data: ClientInput) => Promise<void>;
  returnFocus: { current: HTMLElement | null };
}) {
  const [error, setError] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const title = readOnly ? "Detail client" : client ? "Edit nama client" : "Tambah client";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    if (!name || name.length > workLimits.clientName) {
      setError(`Nama client wajib diisi, maksimal ${workLimits.clientName} karakter.`);
      nameInput.current?.focus();
      return;
    }

    setError("");
    try {
      await onSave({ name });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Perubahan gagal disimpan. Coba lagi.");
      nameInput.current?.focus();
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent onCloseAutoFocus={(event) => {
        event.preventDefault();
        if (returnFocus.current?.isConnected) returnFocus.current.focus();
      }}>
        <div className="dialog-heading">
          <span className="dialog-icon">{client ? <FilePen size={20} aria-hidden="true" /> : <Building2 size={20} aria-hidden="true" />}</span>
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          <DialogDescription className="dialog-description">
            {client
              ? "Perubahan nama otomatis tampil di seluruh pekerjaan terkait."
              : "Cukup masukkan nama client. Nama harus unik."}
          </DialogDescription>
        </div>
        <form onSubmit={submit}>
          <div className="editor-fields">
            <div className="field">
              <Label htmlFor="client-name">Nama client</Label>
              <Input
                ref={nameInput}
                id="client-name"
                name="name"
                placeholder="Mis. PT Nusantara Jaya"
                required
                maxLength={workLimits.clientName}
                defaultValue={client?.name ?? ""}
                readOnly={readOnly}
                aria-invalid={error ? "true" : undefined}
                aria-describedby={error ? "client-form-error" : undefined}
              />
            </div>
            {error && <p id="client-form-error" className="form-error" role="alert">{error}</p>}
          </div>
          <div className="dialog-actions">
            <Button variant={readOnly ? "default" : "outline"} onClick={onClose} disabled={saving}>{readOnly ? "Tutup" : "Batal"}</Button>
            {!readOnly && <Button type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan client"}</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteClientDialog({ client, saving, onClose, onDelete }: {
  client: ClientSummary;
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
      setError(err instanceof Error ? err.message : "Client gagal dihapus. Coba lagi.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent>
        <div className="dialog-heading">
          <span className="dialog-icon danger"><Trash2 size={20} aria-hidden="true" /></span>
          <DialogTitle className="dialog-title">Hapus client?</DialogTitle>
          <DialogDescription className="dialog-description">
            “{client.name}” akan dihapus dari Master Client.
          </DialogDescription>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button variant="destructive" disabled={saving} onClick={confirm}>{saving ? "Menghapus…" : "Hapus client"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
