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

## Tahap 5 · Tampilan Kanban

- [x] Tab tampilan **Kanban** tersedia di toolbar utama halaman `/` sejajar dengan **Daftar** dan **Timeline** (serta dapat dibuka langsung via `?view=kanban`).
- [x] Papan Kanban menampilkan 5 kolom sesuai lima status (`Belum dikerjakan`, `Dikerjakan`, `Pending`, `Selesai`, `Batal`), masing-masing memiliki header berisi ikon status, label teks bahasa Indonesia, jumlah kartu (angka tabular), dan tombol tambah cepat pekerjaan untuk status kolom tersebut.
- [x] Kartu pekerjaan dapat dipindahkan antar kolom melalui drag-and-drop maupun melalui menu pindah status pada kartu (untuk keyboard dan perangkat sentuh); perubahan status langsung tersimpan ke SQLite dan otomatis tercatat pada Timeline.
- [x] Urutan kartu di dalam tiap kolom mengikuti pilihan pengurutan toolbar (`Terbaru`, `Terlama`, `Tenggat terdekat`).
- [x] Setiap kartu menampilkan judul (dapat diklik untuk membuka detail/edit), cuplikan catatan bila ada, penanggung jawab dengan menu ubah cepat, tenggat (dengan penanda lewat tenggat untuk status aktif), serta aksi edit dan hapus.
- [x] Pencarian, filter status, dan filter user berlaku pada papan Kanban (saat filter satu status aktif, papan memfokuskan kolom status tersebut).
- [x] Tampilan Kanban nyaman digunakan pada desktop dan ponsel (termasuk lebar `390 px` dan `320 px`) tanpa overflow horizontal, serta dapat dibaca secara offline dari snapshot terakhir dengan aksi tulis dinonaktifkan.

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (4/4 lolos), pengujian Chromium interaktif pada database SQLite terpisah (pindah tab ke Kanban, 5 kolom utuh di 1440 px, drag-and-drop dengan sorotan target + pencatatan otomatis ke Timeline, pindah status lewat menu aksi kartu, tombol `+` per kolom mempra-pilih status di dialog, filter 1 kolom + tombol `Semua kolom`, mode offline baca-saja, nol exception konsol), serta inspeksi tangkapan layar produksi pada 1440 px, 390 px, dan 320 px tanpa overflow horizontal.

## Tahap 6 · Filter periode tanggal & komponen UI menyeluruh

- [x] Kontrol **Filter periode tanggal** tersedia di toolbar `/` berbasis komponen Popover + kalender kustom, dengan preset cepat (`Semua periode`, `Hari ini`, `7 hari terakhir`, `30 hari terakhir`, `Bulan ini`) dan pilihan rentang tanggal kustom (`Dari – Sampai`).
- [x] Pada tampilan **Daftar** dan **Kanban**, pengguna dapat memilih dasar tanggal (`Tanggal dibuat` atau `Tenggat`) di dalam popover filter; pada tampilan **Timeline**, filter otomatis menyaring aktivitas berdasarkan **Tanggal aktivitas**.
- [x] Filter periode tanggal dapat dikombinasikan dengan pencarian, filter status, dan filter user, menampilkan pil filter aktif yang dapat dihapus satu klik, serta tetap berjalan di mode baca offline.
- [x] Seluruh elemen form dan kontrol UI pada fitur utama berbasis komponen `src/components/ui/` (Radix `Select` untuk status, `DatePicker` kalender untuk tenggat, Radix `Checkbox`, `ToggleGroup`, `Progress`, `Table`, `Textarea`, `Button`, `Badge`, dan komponen feedback) tanpa elemen kontrol HTML native.

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (4/4 lolos), audit grep memastikan nol kontrol HTML native di `src/components/*.tsx`, serta pengujian Chromium interaktif & inspeksi tangkapan layar pada 1440 px dan 320 px (preset `7 hari terakhir`, perpindahan dasar `Tanggal dibuat` ↔ `Tenggat`, mode adaptif `Berdasarkan tanggal aktivitas` pada Timeline, rentang kalender kustom, reset pil filter, Radix `Select` + `DatePicker` kalender + `Checkbox` di dalam dialog pekerjaan, nol overflow horizontal, dan nol error konsol).

## Tahap 7 · Fitur proyek dan sinkronisasi progres otomatis

- [x] Setiap pekerjaan dapat memiliki nol, satu, atau banyak fitur (judul wajib 1–140 karakter, catatan opsional maksimal 1.000 karakter, dan status dari lima status yang sama termasuk Batal).
- [x] Fitur dapat ditambahkan saat membuat pekerjaan baru maupun dikelola (tambah, edit, ubah status, hapus) langsung di dalam dialog pekerjaan.
- [x] Fitur berstatus **Batal** dikecualikan dari pembagi persentase progres (`selesai / fitur aktif`). Jika seluruh fitur Batal, progres `0%`.
- [x] Status pekerjaan induk diturunkan otomatis dari kombinasi fitur dan perubahannya otomatis tercatat pada Timeline.
- [x] Selama pekerjaan memiliki minimal satu fitur, status induk dikunci di Daftar, Kanban (drag maupun menu), dan dialog edit dengan keterangan *Otomatis dari fitur*, serta `PATCH /api/work/{id}` yang mengganti status secara manual ditolak dengan HTTP `409`. Setelah fitur terakhir dihapus, status induk kembali dapat diubah manual.
- [x] Ringkasan progres fitur tampil konsisten pada Daftar, Kanban, dan Timeline Card, serta tetap dapat dibaca offline dari snapshot terakhir.
- [x] Migrasi database v0, v1, dan v2 ke v3 mempertahankan seluruh data sebelumnya.

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (6/6 lulus: migrasi `v0→v3`, `v1→v3`, `v2→v3`, CRUD fitur, `POST /api/work` dengan `features[]`, aturan sinkronisasi status + pengecualian `Batal`, penguncian `409`, pembukaan kunci setelah fitur terakhir dihapus, pencatatan otomatis ke Timeline, dan cascade delete), audit nol kontrol HTML native di `src/components/*.tsx`, `impeccable detect --json --changed` (exit code 0), serta inspeksi tangkapan layar produksi pada `1440×900`, `390×844`, dan `320×740` untuk Daftar, Kanban, dan Timeline Card tanpa overflow horizontal.

## Tahap 8 · Master Client dan filter client

- [x] Halaman `/clients` menampilkan daftar client beserta jumlah pekerjaan terkait dan status dapat dihapus, tanpa login.
- [x] Client dapat ditambah dan diedit namanya (1–80 karakter, unik case-insensitive); perubahan nama langsung tampil di pekerjaan terkait.
- [x] Penghapusan client yang masih dipakai di pekerjaan apa pun (termasuk Selesai/Batal) ditolak dengan HTTP `409` dan pesan bahasa Indonesia.
- [x] Setiap pekerjaan mendukung pemilihan nol atau satu client opsional melalui dialog edit maupun API `PATCH /api/work/{id}`.
- [x] Badge client tampil ringkas pada Daftar, Kanban, dan Timeline Card.
- [x] Filter client (`Semua client`, `Tanpa client`, atau client tertentu) berlaku di tampilan Daftar, Kanban, dan Timeline, serta pencarian ikut mencocokkan nama client.
- [x] Migrasi database v0, v1, v2, dan v3 ke v4 mempertahankan seluruh data sebelumnya.
- [x] Daftar client terakhir dapat dibaca offline dari snapshot terakhir (`ruangkerja:clients-v1` + cache service worker `ruangkerja-shell-v5` untuk `/`, `/clients`, dan `/users`).

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (8/8 lulus: migrasi `v0/v1/v2/v3 → v4`, CRUD client, duplikasi `409`, larangan hapus client terpakai `409`, sinkronisasi nama pada pekerjaan, `POST/PUT/PATCH clientId`, dan halaman `/clients` `200`), audit nol kontrol HTML native di `src/components/*.tsx`, serta inspeksi tangkapan layar produksi pada `1440×900` dan `320×740` untuk Daftar, Master Client, Kanban, dan Timeline Card.

## Tahap 9 · Tampilan Time Table (Gantt) dan berkas rujukan per fitur

- [x] Tab tampilan **Timetable** tersedia di `/` sejajar **Daftar**, **Kanban**, dan **Timeline** (`?view=timetable`), dengan skala **Hari**, **Minggu**, dan **Bulan**, navigasi periode, serta garis penanda **Hari ini**.
- [x] Setiap fitur mendukung tanggal mulai (`startDate`) dan tenggat (`dueDate`) opsional dengan validasi `startDate <= dueDate`.
- [x] Baris proyek menampilkan rentang gabungan fitur-fiturnya (atau fallback tanggal dibuat/tenggat induk) dan dapat diperluas/dilipat untuk melihat sub-baris fitur; klik item membuka dialog detail/edit.
- [x] Filter status, client, user, periode tanggal, dan pencarian berlaku di **Timetable**, tanpa overflow horizontal halaman pada `1440 px`, `390 px`, dan `320 px`.
- [x] Setiap fitur tersimpan mendukung unggah banyak berkas gambar dan dokumen hingga **20 MB** per berkas di disk lokal (`data/uploads/` / `WORKLIST_UPLOAD_DIR`), serta menolak ekstensi executable berbahaya.
- [x] Gambar raster dan PDF dapat dipratinjau aman (`nosniff`, `CSP: sandbox`); seluruh jenis dokumen dapat diunduh; berkas dapat dihapus setelah konfirmasi.
- [x] Menghapus lampiran, fitur, atau pekerjaan induk turut menghapus berkas fisik dari disk lokal.
- [x] Jumlah berkas rujukan tampil ringkas pada dialog pekerjaan, detail fitur (Daftar, Kanban, Timeline Card), dan **Timetable**; metadata tanggal & lampiran tetap terbaca offline.
- [x] Migrasi database v0, v1, v2, v3, dan v4 ke v5 mempertahankan seluruh data sebelumnya.
- [x] Mode **Layar penuh** tersedia pada toolbar `/` (berlaku untuk **Daftar**, **Kanban**, **Timetable**, dan **Timeline**, serta pratinjau gambar/PDF; mendukung `?fullscreen=1` dan `Escape` untuk keluar) yang menyembunyikan sidebar, topbar, hero, dan kartu ringkasan.

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (10/10 lulus: migrasi `v0/v1/v2/v3/v4 → v5`, validasi tanggal fitur, upload/preview/download/delete lampiran, header keamanan `nosniff`/`CSP: sandbox`/`Content-Disposition`, SVG dipaksa `attachment`, penolakan executable `.exe`/`.sh`, file kosong, dan >20 MB, serta cascade hapus file fisik), audit nol kontrol HTML native di `src/components/*.tsx`, serta inspeksi tangkapan layar produksi pada `1440×900`, `390×844`, dan `320×740` (Timetable Minggu/Hari/Bulan, dialog daftar berkas, pratinjau gambar `240×150`, editor fitur dengan berkas rujukan, dan Daftar diperluas; nol error konsol dan nol overflow horizontal).

## Tahap 10 · Penanda `Fitur` dan `Revisi` pada daftar fitur

- [x] Setiap item `work_feature` mendukung jenis `Fitur` (default) atau `Revisi` beserta tautan opsional ke fitur asal (`parentFeatureId`) pada pekerjaan yang sama.
- [x] Menambah revisi aktif pada proyek berstatus `Selesai` otomatis menurunkan progres dan mengubah status proyek induk ke `Dikerjakan`.
- [x] Validasi menolak penautan revisi ke pekerjaan lain, dirinya sendiri, atau sesama revisi (`HTTP 400`); menghapus fitur asal mengubah `parentFeatureId` revisi terkait menjadi `null`.
- [x] Filter cepat `Semua / Fitur / Revisi` tersedia di editor dan detail fitur bila terdapat revisi, serta badge `Revisi` dan ringkasan revisi tampil di editor, detail fitur (Daftar/Kanban/Timeline Card), dan Timetable.
- [x] Migrasi database v0–v5 ke v6 mempertahankan seluruh data fitur dan lampiran sebelumnya.

Verifikasi dilakukan melalui `npm run typecheck`, `npm run build`, `npm test` (12/12 lulus: migrasi `v0–v5 → v6`, CRUD revisi, validasi lintas pekerjaan/diri sendiri/sesama revisi `400`, larangan ubah fitur yang masih dirujuk revisi `409`, pembukaan ulang otomatis `Selesai → Dikerjakan`, `ON DELETE SET NULL`), audit nol kontrol HTML native di `src/components/*.tsx`, serta inspeksi tangkapan layar produksi pada `1440×900` dan `320×740` (Daftar diperluas + filter `Revisi`, editor pekerjaan, Timetable layar penuh dengan badge `Rev`; nol error konsol dan nol overflow horizontal).
