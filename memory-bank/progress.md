# Progress Ruangkerja

## Goals

- Pengguna dapat mencatat pekerjaan pribadi, menemukan pekerjaan yang perlu tindakan, dan mengubah status langsung dari daftar.
- Data tersimpan di SQLite setelah refresh dan restart server.
- Alur utama tersedia pada desktop dan ponsel dengan keyboard atau sentuhan.
- PWA dapat dipasang di platform yang mendukung instalasi. Daftar terakhir tersedia offline setelah kunjungan produksi yang berhasil.
- Aplikasi ditujukan untuk penggunaan pribadi pada localhost atau jaringan privat.

## Tahap 1 · Pencatatan dan status

- [x] Judul wajib. Catatan dan tenggat opsional.
- [x] Pekerjaan dapat ditambah, diedit, dan dihapus setelah konfirmasi.
- [x] Input yang tidak valid ditolak dengan pesan dalam bahasa Indonesia.
- [x] Pekerjaan dapat berpindah antar lima status melalui menu status, termasuk Batal.
- [x] Jumlah pekerjaan per status dan progres selesai mengikuti daftar tersimpan.
- [x] Pencarian mencocokkan judul dan catatan. Daftar dapat diurutkan berdasarkan waktu pembuatan atau tenggat.

Bukti mencakup CRUD pada Chromium, validasi judul/status/tanggal, filter dan pencarian, pengurutan tenggat dengan entri tanpa tanggal di bagian akhir, serta persistensi setelah proses server dimulai ulang.

## Tahap 2 · PWA

- [x] Manifest menautkan ikon PNG untuk instalasi dan tampilan standalone.
- [x] Saat offline, aplikasi menampilkan daftar terakhir yang tersimpan dan menonaktifkan penulisan.

Chromium melaporkan persyaratan instalasi terpenuhi. Muat ulang offline menyajikan shell dari service worker. Tampilan 1440 px, 390 px, dan 320 px diperiksa. Escape menutup dialog dan mengembalikan fokus ke tombol pembuka.

## Tahap 3 · Status Batal dan timeline

- [x] Timeline mengelompokkan pembuatan pekerjaan dan perubahan status berdasarkan tanggal, dengan aktivitas terbaru di atas.
- [x] Pencarian dan filter berdasarkan status saat ini berlaku di tampilan Daftar dan Timeline.
- [x] Setelah migrasi, pekerjaan lama tetap tersedia dengan tanggal pembuatan yang tersimpan. Perubahan status berikutnya otomatis masuk timeline.
- [x] Hasil terakhir yang tersimpan dapat dibaca offline.

Pengujian API produksi memverifikasi migrasi dari database lama, perubahan status lewat PATCH dan PUT, permintaan status berulang, pembuatan pekerjaan Batal, dan penghapusan aktivitas terkait. Chromium memverifikasi pengelompokan tanggal, filter, pencarian, tampilan 320 px, 390 px, dan 1440 px, pembacaan offline, serta pengembalian fokus setelah dialog ditutup.

## Tahap 4 · Mode Card Timeline dan Master User

- [x] Halaman `/users` menampilkan daftar user beserta jumlah pekerjaan terkait dan status dapat dihapus, tanpa login.
- [x] User dapat ditambah dan diedit namanya (1–80 karakter, unik case-insensitive); perubahan nama langsung tampil di pekerjaan dan riwayat.
- [x] Penghapusan user yang pernah dipakai di pekerjaan apa pun (termasuk Selesai/Batal) atau tercatat di riwayat ditolak dengan HTTP 409 dan pesan bahasa Indonesia.
- [x] Setiap pekerjaan mendukung nol, satu, atau lebih dari satu penanggung jawab melalui dialog edit dan menu cepat.
- [x] Pembuatan pekerjaan dengan user dan pergantian penanggung jawab otomatis tercatat di Timeline.
- [x] Filter user (`Semua user`, `Tanpa user`, atau user tertentu) berlaku di tampilan Daftar dan Timeline.
- [x] Sub-toggle **Ringkas / Card** tersedia di Timeline; mode Card menampilkan grid kartu responsif per tanggal beserta konteks pekerjaan.
- [x] Migrasi database v0 dan v1 ke v2 mempertahankan seluruh data sebelumnya.
- [ ] Daftar pekerjaan dan daftar user terakhir dapat dibaca offline (snapshot `ruangkerja:work-v1`, `ruangkerja:users-v1`, dan cache service worker `ruangkerja-shell-v3` untuk `/` serta `/users` sudah diimplementasikan; pengujian mode offline browser belum dijalankan pada sesi ini).

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (migrasi v0→v2 dan v1→v2, CRUD user, duplikasi 409, larangan hapus user terpakai/riwayat 409, perubahan nama tercermin di pekerjaan & riwayat, multi-assignee, aktivitas `created`/`status`/`assignees`, cascade delete pekerjaan, respons HTML `/users`), serta tangkapan layar produksi pada 1440 px, 390 px, dan 320 px untuk Daftar, Timeline Ringkas, Timeline Card, dan Master User.
