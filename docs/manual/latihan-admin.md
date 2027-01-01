---
judul: Latihan Admin
aplikasi: ERP Internal PT Delta Anugrah
peran: Admin
versi: v0.0.6
edisi: Edisi 1, Desember 2026
tinggi_gambar: 58mm
---

# Latihan Admin

| | |
|---|---|
| Untuk | Admin yang baru pertama kali memakai aplikasi |
| Isi | Mengisi data dari kosong, lalu satu pesanan sampai lunas, lalu membetulkan yang salah |
| Tempat | Laptop latihan, bukan aplikasi asli |

---

## 1. Sebelum mulai

Yang dikerjakan di pabrik sama dengan yang dicatat di aplikasi:

| Urutan | Di pabrik | Di aplikasi |
|---|---|---|
| 1 | Pelanggan pesan | **Pesanan Penjualan (SO)** |
| 2 | Pesan bahan ke pemasok | **Pesanan Pembelian (PO)** |
| 3 | Bahan datang | **Penerimaan Barang** |
| 4 | Menyuruh mesin jalan | **Perintah Produksi (WO)** |
| 5 | Mesin menghasilkan barang | **Input Harian** |
| 6 | Barang dikirim | **Surat Jalan (DO)** |
| 7 | Menagih pelanggan | **Invoice Penjualan** |
| 8 | Pelanggan bayar | **Pembayaran** |

### Tiga hal yang harus diingat

1. **Simpan** artinya masih draf, boleh diubah. **Konfirmasi** lalu **Ya** artinya resmi: stok dan tagihan langsung bergerak.
2. Dokumen berikutnya jangan diketik ulang. Buka dokumen sebelumnya, klik **Buat**, isinya ikut terbawa.
3. Dokumen yang butuh foto ditolak kalau fotonya belum ada. Klik **Simpan** dulu, lalu **+** di samping **Lampiran**, pilih fotonya, klik **Unggah**.

![Klik tanda + di samping Lampiran. Foto yang sudah masuk terlihat di bawahnya.](latihan/foto.jpg)

> **Penting.** Waktu pertama masuk, Beranda menampilkan kartu **EPP** dan **Pola Plastik**. Untuk latihan, klik **Tampilkan semua**.

> **Tips.** Menu tidak ketemu? Buka **Beranda**, ketik namanya di **Cari menu**. Bingung caranya, atau mau tanya data? Klik tombol tanya biru di kanan bawah, kalau tombolnya ada.

## 2. Isi data dasar

Cukup sekali untuk tiap barang, pemasok, dan pelanggan. Untuk semuanya: buka menunya, klik **Tambah** di kanan atas, isi, lalu **Simpan**.

> **Tips.** Kode `LAT-` hanya untuk latihan. Kalau ditolak karena sudah dipakai, tambahkan angka di belakangnya, misalnya `LAT-EMBER-2`.

### 2.1 Bahan dan produk: menu Barang

1. **Bahan:** Kode Barang `LAT-PP`, Nama Barang `Biji PP Latihan`, Grup Barang `Bahan Baku`, Satuan Utama `Kg`. **Simpan**.
2. **Produk:** Kode Barang `LAT-EMBER`, Nama Barang `Ember Latihan`, Grup Barang `Barang Jadi`, Satuan Utama `Pcs`. **Simpan**.

![Produk yang akan dijual.](latihan/barang.jpg)

### 2.2 Harga jual: menu Harga Barang

1. Kode Barang `LAT-EMBER`. Satuan terisi sendiri: pastikan `Pcs`.
2. Daftar Harga `Harga Pola 2026`. Ini harga normal untuk semua pelanggan.
3. Harga `25000`. **Simpan**.

![Pastikan Satuan dan Daftar Harga sudah benar.](latihan/harga.jpg)

### 2.3 Mesin dan bahannya: menu Kapasitas Mesin

1. Barang `LAT-EMBER`, Mesin `Mesin 05`.
2. Waktu Siklus `30`, Kavitas `1`, Berat Produk `300`, Bahan `LAT-PP`. **Simpan**.
3. Klik **Buat Resep Produk** di atas. Tunggu tulisan **Resep dibuat: 1**.

![Sesudah Simpan, tombol Buat Resep Produk muncul di atas.](latihan/kapasitas.jpg)

> **Penting.** Langkah 3 jangan terlewat. Resep memberi tahu aplikasi bahan apa yang terpakai: satu ember 300 gram biji PP. Pesan biru "Valuation Rate tidak ditemukan" boleh diabaikan, artinya bahan itu belum pernah dibeli.

### 2.4 Pemasok dan pelanggan

1. Menu **Pemasok**: Nama Pemasok `Pemasok Latihan`. **Simpan**.
2. Menu **Pelanggan**: Nama Pelanggan `Toko Latihan`. **Simpan**.

## 3. Satu pesanan sampai lunas

Toko Latihan memesan 20 ember. Stok ember dan bahannya masih kosong, jadi bahannya dibeli dan embernya dibuat dulu.

### Langkah 1. Catat pesanan: Pesanan Penjualan

1. Klik **Tambah**. Pelanggan `Toko Latihan`, Tanggal pengiriman besok.
2. Di tabel Barang: Kode Barang `LAT-EMBER`, Qty `20`. Harganya terisi sendiri. Totalnya **Rp500.000**.
3. **Simpan**, tambah foto PO pelanggan, **Konfirmasi**, **Ya**.

![Pesanan yang siap disimpan.](latihan/pesanan.jpg)

### Langkah 2. Beli bahan: Pesanan Pembelian

1. Klik **Tambah**. Pemasok `Pemasok Latihan`, Dibutuhkan Tanggal hari ini.
2. Di tabel Barang: Kode Barang `LAT-PP`, Qty `25`, Harga `15000`. Totalnya **Rp375.000**.
3. **Simpan**, tambah foto, **Konfirmasi**, **Ya**.

### Langkah 3. Bahan datang: Penerimaan Barang

1. Di Pesanan Pembelian tadi, klik **Buat**, pilih **Penerimaan Barang**.
2. Cocokkan **Jumlah Diterima** dengan barang yang benar-benar datang.
3. **Simpan**, tambah foto surat jalan pemasok, **Konfirmasi**, **Ya**.

**Hasilnya:** stok biji PP menjadi 25 Kg.

### Langkah 4. Suruh mesin jalan: Perintah Produksi

1. Buka lagi Pesanan Penjualan tadi. Klik **Buat**, pilih **Perintah Produksi (WO)**.
2. Centang `LAT-EMBER`, klik **Buat**. Muncul nomornya, klik nomor itu.
3. Isi **Mesin** dengan `Mesin 05`. **Simpan**, **Konfirmasi**, **Ya**.

![Mesin harus diisi sendiri.](latihan/perintah.jpg)

> **Penting.** Kalau **Mesin** kosong, perintahnya tidak muncul di Input Harian. Catatan oranye soal kemasan boleh diabaikan waktu latihan.

### Langkah 5. Catat hasil mesin: Input Harian

Bagian ini diisi akun **Produksi**, bukan Admin. Untuk latihan, pelatih membukakan akun itu.

1. Buka **Input Harian**, cari kotak Ember Latihan.
2. Di baris hari ini, kolom **Shift 1**, ketik `20`, tekan Enter. Tersimpan sendiri.

![Sudah 20 dari 20, jadi tertulis CLOSE/DONE.](latihan/input-harian.jpg)

**Hasilnya:** ember bertambah 20, biji PP berkurang 6 Kg menjadi 19 Kg.

### Langkah 6. Kirim barang: Surat Jalan

1. Kembali ke akun Admin. Di Pesanan Penjualan tadi, klik **Buat**, pilih **Surat Jalan (DO)**.
2. Periksa **Gudang Asal** dan **Qty**.
3. **Simpan**, **Konfirmasi**, **Ya**. Cetak lewat ikon printer.
4. Sesudah ditandatangani pelanggan, tambah fotonya. Ini boleh menyusul.

**Hasilnya:** stok ember kembali 0.

### Langkah 7. Tagih: Invoice Penjualan

1. Di Surat Jalan tadi, klik **Buat**, pilih **Invoice Penjualan**.
2. Periksa jumlah dan harganya. **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.

**Hasilnya:** Toko Latihan tercatat berutang Rp500.000. Angka di nomor invoice sama dengan angka di nomor Surat Jalan.

### Langkah 8. Terima uang: Pembayaran

1. Di Invoice tadi, klik **Buat**, pilih **Pembayaran**. Jumlahnya terisi sendiri.
2. Periksa **Jumlah Dibayar** dan **Akun Dibayar Ke** (kas atau bank).
3. **Simpan**, tambah foto bukti transfer, **Konfirmasi**, **Ya**.

**Hasilnya:** lunas. Buka **Daftar Penjualan**, kolom **Belum dibayar** untuk Toko Latihan sudah 0.

![Semua penjualan bulan ini ada di Daftar Penjualan. Geser ke kanan untuk melihat yang belum dibayar.](latihan/daftar-penjualan.jpg)

## 4. Kalau salah atau berubah

Buat satu pesanan baru dari Toko Latihan, 10 ember, sampai dikonfirmasi. Pakai pesanan itu untuk mencoba bagian ini.

### 4.1 Pelanggan mengubah jumlah

1. Buka pesanannya, klik **Ubah Barang**.
2. Ganti Qty dari `10` menjadi `15`, klik **Perbarui**. Pesanannya tidak perlu dibatalkan.

![Ubah Barang.](latihan/ubah-barang.jpg)

### 4.2 Dokumen resmi ternyata salah

1. Klik **Batalkan**, lalu **Ya**.
2. Klik **Perbaiki**. Muncul salinannya.
3. Betulkan isinya, **Simpan**, tambah fotonya lagi kalau perlu, **Konfirmasi**.

![Sesudah dibatalkan, tombol Perbaiki muncul.](latihan/perbaiki.jpg)

> **Penting.** Batalkan dari yang paling akhir: Pembayaran, lalu Invoice, lalu Surat Jalan, baru Pesanan. Jangan membuat dokumen kedua untuk menutupi yang salah, nanti stok dan tagihan terhitung dua kali.

### 4.3 Kirim atau bayar sebagian

- **Kirim sebagian:** kecilkan **Qty** di Surat Jalan. Sisanya dibuatkan Surat Jalan lagi dari pesanan yang sama.
- **Bayar sebagian:** kecilkan **Jumlah Dibayar** di Pembayaran. Sisanya tetap tercatat belum dibayar.

### 4.4 Ditolak aplikasi

| Yang ditolak | Biasanya karena |
|---|---|
| Konfirmasi | Foto belum ada di **Lampiran** |
| Surat Jalan | Stok kurang, atau **Gudang Asal** salah |
| Input Harian | Bahan di Gudang Bahan Baku kurang. Catat barang masuknya dulu |
| Batalkan | Sudah ada dokumen sesudahnya. Batalkan yang itu dulu |
| Pesanan Seal Cap | Kolom **Mesin** di baris barang belum diisi. Harganya ikut mesin |

## 5. Pekerjaan lain

| Mau apa | Buka menu | Caranya |
|---|---|---|
| Kirim barang ke Pluit | **Mutasi Stok** | Klik **Kirim ke Gudang Pluit**, isi barang dan jumlah, **Simpan**, **Konfirmasi** |
| Harga khusus daerah atau pelanggan | **Harga per Daerah** | Klik **Daftar harga baru**, isi harga yang beda saja, lalu **Pilih pelanggan** |
| Lihat stok | **Saldo Stok** | Riwayat keluar masuknya di **Kartu Stok** |
| Lihat barang yang kurang | **Siap Order** | Merah berarti kosong atau kurang |
| Catat biaya | **Catatan Biaya** | Isi tanggal, kategori, dan jumlah. Totalnya di **Biaya Bulanan** |
| Masukkan banyak data sekaligus | **Impor dari Excel** | **Unduh template**, isi, **Pilih file**, periksa, **Simpan** |
| Cek data yang kurang | **Data Belum Lengkap** | Klik tautan di barisnya untuk membetulkan |
| Lihat mesin | **Lantai Produksi** | Klik mesinnya untuk mengganti status |
| Lihat atau ubah jadwal shift Seal Cap | **Kalender Shift** | Klik tanggalnya |
| Tambah akun karyawan | **Pengguna** | Isi email, nama, Profil Peran, dan password awal |

> **Belum ada di aplikasi.** Retur dari pelanggan dan tagihan dari pemasok. Catat seperti biasa dulu.

### Yang dicek setiap hari

1. **Pagi:** Beranda, Siap Order, dan Input Harian kemarin sudah lengkap.
2. **Sore:** semua Surat Jalan hari itu sudah dikonfirmasi dan dibuatkan invoice.
3. **Seminggu sekali:** **Dokumen Tanpa Lampiran** dan pelanggan yang belum lunas di **Daftar Penjualan**.

## 6. Tanda sudah bisa

Coba kerjakan sendiri tanpa melihat langkahnya. Beri centang kalau berhasil.

| Sudah | Yang dikerjakan sendiri |
|---|---|
| ☐ | Menambah satu produk sampai resepnya jadi |
| ☐ | Membuat pesanan, menambah foto, lalu mengonfirmasi |
| ☐ | Membeli bahan dan mencatat bahan yang datang |
| ☐ | Membuat Perintah Produksi sampai muncul di Input Harian |
| ☐ | Membuat Surat Jalan, Invoice, dan Pembayaran sampai lunas |
| ☐ | Mengubah jumlah pesanan |
| ☐ | Membatalkan lalu memperbaiki dokumen |
| ☐ | Menyebut kapan pakai Simpan dan kapan pakai Konfirmasi |

Panduan sehari-hari sesudah latihan ada di **Manual Ringkas Admin**.
