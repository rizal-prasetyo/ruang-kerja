# RFC 004 · Filter periode tanggal dan standardisasi seluruh elemen ke komponen UI

## Masalah

1. Dengan bertambahnya jumlah pekerjaan dan riwayat aktivitas, pengguna belum dapat menyaring pekerjaan atau aktivitas berdasarkan rentang tanggal (misalnya hari ini, 7 hari terakhir, bulan ini, atau rentang kustom).
2. Beberapa kontrol antarmuka masih menggunakan elemen HTML native bawaan browser (`<select>`, `<input type="date">`, `<textarea>`, `<input type="checkbox">`, `<button>`, `<table>`, dan bilah progres mentah), sehingga tampilan serta perilaku pop-up tidak seragam lintas sistem operasi dan browser.

## Perubahan dan dampak

- **Filter periode tanggal adaptif (`DateRangePicker`)**:
  - Tersedia di toolbar halaman `/` sejajar dengan filter user dan pengurutan, bekerja konsisten di **Daftar**, **Kanban**, dan **Timeline**.
  - Mendukung preset cepat (**Semua periode**, **Hari ini**, **7 hari terakhir**, **30 hari terakhir**, **Bulan ini**) serta kalender rentang kustom (**Dari – Sampai**) dalam satu `Popover` berbasis Radix UI.
  - Dasar tanggal bersifat adaptif: di **Daftar** dan **Kanban**, pengguna dapat memilih dasar tanggal (**Tanggal dibuat** atau **Tenggat**) langsung di dalam popover; di **Timeline**, filter otomatis menyaring berdasarkan **Tanggal aktivitas**.
  - Ketika aktif, pil filter periode tampil di toolbar dan dapat dihapus satu klik atau ikut tereset lewat tombol **Reset pencarian & filter**.
- **Standardisasi seluruh elemen berbasis komponen (`src/components/ui/`)**:
  - Menambahkan primitif berbasis Radix UI & komponen desain Ruangkerja: `Select`, `Popover`, `Calendar`, `DatePicker`, `DateRangePicker`, `Checkbox`, `Textarea`, `Label`, `Progress`, `ToggleGroup`, `Table`, `Badge`/`FilterPill`, serta `StatusBanner`/`EmptyState`/`ListSkeleton`/`ToastRegion`.
  - Seluruh halaman fitur (`dashboard.tsx`, `work-dialog.tsx`, `work-kanban.tsx`, `work-timeline.tsx`, `users-manager.tsx`) tidak lagi memakai elemen kontrol HTML native (`<select>`, `<input type="date">`, `<textarea>`, `<input type="checkbox">`, `<button>`, `<table>`, `<label>`).
- **Tanpa perubahan skema database**: penyaringan periode tanggal memanfaatkan kolom `created_at`, `due_date`, dan `work_activity.occurred_at` yang sudah ada (`PRAGMA user_version = 2`), sehingga kompatibel penuh dengan data lama dan mode baca offline.

## Kriteria penerimaan

- Filter periode tanggal tersedia di toolbar `/` melalui komponen `DateRangePicker` (Popover + preset cepat `Semua periode`, `Hari ini`, `7 hari terakhir`, `30 hari terakhir`, `Bulan ini` + kalender rentang kustom).
- Di tampilan Daftar dan Kanban, pengguna dapat memilih dasar filter tanggal (`Tanggal dibuat` atau `Tenggat`); di tampilan Timeline, filter otomatis menyaring aktivitas berdasarkan tanggal aktivitas.
- Status aktif filter periode tampil sebagai pil filter yang dapat dihapus serta ikut tereset bersama pencarian dan filter lain; tetap berfungsi pada mode baca offline dari snapshot terakhir.
- Seluruh kontrol form dan UI pada komponen fitur (`work-dialog.tsx`, `dashboard.tsx`, `work-kanban.tsx`, `work-timeline.tsx`, `users-manager.tsx`) berbasis komponen `src/components/ui/` (Radix `Select` untuk status, `DatePicker` kalender untuk tenggat, Radix `Checkbox`, `ToggleGroup`, `Progress`, `Table`, `Textarea`, `Button`, `Badge`, `Feedback`) tanpa elemen kontrol HTML native.
- Seluruh kontrol baru lolos aksesibilitas keyboard (fokus terlihat, Escape menutup popover/select) dan responsif tanpa overflow horizontal pada 1440 px, 390 px, dan 320 px.

## Verifikasi

- `npm run typecheck`, `npm run build`, dan `npm test`.
- Pemeriksaan grep memastikan nol kontrol HTML native tersisa di `src/components/*.tsx`.
- Pengujian Chromium pada 1440 px, 390 px, dan 320 px untuk preset periode, rentang kalender kustom, pergantian dasar tanggal (`Tanggal dibuat` / `Tenggat` / `Aktivitas`), Radix `Select` & `DatePicker` di dalam dialog pekerjaan, serta nol overflow horizontal.
