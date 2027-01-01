# Keamanan dan pemulihan ksyncode

Laporkan masalah secara privat kepada pemilik repositori. Jangan lampirkan cookie, URL database, isi tabel atau kode masuk di issue publik.

## Batas kepercayaan

- Browser menerima cookie acak 256 bit, Secure, HttpOnly, SameSite=Lax, Path=/ dengan awalan __Host-. Server menyimpan hash sesi. Akses tamu mengikuti browser. Menyalin sesi memberi akses sampai cookie atau hak pengelola berakhir. Batas 30 hari tamu diterapkan oleh browser, belum ada kadaluarsa server untuk token tamu yang disalin.
- Pemilik Neon menerbitkan token UUID sekali pakai. Login menghapus undangan secara atomik dan memberikan hak pengelola dua jam di server. Tidak ada sandi bersama. Operator harus menggunakan MFA pada akun GitHub, Vercel dan Neon. MFA aplikasi belum tersedia. Gunakan perangkat terpisah untuk pengelola. Keluar menghapus hak tersebut, tetapi riwayat tamu perangkat tetap tersedia.
- API menerima POST JSON maksimal 2 KiB dengan pemeriksaan origin dan Fetch Metadata. Field dan tipe primitif disaring. Parameter dikirim terpisah dari SQL. PostgreSQL menghitung ulang tarif, batas waktu dan hak pemilik. Tidak ada unggahan, HTML dari pengguna, URL fetch arbitrer atau kredensial di bundle. Informasi fasilitas dirender sebagai teks React.
- Role pitch_api hanya membutuhkan eksekusi public.matchday dan tidak mendapat USAGE pada skema pitch. Fungsi SECURITY DEFINER membatasi search_path. Setiap jam aktif memiliki kunci unik tanggal, lapangan dan jam. Konflik pada pemindahan memulihkan slot lama dalam subtransaksi.
- Maksimum 90 permintaan daftar dan 12 perubahan per menit per hash alamat jaringan pada fungsi SQL. Request yang gagal sebelum fungsi atau mengalami rollback tidak semuanya tercatat. Batas empat pesanan per perangkat menghitung pesanan berstatus Dipesan mulai hari ini. Batas cookie bisa dielakkan dengan mengganti perangkat. Batas database tidak melindungi biaya pemanggilan fungsi. Gunakan aturan firewall dan verifikasi Turnstile sisi server bila trafik berisiko meningkat.
- CSP membatasi skrip ke asal sendiri, melarang embedding, objek dan perubahan base. Style inline masih diizinkan. HSTS, nosniff, no-referrer, Permissions-Policy serta no-store pada API aktif. Koneksi ke Neon memakai kredensial sensitif Vercel. Batas waktu kueri HTTP 8,5 detik. Jangan beri kredensial production pada preview dari cabang luar.

## Hasil peninjauan

Pada 1 Januari 2027, pemeriksaan tipe strict, format, build, sembilan tes API dan PostgreSQL lokal, npm audit dan pemindaian pola rahasia pada sumber selesai. npm audit melaporkan nol kerentanan yang dikenal. Dependabot dijadwalkan mingguan. Pemindaian pola sederhana tidak mencakup setiap bentuk rahasia. Tidak ada masalah Critical atau High yang diketahui dari pemeriksaan ini.

Tes mencakup metode, asal, tipe, ukuran, atribut asing, nilai bertingkat, penolakan perubahan milik sesi lain, salah harga, benturan jam, pemulihan saat pindah gagal, batal, kode sekali pakai, perubahan tarif, penutupan dan logout. Pemeriksaan production terbatas pada build, hak role, jadwal, pembukaan rincian, header, aset dan Lighthouse. Perubahan pesanan dan login admin production tidak diuji. Tidak ada pengujian beban atau pentest pihak ketiga.

## Data dan operasi

Sistem tidak meminta nama, email atau nomor telepon. Tabel menyimpan ID acak, hash pemilik, tanggal, biaya, jam, lapangan, jumlah pemain dan status. Log aplikasi menyimpan tindakan, waktu dan ID pesanan. Tidak ada identitas operator individual di log. Vercel dan Neon dapat mencatat metadata jaringan. Draf undangan menuju WhatsApp membawa data jadwal dan patungan. Kalender, PDF dan CSV menjadi tanggung jawab pengguna setelah diunduh.

Kuota yang kedaluwarsa dibersihkan saat ada panggilan berikutnya. Undangan, data reservasi, sesi lama serta log belum memiliki kebijakan pembersihan otomatis. Sebelum menerima pelanggan nyata tetapkan retensi, prosedur penghapusan data, identitas pengelola per orang, revokasi sesi tamu, monitoring kegagalan dan kebijakan pembayaran. Periksa metrik fungsi Vercel serta penggunaan storage dan compute Neon setiap minggu.

## Cadangan dan pemulihan

Belum ada cadangan terjadwal atau latihan pemulihan production. Untuk cadangan manual gunakan libpq service bernama pitch_backup dengan koneksi pemilik langsung dan TLS. Simpan password di pengelola secret atau .pgpass mode 0600. Gunakan penyimpanan privat terenkripsi di luar repo. Buat cadangan sebelum migrasi dan setiap hari ketika data mulai dipakai.

```sh
umask 077
pg_dump --dbname=service=pitch_backup --format=custom --schema=pitch --exclude-table-data=pitch.staff --exclude-table-data=pitch.invites --exclude-table-data=pitch.limits --file="$HOME/pitch-$(date +%F-%H%M).dump"
```

Untuk pemulihan, siapkan database kosong yang terisolasi dengan role pitch_api. Periksa arsip dan pulihkan hanya arsip tepercaya. Arahkan service pitch_restore ke database baru. Fungsi di public dan izin diinstal ulang dari versi setup.sql yang cocok dengan arsip.

```sh
pg_restore --list "$ARCHIVE"
pg_restore --no-owner --no-privileges --exit-on-error --dbname=service=pitch_restore "$ARCHIVE"
psql service=pitch_restore -v ON_ERROR_STOP=1 --single-transaction -f db/setup.sql
```

Cocokkan jumlah pesanan dan total jam aktif. Pastikan tidak ada slot yatim, uji pindah dan batal di salinan, lalu alihkan PITCH_URL setelah verifikasi. Jika kredensial bocor, rotasi role, ganti variabel sensitif, deploy ulang dan cabut sesi pengelola. Dokumentasikan dampak tanpa menyimpan token dalam tiket.

## Acuan

[OWASP Top 10](https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/index.html) · [ASVS](https://asvs.owasp.org/downloads/) · [OWASP API](https://owasp.org/API-Security/) · [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [MDN CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) · [GitHub](https://docs.github.com/en/code-security/concepts/supply-chain-security/supply-chain-security) · [Vercel](https://vercel.com/docs/headers/request-headers) · [Cloudflare](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
