# Arah visual

Aplikasi admin CRUD untuk pemilik toko kecil yang mengelola supplier dan produk dari browser desktop maupun HP.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1.

## Keputusan

- **Warna dasar kertas hangat (`#f6f3ec`) + tinta gelap**: meniru buku catatan toko, bukan dashboard SaaS. Satu aksen hijau tua (`#2f5d50`) hanya untuk aksi utama, penanda halaman aktif, dan focus ring.
- **Tipografi**: judul pakai Georgia (serif sistem) untuk kesan buku catatan, isi dan tabel pakai Segoe UI/system-ui agar angka dan form mudah dibaca. Tanpa webfont supaya ringan dan jalan offline.
- **Dua halaman, satu tugas per halaman**: `index.html` untuk produk, `supplier.html` untuk supplier. Navigasi hanya berisi dua halaman yang benar-benar ada.
- **Form lewat URL `?aksi=`**: form tampil di panel atas daftar, bukan modal, dan bisa dibuka lewat `?aksi=tambah` atau `?aksi=ubah&id=`. Setelah simpan panel ditutup, daftar dimuat ulang dari API, dan hasilnya muncul sebagai toast. Refresh tidak mengirim ulang data karena tidak ada POST ke halaman.
- **Aksi hapus lewat dialog**: tombol hapus membuka `<dialog>` berisi nama data yang akan dihapus, dengan tombol Batal sebagai fokus awal. Tidak memakai `confirm()` bawaan browser supaya teks dan tombolnya bisa dibaca screen reader dan tetap satu bahasa.
- **Tabel di desktop, kartu bertumpuk di bawah 760px**: kolom jadi baris berlabel supaya harga, stok, dan aksi tetap terbaca di layar sempit.
- **Radius 6-8px, tanpa bayangan**: tidak ada elemen yang perlu mengambang; hierarki dibangun dari garis tipis dan jarak.
- **Tema gelap**: tidak ada alasan kuat untuk mengunci satu tema, jadi tersedia tombol terang/gelap yang mengikuti preferensi sistem saat pertama dibuka.
- **Status supplier ditulis, bukan hanya diwarnai**: badge "Aktif"/"Nonaktif" membawa teks, jadi tetap terbaca tanpa membedakan warna.
