# Catatan perubahan

Pembaruan menambah penanda jenis item `Fitur` vs `Revisi` pada `work_feature` (skema SQLite v6, RFC-008), tautan opsional ke fitur asal (`parent_feature_id`), filter cepat `Semua / Fitur / Revisi`, badge `Revisi`, dan ringkasan revisi aktif di editor, detail fitur, serta Timetable.

Pembaruan menambah tampilan Time Table (Gantt) dengan skala Hari/Minggu/Bulan (`?view=timetable`), tanggal mulai & tenggat opsional per fitur, serta unggah berkas gambar dan dokumen rujukan per fitur hingga 20 MB di disk lokal `data/uploads/` (`work_feature_attachment`, skema SQLite v5, RFC-007).

Pembaruan menambah Master Client (`/clients`) tanpa login, pilihan client opsional pada pekerjaan (`work.client_id`, skema SQLite v4), badge client di Daftar/Kanban/Timeline Card, dan filter client lintas tampilan.

Pembaruan menambah fitur dalam proyek/pekerjaan (`work_feature`, skema SQLite v3) dengan lima status yang sama, sinkronisasi progres dan status otomatis ke proyek induk (mengecualikan fitur Batal dari pembagi), penguncian status manual induk saat fitur ada, pengelolaan fitur di dialog pekerjaan, serta ringkasan progres di Daftar, Kanban, dan Timeline Card.

Pembaruan menambah filter periode tanggal adaptif (`DateRangePicker` dengan preset cepat dan kalender rentang kustom), memigrasikan seluruh elemen form & kontrol UI ke komponen `src/components/ui/` berbasis Radix UI (tanpa elemen kontrol HTML native), serta menerapkan seluruh perbaikan audit UI/UX, aksesibilitas WCAG 2.2, dan motion (RFC-004).

Pembaruan menambah tampilan papan Kanban lima kolom (termasuk Batal) sebagai tab ketiga di halaman `/` dengan drag-and-drop antar kolom, menu pindah status aksesibel, tombol tambah cepat per kolom, serta dukungan filter, pencarian, pengurutan, dan baca offline (RFC-003).

Pembaruan menambah mode Card pada Timeline, halaman Master User (`/users`) tanpa login, penugasan multi-user per pekerjaan, filter user, dan riwayat pergantian penanggung jawab di Timeline. Migrasi v2 mempertahankan seluruh data dari v0/v1.

Pembaruan menambah status Batal dan tampilan Timeline. Migrasi otomatis mempertahankan pekerjaan dari versi awal.

Versi 1.0.0 menambahkan CRUD pekerjaan, status, ringkasan, pencarian, pengurutan, dan PWA.

