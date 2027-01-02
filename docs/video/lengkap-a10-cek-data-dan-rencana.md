# Video Lengkap A10: Cek Data dan Rencana Produksi

- **Untuk siapa:** Admin baru yang belum pernah memakai aplikasi. Isi: laporan Data Belum Lengkap, laporan Siap Order, lalu rencana produksi bulanan dari Riwayat Penjualan hingga Jadwal Produksi Induk. MRP belum dipakai (hanya di menu Super Admin, sejak 2026-12-01), jadi tidak dibahas.
- **Durasi target:** sekitar 5 menit 30 detik.
- **Login:** `admin@example.com` (Ayu Lestari, peran Admin), sandi akun contoh.
- **Data yang harus ada sebelum rekam:**
  - Data contoh (`buat_contoh`) dan data barang asli (`master.muat`, `penjualan.muat`, `mesin_barang.muat`) sudah dimuat, sehingga Riwayat Penjualan Januari sampai September 2026 sudah tersedia dan laporan Data Belum Lengkap berisi beberapa baris.
  - Pilih dua atau tiga produk yang memiliki Riwayat Penjualan untuk Perkiraan Penjualan, serta satu produk tanpa riwayat (untuk baris 15).
  - Pilih satu produk yang belum memiliki Lama Produksi Barang (statusnya **Isi lama produksi** di Siap Order).
- **Bahasa tampilan:** Indonesia.
- **Bab (daftar isi):** Data Belum Lengkap (baris 3), Siap Order (baris 10), Riwayat Penjualan (baris 13), Perkiraan Penjualan (baris 14), Jadwal Produksi Induk (baris 17), Lama Produksi Barang (baris 18).

| No | Detik | Di layar | Teks layar | Narasi |
|---|---|---|---|---|
| 1 | 0 | Halaman depan sudah login sebagai Ayu. Klik menu kiri **Pengaturan**, lalu kartu **Data Belum Lengkap**. | Periksa data sebelum menyusun rencana | Video ini menjelaskan dua hal. Pertama, cara memeriksa data yang belum lengkap, kemudian cara menyusun rencana produksi bulanan. |
| 2 | 14 | Kartu daftar isi: judul tiap bagian dengan menit mulainya (dibuat otomatis setelah rekam). | Daftar isi | Berikut daftar isi video ini. Anda dapat langsung melompat ke bagian yang Anda perlukan. |
| 3 | 22 | Laporan terbuka. Zoom ke kolom **Pemeriksaan**, **Dokumen**, **Rincian**, **Cara membetulkan**, **Akibatnya**. | Kekurangan, akibat, dan cara memperbaikinya | Laporan ini memuat data yang masih kosong. Setiap baris menjelaskan kekurangannya, akibatnya, dan tautan untuk memperbaikinya. |
| 4 | 38 | Zoom ke baris **Kemasan belum diisi**, lalu **Pigmen warna ini belum ada**. | Kemasan dan pigmen kosong: biaya tidak terhitung | Jika kemasan atau pigmen produk belum diisi, bahan tersebut tidak tercatat terpakai saat produksi, sehingga biayanya tidak terhitung. |
| 5 | 54 | Zoom ke baris **Harga jual belum ada**, lalu **Biaya gaji operator belum ada** (kalau ada). | Harga jual dan gaji operator | Barang tanpa harga jual akan bernilai nol pada pesanan. Jika gaji operator belum dicatat, gaji tersebut tidak masuk ke Biaya Bulanan. |
| 6 | 70 | Zoom ke baris **Kapasitas mesin belum ada**, lalu **Stok kosong**. | Kapasitas mesin dan stok bahan | Barang tanpa kapasitas mesin dapat dibuat di mesin mana pun dan tidak memiliki target. Pigmen atau kemasan yang stoknya kosong menyebabkan hasil produksi gagal dicatat. |
| 7 | 88 | Klik link **Tambah harga jual** di satu baris. Jendela harga baru terbuka di halaman yang sama, barang dan daftar harga sudah terisi. Tutup tanpa simpan. | Klik tautan untuk mengisi data | Klik tautan tebal di kolom Cara membetulkan. Jendela atau form yang sesuai akan terbuka dengan isian yang sudah terisi. |
| 8 | 102 | Kembali ke laporan. Isi filter **Barang** dengan satu produk. Daftar menyusut ke barang itu dan variannya. | Saring berdasarkan barang | Gunakan filter barang untuk melihat kekurangan pada satu barang beserta seluruh variannya. |
| 9 | 116 | Teks di layar: "Aplikasi tetap jalan, tapi ada yang tidak dihitung." | Periksa laporan ini secara rutin | Aplikasi tetap berjalan walaupun data belum lengkap, tetapi sebagian perhitungan akan terlewat. Oleh karena itu, periksa laporan ini secara rutin. |
| 10 | 128 | Menu kiri **Produksi**, kartu **Siap Order**. Pilih **Perusahaan** dan bulan ini. Biarkan **Gudang** kosong. | Periksa Siap Order setiap Senin | Setiap hari Senin, buka laporan Siap Order. Jika gudang dikosongkan, stok yang dihitung adalah Gudang Barang Jadi ditambah Gudang Pluit. |
| 11 | 144 | Zoom ke kolom **Stok**, **Order Belum Dikirim**, **Perkiraan Bulan Ini**, **Sedang Diproduksi**, lalu **Kurang** dan **Mulai Paling Lambat**. | Kolom Kurang: jumlah yang masih harus dibuat | Kolom Kurang menunjukkan jumlah yang masih harus dibuat. Kolom Mulai Paling Lambat menunjukkan tanggal terakhir produksi harus dimulai. |
| 12 | 162 | Zoom ke kolom **Status**: **Telat**, **Mulai minggu ini**, **Isi lama produksi**, **Terjadwal**, **Aman**. | Telat: buat Perintah Produksi hari ini | Status Telat berarti perintah produksi harus dibuat hari ini. Status Isi lama produksi berarti barang tersebut belum memiliki data lama produksi. |
| 13 | 180 | Menu kiri **Penjualan**, kartu **Riwayat Penjualan**. Zoom ke daftar: barang, bulan, jumlah. | Riwayat Penjualan: jumlah terjual per bulan | Berikutnya adalah rencana produksi. Rencana dimulai dari Riwayat Penjualan, yaitu jumlah terjual setiap bulan untuk setiap barang. |
| 14 | 196 | Menu **Produksi**, kartu **Perkiraan Penjualan**, **+ Tambah Perkiraan Penjualan**. Isi **Perusahaan**, **Frekuensi** Bulanan, **Dari Tanggal** tanggal 1 bulan depan, **Number of Periods** 1, **Gudang tua** gudang induk. | Perkiraan Penjualan untuk bulan depan | Perkiraan Penjualan adalah perkiraan jumlah yang akan terjual bulan depan. Isi perusahaan, pilih frekuensi bulanan, dan mulai dari tanggal satu bulan depan. |
| 15 | 214 | Pilih dua atau tiga produk di **Item**, plus satu produk tanpa riwayat. Klik **Simpan**, lalu klik **Isi dari Riwayat**. Zoom ke pesan "Diisi dari rata-rata ..." dan "Belum ada riwayat: ... Isi angkanya manual." | Isi dari Riwayat: rata-rata 3 bulan | Pilih produknya, lalu klik Simpan. Klik Isi dari Riwayat. Angka diisi dari rata-rata tiga bulan terakhir, sedangkan produk tanpa riwayat diisi nol. |
| 16 | 234 | Ketik angka untuk produk tanpa riwayat. Ubah satu angka lain. Klik **Simpan**, lalu **Kirim** dan **Ya**. | Periksa angka, lalu kirim | Isi angka untuk produk tanpa riwayat. Jika ada promosi atau pelanggan baru, sesuaikan angka lainnya. Klik Simpan, lalu Kirim dan Ya. |
| 17 | 252 | Di Perkiraan Penjualan yang sudah dikirim, klik **Buat MPS**. Tunjuk tab **Order Penjualan**, tombol **Dapatkan Pesanan Penjualan** dan **Dapatkan Permintaan Aktual**. Klik **Simpan**. | Jadwal Produksi Induk: jumlah yang akan dibuat | Dari perkiraan tersebut, klik Buat MPS. Pesanan yang masih terbuka dapat ikut dimasukkan melalui tab Order Penjualan. Lalu klik Simpan. |
| 18 | 272 | Menu **Produksi**, kartu **Lama Produksi Barang**, **+ Tambah Lama Produksi Barang**. Pilih produk yang statusnya **Isi lama produksi**. | Lama Produksi Barang: waktu pembuatan produk | Terakhir adalah Lama Produksi Barang. Di sini dicatat berapa lama satu produk selesai dibuat. |
| 19 | 286 | Isi **Capacity per Day** 5.000 dan **Waktu Buffer** 1. Klik **Simpan**. | Kapasitas harian dan hari cadangan | Isi jumlah barang yang dapat diselesaikan dalam sehari, serta hari cadangan untuk penyetelan mesin atau pengiriman ke gudang. Kemudian klik Simpan. |
| 20 | 302 | Kembali ke **Siap Order**, klik segarkan. Status produk itu berubah dari **Isi lama produksi** jadi tanggal di **Mulai Paling Lambat**. | Siap Order kini menampilkan tanggal mulai | Laporan Siap Order kini dapat menampilkan tanggal mulai untuk produk tersebut. Tanpa data lama produksi, tanggal tersebut tidak dapat dihitung. |
| 21 | 318 | Kembali ke halaman depan. Teks penutup di tengah layar. | Riwayat, perkiraan, jadwal, perintah | Urutan kerja setiap bulan adalah riwayat penjualan, perkiraan, jadwal produksi, lalu perintah produksi. Jangan lupa memeriksa data yang belum lengkap. Sampai jumpa. |

## Catatan rekam

- Baris 5: baris **Biaya gaji operator belum ada** tidak muncul di data contoh, karena gaji operator contoh masih berjalan. Narasi tetap menyebutnya; potong bagian tersebut jika ingin sama persis dengan layar.
- Baris 14: **Gudang tua** adalah terjemahan bawaan ERPNext untuk Parent Warehouse, yaitu gudang induk perusahaan yang berada di atas empat gudang.
- Baris 15: **Isi dari Riwayat** hanya berjalan pada Perkiraan Penjualan bulanan yang masih draf, jadi klik **Simpan** terlebih dahulu.
- Baris 17: jika dialog **Buat** meminta isian lain, ikuti petunjuk di layar.
- Naskah dipangkas 2026-12-01 (menu Admin tanpa MRP).
- Baris 20: Siap Order memakai bulan yang dipilih; produk harus memiliki kekurangan agar tanggalnya muncul. Jika statusnya menjadi **Aman**, hasil tersebut juga benar (stok cukup).
- Label mengikuti terjemahan bawaan ERPNext (Frekuensi, Bulanan, Gudang tua, Item, Order Penjualan, Dapatkan Pesanan Penjualan, Dapatkan Permintaan Aktual, Waktu Buffer, Buat, Simpan, Kirim). Number of Periods, MPS, dan Capacity per Day tidak ditemukan terjemahannya. Jika di layar berbeda, sesuaikan teks "Di layar".
- Setelah rekam: klik **Batalkan** pada Jadwal Produksi Induk dan Perkiraan Penjualan demo, dan hapus Lama Produksi Barang demo jika tidak dipakai.
