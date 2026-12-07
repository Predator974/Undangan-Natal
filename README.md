# Undangan Natal Campus Connection Cell BUMI

Website undangan satu halaman: HTML, CSS, dan JavaScript murni tanpa build step.

```
index.html        halaman utama
style.css         tampilan
script.js         CONFIG (data acara) + countdown, kalender, form RSVP
apps-script.gs    penerima RSVP di Google Sheets
assets/           favicon, logo, gambar pratinjau link
```

## 1. Isi data acara

Semua data acara ada di objek `CONFIG` di bagian paling atas `script.js`:
tanggal dan jam, batas konfirmasi (`rsvpDeadline`), lokasi, link Google Maps,
kisaran harga kado (`giftBudget`), toko rekomendasi kado, serta kontak Admin. Nomor WhatsApp ditulis format
internasional tanpa `+`, misalnya `6289526266738`. `appsScriptUrl` diisi di langkah 3.

Setelah `rsvpDeadline` lewat, form tertutup otomatis dan tamu diarahkan ke WhatsApp Admin.

## 2. Siapkan Google Sheet

1. Buat Google Sheet baru, misalnya **RSVP Natal CCC BUMI**.
2. Salin ID Sheet dari URL-nya: `https://docs.google.com/spreadsheets/d/<ID>/edit`.
3. Buka proyek Apps Script (dari [script.google.com](https://script.google.com), atau dari Sheet
   lewat **Ekstensi → Apps Script**).
4. Hapus isi `Code.gs`, tempel seluruh isi `apps-script.gs`, lalu isi
   `const SPREADSHEET_ID = '<ID>';` di bagian atas. Simpan.

`SPREADSHEET_ID` wajib diisi jika proyek Apps Script dibuat langsung di script.google.com.
Tanpa itu skrip tidak tahu Sheet mana yang dipakai, dan setiap kiriman gagal dengan pesan
"Gagal menyimpan data". Tab `RSVP` beserta judul kolomnya dibuat otomatis.

## 3. Deploy sebagai web app

1. Di editor Apps Script klik **Deploy → Deployment baru**.
2. Ikon roda gigi → pilih **Aplikasi web**.
3. **Jalankan sebagai:** Saya. **Yang memiliki akses:** Siapa saja.
4. Klik **Deploy**, izinkan akses akun Google (pilih *Advanced → Go to … (unsafe)* jika muncul peringatan; itu skrip milikmu sendiri).
5. Salin **URL aplikasi web** yang berakhiran `/exec`.
6. Tempel ke `CONFIG.appsScriptUrl` di `script.js`.

Cek cepat: buka URL `/exec` di browser. Jika muncul `{"ok":true,...,"sheet":"RSVP"}`, endpoint
aktif dan Sheet bisa ditulisi. Jika muncul `{"ok":false,"error":...}`, pesan error-nya
menjelaskan masalahnya (biasanya `SPREADSHEET_ID` belum diisi atau salah).

**Konfirmasi ganda.** Website mengingat kiriman di HP tamu, jadi saat link dibuka lagi tamu
melihat konfirmasinya, bukan form kosong. Jika tamu memakai tombol *Ubah konfirmasi*, baris
baru masuk dengan kolom **Kiriman ulang = Ya**. Untuk nomor WhatsApp yang sama, pakai baris
dengan Timestamp terbaru.

> Jika nanti `apps-script.gs` diubah, pilih **Deploy → Kelola deployment → Edit →
> Versi: Baru**. Dengan cara ini URL-nya tetap sama.

## 4. Ganti aset

| File | Isi |
| --- | --- |
| `assets/logo-gkpb.png` | Logo GKPB / Keluarga MDC (sudah terpasang, 184×184) |
| `assets/logo-campus-connection.png` | Logo Campus Connection (sudah terpasang, 89×88, sebaiknya diganti versi resolusi lebih tinggi) |
| `assets/og-image.jpg` | Gambar pratinjau link, 1200×630 (opsional, versi sementara sudah ada) |

Logo tampil di dalam lingkaran berwarna ivory, jadi logo berwarna gelap tetap terlihat.
Cukup timpa file dengan nama yang sama; layout tidak berubah.

## 5. Deploy ke Vercel

1. Upload folder ini ke repository GitHub, lalu di [vercel.com](https://vercel.com) pilih
   **Add New → Project** dan impor repository tersebut. Framework preset: **Other**, tanpa build command.
   Alternatif tanpa GitHub: `npm i -g vercel`, lalu jalankan `vercel --prod` di folder ini.
2. Domain saat ini: `undangan-natal-zeta.vercel.app`. Jika domain berubah, ganti URL di tag
   `og:url`, `og:image`, dan `twitter:image` di `index.html`, lalu push. WhatsApp hanya
   menampilkan gambar pratinjau dari URL lengkap.

WhatsApp menyimpan pratinjau link cukup lama. Sebaiknya pastikan gambar dan judul sudah final
sebelum link pertama kali dibagikan ke grup.

## Uji coba lokal

```
python -m http.server 5173
```

Lalu buka `http://localhost:5173`. Isi form dengan data uji dan pastikan barisnya masuk ke Sheet,
kemudian hapus baris uji itu.
