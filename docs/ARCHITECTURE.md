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

- `src/app` memuat halaman (`/` dan `/users`), route handler (`/api/work` dan `/api/users`), manifest, dan CSS.
- `src/components` memuat dasbor, manajemen user, timeline, formulir, chip user, instalasi dan primitive UI.
- `src/lib` memuat model, validasi dan penyimpanan.
- `public` memuat service worker dan ikon.

## State dan offline

State UI, filter status, filter user, pencarian, pilihan Daftar atau Timeline, sub-mode Timeline (`Ringkas` atau `Card`), dan dialog hidup di React. Pekerjaan beserta riwayatnya disimpan ke `localStorage` (`ruangkerja:work-v1`) dan daftar Master User disimpan ke `localStorage` (`ruangkerja:users-v1`) setelah pembacaan atau penulisan berhasil. Saat jaringan pulih, dasbor dan halaman `/users` mengambil data otoritatif. Cache service worker mencakup shell (`/` dan `/users`) dan aset statis. Route JSON dilayani server.

Migrasi transaksional menaikkan skema ke `PRAGMA user_version = 2`: dari v0 menyalin pekerjaan lama ke skema yang menerima status Batal dan `work_activity`, lalu dari v1 menambahkan `users`, `work_assignee`, kolom `kind` pada `work_activity`, dan `work_activity_user`. Trigger SQLite mencatat pembuatan dan perubahan status; perubahan penanggung jawab dicatat dalam transaksi yang sama dengan mutasi pekerjaan. Penghapusan pekerjaan turut menghapus relasi dan aktivitasnya, sedangkan penghapusan user dicegah bila masih direferensikan.

## Lingkungan dan deployment

`WORKLIST_DB_PATH` bersifat opsional. Gunakan proses Node dengan volume persisten dan akses tulis. SQLite memakai WAL dan batas waktu penguncian. Perintah standar memakai loopback. Akses PWA dari host lain membutuhkan HTTPS. Font dan ikon disajikan oleh aplikasi.

