# RFC 001 · Status Batal dan timeline pekerjaan

Pekerjaan dapat dibatalkan melalui menu status atau formulir. Dasbor menampilkan pembuatan pekerjaan dan perubahan status di Timeline, dikelompokkan per hari dan diurutkan dari aktivitas terbaru.

Saat database versi awal dibuka, aplikasi menyalin data pekerjaan ke skema yang mengizinkan status Batal dalam satu transaksi. Timeline menggunakan tanggal pembuatan yang tercatat. Perubahan berikutnya mulai dicatat setelah migrasi.

Verifikasi migrasi dan mutasi melalui API produksi. Periksa tampilan Timeline pada desktop dan ponsel, termasuk pencarian, filter Batal, dan pembacaan offline.
