---
name: Ruangkerja
description: Buku kerja digital tenang untuk mencatat pekerjaan, penanggung jawab, status, dan riwayat aktivitas.
colors:
  primary: "#5142d6"
  primary-hover: "#4335bc"
  primary-active: "#372ba5"
  focus-ring: "#654de1"
  canvas: "#f7f7fb"
  surface: "#ffffff"
  surface-subtle: "#faf9fd"
  surface-tint: "#efecff"
  ink: "#1b1930"
  ink-secondary: "#504d65"
  ink-muted: "#686578"
  border: "#e8e6f0"
  border-control: "#dedbe8"
  danger: "#a0243e"
  status-todo: "#59576e"
  status-todo-tint: "#eeedf3"
  status-doing: "#4941b9"
  status-doing-tint: "#eeebff"
  status-pending: "#8b510b"
  status-pending-tint: "#fff1d8"
  status-done: "#24664e"
  status-done-tint: "#e2f5eb"
  status-canceled-tint: "#fceaf0"
  user-slate: "#424a68"
  user-slate-tint: "#eceff7"
typography:
  display:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "49px"
    fontWeight: 800
    lineHeight: 1.13
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "23px"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "-0.032em"
  title:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  body-compact:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 650
    lineHeight: 1.45
  label:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "0.065em"
  caption:
    fontFamily: "Geist, 'Segoe UI', sans-serif"
    fontSize: "11.5px"
    fontWeight: 650
    lineHeight: 1.35
rounded:
  pill: "999px"
  hero: "17px"
  dialog: "16px"
  panel: "14px"
  card: "12px"
  surface: "10px"
  nav: "9px"
  control: "8px"
  chip: "7px"
  badge: "6px"
spacing:
  rail: "238px"
  page-x: "34px"
  page-y: "32px"
  section-gap: "33px"
  card-pad: "15px"
  grid-gap: "14px"
  toolbar-gap: "10px"
  tight: "6px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.body-compact}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "39px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.body-compact}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "35px"
  button-danger:
    backgroundColor: "#af2d49"
    textColor: "{colors.surface}"
    typography: "{typography.body-compact}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "39px"
  input-control:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 11px"
    height: "39px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.body-compact}"
    rounded: "{rounded.nav}"
    padding: "7px 10px 7px 12px"
    height: "41px"
  nav-item-active:
    backgroundColor: "{colors.surface-tint}"
    textColor: "#4939be"
  status-chip-doing:
    backgroundColor: "{colors.status-doing-tint}"
    textColor: "{colors.status-doing}"
    rounded: "{rounded.chip}"
    padding: "3px 7px"
    height: "28px"
  status-chip-done:
    backgroundColor: "{colors.status-done-tint}"
    textColor: "{colors.status-done}"
    rounded: "{rounded.chip}"
    padding: "3px 7px"
    height: "28px"
  status-chip-pending:
    backgroundColor: "{colors.status-pending-tint}"
    textColor: "{colors.status-pending}"
    rounded: "{rounded.chip}"
    padding: "3px 7px"
    height: "28px"
  status-chip-canceled:
    backgroundColor: "{colors.status-canceled-tint}"
    textColor: "{colors.danger}"
    rounded: "{rounded.chip}"
    padding: "3px 7px"
    height: "28px"
  status-chip-todo:
    backgroundColor: "{colors.status-todo-tint}"
    textColor: "{colors.status-todo}"
    rounded: "{rounded.chip}"
    padding: "3px 7px"
    height: "28px"
  status-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "13px 15px"
    height: "88px"
  timeline-card:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "14px 15px"
---

# Design System: Ruangkerja

Dokumentasi token dan aturan operasional selaras dengan [docs/DESIGN.md](docs/DESIGN.md) serta diimplementasikan di [src/app/globals.css](src/app/globals.css).

## Overview

**Creative North Star: "The Quiet Ledger"**

Ruangkerja dirancang sebagai buku kerja digital yang tenang, presisi, dan mudah dipindai (mode Operate). Kanvas lavender sangat muda memberi jarak lembut bagi panel-panel putih yang menjadi tempat utama daftar pekerjaan, riwayat aktivitas, dan Master User. Tidak ada ornamen yang berlomba merebut perhatian — aksen indigo disimpan khusus untuk tindakan utama, navigasi aktif, dan indikator fokus.

Ilustrasi hero di halaman Pekerjaan memakai metafora tumpukan lembar kerja bercentang yang diturunkan langsung dari logo vektor asli (`public/logo.svg`). Setiap status dan penanggung jawab dibedakan lewat kombinasi warna tint pastel lembut, ikon konsisten (`lucide-react`), dan teks eksplisit sehingga cepat dikenali tanpa membebani mata.

**Key Characteristics:**
- Permukaan datar berlapis tonal: kanvas lavender muda (`#f7f7fb`), panel putih (`#ffffff`), dan permukaan bantu (`#faf9fd`).
- Satu aksen utama indigo (`#5142d6`) untuk aksi primer, status aktif, dan cincin fokus keyboard (`#654de1`).
- Tipografi tunggal Geist Variable yang melayani judul, tabel, kontrol, dan angka tabular tanpa font dekoratif.
- Pemisahan visual memakai batas tipis `1px` dan tint lembut; bayangan hanya muncul pada lapisan melayang (menu, dialog, dan toast).
- Konsistensi lintas rute: Pekerjaan (`/`) dan Master User (`/users`) berbagi struktur sidebar, topbar, dialog, dan token kontrol yang identik.

## Colors

Palet terang bernuansa lavender-indigo yang tertahan, dengan warna semantik pastel kontras tinggi untuk lima status dan chip penanggung jawab.

### Primary
- **Ledger Indigo** (`#5142d6`): Tombol utama, progres keseluruhan, dan penanda aksi primer.
- **Pressed Indigo** (`#4335bc`): State hover tombol utama; aktif turun ke **Deep Indigo** (`#372ba5`).
- **Focus Violet** (`#654de1`): Cincin fokus keyboard `2px` dengan `outline-offset: 3px`.

### Neutral
- **Lavender Canvas** (`#f7f7fb`): Latar utama halaman di belakang panel dan kartu.
- **Paper White** (`#ffffff`): Sidebar, topbar, panel daftar, kartu status, menu, dan dialog.
- **Muted Sheet** (`#faf9fd`): Header tabel, kartu Timeline dalam keadaan diam, dan wadah pemilih multi-user.
- **Selection Tint** (`#efecff`): Latar item navigasi aktif, filter user aktif, dan opsi penanggung jawab terpilih.
- **Obsidian Ink** (`#1b1930`): Judul, nilai penghitung, dan teks utama.
- **Slate Plum** (`#504d65`): Label navigasi dan kontrol sekunder.
- **Dusty Mauve** (`#686578`): Keterangan, tanggal, catatan ringkas, dan placeholder.
- **Hairline Lavender** (`#e8e6f0`): Batas struktural panel, kartu, sidebar, dan topbar; input memakai `#dedbe8`.

### Semantic Status & Assignee Accents
- **Todo Pewter** (`#59576e` di atas `#eeedf3`): Status *Belum dikerjakan*.
- **Doing Indigo** (`#4941b9` di atas `#eeebff`): Status *Dikerjakan* dan nada default chip user.
- **Pending Ochre** (`#8b510b` di atas `#fff1d8`): Status *Pending* dan variasi tint user amber (`#7d4708` / `#fff0d6`).
- **Done Forest** (`#24664e` di atas `#e2f5eb`): Status *Selesai* dan variasi tint user hijau (`#1f5c46` / `#e3f4eb`).
- **Canceled Rose** (`#a0243e` di atas `#fceaf0`): Status *Batal*, penanda lewat tenggat, aksi hapus, dan variasi tint user mawar (`#962039` / `#fce8ee`).
- **Slate Steel** (`#424a68` di atas `#eceff7`): Variasi kelima chip penanggung jawab untuk pembedaan deterministik berbasis ID user.

### Named Rules
**The One Accent Rule.** Gunakan indigo solid (`#5142d6`) hanya untuk aksi utama, status aktif, dan bilah progres; seluruh konten informasi tetap berada di permukaan netral atau tint pastel.

**The Triple-Signal Status Rule.** Setiap status wajib menampilkan kombinasi ikon, warna tint, dan label teks bahasa Indonesia agar tidak bergantung pada persepsi warna saja.

## Typography

**Display / Body / Label Fonts:** `Geist, 'Segoe UI', sans-serif` (Geist Variable disajikan lokal dari `src/app/geist-latin.woff2`). Satu keluarga huruf menjaga kejelasan antarmuka Operate, sementara angka penghitung, tanggal, dan jam memakai `font-variant-numeric: tabular-nums`.

### Hierarchy
- **Display** (weight `800`, desktop `49px` / fluid `clamp(34px, 3.6vw, 49px)`, line-height `1.13`, tracking `-0.04em`): Judul hero "Pekerjaan saya" di halaman utama.
- **Headline** (weight `800`, `23px`–`34px`, line-height `1.15–1.3`, tracking `-0.032em` sampai `-0.035em`): Judul seksi *Daftar pekerjaan*, *Timeline pekerjaan*, halaman *Master User*, dan judul dialog.
- **Title** (weight `800`, `14px`, line-height `1.35`, tracking `-0.015em`): Judul kartu Timeline (maksimal 2 baris) dan nama item utama.
- **Body** (weight `400`, `14px`, line-height `1.55`): Teks formulir, paragraf deskripsi, dan isi catatan.
- **Body Compact** (weight `650`, `13px`, line-height `1.45`): Baris tabel, tombol navigasi, dan aksi utama di toolbar.
- **Label** (weight `800`, `11px`, line-height `1.35`, tracking `0.065em`–`0.11em`, uppercase): Judul grup sidebar (`MENU`, `FILTER STATUS`) dan header kolom tabel.
- **Caption** (weight `650`, `11px`–`11.5px`, line-height `1.35`): Waktu aktivitas, penghitung footer, badge penggunaan user, dan cuplikan catatan di tabel.

## Layout

Aplikasi menggunakan shell grid dua kolom (`238px minmax(0, 1fr)`) dengan sidebar sticky setinggi `100dvh` dan area konten maksimum `1332px` ber-padding `32px 34px 42px`.

- **Desktop (`> 1110px`)**: Sidebar `238px`, 5 kartu ringkasan status sejajar (`repeat(5, minmax(0, 1fr))`), tabel pekerjaan berkolom tetap, serta grid kartu Timeline responsif (`repeat(auto-fill, minmax(270px, 1fr))`).
- **Laptop ringkas (`<= 1110px`)**: Lebar rail mengecil ke `205px`, padding konten `25px`, kolom tabel diringkas (`User 160px`, `Status 145px`, `Tenggat 122px`).
- **Tablet & ponsel besar (`<= 835px`)**: Beralih ke 1 kolom; header menampilkan merek + tombol pasang aplikasi pada baris pertama dan sub-bar navigasi (`Pekerjaan` | `Master User`) pada baris kedua tanpa tumpang tindih. Baris tabel pekerjaan menyusun ulang diri menjadi tata letak grid bertingkat.
- **Ponsel (`<= 570px`)**: Kartu status menjadi grid 2 kolom (kartu kelima penuh satu baris), toolbar disusun berurutan (toggle tampilan → pencarian penuh → filter & urutkan rata kiri), kartu Timeline menjadi 1 kolom, dan baris tabel `/users` ditumpuk dua baris agar badge penggunaan tetap satu baris utuh.
- **Layar sangat sempit (`<= 365px`)**: Padding horizontal turun ke `13px`, teks merek menjadi `16px`, dan grid formulir dialog berubah menjadi 1 kolom.

## Elevation & Depth

Ruangkerja menganut pendekatan **Flat & Tonal Layered**: permukaan statis dibedakan dengan kontras nilai (putih di atas lavender `#f7f7fb`, header/kartu diam `#faf9fd`) dan border tipis `1px solid #e8e6f0`. Bayangan tidak dipakai pada panel maupun kartu agar halaman tetap ringan dan mudah dipindai; bayangan hanya dicadangkan bagi lapisan sementara yang melayang di atas konten.

### Shadow Vocabulary
- **Toggle pill lift** (`0 1px 3px #2d215317`): Memisahkan tab aktif pada segmented switch (`Daftar | Timeline`, `Ringkas | Card`, navigasi seluler).
- **Menu popover** (`0 5px 24px #261a5430`): Menu dropdown status, penanggung jawab, filter user, dan aksi baris.
- **Modal dialog** (`0 16px 54px #20163838`): Dialog tambah/edit pekerjaan, kelola user, dan konfirmasi hapus di atas backdrop `#20163870`.
- **Toast feedback** (`0 8px 26px #261a5433`): Pemberitahuan sementara hasil penyimpanan di sudut kanan bawah.
- **Hero sheet accent** (`0 9px 16px #2011783b`): Bayangan tunggal lembar depan pada ilustrasi vektor hero.

### Named Rules
**The Single Elevation Rule.** Nyatakan elevasi satu kali per elemen: kartu dan panel memakai border `1px` tanpa bayangan lebar; hanya overlay melayang (menu, dialog, toast) yang menggunakan `box-shadow`.

## Shapes

Sudut membulat bertingkat mengikuti skala ukuran elemen, dari pil penuh untuk penanda kecil hingga sudut lembut `16px`–`17px` untuk wadah utama:
- **Hero & dialog**: `17px` untuk banner hero, `16px` untuk dialog modal.
- **Panel & kartu**: `14px` untuk panel daftar utama, `12px` untuk kartu status dan kartu Timeline, `10px` untuk banner status dan toast.
- **Navigasi & kontrol**: `9px` untuk item sidebar dan toggle group, `8px` untuk tombol dan input formulir, `7px` untuk chip status dan filter pill, `6px` untuk badge status Timeline dan checkbox.
- **Identitas & penanda**: Pil penuh (`999px`) untuk avatar inisial, chip penanggung jawab, opsi pemilih multi-user, dan penanda titik Timeline.

## Components

### Buttons
Aksi terstruktur dengan tinggi terukur dan umpan balik instan (`150ms`–`160ms`).
- **Primary Button**: Indigo solid (`#5142d6`), teks putih, radius `8px`, tinggi `39px`. Hover `#4335bc`, active `#372ba5`, fokus `2px solid #654de1`.
- **Outline Button**: Latar putih, border `#e2dfeb`, teks `#403955`, radius `8px`. Hover beralih ke tint `#f3f0ff` dengan teks `#4938c5`.
- **Ghost Button**: Transparan dengan teks `#5a566e`; dipakai untuk tombol ikon aksi baris. Hover `#f3f0ff`.
- **Danger Button**: Merah mawar solid (`#af2d49`), teks putih, hover `#95223b`; dipakai khusus konfirmasi hapus permanen.

### Inputs & Select Controls
Kotak teks, pencarian, tanggal, pilihan status, dan textarea berbagi satu kelas dasar.
- **Form Control**: Tinggi minimum `39px` (pencarian toolbar `35px`), border `1px solid #dedbe8`, radius `8px`, latar putih, teks `#1b1930`, placeholder `#716c83`. Disabled atau read-only offline memakai latar `#f7f6fa`.

### Navigation
Rail sidebar kiri pada desktop dan sub-bar tersegmentasi pada seluler.
- **Nav Item**: Grid `20px 1fr auto`, tinggi `41px`, radius `9px`, padding `7px 10px 7px 12px`. State aktif memakai latar `#efecff`, teks `#4939be`, bobot `750`, serta badge penghitung `#e4dfff`.
- **Mobile Nav Bar**: Hanya muncul di `<= 835px` pada baris kedua di bawah topbar agar tautan *Pekerjaan* dan *Master User* selalu dapat dijangkau satu ketukan tanpa bertabrakan dengan logo.

### Chips & Status Controls
Penanda status dan penanggung jawab berdimensi ringkas agar padat dan jelas dalam tabel maupun kartu.
- **Status Trigger Chip**: Tinggi minimum `28px`, radius `7px`, padding `3px 7px`, berisi ikon `14px`, label status, dan chevron. Hover atau menu terbuka menampilkan border sesuai warna `--tone` status terkait.
- **User Chip & Avatar**: Avatar inisial melingkar (`20px`, `24px`, `32px`) dan pil nama ber-padding `1px 6px 1px 2px` menggunakan salah satu dari 5 tint pastel deterministik berbasis ID user. Kelebihan jumlah diringkas sebagai chip `+N`.

### Cards
Wadah informasi berbatas tunggal tanpa garis aksen samping.
- **Status Filter Card**: Tinggi `88px`, radius `12px`, border `#e8e6f0`, ikon `41px` di kiri dengan penghitung tabular `25px` di kanan. Terpilih menonjolkan border `#b8aef1` dan tint `#f9f7ff`.
- **Timeline Activity Card**: Latar diam `#faf9fd` ber-border `#e8e6f0`, radius `12px`, padding `14px 15px`, berisi baris header (chip jenis aktivitas + waktu `HH:MM`), judul maksimal 2 baris, transisi status atau penanggung jawab, cuplikan catatan maksimal 2 baris, dan footer penanggung jawab + tenggat. Hover beralih ke putih dengan border `#cfc8ec`.

### Signature Component: Multi-User Picker & Activity Transition
Field **Penanggung jawab** dalam dialog pekerjaan menggunakan daftar opsi checkbox berbentuk pil yang dapat difokus keyboard (`fieldset` + `legend` + hitungan dipilih). Pada Timeline, transisi status dan pergantian penanggung jawab dirender dengan pola `sebelum → sesudah` menggunakan chip identik dengan tabel dan halaman `/users`, lengkap dengan teks `sr-only` `" ke "` untuk pembaca layar.

## Do's and Don'ts

### Do:
- **Do** pertahankan batas tipis `1px solid #e8e6f0` dan permukaan tonal (`#f7f7fb`, `#ffffff`, `#faf9fd`) untuk memisahkan struktur halaman.
- **Do** gunakan angka tabular (`font-variant-numeric: tabular-nums`) pada semua penghitung status, badge penggunaan user, tanggal, dan jam Timeline.
- **Do** gabungkan warna, ikon `lucide-react`, dan label bahasa Indonesia pada setiap status serta jenis aktivitas.
- **Do** tampilkan status kosong, loading skeleton, banner offline/error, dan tombol hapus terkunci secara eksplisit beserta alasannya.
- **Do** pastikan fokus keyboard (`2px solid #654de1`, offset `3px`) dan pengembalian fokus dialog selalu berfungsi, serta hormati `prefers-reduced-motion`.

### Don't:
- **Don't** tambahkan garis warna tebal di satu sisi kartu atau kotak membulat untuk menandai status atau aktivitas.
- **Don't** tumpuk border `1px` dan `box-shadow` lebar pada kartu statis atau panel daftar.
- **Don't** gunakan aksen indigo solid (`#5142d6`) untuk dekorasi latar kartu atau elemen non-interaktif.
- **Don't** perkenalkan keluarga font display terpisah atau emoji/simbol Unicode sebagai pengganti ikon UI.
- **Don't** izinkan navigasi seluler atau badge penggunaan bertumpuk maupun terpotong di lebar `320px`.
