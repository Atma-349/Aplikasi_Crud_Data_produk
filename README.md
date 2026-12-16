# Catatan Toko

Aplikasi web CRUD untuk mengelola isi dua tabel MySQL, **supplier** dan **produk**, yang dihubungkan dengan foreign key.

Tampilan dibuat dengan HTML, CSS, dan JavaScript statis. PHP hanya melayani GET dan POST berformat JSON, jadi tidak ada HTML yang dicetak dari PHP. Semua query dan validasi tetap di server, dan kredensial database tidak pernah dikirim ke browser.

## Fitur

- CRUD lengkap untuk dua tabel: tambah, ubah, hapus, dan cari.
- Relasi supplier ke produk dengan foreign key `ON DELETE RESTRICT`.
- Supplier yang masih dipakai produk tidak bisa dihapus, lengkap dengan pesan alasannya.
- Validasi server-side per field, pesan error ditempel langsung di bawah input yang salah.
- Pencarian memakai query string `?q=` sehingga hasil bisa di-bookmark dan dibagikan.
- Ringkasan data: jumlah produk, nilai stok, jumlah supplier, dan supplier nonaktif.
- Dialog konfirmasi hapus, toast hasil aksi, dan status tombol saat menyimpan.
- Tema terang dan gelap, mengikuti preferensi sistem saat pertama dibuka.
- Tabel berubah menjadi kartu bertumpuk di layar HP, target sentuh minimal 44px.

## Teknologi

| Bagian | Dipakai |
| --- | --- |
| Frontend | HTML, CSS, JavaScript vanilla (tanpa framework, tanpa build) |
| Backend | PHP 8 native, PDO prepared statement |
| Database | MySQL / MariaDB (XAMPP) |
| Dependency | Tidak ada Composer atau npm |

## Kebutuhan

- PHP 8.1 atau lebih baru dengan ekstensi `pdo_mysql` (kode memakai return type `never`)
- MySQL 5.7+ atau MariaDB 10.4+
- XAMPP (opsional, sudah mencakup keduanya)

## Instalasi

### 1. Clone repo

```bash
git clone https://github.com/Atma-349/Aplikasi_Crud_Data_produk.git
cd Aplikasi_Crud_Data_produk
```

### 2. Impor database

```bash
mysql -u root < schema.sql
```

Dengan XAMPP di Windows:

```powershell
C:\xampp\mysql\bin\mysql.exe -u root < schema.sql
```

Skrip membuat database `db_crud_toko` beserta tabel `supplier` dan `produk`. Memakai `CREATE ... IF NOT EXISTS`, jadi aman dijalankan ulang tanpa menghapus data.

### 3. Atur koneksi (opsional)

Default di `api/koneksi.php`: host `127.0.0.1`, port `3306`, database `db_crud_toko`, user `root`, password kosong.

Kalau berbeda, buat `api/koneksi.local.php`:

```php
<?php
return [
    'host' => '127.0.0.1',
    'port' => 3306,
    'nama' => 'db_crud_toko',
    'user' => 'root',
    'sandi' => '',
];
```

File itu sudah masuk `.gitignore`, jadi kredensial lokal tidak ikut ter-commit.

### 4. Jalankan

```bash
php -S 127.0.0.1:8000
```

Kalau `php` belum ada di PATH (Windows + XAMPP):

```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8000
```

### 5. Buka

```
http://127.0.0.1:8000/
```

Satu server ini menyajikan halaman HTML sekaligus API PHP, jadi tidak perlu konfigurasi CORS.

Alternatif: taruh folder proyek di `C:\xampp\htdocs\`, nyalakan Apache, lalu buka `http://localhost/Aplikasi_Crud_Data_produk/`.

## Cara pakai

1. Buka halaman **Supplier**, klik **Tambah supplier**, isi form, simpan.
2. Pindah ke **Produk**, klik **Tambah produk**, pilih supplier, isi SKU, harga, dan stok.
3. Gunakan tombol **Ubah** atau **Hapus** pada baris tabel.
4. Isi kolom **Cari** untuk menyaring daftar.

Form dibuka di panel atas daftar, bukan modal. URL `?aksi=tambah` dan `?aksi=ubah&id=` bisa dipakai untuk membuka form langsung.

## Alur CRUD

| Aksi di halaman | Request | Query di server |
| --- | --- | --- |
| Muat daftar | `GET api/produk.php?q=` | `SELECT ... JOIN supplier ...` |
| Tambah | `POST api/produk.php` `aksi=simpan` `id=0` | `INSERT INTO produk` |
| Ubah | `POST api/produk.php` `aksi=simpan` `id=7` | `UPDATE produk ... WHERE id=7` |
| Hapus | `POST api/produk.php` `aksi=hapus` `id=7` | `DELETE FROM produk WHERE id=7` |

Pola yang sama berlaku untuk `api/supplier.php`. Tidak ada PUT atau DELETE, semua perubahan lewat POST.

## Endpoint API

Semua endpoint membalas JSON. POST memakai `application/x-www-form-urlencoded` dan wajib menyertakan header `X-CSRF-Token` yang didapat dari `GET api/session.php`.

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `api/session.php` | Memulai sesi dan mengembalikan token CSRF |
| GET | `api/produk.php?q=` | Daftar produk, pilihan supplier, dan ringkasan |
| GET | `api/supplier.php?q=` | Daftar supplier beserta jumlah produk |
| POST | `api/produk.php` | `aksi=simpan` atau `aksi=hapus` |
| POST | `api/supplier.php` | `aksi=simpan` atau `aksi=hapus` |

Kode status: `200` sukses, `404` data sudah tidak ada, `405` method selain GET/POST, `409` supplier masih dipakai produk, `419` token CSRF tidak cocok, `422` validasi gagal dengan daftar `errors` per field, `500` database tidak bisa dihubungi.

## Struktur file

```
index.html             halaman produk
supplier.html          halaman supplier
schema.sql             DDL database dan tabel
api/
  bootstrap.php        session, header dasar, allowlist CORS development
  helpers.php          json_response, CSRF, helper POST
  koneksi.php          koneksi PDO dan konfigurasi kredensial
  session.php          ambil token CSRF
  produk.php           GET dan POST produk
  supplier.php         GET dan POST supplier
assets/
  style.css            tampilan terang dan gelap
  app.js               fetch, tema, toast, dialog hapus, penempelan error
  config.js            alamat API bila UI dipisah dari API
  produk.js            logika halaman produk
  supplier.js          logika halaman supplier
```

## Keamanan

- Semua query memakai prepared statement PDO. Tidak ada string SQL yang disusun dari input user.
- Semua output dirender dengan `textContent`, bukan `innerHTML`, jadi data berbahaya tampil sebagai teks.
- POST dilindungi token CSRF per sesi dan dibandingkan dengan `hash_equals`.
- Validasi server-side: wajib isi, panjang, format email/telepon/harga/stok, SKU unik, supplier harus ada, status hanya `aktif` atau `nonaktif`.
- Foreign key menjaga relasi produk ke supplier dan menolak hapus supplier yang masih dipakai.
- Cookie sesi memakai `HttpOnly` dan `SameSite=Lax`.

## Batasan

- Belum ada login atau pembatasan hak akses. Siapa pun yang membuka URL bisa mengubah data, jadi aplikasi ini untuk demo atau latihan.
- Tanpa JavaScript, daftar dan form tidak berfungsi karena data diambil lewat `fetch`.
- Belum ada pagination. Daftar memuat semua baris yang cocok dengan pencarian.
- Belum ada upload gambar produk.
- Pencarian memakai `LIKE` sehingga cukup untuk data kecil, bukan untuk tabel besar.

## Live Server (opsional)

UI statis bisa dibuka lewat Live Server di `http://127.0.0.1:5500` selama PHP tetap berjalan di port `8000`.

1. Isi `assets/config.js`:

   ```js
   window.APP_API_BASE = 'http://127.0.0.1:8000/';
   ```

2. Buka Live Server dengan host `127.0.0.1` (jangan campur dengan `localhost`) supaya cookie sesi terbaca.
3. Origin `127.0.0.1:5500` dan `localhost:5500` sudah masuk allowlist di `api/helpers.php`.

Untuk repo publik, cara `php -S` lebih sederhana karena tidak bergantung pada setelan editor.

## Catatan GitHub Pages

GitHub Pages hanya menyajikan file statis dan tidak bisa menjalankan PHP. Repo ini perlu dijalankan di XAMPP atau hosting yang mendukung PHP. Kalau ingin demo online, gunakan hosting PHP seperti InfinityFree atau Rumahweb, atau ganti backend ke layanan seperti Supabase.
