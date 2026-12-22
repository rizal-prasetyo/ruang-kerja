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

<!-- impeccable:design-map -->
Name: Ruangkerja
Colors: primary: primary #5142d6; neutral: canvas #f7f7fb; semantic: danger #a0243e; primary: primary-hover #4335bc; primary: primary-active #372ba5; primary: focus-ring #654de1 (+19 more in the sidecar)
Fonts: Geist (display, headline, title, body, body-compact, label, caption)
Spacing: rail 238px, page-x 34px, page-y 32px, section-gap 33px, card-pad 15px, grid-gap 14px, toolbar-gap 10px, tight 6px
Radius: pill 999px, hero 17px, dialog 16px, panel 14px, card 12px, surface 10px, nav 9px, control 8px, chip 7px, badge 6px
North Star: "The Quiet Ledger"
Rules:
- The One Accent Rule. Gunakan indigo solid (`#5142d6`) hanya untuk aksi utama, status aktif, dan bilah progres; seluruh konten informasi tetap berada di permukaan netral atau tint pastel.
- The Triple-Signal Status Rule. Setiap status wajib menampilkan kombinasi ikon, warna tint, dan label teks bahasa Indonesia agar tidak bergantung pada persepsi warna saja.
- The Single Elevation Rule. Nyatakan elevasi satu kali per elemen: kartu dan panel memakai border `1px` tanpa bayangan lebar; hanya overlay melayang (menu, dialog, toast) yang menggunakan `box-shadow`.
Elevation:
- Toggle pill lift: 0 1px 3px #2d215317
- Menu popover: 0 5px 24px #261a5430
- Modal dialog: 0 16px 54px #20163838
- Toast feedback: 0 8px 26px #261a5433
- Hero sheet accent: 0 9px 16px #2011783b
Don't:
- Don't tambahkan garis warna tebal di satu sisi kartu atau kotak membulat untuk menandai status atau aktivitas.
- Don't tumpuk border `1px` dan `box-shadow` lebar pada kartu statis atau panel daftar.
- Don't gunakan aksen indigo solid (`#5142d6`) untuk dekorasi latar kartu atau elemen non-interaktif.
- Don't perkenalkan keluarga font display terpisah atau emoji/simbol Unicode sebagai pengganti ikon UI.
- Don't izinkan navigasi seluler atau badge penggunaan bertumpuk maupun terpotong di lebar `320px`.
Do:
- Do pertahankan batas tipis `1px solid #e8e6f0` dan permukaan tonal (`#f7f7fb`, `#ffffff`, `#faf9fd`) untuk memisahkan struktur halaman.
- Do gunakan angka tabular (`font-variant-numeric: tabular-nums`) pada semua penghitung status, badge penggunaan user, tanggal, dan jam Timeline.
- (+3 more)
Map: docs/DESIGN.md
Map: src/app/globals.css
Map: public/logo.svg
Map: src/app/geist-latin.woff2
Full: .impeccable/design-full.md (read a section when you need its detail)
