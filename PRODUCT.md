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

## Capabilities and Constraints

Aplikasi pribadi tanpa login/akun dengan penyimpanan SQLite dan antarmuka bahasa Indonesia. Judul wajib, sedangkan catatan, tenggat, dan penanggung jawab (multi-user dari Master User) opsional. Lima status tersedia, termasuk Batal. Master User dikelola di `/users` tanpa autentikasi, dan user yang pernah dipakai pada pekerjaan atau riwayat tidak dapat dihapus. Timeline mendukung mode Ringkas dan Card, serta menyajikan pembuatan pekerjaan, perubahan status, dan perubahan penanggung jawab. Daftar, timeline, dan daftar user terakhir yang berhasil dimuat dapat dibaca secara offline.

## Brand Commitments

Nama kerja Ruangkerja dipilih untuk implementasi awal. Logo berbentuk lembar kerja bercentang, dibuat sebagai SVG asli.

