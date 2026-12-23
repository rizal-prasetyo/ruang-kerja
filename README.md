# Ruangkerja

Aplikasi pencatat pekerjaan pribadi. Tambah pekerjaan, isi catatan atau tenggat, lalu ubah status antara **Belum dikerjakan**, **Dikerjakan**, **Pending**, **Selesai**, dan **Batal**.

Pilih **Timeline** di sebelah **Daftar** untuk melihat pembuatan pekerjaan dan perubahan statusnya, dari aktivitas terbaru. Pencarian dan filter status tetap tersedia. Pekerjaan lama tampil dengan tanggal pembuatan yang tersimpan. Riwayat perubahan status mulai dicatat saat aplikasi diperbarui.

## Menjalankan aplikasi

Gunakan Node.js 26 atau lebih baru dan npm (`nvm install` membaca `.nvmrc`).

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

## Deploy dengan PM2

Salin [.env.example](.env.example) menjadi `.env` lalu sesuaikan `PORT`, `HOSTNAME`, dan `WORKLIST_DB_PATH` sesuai kebutuhan.

```sh
cp .env.example .env
nvm use
npm ci
npm run build
npm run pm2:start
pm2 save
```

Konfigurasi PM2 ada di [ecosystem.config.cjs](ecosystem.config.cjs) dan otomatis membaca `.env` maupun variabel lingkungan shell:

- **Mode `fork` (1 instance)**: diperlukan karena SQLite menyimpan file database lokal pada disk.
- **Mengubah port**: ubah `PORT` di `.env` (atau kirim lewat shell, mis. `PORT=4000`), lalu jalankan `npm run pm2:reload`.
- **Memantau & menghentikan**: `npm run pm2:logs` dan `npm run pm2:stop`.
- **Menjalankan otomatis saat boot**: `pm2 startup` lalu ikuti instruksi yang ditampilkan PM2.
- **Reverse proxy Apache2** (termasuk akses subpath `x.x.x.x/ruang-kerja`): lihat [docs/DEPLOY-APACHE2.md](docs/DEPLOY-APACHE2.md).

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

