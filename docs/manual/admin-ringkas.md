---
judul: Manual Ringkas Admin
aplikasi: ERP Internal PT Delta Anugrah
peran: Admin
versi: v0.0.6
edisi: Edisi 1, Desember 2026
tinggi_gambar: 70mm
---

# Manual Ringkas Admin

| | |
|---|---|
| Untuk | Admin pabrik, pekerjaan sehari-hari |
| Isi | Satu pesanan dari diterima sampai lunas, cara membetulkan salah input, stok, harga, dan biaya |
| Contoh | Nama toko, barang, dan angka di gambar hanya contoh |

---

## 1. Mulai

1. Buka alamat aplikasi di browser: `https://erp-delta.usaha.ai`. Waktu latihan, pakai laptop pelatih.
2. Masuk dengan email dan password Anda.
3. Waktu pertama masuk, pilih lini: **EPP**, **Pola Plastik**, atau **Tampilkan semua**. Pilihan ini diingat. Ganti lini: klik namanya di sebelah logo di Beranda. **Kalender Shift** tidak ada di lini Pola Plastik, **Harga per Daerah** tidak ada di lini EPP.
4. Halaman pertama adalah **Beranda**. Klik kotaknya untuk membuka menu. Angka di kotak adalah jumlah dokumen.

![Beranda. Kotak "Cari menu" menemukan menu yang tidak terlihat di sini.](ringkas/beranda.jpg)

- **Tampilan** di kanan atas: **Kelompok** mengurutkan menu per bagian, **Alur Kerja** mengurutkannya sesuai langkah kerja.
- Di halaman lain, menunya ada di sisi kiri. Klik nama bagian untuk membukanya.
- Tulisan masih bahasa Inggris? Klik **Delta Anugrah** di atas menu kiri, pilih **Bahasa Indonesia**.
- Di daftar mana pun, klik judul kolom untuk mengurutkan.
- Tombol tanya biru di kanan bawah (**Asisten**, kalau ada) menjawab cara memakai aplikasi dan pertanyaan soal data, misalnya pesanan yang belum dikirim. Hasilnya bisa diunduh sebagai Excel atau PDF.
- Lupa password? Minta Admin lain atau Tim IT menggantinya.

## 2. Yang berlaku di semua dokumen

### Simpan belum resmi, Konfirmasi baru resmi

| Tombol | Artinya | Stok dan tagihan |
|---|---|---|
| **Simpan** | Masih draf, boleh diubah | Belum bergerak |
| **Konfirmasi** | Resmi, tidak bisa diubah langsung | Langsung bergerak |
| **Batalkan** | Dokumen resmi tidak berlaku lagi | Dikembalikan |
| **Perbaiki** | Muncul sesudah Batalkan, membuat salinan untuk dibetulkan | Bergerak lagi sesudah salinannya dikonfirmasi |
| **Buat** | Membuat dokumen berikutnya, isinya ikut terbawa | Belum bergerak |

### Foto dokumen

Klik **Simpan** dulu, lalu klik **+** di samping **Lampiran** di sisi kanan.

| Dokumen | Foto apa | Kapan |
|---|---|---|
| Pesanan Penjualan | PO dari pelanggan | Wajib sebelum Konfirmasi |
| Pesanan Pembelian | PO yang sudah dicap | Wajib sebelum Konfirmasi |
| Penerimaan Barang | Surat jalan dari pemasok | Wajib sebelum Konfirmasi |
| Pembayaran | Bukti transfer | Wajib sebelum Konfirmasi |
| Mutasi Stok jenis Barang Masuk | Surat jalan dari pemasok | Wajib sebelum Konfirmasi |
| Catatan Biaya yang Sekali | Nota | Wajib sebelum Konfirmasi |
| Surat Jalan | Surat jalan yang sudah ditandatangani | Sesudah barang diterima pelanggan |
| Invoice Penjualan | Bebas | Tidak wajib |

> **Tips.** Foto yang tertinggal bisa dilihat di menu **Dokumen Tanpa Lampiran**.

## 3. Satu pesanan, dari diterima sampai lunas

| Langkah | Dokumen | Dibuat dari | Yang berubah |
|---|---|---|---|
| 1 | **Pesanan Penjualan** | Menu Penjualan | Pesanan tercatat, stok belum berkurang |
| 2 | **Siap Order** | Beranda | Tidak ada, hanya melihat stok |
| 3 | **Perintah Produksi** | Pesanan Penjualan | Pabrik tahu apa yang harus dibuat |
| 4 | **Input Harian** | Diisi akun Produksi | Barang jadi bertambah, bahan berkurang |
| 5 | **Surat Jalan** | Pesanan Penjualan | Stok barang jadi berkurang |
| 6 | **Invoice Penjualan** | Surat Jalan | Pelanggan tercatat berutang |
| 7 | **Pembayaran** | Invoice Penjualan | Utang pelanggan berkurang atau lunas |

> **Tips.** Kalau stok barang jadi sudah cukup, langkah 3 dan 4 dilewati.

### Langkah 1. Pelanggan pesan: Pesanan Penjualan

1. Buka **Pesanan Penjualan (SO)**, klik **Tambah**.
2. Pilih **Pelanggan**, isi **Tanggal pengiriman** kalau ada.
3. Pilih barang, isi **Qty**. Harga terisi sendiri. Isi **Nomor PO** kalau ada. Untuk Seal Cap nomornya
   diusulkan sendiri (yang pertama 001): cocokkan dengan kertas PO, ubah kalau beda.
4. **Simpan**, tambah foto PO, lalu **Konfirmasi**.

![Pesanan yang sudah diisi, belum disimpan.](ringkas/so-isi.jpg)

> **Penting.** Untuk Seal Cap, kolom **Mesin** di baris barang wajib diisi. Harganya mengikuti mesin.

### Langkah 2. Cek stok dan beli bahan: Siap Order

1. Buka **Siap Order**, cari barangnya. Merah berarti kosong atau kurang.
2. Bahan kurang: buat **Pesanan Pembelian (PO)**. Isi pemasok, barang, dan jumlah. Nomor PO, tanggal, dan harga terisi sendiri; cek harganya. **Simpan**, tambah foto, **Konfirmasi**.
3. Barang datang: buka pesanan itu, klik **Buat**, pilih **Penerimaan Barang**. Isi jumlah yang benar-benar datang, **Simpan**, foto surat jalan pemasok, **Konfirmasi**.

![Siap Order: stok, pesanan yang belum dikirim, dan kekurangannya.](ringkas/siap-order.jpg)

### Langkah 3. Suruh pabrik membuat: Perintah Produksi

1. Di pesanan yang sudah dikonfirmasi, klik **Buat**, pilih **Perintah Produksi**, centang barangnya.
2. Buka perintah yang baru, periksa **Mesin**.
3. **Simpan**, lalu **Konfirmasi**.

![Perintah Produksi yang siap dikonfirmasi.](ringkas/wo-isi.jpg)

> **Penting.** Kalau **Mesin** kosong atau belum dikonfirmasi, perintahnya tidak muncul di Input Harian.

### Langkah 4. Hasil tiap shift: Input Harian

Diisi akun **Produksi**. Admin hanya melihat.

1. Cari kotak perintahnya. Satu baris berarti satu tanggal.
2. Ketik jumlah barang bagus di **Shift 1** atau **Shift 2**, tekan Enter. Tersimpan sendiri.
3. Shift 2 dicatat di tanggal malam itu dimulai.

![Input Harian.](ringkas/input-harian.jpg)

### Langkah 5. Barang dikirim: Surat Jalan

1. Di Pesanan Penjualan, klik **Buat**, pilih **Surat Jalan**.
2. Periksa **Gudang Asal** (Gudang Barang Jadi atau Gudang Pluit) dan jumlah yang benar-benar dikirim.
3. **Simpan**, **Konfirmasi**, cetak lewat ikon printer. Baru truk berangkat.
4. Sesudah ditandatangani pelanggan, tambah fotonya.

![Surat Jalan, isinya terbawa dari pesanan.](ringkas/dn-isi.jpg)

> **Tips.** Boleh kirim sebagian. Sisanya dibuatkan Surat Jalan lagi dari pesanan yang sama.

### Langkah 6. Tagih pelanggan: Invoice Penjualan

1. Di Surat Jalan yang sudah dikonfirmasi, klik **Buat**, pilih **Invoice Penjualan**.
2. Periksa jumlah dan harga, lalu **Simpan** dan **Konfirmasi**. Nomornya mengikuti nomor Surat Jalan.

![Invoice yang dibuat dari Surat Jalan.](ringkas/si-isi.jpg)

### Langkah 7. Uang masuk: Pembayaran

1. Di Invoice Penjualan, klik **Buat**, pilih **Pembayaran**.
2. Isi tanggal, **Jumlah Dibayar**, dan **Akun Dibayar Ke** (bank atau kas). Bayar sebagian: isi yang dibayar saja.
3. **Simpan**, tambah foto bukti transfer, lalu **Konfirmasi**.

![Pembayaran, jumlahnya terisi dari sisa tagihan.](ringkas/pe-isi2.jpg)

Siapa yang belum lunas? Buka **Daftar Penjualan**, lihat kolom **Belum dibayar**.

## 4. Kalau salah atau ditolak

| Yang terjadi | Yang dilakukan |
|---|---|
| Salah isi, belum dikonfirmasi | Ubah saja, lalu **Simpan** lagi. |
| Salah isi, sudah dikonfirmasi | **Batalkan**, **Perbaiki**, betulkan, **Simpan**, **Konfirmasi**. |
| Pelanggan mengubah jumlah atau tanggal pesanan | Buka pesanannya, klik **Ubah Barang**. Tidak perlu dibatalkan. |
| Batalkan ditolak | Sudah ada dokumen sesudahnya. Batalkan dari yang paling akhir: Pembayaran, Invoice, Surat Jalan, baru Pesanan. |
| Konfirmasi ditolak karena foto | Tambah foto di **Lampiran**, lalu **Konfirmasi** lagi. |
| Surat Jalan ditolak karena stok | Buka **Saldo Stok**. Hasil produksinya belum diisi, atau **Gudang Asal** salah pilih. |
| Input Harian ditolak karena stok | Bahan, pigmen, atau kemasan di Gudang Bahan Baku kurang. Catat barang masuknya dulu. |
| Harga di pesanan 0 | Klik **Tambah harga jual** di catatan oranye, isi harganya, simpan. |
| Perintah tidak muncul di Input Harian | Perintah Produksi belum dikonfirmasi, atau **Mesin** masih kosong. |
| Mesin tidak bisa dipilih | Barang itu belum tercatat untuk mesin tersebut di **Kapasitas Mesin**. |

> **Peringatan.** Jangan membuat dokumen kedua untuk menutupi yang salah. Stok dan tagihan akan terhitung dua kali.

## 5. Harga dan data

### Harga per Daerah

Untuk daerah atau pelanggan yang harganya beda.

1. Buka **Harga per Daerah**, klik **Daftar harga baru**, beri nama, misalnya Harga Bandung.
2. Isi hanya harga yang berbeda. Tersimpan sendiri. Yang kosong memakai harga normal.
3. Klik **Pilih pelanggan**, pilih yang memakai harga itu.

Pesanan berikutnya terisi sendiri. Dokumen yang sudah ada tidak berubah. Harga normal ada di menu **Harga Barang**.

![Harga per Daerah.](ringkas/region-prices.jpg)

### Impor dari Excel

Untuk memasukkan banyak data sekaligus: pelanggan, pemasok, bahan dan kemasan, harga jual, atau hitungan stok.

1. Pilih jenisnya, klik **Unduh template**, isi di Excel. Judul kolom jangan diubah.
2. Klik **Pilih file**, periksa hasilnya. Baris yang ditolak menyebut alasannya dan tidak ikut disimpan.
3. Klik **Simpan**.

Satu file maksimal 500 baris untuk pelanggan atau pemasok, dan 2.000 baris untuk yang lain.

![Impor dari Excel.](ringkas/import-excel.jpg)

## 6. Stok, biaya, dan lainnya

| Mau apa | Buka menu | Caranya |
|---|---|---|
| Lihat stok sekarang | **Saldo Stok** | Pilih gudang atau barang. Riwayatnya di **Kartu Stok**. |
| Pindah barang ke Pluit | **Mutasi Stok** | Klik **Kirim ke Gudang Pluit**, isi barang dan jumlah, **Simpan**, **Konfirmasi**. |
| Bahan masuk tanpa pesanan | **Mutasi Stok** | Jenis Mutasi **Barang Masuk**, Gudang Tujuan Bawaan **Gudang Bahan Baku**, foto surat jalan. |
| Hitung ulang stok | **Impor dari Excel** | Pilih **Hitungan stok**. Hasilnya draf **Stok Opname**, stok berubah sesudah dikonfirmasi. |
| Catat biaya | **Catatan Biaya** | Isi tanggal, kategori, jumlah, dan **Ulangi** (sekali atau berulang). Totalnya di **Biaya Bulanan**. |
| Jadwal shift Seal Cap | **Kalender Shift** | Klik tanggal untuk mengubah. **Kembali ke default** mengembalikan satu bulan. |
| Status mesin | **Lantai Produksi** | Klik mesinnya, pilih statusnya. |
| Pelanggan baru | **Pelanggan** | Klik **Tambah**. |
| Produk baru | **Barang**, **Harga Barang**, **Kapasitas Mesin** | Isi ketiganya. Di Kapasitas Mesin, sesudah **Simpan** klik **Buat Resep Produk**. |
| Karyawan baru pakai aplikasi | **Pengguna** | Isi email, nama, Profil Peran, dan password awal. |

### Kebiasaan yang disarankan

| Kapan | Yang dicek |
|---|---|
| Setiap pagi | Beranda: pesanan yang belum dikirim, Siap Order, dan apakah Input Harian kemarin sudah lengkap |
| Setiap sore | Semua Surat Jalan hari itu sudah dikonfirmasi, invoice sudah dibuat |
| Setiap minggu | **Dokumen Tanpa Lampiran** dan **Daftar Penjualan** yang belum lunas |
| Setiap bulan | **Catatan Biaya** lengkap, lalu lihat **Biaya Bulanan**. Hitung stok kalau diperlukan |

> **Belum ada di aplikasi.** Retur barang dari pelanggan dan tagihan dari pemasok. Catat seperti biasa dulu.
