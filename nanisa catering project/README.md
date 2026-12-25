# Nanisa Catering — katalog, pesanan, dan daftar belanja

## Struktur folder
```
nanisa-catering/
├── index.html          kerangka halaman (urutan <script> jangan diubah)
├── css/
│   └── style.css       tampilan & warna (warna ada di :root paling atas)
├── js/
│   ├── config.js       URL & key Supabase  ← diisi sekali saja
│   ├── helpers.js      fungsi bantu + logo sementara
│   ├── db.js           penyimpanan data (mode demo & Supabase)
│   ├── views.js        tampilan tiap halaman
│   └── app.js          aksi, hitungan belanja, navigasi
├── supabase/
│   └── schema.sql      struktur database (dijalankan sekali di Supabase)
└── README.md
```

## Mau mengubah apa → buka file mana
| Yang diubah | File |
|---|---|
| Warna, ukuran, tampilan | `css/style.css` |
| Teks & susunan halaman | `js/views.js` |
| Cara hitung belanja, aksi tombol | `js/app.js` |
| Nama usaha, tulisan "Masakan rumahan…" | `js/views.js` (fungsi `Pesan`) |
| Menu, harga, takaran, foto, logo | langsung di aplikasi: login → tab **Menu** |

## Mencoba tanpa database (mode demo)
Biarkan `js/config.js` kosong, lalu buka `index.html` dengan Live Server.
Masuk pemilik: `pemilik@nanisa.test` / `demo1234`. Data hanya tersimpan di browser itu.

## Memasang database (agar pesanan dari HP pelanggan sampai ke ibu)
1. Buat akun di supabase.com → **New project** (pilih region Singapore, catat password database).
2. Buka **SQL Editor → New query**, tempel isi `supabase/schema.sql`.
   **Ganti dulu** `GANTI-DENGAN-EMAIL-IBU@gmail.com` dengan email ibu, lalu klik **Run**.
3. Buka **Authentication → Users → Add user → Create new user**: isi email yang sama dan kata sandi,
   centang *Auto Confirm User*.
4. Buka **Authentication** → pengaturan sign-in/providers, lalu matikan **Allow new users to sign up**
   (agar orang lain tidak bisa membuat akun).
5. Buka **Project Settings → API**, salin **Project URL** dan **anon public key** ke `js/config.js`.
   Jangan memakai key `service_role`.
6. Jalankan dengan Live Server, lalu masuk dengan email dan kata sandi dari langkah 3.
7. Di tab **Menu**, isi logo, menu, harga, takaran, dan foto yang asli.

## Agar pelanggan bisa memesan dari HP
Aplikasi ini hanya file statis, jadi cukup diunggah ke hosting gratis seperti Netlify, Cloudflare Pages,
atau GitHub Pages (unggah seluruh folder `nanisa-catering`). Kirim link-nya ke pelanggan.

## Catatan penting
- **Keamanan:** key *anon* aman berada di kode karena akses dibatasi oleh aturan di `schema.sql`.
  Pelanggan hanya bisa membaca menu dan mengirim pesanan; hanya email pemilik yang bisa membaca pesanan,
  mengubah menu, dan mengunggah foto. Harga pesanan selalu diambil dari tabel menu.
- **Paket gratis Supabase:** proyek dijeda otomatis jika 1 minggu tidak ada aktivitas
  (bisa dilanjutkan dari dashboard). Penyimpanan file 1 GB, database 500 MB.
  Pesanan yang masuk dan pemilik yang membuka aplikasi dihitung sebagai aktivitas.
- **Yang belum ada:** kalender bulanan, notifikasi ke HP (saat ini pesanan baru dimuat otomatis tiap
  60 detik di Beranda), dan beberapa menu dalam satu pesanan. Satu pesanan = satu menu.
- Perlindungan dari pesanan palsu berulang (spam) belum ada.
