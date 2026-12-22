**Dokumen terkait** · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [PRD](./PRD.md) · [SCHEMA](./SCHEMA.md)

# Aturan Ruangkerja

## Konvensi dan batas layer

TypeScript berjalan dalam mode strict. Komponen React menggunakan PascalCase. Kontrak pekerjaan ada di `src/lib/work.ts`. Akses database berada di `src/lib/db.ts` dan dipanggil oleh route handler.

## Error dan keamanan

Validasi input terjadi pada server. Respons gagal menggunakan envelope `{ error }`. Query memakai parameter terikat. Batasi akses jaringan karena aplikasi bersifat pribadi. Jangan simpan database dalam Git.

## Workflow dan pengujian

Gunakan perubahan kecil yang mudah ditinjau. Jalankan `npm run typecheck`, `npm run build`, dan `npm test`. Verifikasi perubahan perilaku pada database terpisah. Periksa desktop, ponsel, fokus keyboard, dan kondisi kosong untuk perubahan UI. Uji PWA dengan build produksi.

## Definition of Done

Kriteria PRD terkait diverifikasi, bukti dicatat di `memory-bank/progress.md`, dan dokumen mengikuti kontrak aktual. Untuk perubahan cakupan, catat keputusan di `rfcs/` dan `memory-bank/decisions.md`.

