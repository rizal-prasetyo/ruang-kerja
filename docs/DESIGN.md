**Dokumen terkait** · [ARCHITECTURE](./ARCHITECTURE.md) · [PRD](./PRD.md) · [RULES](./RULES.md) · [SCHEMA](./SCHEMA.md)

# Desain Ruangkerja

## Struktur dan navigasi

Aplikasi memiliki dua halaman utama: **Pekerjaan** (`/`) dan **Master User** (`/users`). Sidebar desktop menampilkan navigasi antar halaman serta (di `/`) filter status dan progres keseluruhan berbasis komponen Radix `Progress`. Di layar kecil, navigasi ringkas ke Master User tampil di header dan kartu status menjadi filter. Tampilan **Daftar**, **Kanban**, dan **Timeline** (dipilih lewat Radix `ToggleGroup`) berbagi pencarian, filter status, filter user, dan **Filter periode tanggal** berbasis Radix `Popover` + kalender kustom (`DateRangePicker`, dengan dasar `Tanggal dibuat` / `Tenggat` di Daftar & Kanban serta `Tanggal aktivitas` di Timeline); **Daftar** dan **Kanban** juga berbagi kontrol pengurutan (`Terbaru`, `Terlama`, `Tenggat terdekat`). Di Kanban, lima kolom status memakai jalur tonal lembut (`#faf9fd`) dengan kartu putih berbatas tunggal `1px`, header tiga sinyal (ikon, tint status, label + penghitung tabular), target lepas drag-and-drop bernada aksen indigo (`#efecff`), scroll internal per kolom di desktop, dan kolom yang dapat dilipat di ponsel (`<= 680px`). Di Timeline, sub-toggle **Ringkas / Card** beralih antara daftar vertikal dan grid kartu responsif per tanggal. Seluruh kontrol form dan tabel menggunakan komponen `src/components/ui/` (Radix `Select`, `DatePicker` kalender, `Checkbox`, `Textarea`, `Table`, `Button`, `Badge`, dan `Dialog`) tanpa kontrol HTML native.

## Token visual

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `--background` | `#f7f7fb` | Kanvas |
| `--card` | `#ffffff` | Sidebar, panel, kartu timeline, dan modal |
| `--foreground` | `#1b1930` | Teks utama |
| `--muted` | `#686578` | Keterangan dan tanggal |
| `--primary` | `#5142d6` | Aksi utama dan seleksi |
| `--border` | `#e8e6f0` | Batas panel |

CSS dan Tailwind mengambil nilai dari `src/app/globals.css`. Status memakai abu lavender, indigo, amber, hijau, dan merah mawar. Chip penanggung jawab memakai avatar inisial dengan tint pastel lembut yang deterministik berdasarkan ID user sehingga konsisten di Daftar, Timeline, dialog, dan `/users`. Ikon dan teks turut membedakan setiap status dan jenis aktivitas.

## Merek, tipografi, dan aksesibilitas

Geist Variable dilayani dari aplikasi. Angka tabular digunakan untuk penghitung. Logo lembar putih bercentang hijau pada bidang indigo ada di `public/logo.svg`. Gunakan skema terang, fokus terlihat, label kontrol, dan gerak yang mengikuti preferensi perangkat. Menu dan dialog memakai navigasi keyboard Radix.

