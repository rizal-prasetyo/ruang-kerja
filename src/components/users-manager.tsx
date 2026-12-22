"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  ChevronRight, CircleAlert, CircleCheck, FilePen, ListTodo, Lock, Plus, Search, Trash2, UserPlus, Users, WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InstallApp } from "@/components/install-app";
import { UserAvatar } from "@/components/user-chips";
import { useUsers } from "@/components/use-users";
import { withBasePath } from "@/lib/base-path";
import { workLimits, type UserInput, type UserSummary } from "@/lib/work";

type UserEditState = { user?: UserSummary };

export function UsersManager() {
  const { users, state, saving, notice, mutate, refresh } = useUsers();
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<UserEditState>();
  const [deleting, setDeleting] = useState<UserSummary>();
  const [actionError, setActionError] = useState("");
  const returnFocus = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const list = users ?? [];
  const ready = state === "ready";
  const busy = saving || !ready;
  const searchTerm = query.trim().toLocaleLowerCase("id");
  const visible = list.filter((user) => !searchTerm || user.name.toLocaleLowerCase("id").includes(searchTerm));

  function openEditor(user?: UserSummary, trigger?: HTMLElement) {
    returnFocus.current = trigger ?? addButton.current;
    setActionError("");
    setEditor({ user });
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#users-list">Lewati ke daftar user</a>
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
              <Link className="nav-choice" href="/users" aria-current="page">
                <Users size={18} aria-hidden="true" />
                <span>Master User</span>
                <span className="nav-count">{users ? list.length : "–"}</span>
              </Link>
            </div>
          </nav>
          <div className="sidebar-progress">
            <div className="progress-name"><Users size={16} aria-hidden="true" />Tanpa login</div>
            <p className="sidebar-note">Daftar ini dipakai untuk memilih penanggung jawab pekerjaan. User yang pernah dipakai tetap terjaga riwayatnya dan hanya dapat diubah namanya.</p>
          </div>
        </div>
      </aside>

      <div className="page">
        <header className="topbar">
          <div className="breadcrumb">
            <Link href="/">Ruangkerja</Link>
            <ChevronRight size={15} aria-hidden="true" />
            <strong>Master User</strong>
          </div>
          <div className="top-actions">
            <InstallApp />
          </div>
        </header>
        <div className="mobile-nav-bar">
          <nav className="mobile-nav" aria-label="Pindah halaman">
            <Link href="/" className="mobile-nav-link">Pekerjaan</Link>
            <Link href="/users" className="mobile-nav-link" aria-current="page">Master User</Link>
          </nav>
        </div>

        <main className="page-content">
          <section className="users-header" aria-labelledby="users-heading">
            <div>
              <h1 id="users-heading">Master User</h1>
              <p>Kelola daftar nama penanggung jawab pekerjaan tanpa login. Perubahan nama langsung diperbarui pada pekerjaan dan riwayat.</p>
            </div>
            <Button ref={addButton} className="add-button" disabled={busy} onClick={(event) => openEditor(undefined, event.currentTarget)}>
              <Plus aria-hidden="true" />Tambah user
            </Button>
          </section>

          {(state === "offline" || state === "error") && (
            <div className="status-banner" role="status">
              {state === "offline" ? <WifiOff size={18} /> : <CircleAlert size={18} />}
              <span>{state === "offline"
                ? (users ? "Server tidak terhubung. Menampilkan daftar user terakhir yang tersimpan." : "Server tidak terhubung. Daftar user belum tersimpan di browser ini.")
                : "Daftar user gagal dimuat. Coba sambungkan kembali ke penyimpanan."}</span>
              <Button size="sm" variant="outline" onClick={() => void refresh()}>Coba lagi</Button>
            </div>
          )}
          {actionError && <p className="status-banner" role="alert"><CircleAlert size={18} />{actionError}</p>}

          <section id="users-list" className="list-section" aria-label="Daftar user" tabIndex={-1}>
            <div className="list-panel" aria-busy={state === "loading"}>
              <div className="list-toolbar">
                <div className="search-box">
                  <Search size={17} aria-hidden="true" />
                  <Input aria-label="Cari user" placeholder="Cari nama user…" type="search" value={query}
                    onChange={(event) => setQuery(event.target.value)} />
                </div>
                <div className="toolbar-right">
                  <span className="toolbar-meta">{users ? `${list.length} user terdaftar` : "Memuat…"}</span>
                </div>
              </div>

              {state === "loading" ? (
                <div className="list-loading" role="status">
                  <span className="sr-only">Memuat daftar user</span>
                  {[1, 2, 3].map((row) => <div className="skeleton-row" key={row}><i /><i /><i /></div>)}
                </div>
              ) : visible.length ? (
                <table className="users-table">
                  <thead>
                    <tr>
                      <th scope="col">Nama user</th>
                      <th scope="col" className="usage-column">Penggunaan</th>
                      <th scope="col" className="user-action-column">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((user) => {
                      const usageLabel = user.workCount > 0
                        ? `${user.workCount} pekerjaan`
                        : user.historyCount > 0
                          ? "Tercatat di riwayat"
                          : "Belum dipakai";
                      const deleteHint = user.canDelete
                        ? `Hapus ${user.name}`
                        : "Tidak dapat dihapus karena pernah dipakai di pekerjaan atau riwayat";

                      return (
                        <tr key={user.id}>
                          <td className="user-name-cell">
                            <div className="user-identity">
                              <UserAvatar user={user} size="md" />
                              <button type="button" className="work-link" onClick={(event) => openEditor(user, event.currentTarget)}>
                                {user.name}
                              </button>
                            </div>
                          </td>
                          <td className="user-usage-cell">
                            <span className={`usage-badge${user.canDelete ? "" : " usage-locked"}`}>
                              {!user.canDelete && <Lock size={12} aria-hidden="true" />}
                              <span>{usageLabel}</span>
                            </span>
                            {user.workCount > 0 && user.historyCount > 0 && (
                              <span className="usage-sub">Ada di {user.historyCount} aktivitas</span>
                            )}
                          </td>
                          <td className="user-action-cell">
                            <div className="user-row-actions">
                              <Button size="sm" variant="outline" disabled={busy}
                                onClick={(event) => openEditor(user, event.currentTarget)}
                                aria-label={`Edit nama ${user.name}`}>
                                <FilePen size={14} aria-hidden="true" />Edit
                              </Button>
                              <Button size="sm" variant="ghost" className="delete-inline-button"
                                disabled={busy || !user.canDelete}
                                title={deleteHint}
                                aria-label={deleteHint}
                                onClick={(event) => {
                                  returnFocus.current = event.currentTarget;
                                  setActionError("");
                                  setDeleting(user);
                                }}>
                                <Trash2 size={14} aria-hidden="true" />Hapus
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <div className="empty-visual" aria-hidden="true">
                    <span className="empty-tile tile-back" />
                    <span className="empty-tile tile-front">
                      {searchTerm ? <Search size={28} /> : !users ? <WifiOff size={27} /> : <UserPlus size={28} />}
                    </span>
                    <span className="empty-spark" />
                  </div>
                  <h3>{users ? (searchTerm ? "User tidak ditemukan" : "Belum ada user") : "Daftar user belum tersedia"}</h3>
                  <p>{users
                    ? (searchTerm ? "Coba kata kunci lain atau hapus pencarian." : "Tambahkan nama penanggung jawab pertama agar bisa dipilih di pekerjaan.")
                    : "Coba lagi setelah server terhubung."}</p>
                  {query && <Button size="sm" variant="outline" onClick={() => setQuery("")}>Hapus pencarian</Button>}
                </div>
              )}

              <div className="list-footer">
                <span>{users ? `${visible.length} dari ${list.length} user` : "—"}</span>
                <span className="footer-filter">User terpakai hanya dapat diedit namanya</span>
              </div>
            </div>
          </section>
        </main>
      </div>

      {editor && (
        <UserEditor
          user={editor.user}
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
            await mutate(editor.user ? "PUT" : "POST", editor.user?.id ?? null, input);
          }}
        />
      )}

      {deleting && (
        <DeleteUserDialog
          user={deleting}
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

      <div className="toast-area" role="status" aria-live="polite">
        {notice && <div className="toast"><CircleCheck size={19} aria-hidden="true" />{notice}</div>}
      </div>
    </div>
  );
}

function UserEditor({ user, saving, readOnly, onClose, onSave, returnFocus }: {
  user?: UserSummary;
  saving: boolean;
  readOnly: boolean;
  onClose: () => void;
  onSave: (data: UserInput) => Promise<void>;
  returnFocus: { current: HTMLElement | null };
}) {
  const [error, setError] = useState("");
  const title = readOnly ? "Detail user" : user ? "Edit nama user" : "Tambah user";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    if (!name || name.length > workLimits.userName) {
      setError(`Nama user wajib diisi, maksimal ${workLimits.userName} karakter.`);
      return;
    }

    setError("");
    try {
      await onSave({ name });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Perubahan gagal disimpan. Coba lagi.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent onCloseAutoFocus={(event) => {
        event.preventDefault();
        if (returnFocus.current?.isConnected) returnFocus.current.focus();
      }}>
        <div className="dialog-heading">
          <span className="dialog-icon">{user ? <FilePen size={20} /> : <UserPlus size={20} />}</span>
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          <DialogDescription className="dialog-description">
            {user
              ? "Perubahan nama otomatis tampil di seluruh pekerjaan dan riwayat aktivitas terkait."
              : "Cukup masukkan nama penanggung jawab. Nama harus unik."}
          </DialogDescription>
        </div>
        <form onSubmit={submit}>
          <div className="editor-fields">
            <label className="field" htmlFor="user-name">
              Nama user
              <Input id="user-name" name="name" placeholder="Mis. Budi Santoso" required maxLength={workLimits.userName}
                defaultValue={user?.name ?? ""} readOnly={readOnly} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
          <div className="dialog-actions">
            <Button variant={readOnly ? "default" : "outline"} onClick={onClose} disabled={saving}>{readOnly ? "Tutup" : "Batal"}</Button>
            {!readOnly && <Button type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan user"}</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteUserDialog({ user, saving, onClose, onDelete }: {
  user: UserSummary;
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
      setError(err instanceof Error ? err.message : "User gagal dihapus. Coba lagi.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent>
        <div className="dialog-heading">
          <span className="dialog-icon danger"><Trash2 size={20} /></span>
          <DialogTitle className="dialog-title">Hapus user?</DialogTitle>
          <DialogDescription className="dialog-description">
            “{user.name}” akan dihapus dari Master User.
          </DialogDescription>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button variant="destructive" disabled={saving} onClick={confirm}>{saving ? "Menghapus…" : "Hapus user"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
