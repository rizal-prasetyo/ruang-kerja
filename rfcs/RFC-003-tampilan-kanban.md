# RFC 003 · Tampilan papan Kanban

## Masalah

Ruangkerja saat ini menyediakan tampilan **Daftar** (tabel) dan **Timeline** (Ringkas dan Card). Ketika pengguna ingin melihat sebaran pekerjaan berdasarkan tahapan status secara paralel dan memindahkan pekerjaan antar status secara visual, tampilan tabel mengharuskan pengguna memindai kolom status baris demi baris.

## Perubahan dan dampak

- **Tab tampilan ketiga (`Kanban`)**: tambah opsi **Kanban** pada tombol pemilih tampilan di halaman `/` (`Daftar` · `Kanban` · `Timeline`), serta dukung parameter query `?view=kanban`.
- **Lima kolom status**: papan Kanban menampilkan kolom sesuai lima status Ruangkerja (`Belum dikerjakan`, `Dikerjakan`, `Pending`, `Selesai`, `Batal`). Setiap header kolom menampilkan ikon status, label teks bahasa Indonesia, penghitung jumlah kartu (angka tabular), serta tombol cepat `+` untuk menambah pekerjaan langsung pada status kolom tersebut.
- **Drag-and-drop dan pemindahan aksesibel**: kartu pekerjaan dapat diseret dan dilepas (drag-and-drop) antar kolom untuk memperbarui status, dilengkapi fallback menu pindah status pada setiap kartu agar seluruh alur dapat dioperasikan lewat keyboard maupun layar sentuh ponsel. Perubahan status memakai endpoint `PATCH /api/work/{id}` yang sudah ada sehingga otomatis tersimpan ke SQLite dan tercatat pada Timeline.
- **Urutan tanpa perubahan skema database**: urutan kartu di dalam setiap kolom mengikuti pilihan pengurutan toolbar (`Terbaru`, `Terlama`, `Tenggat terdekat`). Skema database tetap pada `PRAGMA user_version = 2`.
- **Filter dan pencarian bersama**: pencarian teks, filter status (bila satu status dipilih, papan memfokuskan kolom tersebut), filter penanggung jawab (`Semua user`, `Tanpa user`, atau user tertentu), dan pengurutan berlaku konsisten pada tampilan Kanban.
- **Informasi kartu dan aksi cepat**: setiap kartu menampilkan judul (dapat diklik untuk membuka dialog detail/edit), cuplikan catatan bila ada, penanggung jawab dengan menu ubah cepat, tenggat (termasuk penanda lewat tenggat untuk status aktif), serta menu aksi (Edit, Pindah status, Hapus).
- **Responsif dan baca offline**: pada layar lebar papan menampilkan tata letak multi-kolom yang dapat digulir horizontal dengan nyaman bila ruang sempit; pada ponsel (`<= 680px`, termasuk `390 px` dan `320 px`) kolom disusun vertikal penuh tanpa overflow horizontal. Saat offline, papan tetap terbaca dari snapshot terakhir (`ruangkerja:work-v1`) dengan drag-and-drop dan aksi tulis dinonaktifkan.

## Kriteria penerimaan

- Tab **Kanban** tersedia sejajar dengan **Daftar** dan **Timeline** di halaman `/` (dan dapat dibuka langsung melalui `?view=kanban`).
- Papan Kanban menampilkan 5 kolom status (`Belum dikerjakan`, `Dikerjakan`, `Pending`, `Selesai`, `Batal`) lengkap dengan ikon, label bahasa Indonesia, penghitung tabular, dan tombol tambah cepat per kolom.
- Kartu dapat dipindahkan antar kolom lewat drag-and-drop maupun menu status pada kartu (keyboard & sentuhan), dan perubahan status langsung tersimpan ke SQLite serta tercatat di Timeline.
- Urutan kartu di dalam setiap kolom mengikuti pilihan urutkan (`Terbaru`, `Terlama`, `Tenggat terdekat`).
- Pencarian, filter status, dan filter user berlaku penuh pada tampilan Kanban.
- Setiap kartu menampilkan judul, cuplikan catatan bila ada, penanggung jawab (dengan menu cepat), tenggat, serta aksi edit/hapus.
- Tampilan Kanban responsif tanpa overflow horizontal pada desktop (`1440 px`) dan ponsel (`390 px`, `320 px`), serta tetap dapat dibaca offline dalam mode baca saja.

## Verifikasi

- `npm run typecheck`, `npm run build`, dan `npm test`.
- Pemeriksaan UI terender pada viewport desktop (`1440 px`) dan ponsel (`390 px`, `320 px`) untuk papan Kanban, pemindahan status lewat drag-and-drop dan menu keyboard, tombol tambah per kolom, filter/sort, serta kondisi kosong dan offline.
