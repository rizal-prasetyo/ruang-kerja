# RFC 005 · Fitur proyek dan sinkronisasi progres otomatis

## Masalah

Satu pekerjaan/proyek sering terdiri dari beberapa fitur kecil. Saat ini pengguna hanya dapat memberi satu status tunggal pada pekerjaan induk, sehingga progres pengerjaan tidak terlihat detail dan status induk harus diperbarui secara manual.

## Perubahan dan dampak

- **Tabel `work_feature` (skema `PRAGMA user_version = 3`)**: menyimpan fitur di dalam setiap pekerjaan (`id`, `work_id`, `title`, `notes`, `status`, `sort_order`, `created_at`, `updated_at`) dengan relasi `ON DELETE CASCADE` ke `work`.
- **Migrasi transaksional**: database versi `0`, `1`, maupun `2` dimigrasi otomatis ke `3` tanpa menghilangkan data pekerjaan, user, penugasan, atau riwayat aktivitas.
- **Aturan sinkronisasi otomatis (`deriveWorkProgress`)**:
  - Fitur memakai 5 status yang sama (`todo`, `doing`, `pending`, `done`, `canceled`).
  - Fitur berstatus `canceled` **dikecualikan** dari pembagi persentase progres (`done / (total - canceled)`). Jika semua fitur `canceled`, progres `0%`.
  - Status pekerjaan induk diturunkan otomatis ketika memiliki minimal 1 fitur:
    - Semua fitur `canceled` → `canceled`
    - Semua fitur aktif `done` → `done`
    - Ada fitur `doing` atau sebagian `done` → `doing`
    - Tidak ada `doing`/`done`, ada fitur `pending` → `pending`
    - Semua fitur aktif `todo` → `todo`
  - Setiap perubahan status induk akibat sinkronisasi fitur otomatis tercatat di `work_activity` / Timeline melalui trigger SQLite yang sudah ada.
- **Penguncian status induk**: selama pekerjaan memiliki ≥ 1 fitur, `PATCH /api/work/{id}` yang mencoba mengubah `status` secara manual ke nilai berbeda ditolak dengan `409 Conflict` dan pesan bahasa Indonesia. Pada tampilan Daftar, Kanban (drag & menu), dan dialog edit, kontrol status induk dikunci dengan keterangan *Otomatis dari fitur*. Saat fitur terakhir dihapus, status induk kembali dapat diubah manual.
- **API fitur**:
  - `POST /api/work` mendukung array opsional `features[]` saat pembuatan proyek baru.
  - `POST /api/work/{id}/features`: tambah fitur baru, kembalikan objek `Work` induk terbaru (beserta `features`, `featureProgress`, `status`, dan `activity`).
  - `PATCH /api/work/{id}/features/{featureId}`: ubah judul, catatan, atau status fitur; kembalikan `Work` induk terbaru.
  - `DELETE /api/work/{id}/features/{featureId}`: hapus fitur; kembalikan `Work` induk terbaru.
- **UI mengikuti sistem desain *The Quiet Ledger***:
  - Komponen `src/components/ui/*` penuh (tanpa kontrol HTML native).
  - Kelola fitur langsung di dialog pekerjaan (ringkasan progres Radix `Progress`, daftar fitur dengan Radix `Select` status & aksi edit/hapus, tambah fitur baru inline/sebelum simpan proyek baru).
  - Ringkasan progres mini (`done/activeTotal` + persentase + bilah progres tipis) tampil di baris Daftar, kartu Kanban, dan kartu Timeline.
  - Snapshot `localStorage` tetap kompatibel ke belakang (pekerjaan tanpa kolom `features` dianggap tidak punya fitur).

## Kriteria penerimaan

- Pengguna dapat menambah, mengedit judul/catatan, mengubah status (5 status), dan menghapus fitur di dalam sebuah pekerjaan.
- Saat proyek baru dibuat, pengguna dapat langsung menambahkan daftar fitur sebelum menyimpan.
- Persentase progres mengecualikan fitur `Batal` dari pembagi dan selalu sinkron di dialog, Daftar, Kanban, dan Timeline Card.
- Status pekerjaan induk selalu mengikuti aturan sinkronisasi otomatis dari fitur-fiturnya dan perubahan status tersebut otomatis tercatat di Timeline.
- Perubahan manual status induk pada pekerjaan yang memiliki fitur ditolak (HTTP `409`) di API dan dikunci di UI dengan keterangan *Otomatis dari fitur*.
- Setelah semua fitur dihapus, status induk dapat diubah manual kembali.
- Migrasi dari database v0, v1, dan v2 ke v3 mempertahankan seluruh data sebelumnya.
- Seluruh kontrol UI memakai `src/components/ui/` tanpa elemen form HTML native.

## Verifikasi

- `npm run typecheck`, `npm run build`, `npm test` (migrasi v0/v1/v2→v3, seluruh kombinasi sinkronisasi status + pengecualian `canceled`, kunci 409 status induk, buka kunci setelah hapus fitur terakhir, CRUD fitur, cascade delete pekerjaan).
- Pemeriksaan visual tangkapan layar produksi `1440px`, `390px`, dan `320px` untuk Daftar, Kanban, dan Timeline Card.
