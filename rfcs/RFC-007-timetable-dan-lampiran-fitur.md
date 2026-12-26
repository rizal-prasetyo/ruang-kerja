# RFC 007 · Tampilan Time Table (Gantt) dan berkas rujukan per fitur

## Masalah

Pengguna perlu memantau jadwal pengerjaan proyek dan fitur dalam bentuk **Time Table** berbasis rentang tanggal (ala Gantt), serta menyimpan berkas rujukan (gambar maupun dokumen) langsung pada tiap fitur sebagai acuan pengerjaan.

## Keputusan produk

1. **Bentuk Time Table**: Grid rentang tanggal ala Gantt (baris proyek yang dapat diperluas ke baris fitur, kolom **Hari / Minggu / Bulan** dengan navigasi periode dan penanda **Hari ini**).
2. **Sumber tanggal fitur**: Setiap fitur memiliki tanggal mulai (`startDate`) dan tenggat (`dueDate`) opsional sendiri; proyek menampilkan rentang gabungan fitur-fiturnya atau fallback ke tanggal dibuat/tenggat induk.
3. **Lokasi & interaksi**: Tab baru **Timetable** sejajar **Daftar**, **Kanban**, dan **Timeline** di halaman `/` (`?view=timetable`). Klik item proyek atau fitur membuka dialog detail/edit untuk mengubah data, tanggal, maupun lampiran.
4. **Aturan berkas upload**: Maksimal **20 MB** per berkas. Mendukung gambar dan seluruh jenis dokumen kecuali ekstensi executable berbahaya (`.exe`, `.bat`, `.cmd`, `.com`, `.msi`, `.ps1`, `.sh`, `.scr`, `.vbs`, `.hta`, `.pif`, `.reg`, `.jar`, `.dll`, `.cpl`, `.msp`, `.wsf`, `.wsh`, `.lnk`).
5. **Penyimpanan berkas**: Disk lokal pada folder `data/uploads/` (dapat dikonfigurasi via `WORKLIST_UPLOAD_DIR`, tidak masuk Git). Berkas fisik ikut terhapus saat lampiran, fitur, atau pekerjaan induk dihapus.

## Perubahan dan dampak

- **Skema SQLite (`PRAGMA user_version = 5`)**:
  - Tambah kolom opsional `start_date` dan `due_date` pada `work_feature` (`YYYY-MM-DD`, validasi `start_date <= due_date`).
  - Tambah tabel `work_feature_attachment` (`id`, `feature_id FK ON DELETE CASCADE`, `original_name`, `stored_name UNIQUE`, `mime_type`, `size_bytes`, `created_at`).
  - Migrasi transaksional mendukung `v0`, `v1`, `v2`, `v3`, dan `v4` ke `v5` tanpa menghapus data yang sudah ada.
- **Keamanan penyimpanan & penyajian berkas (`src/lib/uploads.ts`)**:
  - Nama file fisik memakai UUID + ekstensi tersanitasi (mencegah path traversal); verifikasi prefix direktori `uploadDir`.
  - Validasi `requireSameOrigin`, batas `20 MB` (`413`), dan daftar hitam ekstensi executable (`400`).
  - Penyajian file memakai `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, `Content-Disposition` aman (`inline` hanya untuk gambar raster aman dan PDF saat `?inline=1`, disertai `Content-Security-Policy: sandbox`; SVG/HTML/lainnya dipaksa `attachment`).
- **API**:
  - `POST /api/work/{id}/features` dan `PATCH /api/work/{id}/features/{featureId}` menerima `startDate` dan `dueDate`.
  - `POST /api/work/{id}/features/{featureId}/attachments` (`multipart/form-data`, field `file`) mengunggah lampiran dan mengembalikan `Work` induk terbaru (`201`).
  - `GET /api/work/{id}/features/{featureId}/attachments/{attachmentId}` mengunduh atau menampilkan pratinjau aman (`?inline=1`).
  - `DELETE /api/work/{id}/features/{featureId}/attachments/{attachmentId}` menghapus baris DB dan berkas fisik (`200` dengan `Work` induk terbaru).
  - Seluruh URL berkas di klien dibungkus `withBasePath()` agar tetap kompatibel dengan `BASE_PATH`.
- **Antarmuka mengikuti *The Quiet Ledger*** (`src/components/ui/*` penuh tanpa kontrol HTML native):
  - Komponen `src/components/work-timetable.tsx` dengan kolom label sticky, scroll horizontal internal di kontainer tabel, skala **Hari / Minggu / Bulan**, navigasi periode, garis **Hari ini**, batang status pastel 5 tone, progres proyek, dan baris fitur dapat diperluas/dilipat.
  - Komponen `src/components/feature-attachments.tsx` untuk upload (klik & drag-and-drop), thumbnail gambar, daftar dokumen, dialog pratinjau (gambar inline, PDF inline, fallback unduh dokumen), dan konfirmasi hapus.
  - Indikator jumlah berkas (`Paperclip`) dan rentang tanggal fitur tampil pada **WorkEditor**, **FeatureDetailsList** (Daftar/Kanban/Timeline Card), dan **Timetable**.
  - Filter status, client, user, periode tanggal, dan pencarian tetap berlaku di **Timetable**.
- **Offline**: Metadata `startDate`, `dueDate`, dan `attachments` ikut snapshot `ruangkerja:work-v1` di `localStorage`; upload, hapus, dan unduh membutuhkan koneksi server. Service worker dinaikkan ke `ruangkerja-shell-v6`.

## Kriteria penerimaan

- Tab **Timetable** tersedia di `/` dan dapat dibuka langsung melalui `?view=timetable`.
- Skala **Hari**, **Minggu**, dan **Bulan**, navigasi periode, serta tombol **Hari ini** berjalan tanpa overflow halaman pada `1440 px`, `390 px`, dan `320 px`.
- Setiap fitur mendukung tanggal mulai (`startDate`) dan tenggat (`dueDate`) opsional dengan validasi `startDate <= dueDate`.
- Baris proyek menampilkan rentang gabungan fitur-fiturnya (atau fallback tanggal dibuat/tenggat induk) dan dapat diperluas/dilipat untuk melihat jadwal fitur.
- Filter status, client, user, periode tanggal, dan pencarian berlaku di **Timetable**.
- Setiap fitur tersimpan mendukung unggah banyak berkas gambar maupun dokumen hingga `20 MB` per berkas; berkas > `20 MB` dan ekstensi executable berbahaya ditolak dengan pesan bahasa Indonesia.
- Gambar raster dan PDF dapat dipratinjau aman; seluruh jenis dokumen dapat diunduh; berkas dapat dihapus setelah konfirmasi.
- Menghapus lampiran, fitur, atau pekerjaan induk turut menghapus berkas fisik dari disk lokal.
- Migrasi dari database v0, v1, v2, v3, dan v4 ke v5 mempertahankan seluruh data sebelumnya.
- Metadata tanggal dan lampiran fitur tetap terbaca offline dengan aksi tulis/upload dinonaktifkan.

## Verifikasi

- `npm run typecheck`, `npm run build`, dan `npm test` (migrasi v0–v4 → v5, validasi tanggal fitur, upload/preview/download/delete lampiran, header keamanan `nosniff`/`sandbox`/`Content-Disposition`, penolakan executable & >20 MB, cascade delete file fisik).
- Audit nol kontrol HTML native di `src/components/*.tsx`.
- Inspeksi tangkapan layar produksi pada `1440×900`, `390×844`, dan `320×740` untuk **Timetable** (Hari/Minggu/Bulan), dialog editor dengan tanggal + lampiran fitur, dan lightbox pratinjau berkas.
