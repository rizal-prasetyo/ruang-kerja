# Panduan Reverse Proxy Apache2 (IP Lokal tanpa SSL)

Panduan ini menjelaskan cara mengakses Ruangkerja (berjalan lewat PM2 di `http://127.0.0.1:3000`) melalui **Apache2 HTTP** pada IP lokal (mis. `http://192.168.x.x/ruang-kerja`) **tanpa SSL/HTTPS**.

> **Catatan subpath `/ruang-kerja`**
>
> Aplikasi sudah mendukung subpath melalui variabel lingkungan **`BASE_PATH`** (mis. `BASE_PATH=/ruang-kerja`).
> - Untuk akses **subpath** (`http://192.168.x.x/ruang-kerja`), isi `BASE_PATH=/ruang-kerja` di `.env` lalu jalankan `npm run build` (Opsi B).
> - Untuk akses **port khusus** (`http://192.168.x.x:8080`), biarkan `BASE_PATH` kosong (Opsi A).
>
> **Catatan PWA di HTTP lokal**: aplikasi web berjalan penuh lewat HTTP lokal (`http://192.168.x.x/...`), namun fitur instalasi PWA dan service worker offline oleh browser hanya aktif di `localhost` atau HTTPS.

---

## 1. Prasyarat di server lokal

1. Jalankan Ruangkerja dengan PM2 pada loopback (`127.0.0.1:3000`):
   ```sh
   # Di file .env proyek
   PORT=3000
   HOSTNAME=127.0.0.1
   ```
   ```sh
   npm ci
   npm run build
   npm run pm2:start
   pm2 save
   ```
   Pastikan merespons lokal:
   ```sh
   curl -I http://127.0.0.1:3000
   ```

2. Aktifkan modul Apache2 yang diperlukan (tanpa `ssl`):
   ```sh
   sudo a2enmod proxy proxy_http headers
   sudo systemctl restart apache2
   ```

---

## 2. Opsi B — Akses via subpath `http://192.168.x.x/ruang-kerja`

### A. Aktifkan `BASE_PATH` dan build ulang

Di file `.env` proyek:

```env
PORT=3000
HOSTNAME=127.0.0.1
BASE_PATH=/ruang-kerja
```

Lalu build ulang dan muat ulang PM2 (`BASE_PATH` dibaca saat build Next.js untuk halaman, API, ikon, `manifest.webmanifest`, dan `sw.js` yang otomatis membaca scope pendaftaran):

```sh
npm run build
npm run pm2:reload
curl -I http://127.0.0.1:3000/ruang-kerja
```

### B. Konfigurasi Apache2 (HTTP lokal)

Buat file `/etc/apache2/conf-available/ruang-kerja.conf` (atau tempel di dalam `<VirtualHost *:80>` yang sudah ada):

```apache
ProxyPreserveHost On
ProxyRequests Off
RequestHeader set X-Forwarded-Proto "http"

ProxyPass        /ruang-kerja  http://127.0.0.1:3000/ruang-kerja
ProxyPassReverse /ruang-kerja  http://127.0.0.1:3000/ruang-kerja

<Location "/ruang-kerja/api">
    Header set Cache-Control "no-store"
</Location>

# Batasi hanya untuk IP lokal/jaringan privat (karena Ruangkerja tanpa login)
<Location "/ruang-kerja">
    Require ip 127.0.0.1 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16
</Location>
```

> Jika sudah ada `ProxyPass /` lain di VirtualHost yang sama, letakkan baris `ProxyPass /ruang-kerja` **sebelum** baris `ProxyPass /`.

Aktifkan dan muat ulang Apache2:

```sh
sudo a2enconf ruang-kerja
sudo apache2ctl configtest
sudo systemctl reload apache2
```

Buka di browser: `http://192.168.x.x/ruang-kerja`.

---

## 3. Opsi A — Akses via port lokal khusus `http://192.168.x.x:8080` (tanpa ubah kode)

Jika tidak ingin mengubah `basePath`, gunakan port Apache2 khusus (mis. `8080`):

1. Tambahkan `Listen 8080` di `/etc/apache2/ports.conf`.
2. Buat `/etc/apache2/sites-available/ruang-kerja.conf`:
   ```apache
   <VirtualHost *:8080>
       ProxyPreserveHost On
       ProxyRequests Off
       RequestHeader set X-Forwarded-Proto "http"

       ProxyPass        /  http://127.0.0.1:3000/
       ProxyPassReverse /  http://127.0.0.1:3000/

       <Location "/api">
           Header set Cache-Control "no-store"
       </Location>

       <Location "/">
           Require ip 127.0.0.1 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16
       </Location>

       ErrorLog  ${APACHE_LOG_DIR}/ruang-kerja-error.log
       CustomLog ${APACHE_LOG_DIR}/ruang-kerja-access.log combined
   </VirtualHost>
   ```
3. Aktifkan:
   ```sh
   sudo a2ensite ruang-kerja.conf
   sudo apache2ctl configtest
   sudo systemctl reload apache2
   ```

Buka di browser: `http://192.168.x.x:8080`.

---

## 4. Verifikasi & Troubleshooting

```sh
sudo apache2ctl configtest
curl -I http://192.168.x.x/ruang-kerja
curl -i http://192.168.x.x/ruang-kerja/api/work
sudo tail -n 50 /var/log/apache2/error.log
npm run pm2:logs
```

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| **502 Bad Gateway** | PM2 belum jalan atau port berbeda | Cek `pm2 status` dan samakan `PORT` di `.env` dengan `ProxyPass` |
| **404 pada CSS / JS (`/_next/static/*`)** | `BASE_PATH` belum di-set saat build | Isi `BASE_PATH=/ruang-kerja` di `.env`, lalu `npm run build` & `npm run pm2:reload` |
| **Daftar gagal dimuat (`404 /api/work`)** | Build sebelumnya belum memakai `BASE_PATH` | Pastikan `BASE_PATH=/ruang-kerja` di `.env` dan build ulang dengan `npm run build` |
| **403 Forbidden saat buka halaman** | IP klien di luar range `Require ip` | Sesuaikan subnet pada `Require ip` di konfigurasi Apache2 |
| **403 saat simpan data** | Origin/host API berbeda | Pastikan `ProxyPreserveHost On` aktif dan akses lewat URL Apache2 yang sama |
| **Tombol instal PWA / offline tidak aktif** | Akses via HTTP non-localhost | Normal pada browser untuk HTTP IP lokal; seluruh fitur web tetap berjalan normal |
