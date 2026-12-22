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

- `src/app` memuat halaman, route handler, manifest, dan CSS.
- `src/components` memuat dasbor, formulir, instalasi dan primitive UI.
- `src/lib` memuat model, validasi dan penyimpanan.
- `public` memuat service worker dan ikon.

## State dan offline

State UI, filter, pencarian, pilihan Daftar atau Timeline, dan dialog hidup di React. Pekerjaan dan riwayatnya disimpan ke localStorage setelah pembacaan atau penulisan berhasil. Saat jaringan pulih, dasbor mengambil data otoritatif. Cache service worker mencakup shell dan aset statis. Route JSON dilayani server.

Migrasi transaksional menyalin pekerjaan lama ke skema yang menerima status Batal. Trigger SQLite mencatat pembuatan dan perubahan status dalam transaksi yang sama dengan mutasi pekerjaan. Penghapusan pekerjaan turut menghapus aktivitasnya.

## Lingkungan dan deployment

`WORKLIST_DB_PATH` bersifat opsional. Gunakan proses Node dengan volume persisten dan akses tulis. SQLite memakai WAL dan batas waktu penguncian. Perintah standar memakai loopback. Akses PWA dari host lain membutuhkan HTTPS. Font dan ikon disajikan oleh aplikasi.

