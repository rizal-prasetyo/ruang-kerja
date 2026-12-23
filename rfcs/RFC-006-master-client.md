# RFC 006 · Master Client, pilihan client pada proyek, dan filter client

## Masalah

Pengguna menangani pekerjaan/proyek untuk beberapa client berbeda, namun belum ada data **Master Client** untuk mengelompokkan, menampilkan, dan memfilter pekerjaan berdasarkan client.

## Perubahan dan dampak

- **Master Client tanpa login (`/clients`)**: tambah tabel `clients` (`id`, `name`, `created_at`, `updated_at`) dengan keunikan nama case-insensitive (`lower(name)`), selaras dengan Master User (`/users`).
- **Relasi ke pekerjaan (`work.client_id`)**: tambah kolom opsional `client_id TEXT REFERENCES clients(id) ON DELETE RESTRICT` pada tabel `work` (1 pekerjaan = 0 atau 1 client).
- **Migrasi transaksional `PRAGMA user_version = 4`**: mendukung migrasi dari database versi `0`, `1`, `2`, maupun `3` tanpa menghapus data pekerjaan, fitur, user, penugasan, atau riwayat aktivitas.
- **Aturan hapus client**: client tidak dapat dihapus selama masih dipakai pada pekerjaan apa pun (termasuk `Selesai`/`Batal`), ditolak dengan HTTP `409 Conflict` dan pesan bahasa Indonesia. Client hanya dapat diedit namanya; perubahan nama langsung tercermin pada seluruh pekerjaan terkait.
- **API**:
  - `GET /api/clients` (`ClientSummary[]` dengan `workCount` & `canDelete`)
  - `POST /api/clients` (`{ name }`, `201`)
  - `PUT /api/clients/{id}` (`{ name }`, `200`)
  - `DELETE /api/clients/{id}` (`204`, atau `409` bila masih dipakai)
  - `POST/PUT/PATCH /api/work` mendukung `clientId: string | null` (opsional; bila tidak dikirim pada `PUT`/`PATCH`, nilai `clientId` lama dipertahankan).
- **Antarmuka mengikuti *The Quiet Ledger*** (`src/components/ui/*` penuh tanpa kontrol HTML native):
  - Halaman `/clients` serta tautan navigasi `Master Client` di sidebar desktop dan mobile nav bar lintas `/`, `/clients`, dan `/users`.
  - Pemilih `Client` (Radix `Select` dengan opsi `Tanpa client` dan tautan ke `/clients`) di dialog tambah/edit pekerjaan.
  - Filter `Client` (`Semua client`, `Tanpa client`, atau client tertentu) dengan pil filter aktif yang berlaku di **Daftar**, **Kanban**, dan **Timeline** (Ringkas & Card). Pencarian juga mencocokkan nama client.
  - Badge ringkas client (`Building2` + nama) tampil di baris Daftar, kartu Kanban, dan kartu Timeline.
- **Offline**: snapshot `ruangkerja:clients-v1` di `localStorage` dan cache service worker `ruangkerja-shell-v5` mencakup `/`, `/clients`, dan `/users`.

## Kriteria penerimaan

- Halaman `/clients` mendukung daftar (dengan jumlah pekerjaan & status dapat dihapus), pencarian, tambah, edit nama, dan hapus client yang belum dipakai.
- Nama client wajib 1–80 karakter dan unik tanpa membedakan huruf besar/kecil (`409` bila duplikat).
- Penghapusan client yang masih dipakai di pekerjaan apa pun (termasuk Selesai/Batal) ditolak dengan HTTP `409` dan pesan jelas; tombol hapus terkunci di UI.
- Pekerjaan dapat memilih 1 client (opsional) atau `Tanpa client` melalui dialog pekerjaan maupun `PATCH /api/work/{id}`.
- Perubahan nama client langsung tampil di Daftar, Kanban, Timeline, filter, dan dialog pekerjaan.
- Filter client berlaku di Daftar, Kanban, dan Timeline (Ringkas & Card), dan dapat dikombinasikan dengan filter status, user, periode tanggal, serta pencarian.
- Migrasi dari database v0, v1, v2, dan v3 ke v4 mempertahankan seluruh data sebelumnya.
- Snapshot daftar client terakhir dapat dibaca offline.

## Verifikasi

- `npm run typecheck`, `npm run build`, dan `npm test` (migrasi v0/v1/v2/v3→v4, CRUD client, duplikasi 409, larangan hapus client terpakai 409, sinkronisasi nama, `POST/PUT/PATCH clientId`, dan halaman `/clients` 200).
- Pemeriksaan tangkapan layar produksi pada `1440px`, `390px`, dan `320px` untuk `/`, `/?view=kanban`, `/?view=timeline&mode=card`, dan `/clients`.
