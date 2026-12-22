**Dokumen terkait** · [ARCHITECTURE](./ARCHITECTURE.md) · [PRD](./PRD.md) · [RULES](./RULES.md) · [SCHEMA](./SCHEMA.md)

# Desain Ruangkerja

## Struktur dan navigasi

Dasbor memiliki satu halaman. Sidebar desktop menampilkan filter dan progres keseluruhan. Di layar kecil, kartu status menjadi filter. Daftar dan Timeline berbagi pencarian dan filter. Timeline mengelompokkan aktivitas per tanggal dengan waktu serta perubahan status di setiap entri. Dialog digunakan untuk edit dan konfirmasi penghapusan.

## Token visual

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `--background` | `#f7f7fb` | Kanvas |
| `--card` | `#ffffff` | Sidebar, panel, dan modal |
| `--foreground` | `#1b1930` | Teks utama |
| `--muted` | `#686578` | Keterangan dan tanggal |
| `--primary` | `#5142d6` | Aksi utama dan seleksi |
| `--border` | `#e8e6f0` | Batas panel |

CSS dan Tailwind mengambil nilai dari `src/app/globals.css`. Status memakai abu lavender, indigo, amber, hijau, dan merah mawar. Ikon dan teks turut membedakan setiap status.

## Merek, tipografi, dan aksesibilitas

Geist Variable dilayani dari aplikasi. Angka tabular digunakan untuk penghitung. Logo lembar putih bercentang hijau pada bidang indigo ada di `public/logo.svg`. Gunakan skema terang, fokus terlihat, label kontrol, dan gerak yang mengikuti preferensi perangkat. Menu dan dialog memakai navigasi keyboard Radix.

