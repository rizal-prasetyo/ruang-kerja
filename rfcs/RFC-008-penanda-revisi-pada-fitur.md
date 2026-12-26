# RFC 008 · Penanda jenis item `Fitur` vs `Revisi` pada `work_feature`

## Masalah

Saat ada koreksi/revisi dari klien, menambah status ke-6 (`Revisi`) membuat papan Kanban dan kartu status lebih padat serta tidak mampu melacak checklist poin revisi, tenggat per revisi, maupun lampiran screenshot revisi.

## Keputusan produk

- Pertahankan **5 status** yang ada (`Belum dikerjakan`, `Dikerjakan`, `Pending`, `Selesai`, `Batal`).
- Tambahkan kolom jenis item **`kind`** (`feature` | `revision`, default `feature`) dan referensi opsional **`parent_feature_id`** (`ON DELETE SET NULL`) pada tabel `work_feature`.
- Baik **Fitur** maupun **Revisi** tetap memakai progres otomatis proyek (`deriveWorkProgress()`): menambah poin revisi baru berstatus aktif pada proyek yang sudah `Selesai` otomatis menurunkan persentase progres dan mengembalikan status proyek induk ke `Dikerjakan`.
- Revisi dapat bersifat **Umum (proyek)** atau menempel pada satu fitur utama dalam pekerjaan yang sama (tidak boleh merujuk ke dirinya sendiri, pekerjaan lain, atau revisi lain). Jika fitur asal dihapus, `parent_feature_id` otomatis diset `null` (menjadi revisi umum) agar riwayat revisi tidak hilang.

## Perubahan dan dampak

- **Skema SQLite (`PRAGMA user_version = 6`)**:
  - `ALTER TABLE work_feature ADD COLUMN kind TEXT NOT NULL DEFAULT 'feature' CHECK (kind IN ('feature', 'revision'));`
  - `ALTER TABLE work_feature ADD COLUMN parent_feature_id TEXT REFERENCES work_feature(id) ON DELETE SET NULL;`
  - Migrasi transaksional mendukung `v0–v5 → v6` (seluruh fitur lama otomatis menjadi `kind = 'feature'`).
- **Kontrak (`src/lib/work.ts`)**:
  - Tambah `featureKinds`, `FeatureKind`, `featureKindLabels`, `isFeatureKind`.
  - `WorkFeatureInput` & `WorkFeaturePatch` menerima `kind?` dan `parentFeatureId?`.
  - `WorkFeature` menyertakan `kind` dan `parentFeatureId`.
  - `FeatureProgress` menyertakan `featureTotal`, `revisionTotal`, dan `revisionOpen`.
- **Antarmuka mengikuti *The Quiet Ledger*** (`src/components/ui/*`):
  - Badge ringkas `Revisi` (`RotateCcw` + tint lembut `#f3eefb` / `#663a94`) tampil pada editor, detail fitur (Daftar/Kanban/Timeline Card), dan Timetable.
  - Editor pekerjaan menyediakan pemilih `Fitur / Revisi` dan dropdown opsional `Revisi untuk fitur` saat `Revisi` dipilih, plus filter cepat `Semua / Fitur / Revisi` bila proyek memiliki revisi.
  - Detail fitur (`FeatureDetailsList`) menampilkan filter `Semua / Fitur / Revisi` bila terdapat revisi serta keterangan `Revisi untuk: <nama fitur>`.
  - `FeatureProgressMeter` dan **Timetable** menampilkan ringkasan jumlah revisi aktif bila ada.

## Kriteria penerimaan

- Setiap item pada `work_feature` dapat bertipe `Fitur` (default) atau `Revisi`.
- Item bertipe `Revisi` dapat ditautkan ke satu fitur utama pada pekerjaan yang sama (`parentFeatureId`), atau dibiarkan sebagai revisi umum proyek (`null`).
- Menambah revisi aktif pada proyek berstatus `Selesai` otomatis mengubah status induk ke `Dikerjakan` dan menurunkan persentase progres; menghapus atau menyelesaikan revisi mengembalikan status ke `Selesai`.
- Menautkan revisi ke pekerjaan lain, diri sendiri, atau sesama revisi ditolak dengan HTTP `400`.
- Menghapus fitur asal mengubah `parentFeatureId` revisi terkait menjadi `null` tanpa menghapus revisi.
- Filter `Semua / Fitur / Revisi` tersedia di editor dan detail fitur bila proyek memiliki revisi.
- Badge `Revisi` dan ringkasan jumlah revisi tampil pada dialog, Daftar/Kanban/Timeline Card, dan Timetable.
- Migrasi `v0–v5 → v6` mempertahankan seluruh data fitur dan lampiran sebelumnya.
