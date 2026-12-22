# RUINEST — aplikasi stok & penjualan

Aplikasi web responsif + PWA untuk stok berdasarkan model/warna/ukuran, penjualan Shopee/TikTok Seller, pengurangan stok otomatis, dan riwayat.

## Koneksi Supabase
File `app.js` sudah diisi dengan Project URL RUINEST dan Publishable Key yang diberikan pemilik project. Publishable Key memang boleh dipakai di browser; jangan pernah menaruh Secret Key atau service_role key di sini.

Database yang sudah dibuat pada project Supabase menggunakan tabel `products` dan `sales`. File `supabase.sql` adalah skema referensi yang sesuai dengan versi aplikasi ini. Karena SQL database sudah dijalankan pada project, jangan jalankan skrip lain yang membuat tabel `inventory`.

## Menjalankan di komputer
Untuk uji lokal, buka folder ini melalui server lokal (misalnya ekstensi Live Server di VS Code). Jangan mengandalkan membuka `index.html` langsung lewat `file://`, karena aplikasi menggunakan JavaScript module.

## Publikasi gratis dengan Vercel
1. Buat akun GitHub dan Vercel.
2. Buat repository GitHub baru, misalnya `ruinest-stock`.
3. Upload isi folder ini ke root repository (index.html harus berada di root).
4. Di Vercel pilih **Add New → Project**, hubungkan repository, lalu Deploy.
5. Vercel akan memberi alamat gratis `*.vercel.app`.
6. Buka alamat yang sama dari laptop dan HP. Di browser HP pilih **Add to Home Screen / Tambahkan ke Layar Utama**.

## Login
Aplikasi ini hanya menampilkan form masuk. Buat/kelola akun dari Supabase Dashboard. Matikan pendaftaran publik di Authentication settings agar orang lain tidak bisa membuat akun sendiri. Masuk menggunakan akun RUINEST yang sudah dibuat sebelumnya.

## Catatan
- Data disimpan di Supabase dan dibatasi oleh Row Level Security (RLS).
- Uji dulu dengan satu produk dan satu transaksi percobaan sebelum operasional.
- Versi awal mencatat jumlah unit, bukan harga atau omzet rupiah. Belum termasuk retur, multi-user, dan ekspor laporan.
