---
judul: Manual Admin
aplikasi: ERP Internal PT Delta Anugrah
peran: Admin
versi: v0.0.7
edisi: Edisi 3, Desember 2026
tinggi_gambar: 70mm
bab_menyambung: ya
---

# Manual Admin

| | |
|---|---|
| Untuk | Admin pabrik, termasuk yang baru pertama kali memakai aplikasi |
| Isi | Semua halaman dan tombol yang dipakai Admin |

> **Cara memakai buku ini.** Baca Bab 1 sampai 5 sekali di awal. Bab 6 sampai 9 dipakai waktu mengisi data awal.
> Bab 10 sampai 14 adalah pekerjaan sehari-hari. Kalau ada masalah, buka Bab 20.

---

## Daftar isi

1. [Mengenal aplikasi](#1-mengenal-aplikasi)
2. [Masuk, bahasa, dan password](#2-masuk-bahasa-dan-password)
3. [Beranda, menu, dan asisten](#3-beranda-menu-dan-asisten)
4. [Daftar dan isian](#4-daftar-dan-isian)
5. [Dokumen, foto, cetak, dan Excel](#5-dokumen-foto-cetak-dan-excel)
6. [Data barang](#6-data-barang)
7. [Harga](#7-harga)
8. [Mesin, kapasitas, dan resep](#8-mesin-kapasitas-dan-resep)
9. [Stok dan gudang](#9-stok-dan-gudang)
10. [Pembelian](#10-pembelian)
11. [Penjualan](#11-penjualan)
12. [Produksi](#12-produksi)
13. [Biaya](#13-biaya)
14. [Siap Order dan perkiraan](#14-siap-order-dan-perkiraan)
15. [Impor dari Excel](#15-impor-dari-excel)
16. [Pengguna](#16-pengguna)
17. [Mengubah dan membatalkan dokumen](#17-mengubah-dan-membatalkan-dokumen)
18. [Memeriksa data yang kurang](#18-memeriksa-data-yang-kurang)
19. [Jadwal kerja Admin](#19-jadwal-kerja-admin)
20. [Tanya jawab](#20-tanya-jawab)
21. [Yang belum ada dan yang tidak dipakai](#21-yang-belum-ada-dan-yang-tidak-dipakai)
22. [Daftar istilah](#22-daftar-istilah)
23. [Siapa yang dihubungi](#23-siapa-yang-dihubungi)

---

## 1. Mengenal aplikasi

Aplikasi ini mencatat kegiatan pabrik di satu tempat: pesanan, pembelian, stok, produksi, pengiriman, tagihan, dan
biaya.

### 1.1 Satu pesanan dari awal sampai lunas

| Urutan | Di pabrik | Di aplikasi | Bab |
|---|---|---|---|
| 1 | Pelanggan memesan | **Pesanan Penjualan (SO)** | 11.2 |
| 2 | Bahan dipesan ke pemasok | **Pesanan Pembelian (PO)** | 10.2 |
| 3 | Bahan datang | **Penerimaan Barang** | 10.4 |
| 4 | Mesin disuruh jalan | **Perintah Produksi (WO)** | 12.1 |
| 5 | Mesin menghasilkan barang | **Input Harian** (diisi Produksi) | 12.5 |
| 6 | Barang dikirim | **Surat Jalan (DO)** | 11.5 |
| 7 | Pelanggan ditagih | **Invoice Penjualan** | 11.7 |
| 8 | Pelanggan membayar | **Pembayaran** | 11.8 |

Kalau bahan masih cukup, langkah 2 dan 3 dilewati. Kalau barang jadi masih ada di gudang, langsung ke langkah 6.

### 1.2 Dua peran

| Peran | Untuk siapa | Yang bisa dilakukan |
|---|---|---|
| **Produksi** | Petugas pabrik | Mencatat hasil produksi dan mengganti status mesin |
| **Admin** | Pemilik, kepala, dan staf kantor | Semua yang ada di buku ini |

Admin membuat perintah produksi dan melihat hasilnya. Angka hasil produksi diisi oleh akun Produksi.

### 1.3 Empat aturan yang selalu berlaku

1. **Simpan berarti draf, Konfirmasi berarti resmi.** Stok dan tagihan baru berubah sesudah **Konfirmasi**.
2. **Stok tidak boleh minus.** Catat barang masuk dulu, baru barang itu bisa dipakai atau dikirim.
3. **Dokumen kertas perlu foto.** Beberapa dokumen ditolak kalau fotonya belum dilampirkan (Bab 5.2).
4. **Jangan mengetik ulang.** Buka dokumen sebelumnya, klik **Buat**, lalu pilih dokumen berikutnya. Isinya ikut
   terbawa.

### 1.4 Mulai dari kosong

Kalau aplikasi belum punya data, isi dengan urutan ini. Data yang sudah ada tidak perlu diisi lagi.

| Urutan | Yang diisi | Bab |
|---|---|---|
| 1 | Bahan baku, kemasan, dan pigmen | 6 |
| 2 | Produk beserta variannya | 6 |
| 3 | Stok awal | 9.2 |
| 4 | Tabel **Kemasan** di setiap produk | 6.5 |
| 5 | Harga jual dan harga beli | 7 |
| 6 | **Kapasitas Mesin**, lalu **Buat Resep Produk** | 8 |
| 7 | **Lama Produksi Barang** | 14.2 |
| 8 | Pemasok dan pelanggan | 10.1, 11.1 |
| 9 | Biaya **Gaji Operator** | 13.2 |
| 10 | Akun pengguna | 16.1 |

Sesudah itu, buka **Data Belum Lengkap** untuk melihat apa yang masih kurang (Bab 18.1).

> **Tips.** Data yang banyak lebih cepat dimasukkan lewat **Impor dari Excel** (Bab 15).

---

## 2. Masuk, bahasa, dan password

### 2.1 Masuk

1. Buka alamat aplikasi di browser, misalnya Chrome. Halamannya berjudul **Masuk**.
2. Isi **Email** dan **Password**.
3. Klik **Lanjutkan**. Kalau layarnya berbahasa Inggris, tulisannya **Continue**.

![Halaman masuk, dengan nomor versi di bawah kotaknya](gambar/adm-01-login.png)

Tulisan kecil di bawah kotak, misalnya `v0.0.7`, adalah versi aplikasi. Sebutkan versi ini waktu melaporkan masalah.

Lupa password? Minta Admin lain menggantinya (Bab 16.2).

### 2.2 Mengganti bahasa

1. Klik **Delta Anugrah** di pojok kiri atas menu.
2. Klik **Bahasa Indonesia** atau **English**. Yang tampil hanya bahasa yang sedang tidak dipakai. Halaman dimuat ulang.

Pilihan yang sama ada di tombol nama Anda di Beranda. Buku ini memakai tulisan dari tampilan Bahasa Indonesia.

### 2.3 Tombol nama Anda

Di Beranda, klik tombol dengan nama depan Anda di bagian atas. Isinya pilihan bahasa, **Pengaturan**, **Muat ulang**,
dan **Keluar**.

### 2.4 Mengganti password sendiri

1. Klik tombol nama Anda, pilih **Pengaturan**.
2. Di bagian **Profil**, klik **Ganti Password**.
3. Ketik password baru di **Isi Password Baru**. Password yang mudah ditebak ditolak.
4. Biarkan centang **Keluar dari semua perangkat setelah mengubah password**, lalu klik **Ganti Password**.

Nama dan foto profil juga diganti di bagian **Profil**.

---

## 3. Beranda, menu, dan asisten

### 3.1 Beranda

**Beranda** adalah halaman pertama sesudah masuk. Dari halaman lain, klik **Beranda** di menu kiri untuk kembali.

Pilih susunannya di **Tampilan**. Pilihan terakhir diingat untuk akun Anda.

- **Alur Kerja**: menu disusun menurut urutan kerja, dari **Terima Pesanan**, **Cek dan Beli Bahan**, **Produksi**,
  **Kirim**, sampai **Tagih**. Tombol biru adalah yang paling sering dipakai. Cocok untuk yang baru belajar.
- **Kelompok**: menu disusun menurut bagian, sama seperti menu kiri.

![Beranda dengan tampilan Alur Kerja](gambar/adm-91-beranda-alur.png)

**Dua lini.** Waktu pertama kali masuk, Beranda menampilkan dua kartu: **EPP** dan **Pola Plastik**. Klik lini yang mau dikerjakan.
Sesudah itu daftar, pilihan barang dan pelanggan, angka, dan laporan hanya menampilkan lini itu dan yang dipakai bersama.

- Ganti lini: klik nama lini di sebelah logo, atau tanda nama lini di samping judul daftar.
- **Tampilkan semua** menggabungkan keduanya.
- Satu Pesanan Penjualan, Surat Jalan, atau Invoice Penjualan hanya untuk satu lini.
- Lini barang, pelanggan, dan pemasok diatur di kolom **Lini** di formnya. Kosong berarti tampil di kedua lini.
- Barang jadi, bahan baku, dan pelanggan baru otomatis masuk lini yang sedang dibuka (kalau **Tampilkan semua**: Pola Plastik). Pemasok, pigmen, dan kemasan baru tampil di kedua lini. Salah lini? Ganti di kolom **Lini**.
- Data tidak ketemu? Cek dulu lini yang sedang dibuka.

### 3.2 Arti angka di Beranda

| Di kartu | Yang dihitung |
|---|---|
| **Pesanan Penjualan (SO)** | Pesanan resmi yang belum terkirim semua |
| **Pesanan Pembelian (PO)** | Pesanan ke pemasok yang belum diterima semua |
| **Surat Jalan (DO)**, **Penerimaan Barang** | Dokumen yang masih draf |
| **Invoice Penjualan** | Invoice yang belum lunas |
| **Perintah Produksi (WO)** | Perintah yang sedang jalan |
| **Lantai Produksi** | Mesin yang sedang jalan |
| **Input Harian** | Shift kemarin yang belum diisi |
| **Siap Order** | Barang yang aman dan yang masih perlu ditindaklanjuti |
| **Pelanggan**, **Pemasok**, **Barang** | Jumlah yang aktif di daftar |

### 3.3 Mencari menu

Ketik nama halaman di kotak **Cari menu**, misalnya `harga`. Klik hasilnya, atau tekan **Enter** untuk membuka hasil
pertama. Tekan **Esc** untuk mengosongkan.

### 3.4 Menu kiri

Klik nama kelompok untuk membuka isinya.

| Kelompok | Isinya |
|---|---|
| **Setiap Hari** | Lantai Produksi, Input Harian, Siap Order |
| **Penjualan** | Pesanan Penjualan (SO), Surat Jalan (DO), Invoice Penjualan, Pembayaran, Laporan per PO, Daftar Penjualan, Pelanggan |
| **Pembelian** | Pesanan Pembelian (PO), Penerimaan Barang, Pemasok |
| **Produksi** | Perintah Produksi (WO), Rencana vs Aktual, Kalender Shift (tidak ada di lini Pola Plastik) |
| **Stok** | Barang, Buku Stok, Saldo Stok, Kartu Stok, Mutasi Stok |
| **Biaya** | Catatan Biaya, Biaya Bulanan |
| **Data & Pengaturan** | Lihat Bab 3.5 |

### 3.5 Data & Pengaturan

Isinya halaman yang jarang diubah. Di Beranda, kelompok ini punya halaman sendiri.

| Bagian | Halaman |
|---|---|
| **Barang dan Mesin** | Harga Barang, Harga per Daerah (tidak ada di lini EPP), Resep Produk (BOM), Kapasitas Mesin, Mesin |
| **Stok dan Rencana** | Stok Opname, Impor dari Excel, Perkiraan Penjualan, Lama Produksi Barang |
| **Pengecekan dan Akun** | Data Belum Lengkap, Dokumen Tanpa Lampiran, Pengguna |

![Halaman Data & Pengaturan](gambar/adm-94-data-pengaturan.png)

Tiga halaman yang sangat jarang dibuka tidak ada di menu. Bukanya dengan mengetik alamat ini di belakang alamat
aplikasi:

| Halaman | Alamat | Bab |
|---|---|---|
| **Merek** | `/desk/brand` | 6.7 |
| **Alasan Reject** | `/desk/reject-reason` | 8.6 |
| **Riwayat Penjualan** | `/desk/sales-history` | 14.4 |

### 3.6 Asisten

Tombol tanya biru di kanan bawah (**Tanya asisten**) membuka **Asisten**. Tulis pertanyaan dengan kalimat biasa, lalu tekan **Enter**.

| Yang ditanyakan | Contoh |
|---|---|
| Cara memakai aplikasi | "Cara membuat harga khusus per daerah?" |
| Pesanan | "Pesanan mana yang belum dikirim?" |
| Stok | "Berapa stok barang jadi sekarang?" |
| Tagihan | "Pelanggan mana yang belum bayar?" |
| Produksi | "Berapa hasil Mesin 04 minggu ini?" |
| Biaya | "Berapa total biaya bulan lalu?" |

Kalau jawabannya berupa laporan, di bawahnya ada tombol **Unduh Excel** dan **Unduh PDF**. Tombolnya berlaku satu jam.
Sesudah itu, tanyakan lagi.

![Jawaban berupa laporan dengan tombol unduh](gambar/adm-115-asisten-laporan.png)

- Asisten hanya **membaca** data. Ia tidak bisa membuat, mengubah, atau menghapus apa pun.
- Yang dijawab hanya data yang memang boleh dilihat akun Anda.
- Jumlah dan total dihitung dari dokumen yang sudah dikonfirmasi, kecuali Anda minta yang lain.
- Satu orang bisa bertanya paling banyak 30 kali dalam satu jam.
- Sebutkan nama barang, pelanggan, dan tanggalnya dengan jelas supaya jawabannya tepat.
- Klik **Obrolan baru** untuk menghapus obrolan dan mulai dari awal. Tekan **Esc** untuk menutup.

> **Penting.** Di bawah kotaknya tertulis "Dijawab oleh AI.", jadi jawabannya bisa salah. Untuk angka yang penting, misalnya tagihan, cocokkan dengan laporannya.
> File yang diunduh bisa berisi harga dan nama pelanggan. Jangan diteruskan ke luar perusahaan.

Kalau tombolnya tidak ada, berarti tim IT belum menyalakannya. Fitur lain tetap jalan seperti biasa.

---

## 4. Daftar dan isian

Hampir semua halaman punya dua bentuk: **daftar** (banyak baris) dan **isian** (satu dokumen). Cara memakainya sama di
mana-mana.

### 4.1 Menyaring dan mengurutkan daftar

- **Cari cepat:** isi kotak di atas daftar, misalnya nama pelanggan.
- **Filter:** klik **Filter**, pilih kolom, pilih syaratnya, lalu isi nilainya. Daftarnya langsung tersaring. Untuk melihat
  semua lagi, klik **×** di samping tombol **Filter**, atau buka **Filter** dan klik **Hapus semua**.
- **Urutkan:** klik judul kolomnya. Klik lagi untuk membalik urutan. Kolom lain bisa dipilih di kanan atas, misalnya
  **Tanggal Dibuat**.
- **Baris berikutnya:** pilih 20, 100, 500, atau 2500 baris di bawah daftar, atau klik **Muat lebih banyak**.

![Daftar dengan filter terbuka](gambar/adm-96-daftar-filter.png)

| Syarat filter | Artinya |
|---|---|
| **Sama dengan** | Persis sama |
| **Mengandung** | Ada kata itu di dalamnya |
| **Salah Satu Dari** | Salah satu dari beberapa nilai |
| **Antara** | Di antara dua tanggal |
| **Status Isian** | Pilih **Sudah Diisi** atau **Belum Diisi**: kolomnya terisi atau kosong |

> **Tips.** Daftar terlihat kosong padahal datanya ada? Biasanya masih ada filter. Klik **×** di samping tombol **Filter**.

### 4.2 Menambah data

1. Buka daftarnya, klik tombol **Tambah** di kanan atas, misalnya **Tambah Pelanggan**.
2. Untuk sebagian data, muncul jendela kecil berisi kolom yang penting saja. Isi, lalu klik **Simpan**.
3. Perlu mengisi kolom lain? Klik **Buka Isian Lengkap** di jendela kecil itu.

Kolom bertanda bintang merah wajib diisi.

### 4.3 Kolom pilihan

Kolom dengan panah di kanan adalah kolom pilihan. Tulisan samarnya **Pilih ...**.

1. Klik kolomnya. Daftar pilihan terbuka.
2. Ketik beberapa huruf untuk mencari.
3. Klik pilihannya.

Kalau datanya belum ada, klik **Buat ... baru** di bawah daftar, misalnya **Buat Pelanggan baru**. Sesudah disimpan,
data itu langsung terpilih. **Grup Barang** dan **Satuan** tidak punya tombol ini, karena isinya sudah ditetapkan.

![Kolom pilihan dengan kotak cari dan tombol Buat baru](gambar/adm-95-dropdown-cari.png)

### 4.4 Tabel di dalam isian

Pesanan, surat jalan, dan dokumen lain punya tabel **Barang**.

- Klik **Tambah Baris** untuk baris baru. Tombol ini mati selama masih ada baris kosong: isi dulu barangnya.
- Klik **Ubah** di ujung kanan baris untuk melihat semua kolomnya.
- Untuk menghapus, centang barisnya, lalu klik **Hapus**.

---

## 5. Dokumen, foto, cetak, dan Excel

### 5.1 Simpan lalu Konfirmasi

| Keadaan | Artinya | Boleh diubah? |
|---|---|---|
| **Draf** | Baru disimpan. Stok dan tagihan belum berubah | Boleh |
| **Sudah Dikonfirmasi** | Resmi. Stok dan tagihan sudah berubah | Hanya sebagian (Bab 17) |
| **Dibatalkan** | Tidak dihitung lagi | Tidak |

Langkahnya selalu sama:

1. Isi dokumennya, klik **Simpan**.
2. Periksa lagi. Lampirkan foto kalau diminta.
3. Klik **Konfirmasi**, lalu **Ya**.

Data seperti Barang, Pelanggan, dan Mesin cukup **Simpan**, tidak perlu Konfirmasi.

### 5.2 Dokumen yang perlu foto

| Dokumen | Foto yang dilampirkan | Kapan |
|---|---|---|
| Pesanan Penjualan | PO dari pelanggan | Sebelum Konfirmasi |
| Pesanan Pembelian | PO ke pemasok | Sebelum Konfirmasi |
| Penerimaan Barang | Surat jalan pemasok | Sebelum Konfirmasi |
| Pembayaran | Bukti transfer atau kuitansi | Sebelum Konfirmasi |
| Mutasi Stok jenis Barang Masuk | Surat jalan pemasok | Sebelum Konfirmasi |
| Catatan Biaya yang **Sekali** | Nota atau kuitansi | Sebelum Konfirmasi |
| Surat Jalan | Surat jalan yang ditandatangani pelanggan | **Sesudah** Konfirmasi |

Tidak perlu foto: Invoice Penjualan, Perintah Produksi, Resep Produk, Hasil Produksi, Pindah Barang, dan Stok Opname.

### 5.3 Melampirkan foto

1. Klik **Simpan** dulu.
2. Klik **+** di samping **Lampiran**.
3. Pilih **Perangkat Saya**, pilih fotonya, lalu klik **Unggah**.

![Tanda + di samping Lampiran dan jendela unggah](gambar/adm-42-lampirkan.png)

Tanpa foto, Konfirmasi ditolak dengan tulisan "Lampirkan foto atau hasil scan dokumen aslinya sebelum dikonfirmasi."

> **Catatan.** Foto tidak ikut ke dokumen berikutnya. Penerimaan Barang yang dibuat dari Pesanan Pembelian, misalnya,
> perlu fotonya sendiri.

### 5.4 Mencetak

Surat Jalan dan Invoice Penjualan tercetak untuk **kertas pabrik yang sudah ada kop dan garisnya**: yang keluar hanya isinya, di posisi
yang sama seperti di Excel. Di Surat Jalan Pola Plastik, isi per ball atau dus dan totalnya dihitung sendiri; di invoice ada terbilang. Barang yang tidak muat lanjut ke
halaman berikutnya.

Untuk kertas kosong atau PDF yang dikirim lewat WA, pilih format **Surat Jalan Kertas Polos** atau **Faktur Kertas Polos** di halaman
cetak. Format ini lengkap dengan logo, judul, dan garis.

> **Penting.** Di jendela cetak browser, pilih ukuran kertas yang benar dan skala **100%**. Kalau tidak, posisinya bergeser.

**Tanda Terima** untuk beberapa invoice: di daftar Invoice Penjualan, centang invoice dari satu pelanggan yang sudah dikonfirmasi,
klik **Tindakan**, lalu **Cetak Tanda Terima**. Satu halaman berisi dua salinan, seukuran lembar Excel-nya.

1. Buka dokumennya, klik **ikon printer**.
2. Periksa tampilannya, lalu klik **Cetak**.

Pesanan Penjualan dan Pesanan Pembelian langsung memakai format PO pabrik: tabel NO., ORDER, QTY, SATUAN, TGL KIRIM,
HARGA, dan kotak TOTAL merah.

![Hasil cetak Pesanan Pembelian](gambar/adm-43-cetak-po-beli.png)

### 5.5 Dokumen yang saling berhubungan

Bagian **Dokumen Terkait** di isian menunjukkan dokumen lain yang berhubungan. Misalnya, dari satu pesanan terlihat
surat jalan dan invoice yang sudah dibuat. Klik namanya untuk membuka.

### 5.6 Mengunduh Excel dan PDF

- **Excel dari daftar** (Pesanan Penjualan, Pesanan Pembelian, Invoice Penjualan, Surat Jalan): centang barisnya, klik
  **Tindakan > Ekspor**, pilih Excel.
- **Excel dengan bentuk lembar pabrik** (Laporan per PO, Buku Stok, Daftar Penjualan): buka laporannya, klik **Unduh Excel**. Kolom,
  ukuran, dan warnanya sama seperti file Excel yang biasa dipakai. Di Daftar Penjualan, satu pembayaran untuk beberapa invoice
  menjadi satu kotak di samping invoice-invoice itu.
- **Excel dari laporan lain**: klik **⋯** di kanan atas, lalu **Ekspor**.
- **PDF**: buka dokumennya, klik **ikon printer**, cetak, lalu pilih **Simpan sebagai PDF** di jendela cetak browser.

![Ekspor dari daftar lewat tombol Tindakan](gambar/adm-97-ekspor-daftar.png)

> **Penting.** File Excel berisi harga dan nama pelanggan. Jangan diteruskan ke luar perusahaan.

---

## 6. Data barang

Produk, bahan, kemasan, dan pigmen dicatat di **Stok > Barang**.

![Daftar barang dengan kolom Grup Barang](gambar/adm-12-daftar-barang.png)

### 6.1 Grup dan satuan

| Grup Barang | Isinya | Satuan Utama | Gudang bawaan |
|---|---|---|---|
| **Barang Jadi** | Produk yang dibuat dan dijual | Biasanya Pcs | Gudang Barang Jadi |
| **Bahan Baku** | Biji plastik | Kg | Gudang Bahan Baku |
| **Bahan Penolong** | Bahan tambahan | Sesuai barang | Gudang Bahan Baku |
| **Kemasan** | Plastik, karung, dus | Buah | Gudang Bahan Baku |
| **Pigmen** | Pewarna | Gram (dibeli per Kg) | Gudang Bahan Baku |
| **Sparepart** | Suku cadang | Sesuai barang | Pilih sendiri |

Pilihan **Satuan** hanya berisi satuan yang dipakai pabrik. Angka pecahan, misalnya 0,5, hanya bisa untuk **Kg**,
**Gram**, dan **Buah**.

### 6.2 Menambah barang

1. **Stok > Barang**, klik **Tambah Barang**.
2. Isi **Kode Barang** dan **Nama Barang**.
3. Pilih **Grup Barang** dan **Satuan Utama**.
4. Klik **Simpan**.

> **Peringatan.** Pilih **Satuan Utama** dengan teliti. Satuan ini sulit diganti sesudah barangnya punya stok.

Barang yang tidak dipakai lagi cukup dicentang **Nonaktif**. Jangan dihapus.

### 6.3 Barang induk dan varian

Satu produk dengan banyak warna atau jenis dibuat sebagai satu barang induk dengan banyak **varian**. Barang induk
bertanda **Punya Varian**, misalnya `GAYUNG-LUMBA`. Variannya misalnya `GAYUNG-LUMBA-SPR-CMP`.

Yang dijual, dibuat, dan disimpan selalu variannya, bukan barang induknya.

Untuk Pola Plastik, warna biasa (merah, biru, hijau, dan seterusnya) jadi satu barang, misalnya **Gayung Lumba-Lumba Super**.
Hitam, coklat, gold, dan bening punya barang sendiri.

![Daftar varian dari satu barang induk](gambar/adm-14-varian.png)

### 6.4 Menambah varian

Contoh: Seal Cap dengan merek atau warna baru.

1. Buka barang induknya, `SEAL-CAP`.
2. Klik **Buat**, lalu **Satu Varian**.
3. Pilih **Merk** dan **Warna**, lalu klik **Buat**.
4. Di varian baru, isi tabel **Kemasan** (Bab 6.5). Klik **Simpan**.

![Jendela Satu Varian untuk Seal Cap](gambar/adm-15-varian-seal-cap.png)

Merek atau warna yang belum ada di pilihan harus ditambahkan dulu di **Atribut Barang**: buka `SEAL-CAP`, klik nama
atributnya di tab **Varian**, tabel **Atribut**, lalu tambah satu baris nilai dan singkatannya.

Resep varian Seal Cap dibuat sendiri oleh aplikasi untuk Mesin 04 dan Mesin 14.

### 6.5 Tabel Kemasan

Tabel **Kemasan** di isian produk memberi tahu aplikasi kemasan apa yang terpakai.

- **Barang Kemasan**: barang dari grup Kemasan, misalnya `Plastik 35x50`.
- **Isi per Kemasan (pcs)**: berapa buah produk di dalam satu kemasan.

![Tabel Kemasan di varian Seal Cap](gambar/adm-16-tabel-packing.png)

Isian di barang induk berlaku untuk semua variannya. Kalau varian punya isian sendiri, isian varian yang dipakai.
Sesudah disimpan, resep yang dibuat dari Kapasitas Mesin diperbarui sendiri.

Barang kemasan harus memakai satuan **Buah**. Satuan Pcs ditolak, karena satu produk memakai sebagian kecil kemasan.

> **Penting.** Catat dulu stok kemasannya di Gudang Bahan Baku sebelum mengisi tabel ini. Tanpa stok, hasil produksi
> barang itu tidak bisa dicatat.

### 6.6 Pigmen

Semua pigmen adalah varian dari barang `PIGMEN`. Stoknya dalam **Gram**, belinya per **Kg**.

Menambah pigmen warna baru:

1. Buka barang `PIGMEN`, klik **Buat**, lalu **Satu Varian**.
2. Pilih **Warna**, lalu klik **Buat**.
3. Isi **Rasio Pigmen (g per kg)**: berapa gram pigmen untuk satu kilogram bahan. Harus lebih dari 0.
4. Klik **Simpan**.

![Membuat pigmen untuk warna baru](gambar/adm-19-pigmen-baru.png)

Resep produk dengan warna itu langsung memakai pigmen ini. Karena itu, catat stoknya di Gudang Bahan Baku sebelum
produksi berjalan. Catatan oranye muncul selama stoknya belum ada.

Warna Bening, Bening Transparan, Campur, dan Neutral tidak memakai pigmen.

### 6.7 Merek

**Merek** berisi kode merek Seal Cap. Halamannya tidak ada di menu, bukanya lewat alamat `/desk/brand`. Setiap merek punya
**Insert (pcs)** (jumlah insert di cetakan) dan **Deskripsi**. Ubah jumlahnya kalau cetakan berubah.

### 6.8 Stok Pengaman

**Stok Pengaman** di isian barang, bagian **Stok**, adalah jumlah paling sedikit yang sebaiknya selalu ada. Di laporan
**Siap Order**, stok di bawah angka ini berwarna oranye.

### 6.9 Catatan oranye di isian barang

Catatan oranye berarti ada data yang kurang, misalnya kemasan atau harga jual. Klik tombol di catatan itu untuk
langsung ke tempat mengisinya. Barang tetap bisa disimpan.

![Catatan oranye dengan tautan perbaikan](gambar/adm-23-catatan-barang.png)

---

## 7. Harga

### 7.1 Daftar harga

| Daftar Harga | Dipakai untuk |
|---|---|
| `Harga Pola 2026` | Harga jual normal untuk semua pelanggan |
| `Harga Bahan Baku` | Harga beli bahan, pigmen, dan kemasan |
| Daftar buatan sendiri, misalnya `Harga Bandung` | Harga jual khusus daerah atau pelanggan |

Mengubah harga hanya berlaku untuk dokumen baru. Pesanan dan invoice yang sudah ada tidak berubah.

### 7.2 Harga Barang

1. **Data & Pengaturan > Harga Barang**, klik **Tambah Harga Barang**.
2. Pilih **Kode Barang**. **Satuan** terisi sendiri, periksa apakah sudah benar.
3. Pilih **Daftar Harga**, isi **Harga** untuk satu satuan itu.
4. Klik **Simpan**.

![Jendela Harga Barang Baru](gambar/adm-102-harga-barang-baru.png)

Barang yang dijual per Lusin dan per Karton perlu satu harga untuk masing-masing satuan. Harga pigmen ditulis per Kg.

Untuk mengganti harga, buka barisnya, ubah **Harga**, lalu **Simpan**. Mau mengganti banyak harga sekaligus? Pakai
Impor dari Excel (Bab 15).

### 7.3 Harga per Daerah

Dipakai kalau satu daerah atau pelanggan punya harga sendiri. Cukup isi harga yang **berbeda** dari harga normal.

1. **Data & Pengaturan > Harga per Daerah**.
2. Klik **Daftar harga baru**, beri nama, misalnya `Harga Bandung`. Kalau sudah ada, pilih daftarnya.
3. Cari barangnya, ketik harganya di kolom **Harga di sini**, tekan **Enter**. Harga tersimpan sendiri.
4. Klik **Pilih pelanggan**, centang pelanggan yang memakai harga ini, klik **Selesai**, lalu **Simpan**.

![Harga per Daerah](gambar/adm-103-harga-daerah.png)

- Kotak kosong berarti memakai harga normal. Kosongkan kotaknya untuk kembali ke harga normal.
- Harga harus lebih dari 0. Angka desimal ditulis dengan koma.
- Warna yang harganya sama digabung dalam satu baris.
- Pilihan **Semua**, **Harga khusus**, dan **Harga normal** menyaring daftar barang. Klik judul kolom untuk mengurutkan.
- Satu pelanggan hanya punya satu daftar harga. Dipilih di sini berarti keluar dari daftar lamanya.
- Seal Cap tidak ada di sini, karena harganya ikut mesin.

Daftar harga pelanggan juga bisa dipilih waktu menambah pelanggan, di **Daftar Harga**.

### 7.4 Harga Seal Cap

Harga Seal Cap ditentukan oleh mesin yang membuatnya, bukan oleh daftar harga.

| Mesin | Harga per buah |
|---|---|
| Mesin 04 | Rp24 |
| Mesin 14 | Rp23 |

Harga ini tidak bisa diganti dari layar. Kalau harganya berubah, hubungi tim IT.

---

## 8. Mesin, kapasitas, dan resep

### 8.1 Mesin

Pabrik punya 14 mesin, **Mesin 01** sampai **Mesin 14**. Bukanya dari **Data & Pengaturan > Mesin**. Setiap mesin
mencatat **No. Mesin**, **Merek Mesin**, **Model Mesin**, **Daya Jepit (Ton)**, **Tahun Buat**, dan **Buatan**.

Mesin yang tidak dipakai diberi centang **Nonaktif**. Mesin itu tidak bisa dipilih untuk perintah produksi baru. Untuk
memakainya lagi, hapus centangnya, lalu **Simpan**.

### 8.2 Kapasitas Mesin

**Data & Pengaturan > Kapasitas Mesin** mencatat seberapa cepat satu mesin membuat satu produk, dan bahannya. Satu baris
untuk satu produk di satu mesin. Kalau diisi untuk barang induk, semua variannya ikut.

| Kolom | Isinya |
|---|---|
| **Barang**, **Mesin** | Produk dan mesinnya |
| **Waktu Siklus (detik)** | Lama satu kali cetak |
| **Kavitas** | Jumlah buah dalam satu kali cetak |
| **Berat Produk (g)** | Berat satu buah |
| **Berat Runner (g)** | Berat sisa saluran plastik dalam satu kali cetak |
| **Runner Digiling** | Dicentang kalau sisa itu digiling dan dipakai lagi |
| **Bahan** | Bahan bakunya, harus bersatuan Kg |
| **Masterbatch**, **Masterbatch %** | Campuran warna dan persennya, kalau dipakai |

![Kapasitas Mesin untuk Seal Cap di Mesin 04](gambar/adm-26-kapasitas.png)

Bagian **Hasil hitungan** terisi sendiri: **Pcs per Jam** dan **Bahan per Pcs (g)**. Contoh: 3.600 detik dibagi 14 detik,
dikali 20 kavitas, menjadi sekitar 5.143 buah per jam.

Baris ini dipakai untuk tiga hal: membuat resep, membatasi pilihan mesin di perintah produksi, dan menjadi target di
**Rencana vs Aktual**.

### 8.3 Membuat resep

1. Isi baris Kapasitas Mesin, klik **Simpan**.
2. Klik **Buat Resep Produk** di atas.
3. Tunggu tulisan "Resep dibuat: ..., tetap: ..., dinonaktifkan: ...".

![Tombol Buat Resep Produk dan hasilnya](gambar/adm-28-buat-bom.png)

> **Penting.** Untuk produk baru, langkah 2 jangan terlewat. Tanpa resep, aplikasi tidak tahu bahan apa yang terpakai.

Aplikasi membuat satu resep untuk setiap varian di mesin itu.

### 8.4 Isi resep

Bukanya dari **Data & Pengaturan > Resep Produk (BOM)**.

| Isi | Cara hitung | Satuan |
|---|---|---|
| Bahan baku | Dari berat produk dan runner | Kg |
| Pigmen sesuai warna | Berat bahan dikali rasio pigmen | Gram |
| Kemasan | 1 dibagi isi per kemasan | Buah |

![Isi resep Seal Cap](gambar/adm-29-isi-bom.png)

Kalau pigmen atau tabel Kemasan berubah, resep ini diperbarui sendiri. Perintah produksi yang sedang jalan tetap memakai
resep lamanya.

**Resep yang diketik sendiri** hanya untuk produk tanpa baris Kapasitas Mesin: klik **Tambah**, pilih barangnya, isi
jumlahnya `1`, isi bahan untuk satu buah, **Simpan**, **Konfirmasi**, **Ya**. Resep ini tidak pernah diubah oleh aplikasi.

### 8.5 Memasukkan banyak kapasitas dari Excel

1. Di daftar **Kapasitas Mesin**, klik **Impor dari Excel**.
2. Pilih file di **File Excel atau CSV**, lalu klik **Pratinjau**. Belum ada yang disimpan.
3. Periksa kolom **Hasil**: **Baru**, **Berubah**, **Tidak berubah**, atau **Ditolak** dengan **Alasan**.
4. Klik **Terapkan**. Data disimpan dan resepnya dibuat.

![Pratinjau Impor Kapasitas Mesin](gambar/adm-30-impor-kapasitas.png)

File paling besar 2 MB dan 2.000 baris. Tulis angka desimal dengan koma, misalnya `0,88`.

### 8.6 Alasan Reject

**Alasan Reject** berisi pilihan alasan barang cacat: Short Shot, Flashing, Belang / Warna, Pecah / Retak, Bubble, Sink
Mark, dan Lainnya. Halamannya tidak ada di menu, bukanya lewat alamat `/desk/reject-reason`. Tambah alasan baru di sana.
Yang tidak dipakai lagi dicentang **Nonaktif**.

---

## 9. Stok dan gudang

### 9.1 Empat gudang

| Gudang | Isinya |
|---|---|
| **Gudang Bahan Baku** | Biji plastik, pigmen, kemasan, bahan penolong |
| **Gudang Barang Jadi** | Produk siap kirim di pabrik |
| **Gudang Pluit** | Produk siap kirim di Pluit |
| **Gudang Reject** | Produk cacat |

Di layar, nama gudang diikuti singkatan perusahaan, misalnya `Gudang Pluit - DA`. Di gambar buku ini singkatannya
`CPL`, karena gambarnya memakai data contoh.

Bahan keluar dari Gudang Bahan Baku waktu hasil produksi dicatat. Tidak perlu dipindah ke gudang lain dulu.

### 9.2 Stok awal

Diisi sekali, waktu aplikasi mulai dipakai.

1. **Data & Pengaturan > Stok Opname**, klik **Tambah**.
2. **Tujuan**: `Stok Awal`.
3. Centang **Ubah Tanggal dan Jam**, lalu isi **Tanggal Catat**: sehari sebelum aplikasi mulai dipakai.
4. Di tabel **Barang**, isi **Kode Barang**, **Gudang**, **Qty**, dan **Nilai per Satuan** (harga modal satu satuan).
5. Klik **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.

![Stok awal: tabel Barang](gambar/adm-34-stok-awal-item.png)

> **Penting.** Isi Qty dalam Satuan Utama barangnya: biji plastik dalam Kg, pigmen dalam **Gram**, kemasan dalam Buah.

Satu dokumen boleh berisi banyak barang dan gudang.

### 9.3 Melihat stok

- **Stok > Saldo Stok**: sisa barang sekarang. Saring menurut barang atau gudang.
- **Stok > Buku Stok**: seperti tabel stok di Excel. Satu gudang, satu baris untuk setiap dokumen, dan setiap barang punya
  kolom **Masuk**, **Keluar**, dan **Sisa**. Barang jadi dihitung per ball atau dus. Baris pertama stok awal, baris terakhir
  jumlahnya. Pilih **Grup Barang** untuk pindah dari barang jadi ke bahan baku. Kotak **Gudang** yang kosong berarti Gudang
  Pluit untuk barang jadi dan Gudang Bahan Baku untuk yang lain; untuk stok Dadap pilih Gudang Barang Jadi.
- **Stok > Kartu Stok**: riwayat keluar masuk satu barang, dengan **Qty Masuk**, **Qty Keluar**, dan saldonya.

![Buku Stok: masuk, keluar, dan sisa satu barang](gambar/adm-117-buku-stok.png)

![Saldo Stok untuk satu gudang](gambar/adm-35-saldo-stok.png)

> **Tips.** Dari dokumen yang sudah dikonfirmasi, klik **Tampilan**, lalu **Kartu Stok** untuk melihat stok yang berubah
> karena dokumen itu.

### 9.4 Barang masuk tanpa pesanan

Pakai cara ini kalau bahan datang tanpa Pesanan Pembelian. Kalau ada pesanannya, pakai Penerimaan Barang (Bab 10.4).

1. **Stok > Mutasi Stok**, klik **Tambah**.
2. **Jenis Mutasi**: `Barang Masuk`.
3. **Gudang Tujuan Bawaan**: Gudang Bahan Baku.
4. Isi barang dan **Qty**.
5. Klik **Simpan**, lampirkan foto surat jalan pemasok, **Konfirmasi**, **Ya**.

![Mutasi Stok jenis Barang Masuk](gambar/adm-64-nota-penerimaan.png)

### 9.5 Kirim ke Gudang Pluit

1. **Stok > Mutasi Stok**, klik **Kirim ke Gudang Pluit** di atas daftar.
2. Gudang asal dan tujuannya sudah terisi. Isi barang dan **Qty**.
3. Klik **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.

![Mutasi Stok sesudah klik Kirim ke Gudang Pluit](gambar/adm-105-kirim-pluit.png)

### 9.6 Pindah gudang lainnya

Klik **Tambah** di Mutasi Stok, pilih **Jenis Mutasi** `Pindah Barang`, lalu isi **Gudang Asal Bawaan**, **Gudang Tujuan
Bawaan**, barang, dan Qty. Contohnya mengembalikan barang dari Pluit ke pabrik.

### 9.7 Stok opname

Dilakukan setiap bulan, supaya angka di aplikasi sama dengan barang di gudang.

1. Hitung barang di gudang.
2. **Data & Pengaturan > Stok Opname**, klik **Tambah**.
3. **Tujuan**: `Stok Opname`.
4. Isi barang, gudang, dan **Qty** hasil hitungan.
5. Klik **Simpan**. Klik ikon pensil di ujung baris untuk memeriksa **Selisih Qty**.
6. Klik **Konfirmasi**, lalu **Ya**. Stok di aplikasi menjadi sama dengan hitungan.

![Stok Opname](gambar/adm-37-stok-opname.png)

Isi jumlah yang ada sekarang, bukan selisihnya. Untuk barang yang banyak, pakai Impor dari Excel (Bab 15).

> **Peringatan.** Kalau selisihnya besar, laporkan ke atasan **sebelum** Konfirmasi.

---

## 10. Pembelian

Urutannya: **Pesanan Pembelian (PO)**, lalu **Penerimaan Barang**.

### 10.1 Pemasok

**Pembelian > Pemasok**, klik **Tambah Pemasok**, isi **Nama Pemasok**, lalu **Simpan**. Cukup sekali untuk setiap
pemasok.

### 10.2 Pesanan Pembelian

1. **Pembelian > Pesanan Pembelian (PO)**, klik **Tambah**.
2. Pilih **Pemasok**. Kalau alamatnya belum ada, klik **Isi alamat** di catatan oranye, isi, **Simpan**. Cukup sekali
   untuk setiap pemasok.
3. **Nomor PO** dan **Dibutuhkan Tanggal** sudah terisi. Ubah kalau perlu.
4. Di tabel **Barang**, isi barang dan **Qty**. **Harga** terisi sendiri dan boleh diubah.
5. Klik **Simpan**, lampirkan foto PO, **Konfirmasi**, **Ya**.

![Pesanan Pembelian](gambar/adm-40-po-isi.png)

- Pigmen dipesan dalam satuan `Kg`, misalnya 2 Kg.
- **Nomor PO** berikutnya mengikuti bentuk nomor PO terakhir. Kalau yang terakhir Anda tulis `12/BELI/2026`, berikutnya
  `13/BELI/2026`.
- **Harga** diambil dari `Harga Bahan Baku`. Kalau tidak ada di sana, dari pembelian terakhir. Selalu cocokkan dengan harga
  pemasok hari ini.
- **PPN (%)** diisi hanya kalau pemasok memungut PPN, misalnya `11`. Kalau tidak, biarkan kosong.
- Barang jadi tidak muncul di sini, karena dibuat sendiri. Kalau ada yang dibeli, buka barangnya dan centang
  **Boleh Dibeli**.

### 10.3 Mengirim PO ke pemasok

Klik **ikon printer**, cetak, atau simpan sebagai PDF (Bab 5.6). Kirim PDF-nya lewat WA. Aplikasi belum bisa mengirim
email.

### 10.4 Penerimaan Barang

1. Buka Pesanan Pembelian-nya, klik **Buat**, pilih **Penerimaan Barang**.
2. Ubah **Jumlah Diterima** sesuai barang yang benar-benar datang. Barang rusak diisi di **Qty Ditolak**, lalu pilih **Gudang Reject** yang muncul di atas tabel.
3. Klik **Simpan**, lampirkan foto surat jalan pemasok, **Konfirmasi**, **Ya**.

![Penerimaan Barang](gambar/adm-44-penerimaan.png)

Stok langsung bertambah. Pigmen 2 Kg masuk sebagai 2.000 Gram.

### 10.5 Barang datang sebagian

Isi **Jumlah Diterima** dengan yang datang hari ini. Waktu sisanya datang, buka pesanan yang sama dan klik **Buat >
Penerimaan Barang** lagi. Jumlahnya terisi dengan sisanya.

Kalau sisanya tidak akan datang, buka pesanannya, klik **Status**, lalu **Tutup**.

---

## 11. Penjualan

Urutannya: **Pesanan Penjualan (SO)**, **Surat Jalan (DO)**, **Invoice Penjualan**, lalu **Pembayaran**.

### 11.1 Pelanggan

1. **Penjualan > Pelanggan**, klik **Tambah Pelanggan**.
2. Isi **Nama Pelanggan**.
3. Kalau pelanggan punya harga khusus, pilih di **Daftar Harga**. Kosong berarti harga normal.
4. Klik **Simpan**.

Nomor ponsel dan alamat boleh langsung diisi di jendela yang sama. Untuk banyak pelanggan sekaligus, pakai Impor dari
Excel (Bab 15). Di isian lengkap pelanggan, pilihan harganya bernama **Daftar Harga Bawaan**.

### 11.2 Pesanan Penjualan

1. **Penjualan > Pesanan Penjualan (SO)**, klik **Tambah**.
2. Pilih **Pelanggan**. **Tanggal pengiriman** boleh kosong kalau belum ada janji. Kalau alamatnya belum ada, klik
   **Isi alamat** di catatan oranye. Cukup sekali untuk setiap pelanggan.
3. Isi **Nomor PO** kalau pelanggan memberi nomor PO. Nomor ini tercetak di atas dokumen. Untuk Seal Cap, nomor
   berikutnya diusulkan sendiri sesudah barangnya dipilih: cocokkan dengan kertas PO, ubah kalau beda. Yang pertama
   diusulkan 001, ganti dengan nomor yang benar.
4. Di tabel **Barang**, isi barang dan **Qty**. **Harga** terisi sendiri sesuai daftar harga pelanggan.
5. Kalau dipesan per karton atau lusin, ganti **Satuan** di barisnya.
6. Klik **Simpan**, lampirkan foto PO pelanggan, **Konfirmasi**, **Ya**.

![Pesanan Penjualan baru](gambar/adm-48-so-baru.png)

### 11.3 Barang tanpa harga

Harga **0** berarti barang itu belum punya harga jual. Muncul catatan oranye, misalnya "Baris 2: ... belum punya harga
jual."

1. Klik **Tambah harga jual** di catatan itu.
2. Isi harganya di jendela yang muncul, klik **Simpan**. Harga di pesanan langsung ikut terisi.

![Catatan oranye barang tanpa harga](gambar/adm-49-so-harga-nol.png)

### 11.4 Pesanan Seal Cap

1. Pilih varian Seal Cap, isi **Qty**.
2. Isi kolom **Mesin** di baris itu: Mesin 04 atau Mesin 14.
3. Harganya terisi sendiri: Rp24 untuk Mesin 04, Rp23 untuk Mesin 14.

![Baris Seal Cap dengan Mesin dan Harga](gambar/adm-50-so-seal-cap.png)

Tanpa mesin, pesanan ditolak waktu disimpan. Diskon di baris Seal Cap juga dihapus. Kalau perlu potongan, isi di
**Diskon Tambahan** di bawah tabel.

Di hasil cetak, nama mesinnya berwarna merah di belakang nama barang.

### 11.5 Surat Jalan

1. Buka pesanannya, klik **Buat**, pilih **Surat Jalan (DO)**.
2. Periksa **Gudang Asal**: Gudang Barang Jadi atau Gudang Pluit. Semua baris mengikuti gudang ini.
3. Periksa **Qty** yang dikirim hari ini.
4. Klik **Simpan**, **Konfirmasi**, **Ya** sebelum truk berangkat. Stok langsung berkurang.
5. Cetak lewat **ikon printer**.
6. Sesudah pelanggan menandatangani, lampirkan fotonya.

![Surat Jalan](gambar/adm-67-surat-jalan.png)

Surat Jalan juga bisa dibuat tanpa pesanan: **Penjualan > Surat Jalan (DO)**, klik **Tambah**, lalu isi pelanggan, gudang,
dan barangnya. Lebih baik lewat pesanan, supaya sisa kirimannya tercatat.

> **Peringatan.** Kalau stok kurang, Konfirmasi ditolak. Periksa **Saldo Stok** dan **Gudang Asal**-nya.

### 11.6 Kirim sebagian

1. Di Surat Jalan, kecilkan **Qty** menjadi jumlah yang dikirim hari ini. Hapus baris yang belum dikirim.
2. **Simpan**, **Konfirmasi**, **Ya**.
3. Untuk sisanya, buka pesanan yang sama dan klik **Buat > Surat Jalan (DO)** lagi. Jumlahnya terisi dengan sisanya.

![Surat Jalan kedua terisi dengan sisa pesanan](gambar/adm-107-kirim-sebagian.png)

Kalau sisanya batal dikirim, buka pesanannya, klik **Status**, lalu **Tutup**.

### 11.7 Invoice Penjualan

1. Buka Surat Jalan yang sudah dikonfirmasi, klik **Buat**, pilih **Invoice Penjualan**.
2. Periksa barang, **Qty**, **Harga**, dan tanggal jatuh temponya.
3. Klik **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.
4. Cetak lewat **ikon printer**.

![Invoice Penjualan dari Surat Jalan](gambar/adm-53-faktur-jual.png)

- Nomor invoice mengikuti nomor Surat Jalan. `MAT-DN-2026-00012` menjadi `INV-2026-00012`.
- Kolom pajak tidak tampil, kecuali di dokumen yang memang berisi pajak.
- **Invoice Ini Mengubah Stok** jangan dicentang, karena stok sudah berkurang lewat Surat Jalan.

### 11.8 Pembayaran

1. Buka invoice-nya, klik **Buat**, pilih **Pembayaran**. Isinya sudah terisi.
2. Periksa **Jumlah Dibayar** dan **Akun Dibayar Ke** (kas atau bank yang menerima uang).
3. Untuk bank, isi **No. Cek / Referensi Transfer** dan **Tanggal Cek / Referensi**.
4. Klik **Simpan**, lampirkan bukti transfer, **Konfirmasi**, **Ya**.

![Pembayaran dari pelanggan](gambar/adm-108-pembayaran.png)

**Dibayar sebagian:** kecilkan **Jumlah Dibayar**. Sisanya tetap tercatat di **Sisa Belum Dibayar** pada invoice. Waktu
pelanggan membayar lagi, klik **Buat > Pembayaran** lagi dari invoice yang sama.

**Satu transfer untuk beberapa invoice:** buka **Penjualan > Pembayaran**, klik **Tambah**, pilih **Jenis Pembayaran**
`Terima` dan pelanggannya, isi jumlahnya, lalu klik **Ambil Invoice Belum Lunas**. Periksa pembagiannya sebelum disimpan.

### 11.9 Daftar Penjualan

**Penjualan > Daftar Penjualan** menampilkan semua barang yang sudah dibuatkan invoice, satu baris untuk setiap barang.
Bawaannya bulan ini. Dua kotak tanggal di atas menentukan dari dan sampai tanggal berapa. Kotak **Pelanggan** menyaring
satu pelanggan.

Kolom **Belum dibayar** menunjukkan sisa tagihan. Angkanya ditulis di baris pertama setiap invoice saja, supaya totalnya
benar.

![Daftar Penjualan](gambar/adm-109-daftar-penjualan.png)

> **Tips.** Mau menagih? Buka daftar **Invoice Penjualan** dan saring statusnya: **Belum Dibayar**, **Dibayar Sebagian**,
> atau **Lewat Jatuh Tempo**.

### 11.10 Laporan per PO dan satu invoice untuk beberapa surat jalan

**Penjualan > Laporan per PO** menjawab: PO ini dipesan berapa, sudah dikirim berapa, sisanya berapa, dan sudah ditagih
atau belum. Satu baris untuk setiap barang di setiap surat jalan; barang yang belum dikirim tetap tampil. Jumlah **Dipesan** dan **Belum dikirim** ditulis di baris pertama saja, supaya
totalnya benar. Bawaannya pesanan tiga bulan terakhir.

Kotak **Status** di atas menyaring pesanannya:

| Status | Artinya |
| --- | --- |
| **Belum Selesai** | Masih ada barang yang harus dikirim |
| **Selesai** | Semua barang sudah dikirim |
| **Ditutup** | Pesanan ditutup, sisanya tidak dikirim lagi |

![Laporan per PO](gambar/adm-116-laporan-po.png)

Status dihitung sendiri dari surat jalan yang sudah dikonfirmasi. **Ditutup** muncul kalau pesanannya ditutup lewat
**Status > Tutup** (Bab 11.6).

Cara kirim sebagian ada di Bab 11.6.

**Satu invoice untuk beberapa surat jalan:** buka daftar **Surat Jalan**, centang surat jalan dari satu pelanggan, lalu
klik **Tindakan > Satu Invoice untuk Semua**. Periksa isinya, simpan, lalu konfirmasi.

---

## 12. Produksi

### 12.1 Perintah Produksi dari pesanan

1. Buka Pesanan Penjualan yang sudah dikonfirmasi, klik **Buat**, pilih **Perintah Produksi (WO)**.
2. Centang barang yang mau dibuat. Klik ikon pensil di ujung baris untuk memeriksa jumlahnya, lalu klik **Buat**.
3. Klik nomor perintah yang muncul.
4. Isi **Mesin**. Untuk Seal Cap, mesinnya sudah ikut dari pesanan.
5. Klik **Simpan**, **Konfirmasi**, **Ya**.

![Memilih barang yang akan dibuat](gambar/adm-55-wo-dari-so.png)

![Perintah Produksi dengan mesinnya](gambar/adm-56-wo-mesin.png)

> **Penting.** Tanpa **Mesin**, petugas produksi tidak bisa mengisi hasilnya, dan perintahnya tidak tampil di Lantai
> Produksi.

### 12.2 Perintah Produksi tanpa pesanan

Dipakai untuk mengisi stok.

1. **Produksi > Perintah Produksi (WO)**, klik **Tambah**.
2. Pilih **Barang yang Dibuat** dan isi **Jumlah yang Dibuat**.
3. Pilih **Mesin**. Pilihannya hanya mesin yang ada di Kapasitas Mesin untuk barang itu.
4. Klik **Simpan**, **Konfirmasi**, **Ya**. Resep dan gudangnya terisi sendiri.

Kalau barang belum punya baris Kapasitas Mesin, semua mesin boleh dipilih dan ada keterangannya di bawah kolom Mesin.

Catatan oranye berarti kemasan atau pigmennya belum diisi. Perintah tetap bisa jalan, tetapi pemakaiannya tidak dihitung.

### 12.3 Memindah, menghentikan, dan menutup

- **Pindah mesin:** ganti **Mesin**, lalu klik **Perbarui**. Hanya bisa selama statusnya **Belum Mulai** atau **Sedang
  Jalan**.
- **Berhenti sementara:** klik **Status > Hentikan**. Lanjutkan dengan **Status > Buka Lagi**.
- **Tidak dilanjutkan:** klik **Status > Tutup**. Perintah yang ditutup tidak bisa dibuka lagi.

![Menu Status di Perintah Produksi](gambar/adm-62-wo-status.png)

Perintah menjadi **Selesai** sendiri kalau jumlah barang bagus sudah cukup. Barang reject tidak dihitung. Hasil boleh
lebih sampai 10% dari jumlah perintah.

### 12.4 Lantai Produksi

**Lantai Produksi** menampilkan semua mesin dalam gambar 3D.

| Lampu mesin | Artinya |
|---|---|
| Hijau | Sedang produksi |
| Merah berkedip | Ada masalah |
| Biru | Sedang pemeliharaan |
| Mati, gelap | Mesin mati |

- Tarik untuk memutar, gulir untuk memperbesar. Tombol rumah mengembalikan tampilan.
- Bagian **Perlu perhatian** berisi mesin yang sedang tidak produksi. Klik barisnya untuk melihat mesinnya.
- Klik satu mesin untuk melihat perintah produksinya. Enam tombol di panel itu mengganti statusnya: **Produksi**,
  **Persiapan** (sedang disetel), **Menganggur**, **Masalah**, **Pemeliharaan**, dan **Mati**.
- **Buka mesin** membuka data mesinnya.

![Lantai Produksi dengan panel satu mesin](gambar/adm-59-lantai-produksi.png)

Orang dan barang yang bergerak di gambar hanya hiasan. Yang nyata adalah status, perintah, dan angka hasilnya.

### 12.5 Input Harian

**Input Harian** berisi hasil setiap shift, seperti lembar Excel harian. Satu kotak untuk satu Perintah Produksi. Admin
hanya melihat.

- **‹**, **Minggu ini**, dan **›** untuk pindah minggu. Pilihan mesin untuk melihat satu mesin.
- Shift 1 jam 08.00 sampai 20.00, Shift 2 jam 20.00 sampai 08.00.
- **CLOSE/DONE** kuning berarti perintahnya sudah selesai.
- Angka bergaris bawah bisa diklik untuk membuka **Hasil Produksi**, termasuk jumlah reject dan alasannya.
- **Cetak** dan **Excel** mengeluarkan semua mesin untuk minggu yang tampil. Kalau jendela cetak tidak muncul, izinkan
  pop-up di browser. Bentuknya sama seperti lembar "Laporan Hasil Harian", A4 tegak. Di file Excel
  ada juga sisa pesanannya.

![Input Harian dari akun Admin](gambar/adm-60-input-harian-admin.png)

Kalau ada angka yang salah, minta petugas produksi membetulkannya.

> **Penting.** Pencatatan hasil gagal kalau bahan, pigmen, atau kemasan di Gudang Bahan Baku kurang. Yang membereskan
> adalah Admin: catat dulu barang masuknya.

### 12.6 Rencana vs Aktual

**Produksi > Rencana vs Aktual** membandingkan target dengan hasil. Bawaannya tujuh hari sampai kemarin.
Nama kotak saringannya muncul kalau penunjuk mouse diarahkan ke kotaknya.

- **Kelompokkan per** (bawaannya `Mesin + Hari`): mesin, hari, barang, perintah produksi, atau shift.
- **Target dari** `Perintah Produksi (WO)`: jumlah perintah dibagi rata ke hari rencananya.
- **Target dari** `Kapasitas`: Pcs per Jam dikali jam jalan mesin.
- **Tercapai %**: hijau mulai 100%, oranye mulai 85%, merah di bawahnya.
- Setiap alasan reject punya kolom sendiri.

![Rencana vs Aktual](gambar/adm-61-rencana-aktual.png)

Tulisan **Tanpa kapasitas** berarti barang itu belum punya baris Kapasitas Mesin. **Tanpa mesin** berarti kolom Mesin di
perintahnya kosong.

### 12.7 Kalender Shift

**Produksi > Kalender Shift** menunjukkan group A, B, dan C masuk pagi (08.00 sampai 20.00), malam (20.00 sampai 08.00),
atau libur. Hanya untuk mesin Seal Cap, Mesin 04 dan 14. Polanya 4 hari kerja, 2 hari libur, lalu tukar shift. Jadwalnya
mulai Januari 2027.

![Kalender Shift](gambar/adm-110-kalender-shift.png)

**Mengubah satu tanggal:**

1. Klik tanggalnya.
2. Pilih **Pagi**, **Malam**, atau **Libur** untuk setiap group. Tulis **Catatan** kalau perlu.
3. Klik **Simpan**. Kalau ada shift tanpa group atau dengan lebih dari satu group, muncul tulisan pengingat. Jadwalnya
   tetap bisa disimpan.

![Mengubah jadwal satu tanggal](gambar/adm-111-ubah-tanggal-shift.png)

- **Mengembalikan satu tanggal:** klik tanggalnya, klik **Pakai jadwal default**, lalu **Simpan**. Tombolnya hanya ada
  di tanggal yang sudah diubah.
- **Mengembalikan satu bulan:** klik **Kembali ke default** di atas kalender.
- **Mengisi anggota group:** klik **Ubah nama**, tulis satu nama per baris. Satu nama hanya boleh ada di satu group.

Kalender ini tidak mencatat kehadiran dan tidak menghitung gaji.

---

## 13. Biaya

### 13.1 Catatan Biaya

1. **Biaya > Catatan Biaya**, klik **Tambah**.
2. Isi **Tanggal**, **Kategori**, dan **Jumlah**.
3. Pilih **Ulangi** (tabel di bawah).
4. Klik **Simpan**. Untuk **Sekali**, lampirkan foto nota.
5. Klik **Konfirmasi**, **Ya**.

![Catatan Biaya](gambar/adm-70-catatan-biaya.png)

| Ulangi | Dihitung kapan | Contoh |
|---|---|---|
| **Sekali** | Bulan tanggalnya saja | Bensin, perbaikan |
| **Tiap bulan** | Setiap bulan sampai tanggal **Sampai** | Gaji karyawan tetap |
| **Per shift mesin** | Jumlah dikali banyaknya shift mesin | Gaji operator |

**Sampai** adalah hari terakhir biaya dihitung. Kosong berarti masih berjalan. Kolom ini boleh diisi sesudah Konfirmasi.

Kategorinya: Gaji Operator, Gaji Karyawan Tetap, Listrik, Bensin, dan Lainnya.

### 13.2 Gaji operator

Cukup dicatat sekali: **Kategori** Gaji Operator, **Jumlah** upah satu mesin untuk satu shift, **Ulangi** `Per shift
mesin`, **Tanggal** hari produksi pertama.

Satu shift mesin berarti satu mesin yang punya hasil di satu tanggal dan satu shift. Dua perintah di mesin dan shift yang
sama tetap dihitung satu.

**Kalau upahnya naik:**

1. Buka catatan lama, isi **Sampai** dengan hari terakhir upah lama, klik **Perbarui**.
2. Buat catatan baru dengan upah baru, mulai hari berikutnya.

Bulan yang sudah lewat tetap memakai upah lama.

### 13.3 Biaya Bulanan

**Biaya > Biaya Bulanan** menjumlahkan semua biaya. Kotak tanggal di atas menentukan bulannya: pilih tanggal
mana saja di bulan itu.

- Satu baris untuk setiap kategori.
- Di bawah Gaji Operator ada rincian per mesin: jumlah shift, hari 24 jam, dan hari 12 jam.
- **Pigmen** dan **Kemasan** dihitung sendiri dari yang dipakai produksi, bukan dari yang dibeli.

![Biaya Bulanan](gambar/adm-72-biaya-bulanan.png)

---

## 14. Siap Order dan perkiraan

### 14.1 Siap Order

**Setiap Hari > Siap Order** menunjukkan barang mana yang cukup dan mana yang harus dibuat. Stoknya gabungan Gudang Barang
Jadi dan Gudang Pluit, kecuali satu gudang dipilih.

| Kolom | Artinya |
|---|---|
| **Stok** | Merah: habis. Oranye: di bawah Stok Pengaman. Hijau: aman |
| **Order Belum Dikirim** | Pesanan yang belum dikirim |
| **Perkiraan Bulan Ini** | Dari Perkiraan Penjualan |
| **Sudah Dipesan Bulan Ini** | Pesanan yang masuk bulan ini |
| **Sedang Diproduksi** | Sisa perintah produksi yang belum selesai |
| **Kurang** | Yang masih harus dibuat |
| **Mulai Paling Lambat** | Batas mulai produksi |

![Laporan Siap Order](gambar/adm-75-siap-order.png)

| Status | Yang dikerjakan |
|---|---|
| **Telat** | Buat perintah produksi hari ini |
| **Mulai minggu ini** | Buat perintah produksi minggu ini |
| **Isi lama produksi** | Isi Lama Produksi Barang dulu |
| **Terjadwal** | Masih ada waktu |
| **Aman** | Tidak ada |

### 14.2 Lama Produksi Barang

Dipakai untuk menghitung **Mulai Paling Lambat**.

1. **Data & Pengaturan > Lama Produksi Barang**, klik **Tambah**.
2. Pilih **Kode Barang**.
3. Di tab **Waktu Produksi**, isi **Kapasitas**: berapa buah jadi dalam satu hari dari semua mesin.
4. Di tab **Waktu Pembelian**, isi **Waktu Buffer**: hari cadangan, misalnya `1`.
5. Klik **Simpan**.

![Lama Produksi Barang](gambar/adm-79-lama-produksi.png)

### 14.3 Perkiraan Penjualan

Dibuat setiap akhir bulan untuk bulan berikutnya.

1. **Data & Pengaturan > Perkiraan Penjualan**, klik **Tambah**.
2. **Frekuensi** `Bulanan`, **Dari Tanggal** tanggal 1 bulan depan, **Jumlah Minggu / Bulan** `1`.
3. Pilih produknya di **Pilih Barang**, lalu klik **Simpan**.
4. Klik **Isi dari Riwayat**. Angkanya diisi dari rata-rata tiga bulan penuh terakhir.
5. Isi sendiri barang yang belum punya riwayat, dan sesuaikan angka lain kalau perlu.
6. Klik **Simpan**, **Konfirmasi**, **Ya**.

![Perkiraan Penjualan sesudah Isi dari Riwayat](gambar/adm-76-perkiraan.png)

Hasilnya tampil di kolom **Perkiraan Bulan Ini** di Siap Order.

### 14.4 Riwayat Penjualan

**Isi dari Riwayat** menghitung dari pesanan di aplikasi dan dari **Riwayat Penjualan**, yaitu catatan lama jumlah terjual
per barang per bulan. Riwayat ini sudah terisi dan tidak perlu diurus sehari-hari. Kalau perlu melihatnya, buka alamat
`/desk/sales-history`.

---

## 15. Impor dari Excel

**Data & Pengaturan > Impor dari Excel** memasukkan banyak data sekaligus.

| Pilihan | Isi template | Batas |
|---|---|---|
| **Pelanggan** | Nama, telepon, alamat, kota, daftar harga | 500 baris |
| **Pemasok** | Nama, telepon, alamat, kota | 500 baris |
| **Bahan dan kemasan** | Kode, nama, grup, satuan | 2.000 baris |
| **Harga jual** | Semua barang dan harganya sekarang, tinggal isi harga baru | 2.000 baris |
| **Hitungan stok** | Stok sekarang, tinggal isi hasil hitungan | 2.000 baris |

### 15.1 Langkahnya

1. Pilih jenis datanya.
2. Klik **Unduh template**, isi di Excel, lalu simpan.
3. Klik **Pilih file**, pilih file yang sudah diisi.
4. Periksa hasilnya. Belum ada yang disimpan.
5. Klik **Simpan ... baris**.

![Memilih jenis data dan mengunduh template](gambar/adm-112-impor-pilih.png)

![Hasil pemeriksaan sebelum disimpan](gambar/adm-113-impor-hasil.png)

| Hasil | Artinya |
|---|---|
| **Baru** | Akan ditambahkan |
| **Berubah** | Akan diperbarui |
| **Tidak berubah** | Sudah sama |
| **Dilewati** | Kosong, tidak diapa-apakan |
| **Ditolak** | Ada yang salah, lihat kolom **Alasan** |

Baris yang ditolak tidak ikut disimpan. Betulkan di Excel, lalu impor lagi.

### 15.2 Yang perlu diperhatikan

- Jangan mengganti judul kolom di template. Kolom yang tidak dikenal diabaikan.
- File harus `.xlsx` atau `.csv`, paling besar 2 MB.
- **Pelanggan:** alamat harus disertai kota. Untuk nama yang sudah ada, hanya daftar harganya yang bisa berubah.
- **Bahan dan kemasan:** hanya untuk barang tanpa pilihan warna atau jenis. Varian dibuat lewat Bab 6.4.
- **Harga jual:** harga baru yang kosong dilewati. Seal Cap ditolak karena harganya ikut mesin.
- **Hitungan stok:** hasilnya satu Stok Opname yang masih **draf**. Buka, periksa, lalu **Konfirmasi**. Stok baru berubah
  sesudah itu.

---

## 16. Pengguna

### 16.1 Menambah akun

1. **Data & Pengaturan > Pengguna**, klik **Tambah Pengguna**.
2. Isi **Email** dan **Nama Depan**.
3. Di **Profil Peran**, pilih **Produksi** atau **Admin**.
4. Isi **Isi Password Baru** dengan password pertamanya. Wajib, karena aplikasi belum bisa mengirim email.
5. Klik **Simpan**.

![Menambah pengguna](gambar/adm-07-pengguna-baru.png)

> **Penting.** Beri tahu passwordnya langsung ke orangnya, jangan lewat grup. Minta ia menggantinya sesudah masuk
> (Bab 2.4).

Satu orang satu akun. Jangan memakai satu akun bersama, supaya terlihat siapa yang mencatat.

### 16.2 Lupa password atau berhenti bekerja

- **Lupa password:** buka akunnya, klik **Password > Ganti Password**, isi password baru.
- **Berhenti bekerja:** buka akunnya, hapus centang **Aktif**, klik **Simpan**. Jangan dihapus, supaya catatannya tetap
  ada.

![Tombol Password dan centang Aktif](gambar/adm-09-sandi-diaktifkan.png)

Admin hanya bisa memberi peran Produksi atau Admin.

---

## 17. Mengubah dan membatalkan dokumen

| Keadaan | Caranya |
|---|---|
| Masih draf | Ubah langsung, lalu **Simpan** |
| Jumlah, tanggal, atau barang di pesanan berubah | **Ubah Barang** (Bab 17.1) |
| Isi lain salah dan sudah dikonfirmasi | **Batalkan**, lalu **Perbaiki** (Bab 17.2) |
| Pesanan tidak dilanjutkan | **Status > Tutup** |

### 17.1 Ubah Barang

Untuk Pesanan Penjualan dan Pesanan Pembelian yang sudah dikonfirmasi.

1. Buka pesanannya, klik **Ubah Barang**.
2. Ubah **Qty**, harga, atau tanggalnya. Barang baru juga bisa ditambahkan.
3. Klik **Perbarui**.

![Jendela Ubah Barang](gambar/adm-51-perbarui-item.png)

Qty tidak boleh lebih kecil dari yang sudah dikirim atau diterima. Harga Seal Cap tidak bisa diubah.

### 17.2 Batalkan lalu Perbaiki

1. Buka dokumennya, klik **Batalkan**, lalu **Ya**. Stok dan tagihannya kembali seperti semula.
2. Klik **Perbaiki**. Salinannya terbuka sebagai draf.
3. Betulkan, klik **Simpan**, periksa lampirannya, **Konfirmasi**, **Ya**.

![Tombol Perbaiki sesudah dokumen dibatalkan](gambar/adm-85-batalkan-amendemen.png)

> **Peringatan.** Batalkan dari yang paling akhir: Pembayaran, Invoice Penjualan, Surat Jalan, baru Pesanan Penjualan.
> Untuk pembelian: Penerimaan Barang, baru Pesanan Pembelian.

Jangan membuat dokumen kedua untuk menutupi yang salah. Stok dan tagihannya akan terhitung dua kali.

Hasil Produksi hanya bisa dibatalkan akun Produksi.

---

## 18. Memeriksa data yang kurang

### 18.1 Data Belum Lengkap

**Data & Pengaturan > Data Belum Lengkap** mengumpulkan semua data yang masih kurang. Klik tulisan tebal di kolom **Cara
membetulkan** untuk membuka isiannya. Harga jual, kemasan, dan kapasitas mesin diisi di jendela kecil, tanpa pindah halaman.
Resep untuk mesin itu langsung dibuat begitu kapasitasnya disimpan.

![Data Belum Lengkap](gambar/adm-73-data-belum-lengkap.png)

| Pemeriksaan | Akibatnya kalau dibiarkan |
|---|---|
| **Kemasan belum diisi** | Pemakaian dan biaya kemasan tidak dihitung |
| **Pigmen warna ini belum ada** | Pemakaian dan biaya pigmen tidak dihitung |
| **Harga jual belum ada** | Harga di pesanan mulai dari 0 |
| **Biaya gaji operator belum ada** | Gaji operator tidak masuk Biaya Bulanan |
| **Kapasitas mesin belum ada** | Semua mesin boleh dipilih, dan tidak ada target |
| **Stok kosong** | Hasil produksi tidak bisa dicatat |

Dahulukan **Stok kosong**, karena langsung menghambat produksi.

### 18.2 Dokumen Tanpa Lampiran

**Data & Pengaturan > Dokumen Tanpa Lampiran** berisi dokumen resmi yang belum punya foto. Kebanyakan Surat Jalan yang
menunggu tanda tangan.

1. Klik nomor dokumennya.
2. Lampirkan fotonya (Bab 5.3).
3. Muat ulang laporannya. Dokumen itu hilang dari daftar.

![Dokumen Tanpa Lampiran](gambar/adm-69-dokumen-tanpa-lampiran.png)

---

## 19. Jadwal kerja Admin

### Setiap hari

| Waktu | Yang dikerjakan | Bab |
|---|---|---|
| Pagi | Lihat angka di Beranda | 3.2 |
| Pagi | Periksa Input Harian kemarin sudah lengkap | 12.5 |
| Pagi | Lihat **Perlu perhatian** di Lantai Produksi | 12.4 |
| Ada pesanan | Pesanan Penjualan, lalu Perintah Produksi | 11.2, 12.1 |
| Bahan datang | Penerimaan Barang | 10.4 |
| Barang dikirim | Surat Jalan, lalu Invoice Penjualan | 11.5, 11.7 |
| Uang masuk | Pembayaran | 11.8 |
| Ada pengeluaran | Catatan Biaya | 13.1 |
| Sore | Pastikan tidak ada Surat Jalan yang masih draf | 11.5 |

### Setiap minggu

| Yang dikerjakan | Bab |
|---|---|
| Senin: Siap Order, buat perintah untuk yang **Telat** dan **Mulai minggu ini** | 14.1 |
| Dokumen Tanpa Lampiran | 18.2 |
| Data Belum Lengkap | 18.1 |
| Invoice yang belum dibayar | 11.9 |
| Rencana vs Aktual | 12.6 |

### Setiap bulan

| Yang dikerjakan | Bab |
|---|---|
| Stok opname | 9.7 |
| Lengkapi Catatan Biaya, lalu periksa Biaya Bulanan | 13 |
| Perkiraan Penjualan bulan depan | 14.3 |
| Periksa Daftar Penjualan bulan ini | 11.9 |

---

## 20. Tanya jawab

### Umum

| Masalah | Yang dilakukan |
|---|---|
| Menu tidak ketemu | Ketik namanya di **Cari menu** di Beranda |
| Daftar kosong | Klik **×** di samping tombol **Filter** |
| Konfirmasi ditolak, diminta melampirkan foto | Lampirkan fotonya (Bab 5.3) |
| Foto tidak bisa dilampirkan | Klik **Simpan** dulu |
| Dokumen tidak bisa diubah | Sudah dikonfirmasi. Lihat Bab 17 |
| Dokumen tidak bisa dibatalkan | Ada dokumen sesudahnya. Batalkan yang itu dulu |
| Pengguna baru tidak bisa masuk | Periksa centang **Aktif**, lalu ganti passwordnya |
| Jawaban Asisten tidak cocok dengan laporan | Pakai angka di laporan, lalu beri tahu tim IT |

### Barang, harga, dan mesin

| Masalah | Yang dilakukan |
|---|---|
| Harga di pesanan 0 | Klik **Tambah harga jual** di catatan oranye |
| Harga pelanggan tidak sesuai | Periksa daftar harganya di **Harga per Daerah** |
| Kemasan ditolak karena satuannya | Pakai barang kemasan bersatuan **Buah** |
| "... harus barang stok dengan satuan Kg." | Pilih bahan baku bersatuan Kg |
| "Isi bahan baris ini dulu sebelum membuat resep." | Isi kolom **Bahan** di Kapasitas Mesin |
| "... tidak dibuat di ..." | Pilih mesin dari daftar, atau tambah baris Kapasitas Mesin |
| "... sedang tidak dipakai. Pilih mesin lain." | Mesinnya nonaktif. Pilih yang lain atau aktifkan |

### Penjualan dan stok

| Masalah | Yang dilakukan |
|---|---|
| Surat Jalan ditolak karena stok | Periksa Saldo Stok dan **Gudang Asal** |
| Pesanan Seal Cap ditolak | Isi kolom **Mesin** di barisnya |
| Harga Seal Cap tidak bisa diganti | Memang begitu. Harganya ikut mesin |
| Stok berkurang dua kali | Periksa apakah **Invoice Ini Mengubah Stok** tercentang |
| Pelanggan membayar lebih dari satu invoice | Pakai **Ambil Invoice Belum Lunas** (Bab 11.8) |

### Produksi dan biaya

| Masalah | Yang dilakukan |
|---|---|
| Perintah tidak tampil di Lantai Produksi | Isi **Mesin**, lalu pastikan sudah dikonfirmasi |
| Hasil produksi gagal dicatat karena stok | Catat bahan, pigmen, atau kemasan masuk |
| Hasil produksi tidak bisa dibatalkan | Perintahnya sedang dihentikan. Klik **Status > Buka Lagi** |
| Siap Order menulis "Isi lama produksi" | Isi Lama Produksi Barang (Bab 14.2) |
| "Akhiri dulu yang sebelumnya" | Isi **Sampai** di Gaji Operator yang lama |
| Gaji operator tidak ada di Biaya Bulanan | Buat catatannya (Bab 13.2) |

---

## 21. Yang belum ada dan yang tidak dipakai

**Belum ada.** Catat dengan cara biasa dulu:

- **Retur** dari pelanggan dan retur ke pemasok.
- **Tagihan dari pemasok** dan pembayarannya.
- **Absen, cuti, dan penggajian.** Absen masih memakai sidik jari.
- **Mengirim email** dari aplikasi. Kirim PDF lewat WA.
- **PPN.** **PPN (%)** di pembelian diisi hanya kalau pemasok memungutnya; di penjualan tidak tampil.

> **Catatan.** Pilihan **Retur** mungkin terlihat di menu **Buat**. Jangan dipakai sebelum ada caranya dari pemilik atau
> tim IT, karena stok dan tagihan ikut berubah.

**Tidak dipakai.** Halaman **Proyek** dan **Karyawan** ada di aplikasi, tetapi tidak dipakai pabrik dan tidak ada di menu.

---

## 22. Daftar istilah

| Istilah | Artinya |
|---|---|
| Batalkan | Membuat dokumen resmi tidak dihitung lagi |
| BOM (Resep Produk) | Daftar bahan untuk membuat satu barang |
| DO (Surat Jalan) | Dokumen barang keluar ke pelanggan |
| Draf | Sudah disimpan, belum resmi |
| Hasil Produksi | Hasil satu mesin dalam satu shift |
| Invoice | Tagihan ke pelanggan |
| Kapasitas Mesin | Kecepatan dan bahan satu produk di satu mesin |
| Kavitas | Jumlah buah dalam satu kali cetak |
| Konfirmasi | Menjadikan dokumen resmi |
| Mutasi Stok | Catatan barang masuk atau pindah gudang |
| Perbaiki | Membuat salinan dokumen yang dibatalkan, untuk dibetulkan |
| PO (Pesanan Pembelian) | Pesanan ke pemasok |
| Qty | Jumlah barang |
| Reject | Barang cacat |
| Runner | Sisa saluran plastik dari cetakan |
| Shift mesin | Satu mesin yang punya hasil di satu shift |
| SO (Pesanan Penjualan) | Pesanan dari pelanggan |
| Stok opname | Menyamakan stok aplikasi dengan hitungan di gudang |
| Stok Pengaman | Jumlah paling sedikit yang sebaiknya selalu ada |
| Varian | Turunan satu barang menurut warna, jenis, atau merek |
| Waktu siklus | Lama satu kali cetak, dalam detik |
| WO (Perintah Produksi) | Perintah membuat sejumlah barang |

---

## 23. Siapa yang dihubungi

| Keperluan | Hubungi |
|---|---|
| Aplikasi rusak atau tidak bisa dibuka | Tim IT: ..................................... |
| Pengaturan, akun kas dan bank, harga Seal Cap | Tim IT: ..................................... |
| Keputusan harga, barang, dan pelanggan | Pemilik: ..................................... |

Waktu melapor, sebutkan versi aplikasi, halamannya, langkah yang dilakukan, dan pesan yang muncul. Sertakan foto layar.
