# Ruangkerja

Aplikasi pencatat pekerjaan pribadi. Tambah pekerjaan, isi catatan atau tenggat, lalu ubah status antara **Belum dikerjakan**, **Dikerjakan**, **Pending**, **Selesai**, dan **Batal**.

Pilih **Timeline** di sebelah **Daftar** untuk melihat pembuatan pekerjaan dan perubahan statusnya, dari aktivitas terbaru. Pencarian dan filter status tetap tersedia. Pekerjaan lama tampil dengan tanggal pembuatan yang tersimpan. Riwayat perubahan status mulai dicatat saat aplikasi diperbarui.

## Menjalankan aplikasi

Gunakan Node.js 22.15 atau lebih baru dan npm.

```sh
npm ci
npm run dev
```

Buka [Ruangkerja](http://127.0.0.1:3000). Aplikasi membuka daftar kosong, lalu menyimpan data ke `data/ruangkerja.sqlite`. Atur `WORKLIST_DB_PATH` untuk memilih lokasi lain.

## Memasang PWA

```sh
npm run build
npm start
```

Di Chrome atau Edge, pilih **Pasang aplikasi**. Di Safari seluler, pilih **Bagikan** lalu **Tambahkan ke Layar Utama**. Service worker aktif di build produksi melalui localhost atau HTTPS.

Setelah data berhasil dimuat, browser dapat membuka daftar dan timeline terakhir secara offline. Penulisan memerlukan koneksi ke server SQLite.

## Penyimpanan

Perintah standar membatasi akses ke komputer ini. Untuk akses jarak jauh, gunakan disk persisten dan batasi akses ke jaringan privat. Semua orang yang dapat membuka instans ini dapat melihat dan mengubah pekerjaan. Untuk salinan manual, hentikan server dan salin database beserta file pendamping SQLite yang masih ada.

## Dokumentasi

- [PRD](docs/PRD.md)
- [Arsitektur](docs/ARCHITECTURE.md)
- [Desain](docs/DESIGN.md)
- [Aturan proyek](docs/RULES.md)
- [Skema dan API](docs/SCHEMA.md)
- [Checklist verifikasi](memory-bank/progress.md)

Jalankan `npm run build` lalu `npm test` untuk memeriksa migrasi SQLite dan status melalui API produksi.

