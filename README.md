# ARF Studio — Artistic Real Frame

Paket awal website mandiri ARF Studio dengan halaman publik dan halaman admin pada `/ARF-studio/`.

## Isi
- `index.html`: website publik
- `ARF-studio/index.html`: halaman admin sesuai alamat yang diminta
- `admin.html`: halaman admin alternatif
- `assets/`: CSS dan JavaScript
- `supabase/schema.sql`: tabel portfolio dan aturan akses database

## 1. Siapkan Supabase
1. Buat project di https://supabase.com.
2. Ambil Project URL dan anon/public key dari Project Settings > API.
3. Isi `assets/supabase-config.js`.
4. Jalankan SQL dari `supabase/schema.sql` melalui SQL Editor.
5. Di Authentication > Users, buat akun admin secara manual.
6. Nonaktifkan pendaftaran publik (sign ups) agar orang lain tidak bisa membuat akun sendiri.
7. Jangan pernah menaruh service_role key di website atau GitHub.

## 2. Nomor WhatsApp
Nomor saat ini disetel ke 6282215871426 pada `assets/app.js`.

## 3. Upload ke GitHub dari HP
Ekstrak ZIP ini. Di repository GitHub pilih Add file > Upload files, lalu unggah isi folder ini (bukan file ZIP-nya): `index.html`, `admin.html`, folder `ARF-studio`, `assets`, `supabase`, dan README.md. Lalu Commit changes.

## 4. Hosting Cloudflare Pages
1. Buka https://dash.cloudflare.com.
2. Workers & Pages > Create > Pages > Connect to Git.
3. Hubungkan repository GitHub.
4. Framework preset: None; build command kosong; output directory `/` atau `.`.
5. Deploy. Cloudflare memberi alamat `*.pages.dev`.

## 5. Akses admin
Buka `https://alamat-website.pages.dev/ARF-studio/` dan login dengan akun admin Supabase.

## Batas versi awal
Panel admin saat ini bisa login dan menambah/menghapus data portfolio melalui URL video/thumbnail. Upload file langsung dari HP, tampilan portfolio otomatis dari database di halaman publik, edit harga, dan manajemen booking masih merupakan tahap pengembangan berikutnya.
