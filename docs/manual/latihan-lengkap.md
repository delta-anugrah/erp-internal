---
judul: Latihan Admin dan Operator dari 0 sampai Selesai
aplikasi: ERP Internal PT Delta Anugrah
peran: Admin dan Operator
versi: v0.0.7
edisi: Edisi 2, Desember 2026
tinggi_gambar: 74mm
---

# Latihan Admin dan Operator dari 0 sampai Selesai

| | |
|---|---|
| Untuk | Admin dan operator pabrik, juga orang yang melatih mereka |
| Isi | Semua pekerjaan di aplikasi, dari data kosong sampai pesanan lunas, langkah demi langkah |
| Cara pakai | Ketik persis seperti di buku, lalu cocokkan dengan tulisan **Hasilnya** |
| Tempat | `https://erp-delta.usaha.ai`, dengan akun yang **Mode Latihan**-nya menyala |

> **Penting.** Kerjakan urut dari 1.1. Angka di setiap langkah memakai hasil langkah sebelumnya. Kalau angkanya beda, berhenti dulu dan cari langkah yang terlewat.

---

## Daftar isi

1. [Gambaran besar](#gambaran-besar)
2. [Sebelum mulai](#sebelum-mulai)
3. [Bagian 1. Isi data dasar](#bagian-1-isi-data-dasar)
4. [Bagian 2. Satu pesanan sampai lunas](#bagian-2-satu-pesanan-sampai-lunas)
5. [Bagian 3. Kalau ada yang berubah atau salah](#bagian-3-kalau-ada-yang-berubah-atau-salah)
6. [Bagian 4. Pekerjaan lainnya](#bagian-4-pekerjaan-lainnya)
7. [Bagian 5. Tanda sudah bisa](#bagian-5-tanda-sudah-bisa)
8. [Bagian 6. Mengulang latihan](#bagian-6-mengulang-latihan)

---

## Gambaran besar

Ceritanya: Toko Latihan memesan 20 ember. Stok ember dan bahannya kosong, jadi bahannya dibeli dulu, embernya dibuat, dikirim, ditagih, lalu dibayar.

| Langkah | Siapa | Menu |
|---|---|---|
| 1.1 sampai 1.3 Bahan, kemasan, produk | ADMIN | Barang |
| 1.4 dan 1.5 Harga normal dan harga daerah | ADMIN | Harga Barang, Harga per Daerah |
| 1.6 dan 1.7 Pemasok dan pelanggan | ADMIN | Pemasok, Pelanggan |
| 1.8 Mesin dan resep | ADMIN | Kapasitas Mesin |
| 1.9 Stok awal | ADMIN | Stok Opname |
| 2.1 Pesanan pelanggan | ADMIN | Pesanan Penjualan |
| 2.2 Lihat yang kurang | ADMIN | Siap Order |
| 2.3 dan 2.4 Beli dan terima bahan | ADMIN | Pesanan Pembelian, Penerimaan Barang |
| 2.5 Suruh mesin jalan | ADMIN | Perintah Produksi |
| 2.6 Status mesin | OPERATOR | Lantai Produksi |
| 2.7 sampai 2.9 Hasil shift dan reject | OPERATOR | Input Harian, Hasil Produksi |
| 2.10 Bandingkan dengan rencana | OPERATOR | Rencana vs Aktual |
| 2.11 sampai 2.14 Kirim, tagih, dibayar | ADMIN | Surat Jalan, Invoice Penjualan, Pembayaran, Daftar Penjualan |
| Bagian 3 Perubahan dan kesalahan | ADMIN, OPERATOR | Dokumen yang sama |
| Bagian 4 Pekerjaan lainnya | ADMIN, sebagian OPERATOR | Biaya, Impor dari Excel, Kalender Shift, dan lainnya |

## Sebelum mulai

### Yang disiapkan

1. Minta developer menyalakan **Mode Latihan** di dua akun: akun ADMIN Anda dan satu akun OPERATOR.
2. Buka `https://erp-delta.usaha.ai`. Masuk dengan akun **ADMIN** dan password Anda yang biasa. Pastikan ada tulisan oranye **MODE LATIHAN** di bawah layar.
3. Buka **jendela penyamaran** (atau browser kedua), buka alamat yang sama. Masuk dengan akun **OPERATOR**. Pastikan tulisan **MODE LATIHAN** juga ada di sana.
4. Kalau tulisannya bahasa Inggris: di **Beranda** (Home), klik nama Anda di kanan atas, pilih **Bahasa Indonesia**.
5. Di jendela **ADMIN**, Beranda menampilkan kartu **EPP** dan **Pola Plastik**. Klik **Tampilkan semua**, karena latihan ini memakai barang dari kedua lini. Kalau kartunya tidak muncul, klik nama lini di sebelah logo dulu.
6. Siapkan satu foto apa saja di laptop, sebagai pengganti foto dokumen. Pastikan juga laptopnya punya Excel.

> **Peringatan.** Tidak ada tulisan **MODE LATIHAN**? Berhenti, itu data asli. Keluar, lalu hubungi developer.

> **Penting.** Dua akun tidak bisa dibuka di jendela biasa yang sama. Kalau begitu, akun pertama ikut berganti.

> **Penting.** Sudah ada `LAT-PP` di daftar **Barang**? Berarti latihannya pernah dimulai. Pilih salah satu: lanjutkan dari langkah terakhir yang selesai, atau ulangi dari 1.1 dengan `-2` di belakang kode dan ` 2` di belakang nama, misalnya `LAT-PP-2` dan `Biji PP Latihan 2`. Developer juga bisa mengosongkan data latihannya. Caranya ada di [Bagian 6](#bagian-6-mengulang-latihan).

### Kata yang sering ditanyakan

| Kata | Artinya |
|---|---|
| Mode Latihan | Data khusus latihan, terpisah dari data asli. Apa pun yang diketik di sini tidak mengubah data asli |
| Jendela penyamaran | Jendela browser yang terpisah. Di Chrome: klik titik tiga di kanan atas, pilih **Jendela Penyamaran baru** |
| Muat ulang | Klik panah melingkar di samping kotak alamat browser |
| Draf | Sudah disimpan, tetapi belum resmi |
| Reject | Barang rusak yang tidak bisa dijual |
| Kavitas | Jumlah barang yang jadi dalam satu kali cetak |
| Bookmark | Alamat halaman yang disimpan di browser |
| Pemasok | Supplier, tempat pabrik membeli bahan |
| Harga Pola 2026 (IDR) | Daftar harga normal untuk semua pelanggan. IDR artinya rupiah |
| Catat Stok | Aplikasi menghitung keluar masuk barang itu. Biarkan tercentang |
| `- CPL` di belakang nama gudang | Singkatan nama perusahaan, ditambahkan sendiri oleh aplikasi |
| Gudang Bahan Baku | Tempat biji plastik, pigmen, dan kemasan |
| Gudang Barang Jadi | Tempat hasil produksi yang siap dikirim |
| Gudang Reject | Tempat barang rusak. Tidak ikut dijual |
| Gudang Pluit | Tempat barang jadi yang dititipkan di Pluit |

### Empat hal yang selalu sama

1. **Tambah data:** buka menunya, klik tombol **Tambah** di kanan atas, misalnya **Tambah Barang**.
2. **Pilihan:** klik kotaknya, ketik beberapa huruf, lalu klik pilihannya.
3. **Simpan** artinya masih draf. **Konfirmasi** lalu **Ya** artinya resmi: stok dan tagihan langsung bergerak.
4. **Tambah foto:** klik **Simpan** dulu, lalu **+** di samping **Lampiran**, pilih fotonya, klik **Unggah**.

> **Tips.** Menu tidak ketemu? ADMIN membuka **Beranda**, lalu mengetik namanya di **Cari menu**. Menu yang jarang dipakai ada di **Data & Pengaturan**, klik dulu supaya terbuka.

> **Tips.** Laporan seperti **Saldo Stok** dan **Siap Order** masih menampilkan angka lama, atau tertulis **Tidak ada data**? Klik **↻** di atas laporannya. Laporan yang dibuka lagi tidak selalu memuat ulang sendiri.

> **Penting.** Selesaikan Bagian 2 dan Bagian 3 di hari yang sama. Input Harian hanya menerima tanggal sejak Perintah Produksi dibuat sampai hari ini.

## Bagian 1. Isi data dasar

Semua langkah di bagian ini dikerjakan **ADMIN**.

### 1.1 ADMIN: bahan baku

1. Buka menu **Barang**, klik **Tambah Barang**.
2. Kode Barang `LAT-PP`, Nama Barang `Biji PP Latihan`.
3. Grup Barang `Bahan Baku`, Satuan Utama `Kg`. **Catat Stok** biarkan tercentang.
4. Klik **Simpan**.

**Hasilnya:** kotaknya tertutup dan `Biji PP Latihan` ada di daftar **Barang**. Stoknya masih kosong.

![Isian bahan baku. Satuannya harus Kg.](latihan-lengkap/1-1-bahan.png)

> **Tips.** Barangnya tidak kelihatan di daftar? Daftar mengingat saringan terakhir. Klik **×** di samping **Filter** untuk menghapus saringannya.

> **Penting.** Satuan tidak bisa diganti lagi sesudah barangnya dipakai. Bahan baku selalu `Kg`.

### 1.2 ADMIN: kemasan, dan melihat pigmen

1. Di menu **Barang**, klik **Tambah Barang**.
2. Kode Barang `LAT-PLASTIK`, Nama Barang `Plastik Kemas Latihan`.
3. Grup Barang `Kemasan`, Satuan Utama `Buah`. **Simpan**.
4. Kembali ke daftar **Barang**, cari dan buka `PIGMEN-PTH`. Rasionya ada di tab **Rincian**. Lihat saja, jangan diubah.

**Hasilnya:** `Plastik Kemas Latihan` tersimpan. Di Pigmen-PTH, **Rasio Pigmen (g per kg)** tertulis 1: setiap 1 Kg bahan memakai 1 gram pigmen putih.

![Kemasan memakai satuan Buah, supaya bisa terpakai sebagian.](latihan-lengkap/1-2-kemasan.png)

> **Catatan.** Pigmen ikut terpakai sendiri kalau produknya punya pilihan warna. Ember latihan tidak punya warna, jadi tidak memakai pigmen.

### 1.3 ADMIN: produk dan kemasannya

1. Di menu **Barang**, klik **Tambah Barang**, lalu **Buka Isian Lengkap**.
2. Kode Barang `LAT-EMBER`, Nama Barang `Ember Latihan`.
3. Grup Barang `Barang Jadi`, Satuan Utama `Pcs`.
4. Tabel **Kemasan** ada di tab **Rincian**, di bawah Grup Barang. Munculnya sesudah Grup Barang diisi `Barang Jadi`. Klik **Tambah Baris**. Barang Kemasan `LAT-PLASTIK`, Isi per Kemasan (pcs) `10`.
5. **Simpan**.

**Hasilnya:** satu plastik berisi 10 ember. Artinya setiap ember memakai 0,1 plastik.

![Tabel Kemasan diisi sebelum resep dibuat.](latihan-lengkap/1-3-produk.png)

### 1.4 ADMIN: harga normal

1. Buka menu **Harga Barang**, klik **Tambah Harga Barang**.
2. Kode Barang `LAT-EMBER`. Satuan terisi sendiri `Pcs`.
3. Daftar Harga `Harga Pola 2026`, tertulis dengan **(IDR)** di belakangnya. Ini harga normal untuk semua pelanggan.
4. Harga `25000`. **Simpan**.

**Hasilnya:** harga Ember Latihan **Rp25.000** per Pcs.

![Pastikan Satuan dan Daftar Harga sudah benar.](latihan-lengkap/1-4-harga.png)

### 1.5 ADMIN: harga khusus daerah

1. Buka menu **Harga per Daerah**, klik **Daftar harga baru**.
2. Nama `Harga Latihan`. **Simpan**.
3. Di **Cari barang**, ketik `Ember Latihan`.
4. Di kolom **Harga di sini**, ketik `24000`, tekan Enter.

**Hasilnya:** muncul tulisan hijau **✓ Tersimpan** di bawah kotak harganya. Harga normal tetap 25.000, harga di sini 24.000. Barang lain yang dikosongkan ikut harga normal.

![Isi harga yang beda saja.](latihan-lengkap/1-5-harga-daerah.png)

### 1.6 ADMIN: pemasok

1. Buka menu **Pemasok**, klik **Tambah Pemasok**.
2. Nama Pemasok `Pemasok Latihan`. **Simpan**.

**Hasilnya:** Pemasok Latihan ada di daftar. Pemasok adalah supplier, jadi toko yang membeli dari pabrik tidak dicatat di sini, tetapi di **Pelanggan**.

### 1.7 ADMIN: pelanggan

1. Buka menu **Pelanggan**, klik **Tambah Pelanggan**. Nama Pelanggan `Toko Latihan`. **Simpan**.
2. Ulangi dengan Nama Pelanggan `Toko Latihan Bandung`. **Simpan**.
3. Buka **Harga per Daerah**, pilih `Harga Latihan`, klik **Pilih pelanggan**.
4. Pilih `Toko Latihan Bandung`. Klik **Selesai** di bawah daftarnya, lalu **Simpan**.

**Hasilnya:** tertulis **Pelanggan dengan harga ini: Toko Latihan Bandung**. Toko Latihan tetap memakai harga normal.

![Satu pelanggan hanya punya satu daftar harga.](latihan-lengkap/1-7-pelanggan.png)

### 1.8 ADMIN: mesin dan resep produk

1. Buka menu **Kapasitas Mesin**, klik **Tambah Kapasitas Mesin**.
2. Barang `LAT-EMBER`, Mesin `Mesin 05`.
3. Waktu Siklus (detik) `30`, Kavitas `1`, Berat Produk (g) `300`, Bahan `LAT-PP`. **Simpan**.
4. Klik **Buat Resep Produk** di atas. Tunggu tulisan **Resep dibuat: 1**.
5. Ulangi langkah 1 sampai 4 dengan Mesin `Mesin 08`. Isian lainnya sama. Mesin ini dipakai nanti waktu latihan pindah mesin.

**Hasilnya:** **Pcs per Jam** 120 dan **Bahan per Pcs (g)** 300. Resep satu ember: 0,3 Kg `LAT-PP` dan 0,1 Buah `LAT-PLASTIK`.

![Sesudah Simpan, tombol Buat Resep Produk muncul di atas.](latihan-lengkap/1-8-kapasitas.png)

> **Penting.** Tanpa resep, aplikasi tidak tahu bahan apa yang terpakai. Pesan biru soal nilai barang yang tidak ditemukan boleh ditutup: bahannya memang belum pernah dibeli.

### 1.9 ADMIN: stok awal

Plastik kemas sudah ada 50 di gudang sebelum aplikasi dipakai.

1. Buka menu **Stok Opname**, klik **Tambah Stok Opname**.
2. Tujuan `Stok Awal`.
3. Di tabel Barang: Kode Barang `LAT-PLASTIK`, Gudang `Gudang Bahan Baku - CPL`, Qty `50`, Nilai per Satuan `500`.
4. **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.
5. Buka **Saldo Stok**. Di kotak **Barang**, ketik `LAT-PLASTIK`, klik barangnya, lalu klik judul **Saldo Stok** supaya daftarnya tertutup.

**Hasilnya:** stok Plastik Kemas Latihan **50**, nilainya **Rp25.000**.

![Stok awal cukup dicatat sekali untuk tiap barang.](latihan-lengkap/1-9-stok-awal.png)

## Bagian 2. Satu pesanan sampai lunas

Perhatikan tulisan **ADMIN** dan **OPERATOR** di judul langkah. Pindah jendela kalau orangnya berganti.

### 2.1 ADMIN: catat pesanan pelanggan

1. Buka menu **Pesanan Penjualan (SO)**, klik **Tambah**.
2. Pelanggan `Toko Latihan`, Tanggal pengiriman **besok**.
3. Di tabel Barang: Kode Barang `LAT-EMBER`, Qty `20`. Harganya terisi sendiri 25.000.
4. **Simpan**. Tambah foto PO pelanggan.
5. **Konfirmasi**, **Ya**.

**Hasilnya:** Total Akhir **Rp500.000**, statusnya **Belum Dikirim dan Belum Ditagih**.

![Pesanan yang sudah dikonfirmasi.](latihan-lengkap/2-1-pesanan.png)

> **Tips.** Coba klik Konfirmasi sebelum ada foto. Aplikasi menolak dan meminta foto dokumen aslinya. Itu memang aturannya.

### 2.2 ADMIN: lihat barang yang kurang

1. Buka menu **Siap Order**.
2. Di kotak **Cari...** di bawah judul kolom **Barang**, ketik `LAT-EMBER`. Geser tabelnya ke kanan sampai kolom **Status**.

**Hasilnya:** Stok 0, Order Belum Dikirim 20, **Kurang 20**, status **Isi lama produksi**. Lama produksi diisi nanti di 4.4.

![Tabelnya sudah digeser ke kanan sampai kolom Status.](latihan-lengkap/2-2-siap-order.png)

### 2.3 ADMIN: pesan bahan

1. Buka menu **Pesanan Pembelian (PO)**, klik **Tambah**.
2. Pemasok `Pemasok Latihan`, Dibutuhkan Tanggal **hari ini**.
3. Di tabel Barang: Kode Barang `LAT-PP`, Qty `25`, Harga `15000`.
4. **Simpan**, tambah foto, **Konfirmasi**, **Ya**.

**Hasilnya:** Total Akhir **Rp375.000**. Stok bahan belum bertambah, karena barangnya belum datang.

![Pesanan ke pemasok.](latihan-lengkap/2-3-pembelian.png)

### 2.4 ADMIN: bahan datang

1. Di Pesanan Pembelian tadi, klik **Buat**, pilih **Penerimaan Barang**.
2. Cocokkan **Jumlah Diterima** dengan barang yang benar-benar datang: `25`.
3. **Simpan**, tambah foto surat jalan pemasok, **Konfirmasi**, **Ya**.
4. Buka **Saldo Stok**, isi Barang `LAT-PP`.

**Hasilnya:** stok Biji PP Latihan **25 Kg** di Gudang Bahan Baku.

![Penerimaan Barang dibuat dari pesanannya, bukan diketik ulang.](latihan-lengkap/2-4-penerimaan.png)

### 2.5 ADMIN: suruh mesin jalan

1. Buka lagi Pesanan Penjualan Toko Latihan. Klik **Buat**, pilih **Perintah Produksi (WO)**.
2. Centang baris `LAT-EMBER`, klik **Buat**.
3. Muncul nomornya. Klik nomor itu.
4. Isi **Mesin** dengan `Mesin 05`. **Simpan**, **Konfirmasi**, **Ya**.

**Hasilnya:** Jumlah yang Dibuat **20**, status **Belum Mulai**. Di Siap Order, kolom Kurang untuk `LAT-EMBER` menjadi 0 dan statusnya **Aman**.

![Mesin harus diisi sendiri.](latihan-lengkap/2-5-perintah.png)

> **Penting.** Kalau **Mesin** kosong, operator tidak bisa mengisi hasilnya.

### 2.6 OPERATOR: status mesin

1. Buka menu **Lantai Produksi**. Tunggu gambarnya selesai dimuat.
2. Di daftar mesin, klik **Mesin 05**.
3. Klik **Masalah**. Ini contoh kalau mesin rusak.
4. Klik **Produksi**. Mesinnya jalan lagi.

**Hasilnya:** status Mesin 05 berubah menjadi **Masalah**, lalu kembali ke **Produksi**. ADMIN melihat perubahan yang sama di layarnya.

![Klik mesinnya, lalu pilih statusnya.](latihan-lengkap/2-6-status-mesin.png)

### 2.7 OPERATOR: hasil Shift 1

1. Buka menu **Input Harian**. Cari kotak **Ember Latihan**.
2. Di atas, isi **Teknisi Pagi** `Budi` dan **Teknisi Malam** `Andi`.
3. Di baris hari ini, kolom **Shift 1**, ketik `12`, tekan Enter. Tersimpan sendiri.

**Hasilnya:** TOTAL **12**. Stok sekarang: ember 12, biji PP 21,4 Kg, plastik 48,8.

![Yang diketik hanya barang bagus.](latihan-lengkap/2-7-shift-1.png)

> **Catatan.** Isi nama teknisi sebelum angkanya. Nama itu ikut tercatat di hasil yang diketik sesudahnya. Shift 1 jam 08.00 sampai 20.00, Shift 2 jam 20.00 sampai 08.00.

### 2.8 OPERATOR: catat reject

Dua ember pecah di Shift 1. Urutannya: barang bagus shift itu dulu, baru reject-nya. Tetapi jangan menunggu sampai perintahnya selesai, karena perintah yang sudah selesai tidak menerima reject lagi.

1. Klik kotak alamat di atas browser, buka `https://erp-delta.usaha.ai/desk/production-entry`. Halaman ini tidak ada di menu, jadi simpan sebagai bookmark.
2. Klik **Tambah Hasil Produksi**.
3. Perintah Produksi (WO): pilih nomor perintah ember tadi. Mesin terisi sendiri.
4. Tanggal hari ini, Shift `Shift 1`, Jumlah Bagus `0`.
5. Di tabel **Reject**, baris pertama sudah ada. Isi Alasan `Pecah / Retak`, Qty `2`.
6. **Simpan**, **Konfirmasi**, **Ya**.

**Hasilnya:** Jumlah Reject **2**. Biji PP berkurang 0,6 Kg menjadi 20,8 Kg. Plastik tetap 48,8, karena barang reject tidak dikemas. Dua ember masuk Gudang Reject dan tidak dihitung ke pesanan.

![Reject selalu disertai alasannya.](latihan-lengkap/2-8-reject.png)

### 2.9 OPERATOR: hasil Shift 2

1. Buka lagi **Input Harian**. Angka 12 di Shift 1 sekarang bergaris bawah, karena shift itu punya reject.
2. Di baris hari ini, kolom **Shift 2**, ketik `8`, tekan Enter.

**Hasilnya:** TOTAL **20** dan muncul tulisan **CLOSE/DONE**. Stok sekarang: ember 20, reject 2, biji PP **18,4 Kg**, plastik **48**.

![Sudah 20 dari 20, jadi tertulis CLOSE/DONE.](latihan-lengkap/2-9-selesai.png)

| Hitungannya | Biji PP | Plastik |
|---|---|---|
| Awal | 25 Kg | 50 |
| 20 ember bagus | 20 x 0,3 = 6 Kg | 20 x 0,1 = 2 |
| 2 ember reject | 2 x 0,3 = 0,6 Kg | 0 |
| Sisa | **18,4 Kg** | **48** |

### 2.10 OPERATOR: bandingkan dengan rencana

1. Buka menu **Rencana vs Aktual**.
2. Ganti **Sampai Tanggal** menjadi **hari ini**, lalu **Dari Tanggal** juga **hari ini**. Awalnya laporan ini hanya sampai kemarin.
3. Isi Barang `LAT-EMBER`.

**Hasilnya:** Bagus **20**, Reject **2**, Reject % **9,1**.

![Bagus dan reject per mesin per hari.](latihan-lengkap/2-10-rencana.png)

> **Catatan.** Target bisa lebih kecil dari 20, karena jumlah di perintah dibagi rata ke hari-hari rencananya. Jadi Tercapai % bisa lebih dari 100.

### 2.11 ADMIN: kirim barang

1. Buka Pesanan Penjualan Toko Latihan. Klik **Buat**, pilih **Surat Jalan (DO)**.
2. Periksa **Gudang Asal** `Gudang Barang Jadi - CPL` dan Qty `20`.
3. **Simpan**, **Konfirmasi**, **Ya**.
4. Klik ikon printer untuk mencetak. Kalau muncul kotak **Masukkan Detail Perusahaan**, klik **Lewati**.
5. Sesudah ditandatangani pelanggan, tambah fotonya. Ini boleh menyusul.

**Hasilnya:** stok ember kembali **0**. Status Surat Jalan **Belum Ditagih**.

![Surat Jalan mengurangi stok begitu dikonfirmasi.](latihan-lengkap/2-11-surat-jalan.png)

### 2.12 ADMIN: tagih pelanggan

1. Di Surat Jalan tadi, klik **Buat**, pilih **Invoice Penjualan**.
2. Periksa jumlah dan harganya. **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.

**Hasilnya:** Total Akhir **Rp500.000**, status **Belum Dibayar**. Angka di nomor invoice sama dengan angka di nomor Surat Jalan.

![Invoice dibuat dari Surat Jalan.](latihan-lengkap/2-12-invoice.png)

### 2.13 ADMIN: terima uang

1. Di Invoice tadi, klik **Buat**, pilih **Pembayaran**.
2. Jumlah Dibayar terisi sendiri 500.000. Pastikan **Akun Dibayar Ke** berisi `Cash - CPL`.
3. **Simpan**, tambah foto bukti bayar, **Konfirmasi**, **Ya**.

**Hasilnya:** buka lagi invoicenya, statusnya menjadi **Dibayar**.

![Pembayaran dari pelanggan.](latihan-lengkap/2-13-pembayaran.png)

### 2.14 ADMIN: cek daftar penjualan

1. Buka menu **Daftar Penjualan**. Isi Pelanggan `Toko Latihan`.
2. Geser ke kanan sampai kolom **Belum dibayar**.

**Hasilnya:** satu baris: Qty 20, Jumlah **500.000**, Belum dibayar **0**. Satu pesanan sudah selesai dari awal sampai lunas.

![Semua penjualan bulan ini ada di sini.](latihan-lengkap/2-14-daftar-penjualan.png)

## Bagian 3. Kalau ada yang berubah atau salah

Stok sebelum mulai bagian ini: biji PP 18,4 Kg, plastik 48, ember 0.

### 3.1 ADMIN: pelanggan mengubah jumlah

1. Buat **Pesanan Penjualan** baru. Pelanggan `Toko Latihan Bandung`, Tanggal pengiriman besok.
2. Kode Barang `LAT-EMBER`, Qty `10`. Harganya terisi sendiri **24.000**, dari Harga Latihan.
3. **Simpan**, tambah foto, **Konfirmasi**, **Ya**. Totalnya Rp240.000.
4. Pelanggan menelepon, minta 15. Klik **Ubah Barang**.
5. Ganti Qty dari `10` menjadi `15`, klik **Perbarui**.

**Hasilnya:** Total Akhir **Rp360.000**. Pesanannya tidak perlu dibatalkan.

![Ubah Barang, tanpa membatalkan pesanan.](latihan-lengkap/3-1-ubah-barang.png)

### 3.2 ADMIN: perintah untuk 15 ember

1. Di pesanan itu, klik **Buat**, pilih **Perintah Produksi (WO)**.
2. Centang `LAT-EMBER`, klik **Buat**, klik nomornya.
3. Mesin `Mesin 05`. **Simpan**, **Konfirmasi**, **Ya**.

**Hasilnya:** Jumlah yang Dibuat **15**, status **Belum Mulai**.

### 3.3 OPERATOR: salah ketik angka

1. Buka **Input Harian**, cari kotak Ember Latihan yang jumlahnya 15.
2. Di Shift 1 hari ini, ketik `9`, tekan Enter. TOTAL menjadi 9.
3. Ternyata yang benar 6. Klik angka 9, ganti menjadi `6`, tekan Enter.

**Hasilnya:** TOTAL **6**. Stok ikut dibetulkan: ember 6, biji PP **16,6 Kg**, plastik **47,4**.

![Ketik angka yang benar di atas angka yang salah.](latihan-lengkap/3-3-betulkan-angka.png)

> **Catatan.** Angka bergaris bawah tidak bisa diganti di sini. Klik angkanya, lalu betulkan di Hasil Produksi: **Batalkan**, **Perbaiki**, **Simpan**, **Konfirmasi**.

### 3.4 ADMIN: mesin rusak, pindah mesin

1. Buka Perintah Produksi 15 ember tadi.
2. Ganti **Mesin** dari `Mesin 05` menjadi `Mesin 08`.
3. Klik **Perbarui**.

**Hasilnya:** Mesin **Mesin 08**. Enam ember yang sudah jadi tetap tercatat di Mesin 05.

![Mesin masih bisa diganti selama perintahnya belum selesai.](latihan-lengkap/3-4-pindah-mesin.png)

> **Penting.** Hanya mesin yang ada di Kapasitas Mesin untuk barang itu yang bisa dipilih. Karena itu di 1.8 Mesin 08 ikut diisi.

### 3.5 ADMIN: hentikan sebentar, lalu buka lagi

1. Di perintah yang sama, klik **Status**, pilih **Hentikan**. Tutup pesan yang muncul.
2. OPERATOR memuat ulang Input Harian. Angka di kotak itu tidak bisa diketik.
3. ADMIN klik **Status**, pilih **Buka Lagi**. Tutup lagi pesannya.

**Hasilnya:** status menjadi **Dihentikan**, lalu kembali **Sedang Jalan**.

![Perintah yang dihentikan tidak menerima hasil.](latihan-lengkap/3-5-hentikan.png)

### 3.6 OPERATOR: selesaikan sisanya

1. Muat ulang **Input Harian**.
2. Di Shift 2 hari ini, ketik `9`, tekan Enter.

**Hasilnya:** TOTAL **15**, **CLOSE/DONE**. Stok: ember **15**, biji PP **13,9 Kg**, plastik **46,5**.

### 3.7 ADMIN: kirim sebagian

1. Buka pesanan Toko Latihan Bandung. Klik **Buat**, pilih **Surat Jalan (DO)**.
2. Ganti Qty dari `15` menjadi `10`.
3. **Simpan**, **Konfirmasi**, **Ya**.

**Hasilnya:** stok ember tinggal **5**. Pesanannya masih terbuka. Sisanya dibuatkan Surat Jalan lagi di 3.10.

![Kecilkan Qty kalau yang dikirim baru sebagian.](latihan-lengkap/3-7-kirim-sebagian.png)

### 3.8 ADMIN: bayar sebagian

1. Di Surat Jalan 10 ember tadi, klik **Buat**, pilih **Invoice Penjualan**. **Simpan**, **Konfirmasi**, **Ya**. Totalnya Rp240.000.
2. Klik **Buat**, pilih **Pembayaran**. Ganti Jumlah Dibayar menjadi `100000`.
3. **Simpan**, tambah foto, **Konfirmasi**, **Ya**. Buka lagi invoicenya: statusnya **Dibayar Sebagian**, sisanya Rp140.000.
4. Pelanggan membayar sisanya. Di invoice itu, klik **Buat**, pilih **Pembayaran**. Jumlahnya terisi sendiri 140.000.
5. **Simpan**, tambah foto, **Konfirmasi**, **Ya**.

**Hasilnya:** status invoice **Dibayar**.

![Sisa yang belum dibayar tetap tercatat.](latihan-lengkap/3-8-bayar-sebagian.png)

### 3.9 ADMIN: kirim ke Gudang Pluit

1. Buka menu **Mutasi Stok**, klik **Kirim ke Gudang Pluit**. Kedua gudangnya terisi sendiri.
2. Di tabel Barang: Kode Barang `LAT-EMBER`, Qty `5`.
3. **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.

**Hasilnya:** ember di Gudang Barang Jadi **0**, di Gudang Pluit **5**. Jumlah seluruhnya tetap 5.

![Pindah gudang tidak mengubah jumlah stok.](latihan-lengkap/3-9-pluit.png)

### 3.10 ADMIN: kirim sisanya dari Pluit

1. Buka pesanan Toko Latihan Bandung. Klik **Buat**, pilih **Surat Jalan (DO)**. Qty terisi 5.
2. Ganti **Gudang Asal** menjadi `Gudang Pluit - CPL`.
3. **Simpan**, **Konfirmasi**, **Ya**.
4. Klik **Buat**, pilih **Invoice Penjualan**. **Simpan**, **Konfirmasi**, **Ya**. Jangan dibayar dulu.
5. Buka **Daftar Penjualan**, isi Pelanggan `Toko Latihan Bandung`.

**Hasilnya:** stok ember **0**. Di Daftar Penjualan ada dua baris: 240.000 dan 120.000. Jumlah seluruhnya **360.000**, Belum dibayar **120.000**.

![Invoice yang belum dibayar langsung kelihatan.](latihan-lengkap/3-10-belum-dibayar.png)

### 3.11 ADMIN: dokumen resmi ternyata salah

1. Buat **Pesanan Penjualan** untuk `Toko Latihan`, Tanggal pengiriman besok: `LAT-EMBER`, Qty `4`. **Simpan**, tambah foto, **Konfirmasi**, **Ya**. Totalnya Rp100.000.
2. Seharusnya 6. Klik **Batalkan**, **Ya**.
3. Klik **Perbaiki**. Muncul salinannya. Ganti Qty menjadi `6`.
4. **Simpan**, tambah foto lagi kalau belum ada, **Konfirmasi**, **Ya**. Totalnya **Rp150.000**.
5. Pelanggan tidak jadi pesan. Klik **Batalkan**, **Ya**.

**Hasilnya:** nomor salinannya berakhiran `-1`. Kedua dokumen berstatus **Dibatalkan**, stok tidak berubah.

![Sesudah dibatalkan, tombol Perbaiki muncul.](latihan-lengkap/3-11-perbaiki.png)

> **Penting.** Batalkan dari yang paling akhir: Pembayaran, lalu Invoice, lalu Surat Jalan, baru Pesanan. Jangan membuat dokumen kedua untuk menutupi yang salah, nanti stok dan tagihan terhitung dua kali.

### 3.12 ADMIN: bahan masuk tanpa pesanan

Pemasok memberi tambahan 5 Kg, tanpa Pesanan Pembelian.

1. Buka menu **Mutasi Stok**, klik **Tambah Mutasi Stok**.
2. Jenis Mutasi `Barang Masuk`, Gudang Tujuan Bawaan `Gudang Bahan Baku - CPL`.
3. Di tabel Barang: Kode Barang `LAT-PP`, Qty `5`, Harga Dasar `15000`.
4. **Simpan**, tambah foto, **Konfirmasi**, **Ya**.

**Hasilnya:** stok biji PP dari 13,9 menjadi **18,9 Kg**.

![Barang Masuk juga butuh foto.](latihan-lengkap/3-12-barang-masuk.png)

> **Penting.** Kalau ada Pesanan Pembelian, pakai **Penerimaan Barang**, bukan cara ini.

### 3.13 ADMIN: stok opname

Hasil hitung di gudang: plastik tinggal 45, padahal di aplikasi 46,5.

1. Buka menu **Stok Opname**, klik **Tambah Stok Opname**.
2. Tujuan `Stok Opname`.
3. Di tabel Barang: Kode Barang `LAT-PLASTIK`, Gudang `Gudang Bahan Baku - CPL`, Qty `45`, Nilai per Satuan `500`.
4. **Simpan**, **Konfirmasi**, **Ya**.

**Hasilnya:** stok plastik **45**. Yang diketik adalah jumlah hasil hitung, bukan selisihnya.

![Ketik jumlah hasil hitungan.](latihan-lengkap/3-13-opname.png)

### 3.14 ADMIN: pesanan Seal Cap, harga ikut mesin

1. Buat **Pesanan Penjualan** baru. Pelanggan `PT. Empat Putra Pangestu`, Tanggal pengiriman besok.
2. Di tabel Barang: Kode Barang `SEAL-CAP-SKI-BRU`, Mesin `Mesin 04`, Qty `1000`.
3. **Simpan**. Totalnya **Rp24.000**, karena harga di Mesin 04 adalah 24 per Pcs.
4. Ganti Mesin menjadi `Mesin 14`. Tunggu harganya berubah, lalu **Simpan**.

**Hasilnya:** harga menjadi 23 dan totalnya **Rp23.000**. Biarkan sebagai draf, jangan dikonfirmasi.

![Mesin dipilih dulu, harganya mengikuti.](latihan-lengkap/3-14-seal-cap.png)

## Bagian 4. Pekerjaan lainnya

Stok sebelum mulai bagian ini: biji PP 18,9 Kg, plastik 45, ember 0.

### 4.1 ADMIN: catat biaya

1. Buka **Biaya Bulanan**. Tulis angka **Total** paling bawah di kertas.
2. Buka **Catatan Biaya**, klik **Tambah Catatan Biaya**. Kategori `Lainnya`, Jumlah `50000`, Ulangi `Sekali`, Catatan `LAT biaya sekali`.
3. **Simpan**, tambah foto nota, **Konfirmasi**, **Ya**.
4. Tambah satu lagi. Kategori `Lainnya`, Jumlah `100000`, Ulangi `Tiap bulan`, Sampai **tanggal terakhir bulan ini**, Catatan `LAT biaya bulanan`. **Simpan**, **Konfirmasi**, **Ya**. Tidak perlu foto.
5. Buka lagi **Biaya Bulanan**, lalu klik **↻** di atas laporannya supaya angkanya baru.

**Hasilnya:** Total naik tepat **Rp150.000**.

![Biaya sebulan, termasuk pigmen dan kemasan yang terpakai.](latihan-lengkap/4-1-biaya.png)

> **Catatan.** Pilihan **Per shift mesin** dipakai untuk upah operator: dihitung sendiri dari jumlah shift yang jalan. Kalau Gaji Operator sudah ada di daftar, jangan dibuat lagi.

### 4.2 ADMIN: impor pelanggan, pemasok, dan bahan

Caranya sama untuk semuanya: buka menu **Impor dari Excel**, klik jenisnya, **Unduh template**, isi di Excel, simpan, **Pilih file**, **Unggah**, periksa hasilnya, lalu klik **Simpan 1 baris**.

1. Jenis **Pelanggan**. Isi satu baris: Nama Pelanggan `Toko Latihan Impor`, Telepon `081200000001`, Alamat `Jl. Latihan 1`, Kota `Bandung`, Daftar Harga `Harga Latihan`.
2. Jenis **Pemasok**. Isi satu baris: Nama Supplier `Pemasok Latihan Impor`, Telepon `081200000002`, Alamat `Jl. Latihan 2`, Kota `Jakarta`.
3. Jenis **Bahan dan kemasan**. Isi satu baris: Kode Barang `LAT-TALI`, Nama Barang `Tali Latihan`, Grup `Kemasan`, Satuan `Buah`.

**Hasilnya:** setiap file menunjukkan **Baru: 1**, lalu **Tersimpan: 1 baris**.

![Periksa dulu, baru simpan.](latihan-lengkap/4-2-impor.png)

> **Tips.** Kolom Telepon di Excel dijadikan **Text** dulu, supaya angka 0 di depan tidak hilang.

### 4.3 ADMIN: impor harga, stok, dan kapasitas mesin

1. **Impor dari Excel**, jenis **Harga jual**. Templatenya sudah berisi semua barang. Di baris `LAT-EMBER`, isi Harga Baru `26000`. Baris lain biarkan. Pilih filenya: **Berubah: 1**, yang lain **Dilewati**. Klik **Simpan 1 baris**.
2. Jenis **Hitungan stok**. Di baris `LAT-PP` Gudang Bahan Baku, Stok di Aplikasi tertulis 18,9. Isi Jumlah Hitungan `18`. Pilih filenya, klik **Simpan 1 baris**.
3. Klik nomor dokumen yang muncul. Itu masih draf. **Konfirmasi**, **Ya**.
4. Buat file Excel baru dengan judul kolom: `Kode Barang`, `Mesin`, `Waktu Siklus`, `Kavitas`, `Berat`, `Bahan`. Isi baris keduanya: `LAT-EMBER`, `Mesin 03`, `30`, `1`, `300`, `LAT-PP`.
5. Buka **Kapasitas Mesin**, klik **Impor dari Excel**. Lampirkan filenya, klik **Pratinjau**, lalu **Terapkan**.

**Hasilnya:** harga normal Ember Latihan **Rp26.000**, stok biji PP **18 Kg**, dan muncul **Resep dibuat: 1** untuk Mesin 03.

![Hitungan stok dari Excel masih harus dikonfirmasi.](latihan-lengkap/4-3-impor-stok.png)

> **Catatan.** Harga baru hanya berlaku untuk pesanan berikutnya. Pesanan lama tidak berubah.

### 4.4 ADMIN: riwayat, perkiraan, dan lama produksi

1. Buka **Lama Produksi Barang**, klik **Tambah**. Kode Barang `LAT-EMBER`, Kapasitas `1440`. Di tab **Waktu Pembelian**, Waktu Buffer `1`. **Simpan**.
2. Buka alamat `https://erp-delta.usaha.ai/desk/sales-history`. Halaman ini tidak ada di menu, karena jarang dipakai. Buat tiga data, satu untuk tiap bulan dari **tiga bulan terakhir yang sudah lewat penuh**: Barang `LAT-EMBER`, Bulan tanggal 1 bulan itu, Qty `300`, `330`, dan `360`.
3. Buka **Perkiraan Penjualan**, klik **Tambah**. Dari Tanggal **tanggal 1 bulan ini**, Frekuensi `Bulanan`, Jumlah Minggu / Bulan `1`, Pilih Barang `LAT-EMBER`, lalu klik **Selesai** di bawah daftarnya. **Simpan**.
4. Klik **Isi dari Riwayat**. Tutup pesannya. **Konfirmasi**, **Ya**.
5. Buka **Siap Order**, cari `LAT-EMBER`.

**Hasilnya:** perkiraan **330**, yaitu rata-rata 300, 330, dan 360. Di Siap Order: Perkiraan Bulan Ini 330, Sudah Dipesan Bulan Ini 35, **Kurang 295**, Lama Produksi 1,2 hari, status **Telat**.

![Kurang = perkiraan 330 dikurangi 35 yang sudah dipesan.](latihan-lengkap/4-4-perkiraan.png)

> **Catatan.** Contoh: kalau sekarang Desember, tiga bulannya September, Oktober, dan November. Statusnya Telat karena barangnya dibutuhkan hari ini, padahal membuatnya perlu waktu.

> **Peringatan.** Angka 295 hanya cocok kalau Bagian 2 dan 3 dikerjakan di bulan yang sama dengan langkah ini.

### 4.5 ADMIN dan OPERATOR: Kalender Shift

1. ADMIN buka **Kalender Shift**. Kalendernya mulai **Januari 2027** dan khusus Mesin 04 dan Mesin 14.
2. Klik salah satu tanggal. Ganti **Group A** ke pilihan lain, isi Catatan `LAT Budi diganti Andi`, **Simpan**. Tanggal itu sekarang bertanda.
3. OPERATOR buka **Kalender Shift**. Perubahannya kelihatan, tetapi tanggalnya tidak bisa diklik.
4. ADMIN klik tanggal itu lagi, klik **Pakai jadwal default**, **Simpan**.

**Hasilnya:** tanda di tanggal itu hilang, jadwalnya kembali seperti semula.

![Klik tanggalnya untuk mengganti jadwal.](latihan-lengkap/4-5-kalender.png)

> **Peringatan.** **Kembali ke default** di atas kalender menghapus semua perubahan sebulan. Jangan dipakai kalau hanya satu tanggal yang salah.

### 4.6 ADMIN: pengguna baru

1. Buka menu **Pengguna**, klik **Tambah Pengguna**.
2. Email `latihan.operator@example.com`, Nama Depan `Latihan Operator`, Profil Peran `Produksi`. Klik **Selesai** di bawah daftarnya.
3. Di **Isi Password Baru**, ketik password buatan sendiri: minimal 8 karakter, beberapa kata ditambah angka. **Simpan**.
4. Cari `Latihan Operator` di daftar **Pengguna** dan buka lagi. Di tab **Peran & Izin**, Profil Perannya `Produksi`.

**Hasilnya:** akunnya ada di daftar, statusnya aktif. Di aplikasi asli, akun seperti ini hanya melihat menu pabrik, misalnya Input Harian dan Lantai Produksi.

> **Catatan.** Akun yang dibuat di Mode Latihan tidak bisa dipakai untuk masuk. Akun untuk masuk selalu dibuat di aplikasi asli.

![Operator memakai Profil Peran Produksi.](latihan-lengkap/4-6-pengguna.png)

### 4.7 ADMIN: alasan reject baru

1. Buka alamat `https://erp-delta.usaha.ai/desk/reject-reason`. Halaman ini tidak ada di menu.
2. Klik **Tambah Alasan Reject**. Alasan `LAT Goresan`. **Simpan**.

**Hasilnya:** `LAT Goresan` langsung bisa dipilih operator waktu mencatat reject.

![Alasan reject yang dipakai operator.](latihan-lengkap/4-7-alasan.png)

### 4.8 ADMIN: cek yang belum lengkap

1. Buka **Data Belum Lengkap**. Isi Barang `LAT-TALI`: tertulis **Stok kosong**, karena baru didaftarkan dan belum pernah dibeli. Tautan di kolom **Cara membetulkan** membuka tempat untuk membetulkannya.
2. Buka **Dokumen Tanpa Lampiran**. Dua Surat Jalan Toko Latihan Bandung ada di situ.
3. Klik salah satu nomornya. Terbuka panel di kanan. Klik panah **↗** di panel itu untuk membuka halamannya, lalu tambah foto surat jalan yang sudah ditandatangani.
4. Buka lagi **Dokumen Tanpa Lampiran**, lalu klik **↻** di atas laporannya.

**Hasilnya:** Surat Jalan yang sudah ada fotonya hilang dari daftar.

![Dokumen yang fotonya belum masuk.](latihan-lengkap/4-8-tanpa-lampiran.png)

### 4.9 ADMIN: telusuri stok dan resep

1. Buka **Kartu Stok**. Dari Tanggal: hari Anda mengerjakan Bagian 2. Sampai Tanggal: hari ini. Barang `LAT-PP`.
2. Baca semua keluar masuknya: masuk 25, lalu keluar setiap ada hasil produksi, masuk 5, lalu opname.
3. Buka **Resep Produk (BOM)**, cari `LAT-EMBER`.

**Hasilnya:** saldo terakhir biji PP **18 Kg**. Ada tiga resep untuk Ember Latihan, satu untuk tiap mesin: Mesin 05, Mesin 08, dan Mesin 03.

![Setiap keluar masuk bahan ada catatannya.](latihan-lengkap/4-9-kartu-stok.png)

### 4.10 ADMIN: ambil ke Excel dan PDF

1. Buka daftar **Pesanan Penjualan**. Centang dua pesanan, klik **Tindakan**, pilih **Ekspor**. Ganti **Tipe file** menjadi `Excel`, klik **Ekspor 2 catatan**.
2. Buka **Daftar Penjualan**, klik **⋯** di kanan atas, pilih **Ekspor**, lalu **Unduh**.
3. Buka satu Pesanan Penjualan, klik ikon printer. Klik **Lewati** kalau kotak **Masukkan Detail Perusahaan** muncul lagi. Pilih Format Cetak `PO Samuel`.
4. Klik **Cetak**. Di jendela cetak browser, pilih **Simpan sebagai PDF**.

**Hasilnya:** ada dua file Excel dan satu file PDF di folder unduhan.

![Tampilan cetak pesanan.](latihan-lengkap/4-10-cetak.png)

### 4.11 OPERATOR: cetak dan ambil Input Harian

1. Buka **Input Harian**. Klik **‹** untuk minggu sebelumnya, lalu **Minggu ini** untuk kembali.
2. Di pilihan mesin, pilih `Mesin 08`. Hanya kotak mesin itu yang tampil. Kembalikan ke **Semua mesin**.
3. Klik **Excel** untuk mengunduh, atau **Cetak** untuk mencetak.

**Hasilnya:** file Excel berisi angka yang sama dengan di layar.

### 4.12 ADMIN dan OPERATOR: bahasa dan password

1. **Bahasa:** di **Beranda**, klik nama Anda di kanan atas, pilih **English**. Ganti lagi ke **Bahasa Indonesia** dengan cara yang sama.
2. **Password:** di **Beranda**, klik nama Anda di kanan atas, pilih **Pengaturan**. Di bagian **Profil** ada tombol **Ganti Password**. Di Mode Latihan cukup dilihat lalu ditutup: password untuk masuk hanya bisa diganti di aplikasi asli.

**Hasilnya:** tulisan aplikasi kembali berbahasa Indonesia.

### 4.13 ADMIN: tanya asisten

Kalau tombol tanya biru tidak ada di kanan bawah, asisten belum dipasang di Mode Latihan. Lewati langkah ini.

1. Klik tombol tanya biru di kanan bawah.
2. Tanya cara: `Cara mencatat reject?`
3. Tanya data: `Berapa stok Ember Latihan sekarang?` Kalau muncul tombol **Unduh Excel** atau **Unduh PDF**, coba klik.

**Hasilnya:** yang pertama dijawab dengan langkah-langkah, yang kedua dengan stok ember: **0** di Gudang Barang Jadi dan **2** di Gudang Reject. Asisten hanya membaca data, tidak bisa mengubahnya.

![Tulis pertanyaannya di kotak bawah.](latihan-lengkap/4-13-asisten.png)

> **Penting.** Jawaban asisten dibuat AI dan bisa salah. Cocokkan angka penting dengan laporannya.

## Bagian 5. Tanda sudah bisa

Kerjakan sendiri tanpa melihat langkahnya. Beri centang kalau berhasil.

### Admin

| Sudah | Yang dikerjakan sendiri |
|---|---|
| ☐ | Menambah satu produk lengkap dengan kemasan, harga, dan resepnya |
| ☐ | Membuat harga khusus untuk satu pelanggan |
| ☐ | Membuat pesanan dengan foto sampai dikonfirmasi |
| ☐ | Memesan bahan dan mencatat bahan yang datang |
| ☐ | Membuat Perintah Produksi sampai operator bisa mengisinya |
| ☐ | Membuat Surat Jalan, Invoice, dan Pembayaran sampai lunas |
| ☐ | Mengirim dan menerima pembayaran sebagian |
| ☐ | Mengubah jumlah pesanan, dan membatalkan lalu memperbaiki dokumen |
| ☐ | Memindahkan pekerjaan ke mesin lain |
| ☐ | Mengirim barang ke Gudang Pluit dan membetulkan stok lewat Stok Opname |
| ☐ | Mencatat biaya dan membaca Biaya Bulanan |
| ☐ | Mengimpor satu file Excel |
| ☐ | Menambah pengguna baru untuk operator |
| ☐ | Menjelaskan beda **Simpan** dan **Konfirmasi** |

### Operator

| Sudah | Yang dikerjakan sendiri |
|---|---|
| ☐ | Masuk, mengganti bahasa, dan keluar |
| ☐ | Mengganti status mesin di Lantai Produksi |
| ☐ | Mengisi nama teknisi sebelum mengetik angka |
| ☐ | Mengetik hasil Shift 1 dan Shift 2 di kotak yang benar |
| ☐ | Mencatat reject dengan alasannya, sesudah barang bagus shift itu |
| ☐ | Membetulkan angka yang salah ketik |
| ☐ | Menjelaskan arti CLOSE/DONE dan angka bergaris bawah |
| ☐ | Membaca Rencana vs Aktual untuk hari ini |
| ☐ | Tahu kapan harus memanggil Admin: bahan kurang, mesin kosong, atau perintah belum ada |

### Yang sering ditolak aplikasi

| Yang ditolak | Biasanya karena | Yang dilakukan |
|---|---|---|
| Konfirmasi | Foto belum ada di **Lampiran** | Tambah foto, lalu Konfirmasi lagi |
| Surat Jalan | Stok kurang atau **Gudang Asal** salah | Cek **Saldo Stok** |
| Input Harian | Bahan atau kemasan di Gudang Bahan Baku kurang | Admin mencatat barang masuknya dulu |
| Input Harian | Jumlahnya terlalu jauh di atas perintah | Cek angkanya, lebihnya paling banyak 10% |
| Batalkan | Sudah ada dokumen sesudahnya | Batalkan yang paling akhir dulu |
| Pesanan Seal Cap | **Mesin** di baris barang belum diisi | Pilih mesinnya |

## Bagian 6. Mengulang latihan

Cara paling mudah: minta developer mengosongkan data latihannya, lalu mulai lagi dari 1.1. Kalau orang lain masih latihan, jangan dikosongkan. Tambahkan angka di belakang semua kode dan nama:

| Pertama kali | Kedua kali | Ketiga kali |
|---|---|---|
| `LAT-PP` | `LAT-PP-2` | `LAT-PP-3` |
| `LAT-PLASTIK` | `LAT-PLASTIK-2` | `LAT-PLASTIK-3` |
| `LAT-EMBER` | `LAT-EMBER-2` | `LAT-EMBER-3` |
| `Ember Latihan` | `Ember Latihan 2` | `Ember Latihan 3` |
| `Toko Latihan` | `Toko Latihan 2` | `Toko Latihan 3` |
| `Harga Latihan` | `Harga Latihan 2` | `Harga Latihan 3` |
| `latihan.operator@example.com` | `latihan.operator2@example.com` | `latihan.operator3@example.com` |

1. Pakai angka yang sama dari awal sampai akhir, juga untuk nama lain yang ada tulisan Latihan atau LAT.
2. Semua angka di **Hasilnya** tetap sama, karena barangnya baru dan stoknya mulai dari kosong.
3. Jangan mengetik kode `LAT-` di aplikasi asli.
4. Selesai latihan? Minta developer mematikan **Mode Latihan** di akun Anda, lalu masuk lagi.

> **Tips.** Cukup mengulang satu bagian? Bagian 2 butuh Bagian 1 dengan kode baru. Bagian 3 butuh Bagian 2. Di Bagian 4, langkah 4.5, 4.7, dan 4.10 sampai 4.13 bisa dikerjakan sendiri-sendiri.
