**Dokumen terkait** · [DESIGN](./DESIGN.md) · [PRD](./PRD.md) · [RULES](./RULES.md) · [SCHEMA](./SCHEMA.md)

# Arsitektur Ruangkerja

## Stack dan aliran data

Next.js App Router menyajikan shell. React merender dasbor dan memanggil route handler JSON. shadcn/ui lokal menggunakan Radix dan Tailwind CSS. Route handler Node memakai prepared statement SQLite.

```mermaid
flowchart LR
  UI["Dasbor React"] --> API["Route handlers Next.js"]
  API --> DB[("SQLite pada disk")]
  UI --> LAST["Snapshot daftar di browser"]
  SW["Service worker"] --> SHELL["Cache shell, ikon dan aset"]
  UI --> SW
```

## Struktur

- `src/app` memuat halaman (`/`, `/clients`, dan `/users`), route handler (`/api/work`, `/api/clients`, dan `/api/users`), manifest, dan CSS.
- `src/components` memuat dasbor, manajemen client (`clients-manager.tsx`), manajemen user, papan kanban (`work-kanban.tsx`), timeline, progress & rincian fitur (`feature-progress.tsx`), formulir, chip user, instalasi, serta seluruh primitif UI berbasis Radix/komponen di `src/components/ui/` (`button`, `input`, `textarea`, `label`, `checkbox`, `select`, `popover`, `calendar`, `date-picker`, `date-range-picker`, `progress`, `toggle-group`, `table`, `badge`, `feedback`, `dialog`, `dropdown-menu`).
- `src/lib` memuat model, validasi, utilitas filter periode tanggal (`date-filter.ts`), dan penyimpanan.
- `public` memuat service worker dan ikon.

## State dan offline

State UI, filter status, filter client, filter user, filter periode tanggal (`DatePeriodFilter`), pencarian, pengurutan, pilihan tampilan (`Daftar`, `Kanban`, atau `Timeline`), sub-mode Timeline (`Ringkas` atau `Card`), dan dialog hidup di React. Pemindahan kartu antar kolom pada Kanban memanggil `PATCH /api/work/{id}` yang sama dengan tabel sehingga riwayat status otomatis tercatat. Mutasi fitur proyek (`/api/work/{id}/features`) menyinkronkan ulang `work.status` di dalam transaksi SQLite yang sama sehingga perubahan status otomatis tercatat oleh trigger `work_status_changed`. Pekerjaan beserta client, fitur, dan riwayatnya disimpan ke `localStorage` (`ruangkerja:work-v1`), daftar Master Client disimpan ke `localStorage` (`ruangkerja:clients-v1`), dan daftar Master User disimpan ke `localStorage` (`ruangkerja:users-v1`) setelah pembacaan atau penulisan berhasil. Saat jaringan pulih, dasbor, `/clients`, dan `/users` mengambil data otoritatif. Cache service worker mencakup shell (`/`, `/clients`, dan `/users`) dan aset statis. Route JSON dilayani server.

Migrasi transaksional menaikkan skema ke `PRAGMA user_version = 4`: dari v0 menyalin pekerjaan lama ke skema yang menerima status Batal dan `work_activity`, dari v1 menambahkan `users`, `work_assignee`, kolom `kind` pada `work_activity`, dan `work_activity_user`, dari v2 menambahkan tabel `work_feature`, lalu dari v3 menambahkan tabel `clients` dan kolom `work.client_id` berelasi `ON DELETE RESTRICT`. Trigger SQLite mencatat pembuatan dan perubahan status; perubahan penanggung jawab dicatat dalam transaksi yang sama dengan mutasi pekerjaan. Penghapusan pekerjaan turut menghapus fitur, relasi, dan aktivitasnya, sedangkan penghapusan user maupun client dicegah bila masih direferensikan.

## Lingkungan dan deployment

`PORT` (default `3000`), `HOSTNAME` (default `127.0.0.1`), dan `WORKLIST_DB_PATH` (opsional, default `data/ruangkerja.sqlite`) dapat diatur lewat `.env` atau variabel lingkungan. Deployment produksi memakai PM2 melalui `ecosystem.config.cjs` dalam mode `fork` dengan 1 instance karena SQLite menggunakan file lock lokal. Gunakan proses Node dengan volume persisten dan akses tulis. SQLite memakai WAL dan batas waktu penguncian. Akses PWA dari host lain membutuhkan HTTPS. Font dan ikon disajikan oleh aplikasi.

