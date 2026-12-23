# Keputusan

- Gunakan SQLite bawaan Node dengan disk persisten.
- Mulai dengan empat status, judul wajib, catatan dan tenggat opsional.
- Pertahankan SQLite sebagai sumber data, dengan salinan baca terakhir di browser.
- Gunakan nama Ruangkerja serta simbol lembar kerja bercentang.
- Tambahkan Batal sebagai status yang dapat dipilih kembali. Timeline mencatat pembuatan dan perubahan status. Migrasi mempertahankan pekerjaan lama dan menggunakan tanggal pembuatan yang tersimpan sebagai entri awal.
- Tambahkan Master User tanpa login di `/users` dengan satu field `nama` unik (case-insensitive). Pekerjaan dapat memiliki nol, satu, atau lebih dari satu penanggung jawab, dan setiap pergantian dicatat pada Timeline. User tidak boleh dihapus selama pernah dipakai pada pekerjaan apa pun (termasuk Selesai/Batal) atau tercatat pada riwayat aktivitas.
- Tambahkan sub-mode `Ringkas` / `Card` pada Timeline; mode Card menyajikan grid kartu responsif per tanggal dengan jenis aktivitas, transisi status/penanggung jawab, catatan singkat, tenggat, dan penanggung jawab.
- Tambahkan tampilan papan Kanban sebagai tab ketiga (`Daftar` · `Kanban` · `Timeline`) di halaman `/` dengan lima kolom status (termasuk `Batal`), drag-and-drop antar kolom sekaligus fallback menu pindah status untuk keyboard & ponsel, serta urutan kartu mengikuti pengurutan (`Terbaru`, `Terlama`, `Tenggat terdekat`) tanpa perubahan skema SQLite (RFC-003).
- Tambahkan filter periode tanggal adaptif (`DateRangePicker`: preset cepat + kalender rentang kustom; dasar `Tanggal dibuat` / `Tenggat` di Daftar & Kanban dan `Tanggal aktivitas` di Timeline) serta standardisasi seluruh elemen form dan UI pada halaman fitur ke komponen `src/components/ui/` berbasis Radix UI tanpa elemen kontrol HTML native (RFC-004).
- Tambahkan fitur proyek (`work_feature`, skema SQLite `user_version = 3`) dengan lima status yang sama serta sinkronisasi progres dan status otomatis ke pekerjaan induk. Fitur `Batal` dikecualikan dari pembagi persentase progres; status induk dikunci (`409 Conflict` di API, *Otomatis dari fitur* di UI) selama pekerjaan memiliki minimal satu fitur (RFC-005).
- Tambahkan Master Client tanpa login di `/clients` (`clients`, skema SQLite `user_version = 4`) dengan satu field `nama` unik (case-insensitive). Satu pekerjaan memiliki nol atau satu client opsional (`work.client_id`, `ON DELETE RESTRICT`); client yang masih dipakai di pekerjaan apa pun (termasuk Selesai/Batal) tidak dapat dihapus (RFC-006).

