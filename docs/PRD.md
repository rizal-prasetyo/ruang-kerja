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

4. Mode Card pada Timeline, Master User (`/users`), penugasan multi-user, filter user, dan riwayat penanggung jawab.
5. Tampilan papan Kanban lima kolom (termasuk Batal) dengan drag-and-drop, pemindahan status aksesibel, dan pengurutan per kolom.
6. Filter periode tanggal adaptif (preset cepat + kalender rentang kustom) serta standardisasi seluruh elemen UI berbasis komponen (`src/components/ui/`).
7. Fitur dalam proyek/pekerjaan dengan 5 status yang sama serta sinkronisasi progres dan status otomatis ke pekerjaan induk.
8. Master Client (`/clients`), pilihan client opsional pada pekerjaan/proyek, badge client, dan filter client lintas tampilan.
9. Tampilan Time Table (Gantt), tanggal mulai/tenggat per fitur, dan unggah berkas dokumen/gambar rujukan per fitur.
10. Penanda jenis item `Fitur` vs `Revisi` pada `work_feature` beserta opsional tautan fitur asal, filter cepat, dan penghitung revisi.

## 9. Timeline aktivitas pekerjaan

Sebagai pengguna, saya dapat melihat urutan pekerjaan yang dibuat dan statusnya berubah.

### Kriteria penerimaan

- Timeline mengelompokkan pembuatan pekerjaan dan perubahan status berdasarkan tanggal, dengan aktivitas terbaru di atas.
- Pencarian dan filter berdasarkan status saat ini berlaku di tampilan Daftar dan Timeline.
- Setelah migrasi, pekerjaan lama tetap tersedia dengan tanggal pembuatan yang tersimpan. Perubahan status berikutnya otomatis masuk timeline.
- Hasil terakhir yang tersimpan dapat dibaca offline.

## 10. Master User dan penugasan pekerjaan

Sebagai pengguna, saya dapat mengelola daftar user penanggung jawab tanpa login dan memilih satu atau lebih user pada setiap pekerjaan.

### Kriteria penerimaan

- Halaman khusus `/users` menampilkan daftar user beserta jumlah pekerjaan terkait dan status apakah user dapat dihapus.
- User hanya menyimpan nama (wajib, 1–80 karakter, unik tanpa membedakan huruf besar/kecil). Aplikasi tetap tanpa login.
- User dapat ditambah dan diedit namanya. Perubahan nama langsung tampil di pekerjaan dan riwayat aktivitas.
- User yang pernah dipakai pada pekerjaan apa pun (termasuk Selesai/Batal) atau tercatat pada riwayat aktivitas tidak dapat dihapus dan ditolak dengan pesan bahasa Indonesia yang jelas. User yang belum pernah dipakai dapat dihapus setelah konfirmasi.
- Setiap pekerjaan dapat memiliki nol, satu, atau lebih dari satu penanggung jawab yang dapat dipilih atau diganti melalui dialog edit maupun menu cepat penanggung jawab.
- Pembuatan pekerjaan dengan user dan setiap perubahan penanggung jawab otomatis tercatat dalam Timeline.
- Filter berdasarkan user (`Semua user`, `Tanpa user`, atau user tertentu) berlaku di tampilan Daftar dan Timeline.
- Daftar user terakhir yang berhasil dimuat dapat dibaca offline pada mode baca saja.

## 11. Mode Card pada Timeline

Sebagai pengguna, saya dapat beralih antara tampilan Timeline Ringkas dan Card untuk memindai aktivitas beserta konteks pekerjaan.

### Kriteria penerimaan

- Saat tampilan Timeline aktif, sub-toggle **Ringkas** dan **Card** tersedia di toolbar.
- Mode **Card** tetap mengelompokkan aktivitas per tanggal (terbaru di atas) dalam grid kartu responsif (multi-kolom pada desktop, satu kolom pada ponsel).
- Setiap kartu menampilkan jenis aktivitas, waktu, judul pekerjaan, transisi status atau perubahan penanggung jawab, cuplikan catatan bila ada, tenggat, dan penanggung jawab saat ini.
- Pencarian, filter status, dan filter user berlaku di mode Ringkas maupun Card.
- Mode Card dapat dibaca offline dari snapshot terakhir.

## 12. Tampilan Kanban

Sebagai pengguna, saya dapat memantau sebaran pekerjaan per status dalam bentuk papan kolom Kanban dan memindahkan status pekerjaan secara langsung.

### Kriteria penerimaan

- Tab tampilan **Kanban** tersedia di toolbar utama halaman `/` sejajar dengan **Daftar** dan **Timeline** (serta dapat dibuka langsung via `?view=kanban`).
- Papan Kanban menampilkan 5 kolom sesuai lima status (`Belum dikerjakan`, `Dikerjakan`, `Pending`, `Selesai`, `Batal`), masing-masing memiliki header berisi ikon status, label teks bahasa Indonesia, jumlah kartu (angka tabular), dan tombol tambah cepat pekerjaan untuk status kolom tersebut.
- Kartu pekerjaan dapat dipindahkan antar kolom melalui drag-and-drop maupun melalui menu pindah status pada kartu (untuk keyboard dan perangkat sentuh); perubahan status langsung tersimpan ke SQLite dan otomatis tercatat pada Timeline.
- Urutan kartu di dalam tiap kolom mengikuti pilihan pengurutan toolbar (`Terbaru`, `Terlama`, `Tenggat terdekat`).
- Setiap kartu menampilkan judul (dapat diklik untuk membuka detail/edit), cuplikan catatan bila ada, penanggung jawab dengan menu ubah cepat, tenggat (dengan penanda lewat tenggat untuk status aktif), serta aksi edit dan hapus.
- Pencarian, filter status, dan filter user berlaku pada papan Kanban (saat filter satu status aktif, papan memfokuskan kolom status tersebut).
- Tampilan Kanban nyaman digunakan pada desktop dan ponsel (termasuk lebar `390 px` dan `320 px`) tanpa overflow horizontal, serta dapat dibaca secara offline dari snapshot terakhir dengan aksi tulis dinonaktifkan.

## 13. Filter periode tanggal dan antarmuka berbasis komponen

Sebagai pengguna, saya dapat menyaring pekerjaan maupun aktivitas berdasarkan periode tanggal tertentu dan berinteraksi dengan kontrol antarmuka kustom yang konsisten di semua browser.

### Kriteria penerimaan

- Kontrol **Filter periode tanggal** tersedia di toolbar `/` berbasis komponen Popover + kalender kustom, dengan preset cepat (`Semua periode`, `Hari ini`, `7 hari terakhir`, `30 hari terakhir`, `Bulan ini`) dan pilihan rentang tanggal kustom (`Dari – Sampai`).
- Pada tampilan **Daftar** dan **Kanban**, pengguna dapat memilih dasar tanggal (`Tanggal dibuat` atau `Tenggat`) di dalam popover filter; pada tampilan **Timeline**, filter otomatis menyaring aktivitas berdasarkan **Tanggal aktivitas**.
- Filter periode tanggal dapat dikombinasikan dengan pencarian, filter status, dan filter user, menampilkan pil filter aktif yang dapat dihapus satu klik, serta tetap berjalan di mode baca offline.
- Seluruh elemen form dan kontrol UI pada fitur utama berbasis komponen `src/components/ui/` (Radix `Select` untuk status, `DatePicker` kalender untuk tenggat, Radix `Checkbox`, `ToggleGroup`, `Progress`, `Table`, `Textarea`, `Button`, `Badge`, dan komponen feedback) tanpa elemen kontrol HTML native.

## 14. Fitur proyek dan sinkronisasi progres otomatis

Sebagai pengguna, saya dapat memecah satu pekerjaan/proyek menjadi beberapa fitur dengan lima status yang sama agar progres dan status proyek induk tersinkron otomatis.

### Kriteria penerimaan

- Setiap pekerjaan dapat memiliki nol, satu, atau banyak fitur (judul wajib 1–140 karakter, catatan opsional maksimal 1.000 karakter, dan status dari lima status yang sama termasuk Batal).
- Fitur dapat ditambahkan saat membuat pekerjaan baru maupun dikelola (tambah, edit, ubah status, hapus) langsung di dalam dialog pekerjaan.
- Fitur berstatus **Batal** dikecualikan dari pembagi persentase progres (`selesai / fitur aktif`). Jika seluruh fitur Batal, progres `0%`.
- Status pekerjaan induk diturunkan otomatis dari kombinasi fitur: semua Batal → `Batal`, semua fitur aktif Selesai → `Selesai`, ada fitur Dikerjakan atau sebagian Selesai → `Dikerjakan`, tidak ada Dikerjakan/Selesai namun ada Pending → `Pending`, selain itu → `Belum dikerjakan`.
- Perubahan status induk hasil sinkronisasi otomatis tercatat pada Timeline.
- Selama pekerjaan memiliki minimal satu fitur, status induk dikunci di Daftar, Kanban (drag maupun menu), dan dialog edit dengan keterangan *Otomatis dari fitur*, serta `PATCH /api/work/{id}` yang mencoba mengganti status secara manual ditolak dengan HTTP `409`. Setelah fitur terakhir dihapus, status induk kembali dapat diubah manual.
- Ringkasan progres fitur (jumlah selesai/aktif, persentase, dan bilah progres) tampil konsisten pada Daftar, Kanban, dan Timeline Card, serta tetap dapat dibaca offline dari snapshot terakhir.

## 15. Master Client dan filter client

Sebagai pengguna, saya dapat mengelola daftar client di `/clients`, memilih satu client opsional pada setiap proyek/pekerjaan, dan memfilter pekerjaan berdasarkan client.

### Kriteria penerimaan

- Halaman khusus `/clients` menampilkan daftar client beserta jumlah pekerjaan terkait dan status apakah client dapat dihapus, tanpa login.
- Client hanya menyimpan nama (wajib, 1–80 karakter, unik tanpa membedakan huruf besar/kecil).
- Client dapat ditambah dan diedit namanya; perubahan nama langsung tampil di seluruh pekerjaan terkait.
- Client yang masih dipakai pada pekerjaan apa pun (termasuk Selesai/Batal) tidak dapat dihapus dan ditolak dengan HTTP `409` serta pesan bahasa Indonesia. Client yang belum dipakai dapat dihapus setelah konfirmasi.
- Setiap pekerjaan dapat memilih nol atau satu client melalui dialog tambah/edit pekerjaan (`Tanpa client` tersedia).
- Badge client tampil ringkas pada Daftar, Kanban, dan Timeline Card.
- Filter client (`Semua client`, `Tanpa client`, atau client tertentu) berlaku di tampilan Daftar, Kanban, dan Timeline, serta pencarian ikut mencocokkan nama client.
- Daftar client terakhir yang berhasil dimuat dapat dibaca offline pada mode baca saja.

## 16. Tampilan Time Table (Gantt)

Sebagai pengguna, saya dapat memantau jadwal proyek dan fitur-fiturnya dalam grid rentang tanggal ala Gantt dengan skala Hari, Minggu, atau Bulan.

### Kriteria penerimaan

- Tab tampilan **Timetable** tersedia di toolbar `/` sejajar dengan **Daftar**, **Kanban**, dan **Timeline** (serta dapat dibuka langsung via `?view=timetable`).
- Setiap fitur mendukung tanggal mulai (`startDate`) dan tenggat (`dueDate`) opsional sendiri dengan validasi `startDate <= dueDate`.
- Baris proyek menampilkan rentang gabungan fitur-fiturnya (atau fallback tanggal dibuat/tenggat induk) dan dapat diperluas atau dilipat untuk menampilkan sub-baris jadwal tiap fitur.
- Tersedia pilihan skala **Hari**, **Minggu**, dan **Bulan**, tombol navigasi periode (sebelumnya, **Hari ini**, berikutnya), serta garis penanda **Hari ini**.
- Mengklik baris proyek maupun fitur membuka dialog detail/edit pekerjaan.
- Filter status, client, user, periode tanggal, dan pencarian berlaku pada **Timetable**.
- Tampilan **Timetable** tetap nyaman pada desktop dan ponsel (`390 px` dan `320 px`) dengan scroll horizontal terbatas pada kontainer grid tanpa overflow halaman, serta dapat dibaca offline dari snapshot terakhir.

## 17. Berkas rujukan per fitur

Sebagai pengguna, saya dapat mengunggah gambar maupun dokumen rujukan langsung pada setiap fitur sebagai acuan pengerjaan.

### Kriteria penerimaan

- Setiap fitur tersimpan mendukung unggah banyak berkas gambar dan dokumen dengan batas maksimal **20 MB** per berkas.
- Ekstensi executable berbahaya (`.exe`, `.bat`, `.cmd`, `.com`, `.msi`, `.ps1`, `.sh`, `.scr`, `.vbs`, `.hta`, `.pif`, `.reg`, `.jar`, `.dll`, `.cpl`, `.msp`, `.wsf`, `.wsh`, `.lnk`) ditolak dengan pesan bahasa Indonesia.
- Berkas disimpan pada disk lokal di folder `data/uploads/` (dapat dikonfigurasi melalui `WORKLIST_UPLOAD_DIR`, tidak masuk Git).
- Gambar raster dan PDF dapat dipratinjau secara aman di dalam dialog pratinjau; seluruh jenis dokumen dapat diunduh; berkas dapat dihapus setelah konfirmasi.
- Menghapus lampiran, fitur, atau pekerjaan induk turut menghapus berkas fisik yang terkait dari disk lokal.
- Jumlah berkas rujukan tampil ringkas pada dialog pekerjaan, detail fitur (Daftar, Kanban, Timeline Card), dan **Timetable**.
- Daftar metadata berkas terakhir tetap terbaca offline; unggah, hapus, dan unduh membutuhkan koneksi server.

## 18. Penanda `Fitur` dan `Revisi` pada daftar fitur

Sebagai pengguna, saya dapat menandai item sebagai **Revisi** (dan menautkannya ke fitur asal bila ada) tanpa menambah kolom status baru di Kanban agar poin revisi, tenggat, dan lampiran revisi tetap terpisah rapi.

### Kriteria penerimaan

- Setiap item pada daftar fitur mendukung jenis **`Fitur`** (default) atau **`Revisi`**, serta tautan opsional ke satu fitur utama pada pekerjaan yang sama (`parentFeatureId`).
- Menambah revisi aktif pada proyek berstatus `Selesai` otomatis menurunkan persentase progres dan mengubah status proyek induk kembali ke `Dikerjakan`.
- Menautkan revisi ke pekerjaan lain, dirinya sendiri, atau sesama revisi ditolak dengan HTTP `400`.
- Menghapus fitur asal mengubah `parentFeatureId` revisi terkait menjadi `null` tanpa menghapus revisi.
- Filter cepat **`Semua / Fitur / Revisi`** muncul di editor dan detail fitur ketika proyek memiliki revisi.
- Badge **`Revisi`** dan ringkasan jumlah revisi tampil konsisten di editor, detail fitur (Daftar, Kanban, Timeline Card), dan **Timetable**.

