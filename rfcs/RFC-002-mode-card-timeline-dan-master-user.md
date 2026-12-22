# RFC 002 · Mode card timeline dan master user penanggung jawab

## Masalah

1. Timeline saat ini hanya menampilkan daftar vertikal ringkas. Pengguna membutuhkan mode **Card** yang menampilkan informasi aktivitas, catatan singkat, tenggat, dan penanggung jawab dengan lebih lega.
2. Ruangkerja belum memiliki data **Master User** untuk menandai penanggung jawab pada pekerjaan, mendukung lebih dari satu penanggung jawab, memfilter pekerjaan per user, dan mencatat riwayat pergantian penanggung jawab.

## Perubahan dan dampak

- **Master User tanpa login**: tambah tabel `users` (field `id`, `name`, `created_at`, `updated_at`) dengan keunikan nama case-insensitive. Halaman khusus `/users` mengelola daftar, tambah, edit nama, dan hapus user.
- **Aturan hapus user**: user tidak dapat dihapus selama masih terhubung ke pekerjaan apa pun (termasuk Selesai/Batal) atau pernah tercatat di riwayat aktivitas perubahan penanggung jawab (`ON DELETE RESTRICT` + respons `409 Conflict` berbahasa Indonesia). User hanya dapat diedit namanya; perubahan nama langsung tercermin di pekerjaan dan riwayat.
- **Multi-user per pekerjaan**: tambah tabel relasi `work_assignee` (`work_id`, `user_id`). Pekerjaan dapat memiliki nol, satu, atau banyak penanggung jawab, yang dapat dipilih atau diganti melalui dialog edit maupun menu cepat pada baris pekerjaan.
- **Riwayat penanggung jawab di Timeline**: perluas `work_activity` dengan kolom `kind` (`created` | `status` | `assignees`) serta tabel `work_activity_user` (`activity_id`, `user_id`, `direction`). Perubahan penanggung jawab dicatat dalam transaksi yang sama dengan mutasi pekerjaan.
- **Migrasi skema**: naikkan `PRAGMA user_version` ke `2`. Database v0 maupun v1 dimigrasi secara transaksional tanpa menghapus pekerjaan atau riwayat status lama.
- **Filter user**: Daftar dan Timeline berbagi filter user (`Semua user`, `Tanpa user`, atau user tertentu).
- **Mode Card pada Timeline**: tambah sub-toggle `Ringkas` / `Card` di tampilan Timeline. Mode Card mengelompokkan aktivitas per tanggal dalam grid kartu responsif.
- **Offline**: simpan snapshot user ke `localStorage` (`ruangkerja:users-v1`) dan perbarui service worker agar `/` serta `/users` dapat dibuka offline dalam mode baca.

## Kriteria penerimaan

- Halaman `/users` memungkinkan tambah, edit nama, dan hapus user yang belum pernah dipakai, dengan validasi bahasa Indonesia.
- Penghapusan user yang dipakai pada pekerjaan apa pun (termasuk Selesai/Batal) atau tercatat di riwayat aktivitas ditolak dengan HTTP 409 dan penjelasan jelas.
- Pekerjaan dapat diberi lebih dari satu user dan diubah penanggung jawabnya; setiap perubahan tercatat di Timeline.
- Nama user yang diedit langsung tampil terbarui pada Daftar, Timeline, dan filter.
- Filter user berlaku di tampilan Daftar dan Timeline (baik mode Ringkas maupun Card).
- Sub-toggle `Ringkas` / `Card` tersedia di Timeline; mode Card menampilkan grid kartu responsif per tanggal berisi jenis aktivitas, waktu, judul, transisi status/user, cuplikan catatan, tenggat, dan penanggung jawab.
- Migrasi dari database v0 dan v1 mempertahankan seluruh pekerjaan dan riwayat sebelumnya.
- Snapshot terakhir untuk pekerjaan dan master user dapat dibaca offline.

## Verifikasi

- `npm run typecheck`, `npm run build`, dan `npm test` (mencakup migrasi v0→v2 dan v1→v2, CRUD user, larangan hapus user terpakai/riwayat, multi-assignee, dan pencatatan aktivitas `assignees`).
- Pemeriksaan UI terender pada viewport desktop (1440 px) dan ponsel (390 px, 320 px) untuk Daftar, Timeline Ringkas, Timeline Card, filter user, dialog edit multi-user, dan halaman `/users`.
