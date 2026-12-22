**Dokumen terkait** · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [RULES](./RULES.md) · [SCHEMA](./SCHEMA.md)

# PRD Ruangkerja

## 1. Tujuan

Pengguna dapat mencatat pekerjaan pribadi, menemukan pekerjaan yang perlu tindakan, dan mengubah status langsung dari daftar. Bahasa antarmuka adalah bahasa Indonesia.

## 2. Kebutuhan nonfungsional

- Data tersimpan di SQLite setelah refresh dan restart server.
- Alur utama tersedia pada desktop dan ponsel dengan keyboard atau sentuhan.
- PWA dapat dipasang di platform yang mendukung instalasi. Daftar terakhir tersedia offline setelah kunjungan produksi yang berhasil.
- Aplikasi ditujukan untuk penggunaan pribadi pada localhost atau jaringan privat.

## 3. Pengguna dan akses

Satu jenis akses dengan kemampuan membaca, menulis, dan menghapus. Instans dapat langsung dibuka tanpa login.

## 4. Catat dan kelola pekerjaan

Sebagai pengguna, saya bisa mencatat pekerjaan dan memperbarui isinya saat informasi berubah.

### Kriteria penerimaan

- Judul wajib. Catatan dan tenggat opsional.
- Pekerjaan dapat ditambah, diedit, dan dihapus setelah konfirmasi.
- Input yang tidak valid ditolak dengan pesan dalam bahasa Indonesia.

## 5. Ubah status dan temukan pekerjaan

Sebagai pengguna, saya bisa memfilter pekerjaan yang membutuhkan tindakan.

### Kriteria penerimaan

- Pekerjaan dapat berpindah antar lima status melalui menu status, termasuk Batal.
- Jumlah pekerjaan per status dan progres selesai mengikuti daftar tersimpan.
- Pencarian mencocokkan judul dan catatan. Daftar dapat diurutkan berdasarkan waktu pembuatan atau tenggat.

## 6. Pasang dan baca offline

Sebagai pengguna, saya dapat membuka Ruangkerja dari layar utama dan membaca pekerjaan terakhir ketika server tidak terjangkau.

### Kriteria penerimaan

- Manifest menautkan ikon PNG untuk instalasi dan tampilan standalone.
- Saat offline, aplikasi menampilkan daftar terakhir yang tersimpan dan menonaktifkan penulisan.

## 7. Import, ekspor, dan laporan

Ringkasan operasional berupa jumlah per status dan rasio selesai. Impor dan ekspor belum dijadwalkan dalam versi awal.

## 8. Tahapan pengembangan

1. Aplikasi dasar, SQLite, CRUD, status, pencarian, dan urutan.
2. Instalasi PWA, cache baca, dan verifikasi browser lintas ukuran.
3. Status Batal dan timeline aktivitas.

## 9. Timeline aktivitas pekerjaan

Sebagai pengguna, saya dapat melihat urutan pekerjaan yang dibuat dan statusnya berubah.

### Kriteria penerimaan

- Timeline mengelompokkan pembuatan pekerjaan dan perubahan status berdasarkan tanggal, dengan aktivitas terbaru di atas.
- Pencarian dan filter berdasarkan status saat ini berlaku di tampilan Daftar dan Timeline.
- Setelah migrasi, pekerjaan lama tetap tersedia dengan tanggal pembuatan yang tersimpan. Perubahan status berikutnya otomatis masuk timeline.
- Hasil terakhir yang tersimpan dapat dibaca offline.

