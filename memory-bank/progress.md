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
