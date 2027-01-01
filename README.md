# ksyncode · Minisoccer Balikpapan

[Demo publik](https://ksyncode-minisoccer.vercel.app/) · [Simulasi 3D](https://ksyncode-minisoccer.vercel.app/#taktik) · [Studi kasus](PORTFOLIO.md) · [Keamanan](SECURITY.md) · [Gambar untuk berbagi](public/share.jpg)

Proyek portofolio nonkomersial. Dua lapangan contoh memakai jadwal bersama di Neon. Reservasi demo mengambil slot sungguhan di database demo. Tidak ada transaksi uang, pemesanan venue fisik atau pengiriman pesan otomatis.

![Beranda desktop di production](docs/desktop.webp)

## Coba sebagai kapten

Pilih **Cari jam main**, tentukan hari, ukuran lapangan, durasi, jumlah pemain dan batas patungan. Tanggal cepat mencakup tujuh hari. Kalender membuka hingga 30 hari ke depan. Jadwal memakai WITA, pukul 06.00 sampai 23.00. Tarif malam mulai 17.00, tambahan akhir pekan berlaku per jam.

Pilih jam untuk melihat biaya ketika satu orang batal, alternatif lapangan dan rencana rotasi CSV bila ada pemain cadangan. Tekan **Pesan slot demo**. Di **Pesanan saya**, pilih undangan WhatsApp, file kalender ICS, bukti cetak/PDF, pindah jam atau batalkan. Riwayat menampilkan hingga 50 pesanan terakhir di browser ini. Sesi berlangsung 30 hari. Pindah dan batal paling lambat dua jam sebelum mulai.

Di **Lapangan 3D**, geser lapangan atau gunakan penggeser kamera. Coba mode siang, ganti formasi lalu putar umpan. Ukuran lapangan terhubung ke pilihan jadwal.

<img src="docs/mobile.webp" width="230" alt="Beranda ponsel di production">

![Simulasi dalam pengujian Chromium lokal](docs/taktik.webp)

## Pengelola

Di proyek Neon milik sendiri, buka SQL Editor pada database utama melalui [Vercel Storage](https://vercel.com/simatupangkevin9-5900s-projects/ksyncode-minisoccer/stores). Jika perlu, buka [konsol Neon](https://console.neon.tech/app/projects/mute-rice-16148925). Pastikan proyek bernama ksyncode-minisoccer. Jalankan sebagai pemilik database:

```sql
insert into pitch.invites default values returning code;
```

Masukkan kode dari hasil kueri di **Pengelola** pada bagian bawah situs. Kode berlaku satu kali selama lima menit. Jangan tempelkan hasilnya ke chat atau repositori. Sesi pengelola berlaku dua jam. Gunakan browser pribadi dan pilih **Keluar** setelah selesai.

Cari kode, status atau lapangan per tanggal. Nilai simulasi mengikuti hasil pencarian dan mengecualikan pembatalan. Unduh CSV, catat hadir pada hari H, ubah tarif dasar dan fasilitas, atau lihat log sepuluh baris per halaman. Untuk perawatan, tutup dialog lalu pilih jam kosong dan **Tutup untuk perawatan**. Buka kembali dari daftar pengelola. Tarif baru berlaku untuk transaksi berikutnya, termasuk pindah jadwal.

## Menjalankan lokal

Gunakan Node 24 dan npm. Instalasi lokal menggunakan PGlite di memori, terpisah dari production. Data lokal hilang saat server berhenti. Tes database menguji pengelola dengan undangan sementara. Form pengelola lokal tidak menyediakan pintu masuk bawaan.

```sh
npm ci --ignore-scripts
npm run dev
```

Pada terminal kedua:

```sh
npm run lint
npm test
npm audit
npm run build
npx playwright install chromium firefox webkit
node tests/browser.mjs
```

Server uji memakai 127.0.0.1:5173. Jika Vite memakai IPv6, jalankan dengan `npm run dev -- --host 127.0.0.1`. Variabel CHROME opsional menunjuk ke binary Chromium. SITE mengaktifkan mode baca untuk URL eksternal. Pengujian menghasilkan PNG lokal di docs. Perintah lint memeriksa format Prettier dan TypeScript strict, tanpa ESLint.

## Arsitektur dan rilis

React dan TypeScript dikompilasi Vite. Halaman publik tunggal memakai fragmen #jadwal dan #taktik. Open Graph, X Card, canonical dan JSON-LD ada di HTML awal. Semua fragmen berbagi thumbnail 1200 × 630. Foto WebP dan ikon berada di public. Anton dan Plus Jakarta Sans dibundel dari Fontsource dengan lisensi OFL.

Browser mengirim POST JSON ke /api/play. Fungsi Node di Singapura memeriksa request dan meneruskan parameter ke PostgreSQL melalui Neon HTTP. Fungsi matchday menangani validasi bisnis dan perubahan atomik. Tabel games menyimpan pesanan, slots menjaga keunikan jam, venue menyimpan tarif dan fasilitas. Invites, staff, limits dan events mendukung akses dan audit.

Untuk instalasi terpisah buat proyek Neon kosong dan role login pitch_api terbatas pada public dengan akses dasar read_only. Jalankan [setup.sql](db/setup.sql) sebagai pemilik dalam transaksi. Skrip membuat skema, dua baris awal dan hak eksekusi. Gunakan kredensial role aplikasi pada PITCH_URL sebagai variabel sensitif Vercel khusus production. Jangan memakai prefiks VITE_. Hubungkan repo ke proyek Vercel dengan preset Vite. Push main memicu build. Untuk domain lain, sesuaikan URL di index.html, sitemap.xml dan robots.txt. Preview memerlukan database uji terpisah.

Paket terpasang adalah Neon Free melalui Vercel Marketplace. Form provisioning menampilkan 1 GB dan 100 CU-jam per proyek. [Vercel Hobby](https://vercel.com/docs/plans/hobby) mencantumkan 100 GB transfer cepat, 4 jam CPU aktif dan satu juta pemanggilan fungsi per bulan. Kuota Vercel dibagi dengan proyek lain dalam tim. Periksa [Neon](https://neon.com/pricing) dan [ketentuan Vercel](https://vercel.com/legal/terms) sebelum penggunaan komersial. Tidak ada Vercel Blob.

## Hasil uji 1 Januari 2027

- Sembilan tes otomatis lulus. Chromium, Firefox dan WebKit lokal lulus pemeriksaan lebar 320, 375, 390, 430, 768, 1024, 1280, 1440 dan 1920 piksel. Alur pesan, pindah, muat ulang dan batal dijalankan sekali per mesin. Belum ada uji perangkat Safari atau Edge asli.
- Chromium di production memuat jadwal dan rincian jam tanpa menyelesaikan pesanan. Aset live, header, canonical dan metadata gambar diperiksa. Pratinjau aplikasi sosial belum diuji satu per satu.
- Lighthouse 13.9.1 mobile pada URL production versi 87d10f8 menghasilkan 95 performa, 100 aksesibilitas, 100 praktik terbaik dan 100 SEO. FCP 1,3 detik, LCP 1,5 detik, TBT 40 ms dan CLS 0. Pengukuran lab lewat proksi dengan sertifikat lingkungan pengujian, bukan data pengguna lapangan atau sertifikasi WCAG.
- Ruang lingkup CMS mencakup fasilitas dan harga. Tidak ada unggahan publik, pengelolaan pengguna umum, aksi massal, pembayaran, pengembalian dana, sistem member atau sinkronisasi pesanan lintas perangkat.
