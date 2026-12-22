# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js, React, SQLite, shadcn/ui dan PWA sesuai permintaan.

## Users

Pemilik aplikasi yang ingin mencatat dan memperbarui pekerjaan pribadi tanpa login.

## Product Purpose

Memudahkan pengguna mencatat pekerjaan, melihat pekerjaan yang masih membutuhkan tindakan, dan memperbarui statusnya.

## Positioning

Buku kerja pribadi lokal tanpa login dengan penyimpanan SQLite dan PWA baca-offline yang menyajikan satu sumber data pekerjaan dalam tiga sudut pandang operasional (Daftar, Kanban, dan Timeline) beserta Master User.

## Operating Context

Dijalankan untuk penggunaan pribadi pada localhost atau jaringan privat (deployment Node/PM2 satu instans dengan volume SQLite persisten). Diakses lewat browser desktop maupun ponsel (termasuk instalasi PWA) dengan dukungan penuh keyboard, sentuhan, dan pembacaan snapshot terakhir saat offline.

## Capabilities and Constraints

Aplikasi pribadi tanpa login/akun dengan penyimpanan SQLite dan antarmuka bahasa Indonesia. Judul wajib, sedangkan catatan, tenggat, dan penanggung jawab (multi-user dari Master User) opsional. Lima status tersedia, termasuk Batal. Master User dikelola di `/users` tanpa autentikasi, dan user yang pernah dipakai pada pekerjaan atau riwayat tidak dapat dihapus. Halaman `/` menyediakan tiga tampilan: Daftar (tabel), papan Kanban lima kolom (drag-and-drop dan menu pindah status aksesibel), serta Timeline (mode Ringkas dan Card) yang menyajikan pembuatan pekerjaan, perubahan status, dan perubahan penanggung jawab. Daftar, papan Kanban, timeline, dan daftar user terakhir yang berhasil dimuat dapat dibaca secara offline dengan aksi tulis dinonaktifkan.

## Brand Commitments

Nama kerja Ruangkerja dipilih untuk implementasi awal. Logo berbentuk lembar kerja bercentang, dibuat sebagai SVG asli (`public/logo.svg`).

## Evidence on Hand

- Data contoh lokal untuk pengujian: `docs/work-examples.json` (15 pekerjaan contoh).
- Aset merek asli: `public/logo.svg` serta ikon PWA PNG di `public/icons/`.
- Belum ada testimoni pengguna, metrik adopsi, studi kasus, atau klaim kepatuhan eksternal; pekerjaan mendatang tidak boleh mengarang angka atau bukti sosial tersebut.

## Product Principles

- **Tanpa hambatan login**: seluruh pencatatan dan pembaruan dapat langsung dilakukan pada instans pribadi tanpa proses akun.
- **SQLite sebagai sumber kebenaran tunggal**: setiap perubahan disimpan transaksional di disk lokal, sementara snapshot browser hanya dipakai untuk baca offline.
- **Riwayat aktivitas terjaga**: setiap pembuatan pekerjaan, perpindahan status, dan perubahan penanggung jawab tercatat otomatis; user yang pernah terpakai tidak dapat dihapus demi keutuhan riwayat.
- **Antarmuka bahasa Indonesia yang tenang**: seluruh label, pesan validasi, dan umpan balik konsisten berbahasa Indonesia serta dapat dioperasikan di desktop dan ponsel lewat keyboard maupun sentuhan.
