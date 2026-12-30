---
judul: Manual Operator Produksi
aplikasi: ERP Internal PT Delta Anugrah
peran: Produksi
versi: v0.0.7
edisi: Edisi 2, Desember 2026
---

# Manual Operator Produksi

**ERP Internal PT Delta Anugrah**

| | |
|---|---|
| Untuk | Operator dan petugas pabrik dengan akun **Produksi** |
| Isi | Semua halaman dan tombol yang bisa dipakai akun Produksi |
| Edisi | Edisi 2, Desember 2026 |

> **Cara memakai buku ini.** Baru pertama kali? Baca Bab 1 sampai 5, sambil dicoba. Sudah biasa? Buka Bab 13 kalau ada
> masalah, dan Bab 12 untuk daftar pekerjaan tiap shift.

---

## Daftar isi

1. [Tugas Anda di aplikasi](#1-tugas-anda-di-aplikasi)
2. [Masuk, bahasa, password, dan keluar](#2-masuk-bahasa-password-dan-keluar)
3. [Beranda dan enam tombolnya](#3-beranda-dan-enam-tombolnya)
4. [Input Harian: mencatat barang bagus](#4-input-harian-mencatat-barang-bagus)
5. [Lantai Produksi: status mesin](#5-lantai-produksi-status-mesin)
6. [Mencatat reject](#6-mencatat-reject)
7. [Membetulkan Hasil Produksi](#7-membetulkan-hasil-produksi)
8. [Perintah Produksi](#8-perintah-produksi)
9. [Rencana vs Aktual](#9-rencana-vs-aktual)
10. [Kalender Shift dan Kapasitas Mesin](#10-kalender-shift-dan-kapasitas-mesin)
11. [Memakai HP atau tablet](#11-memakai-hp-atau-tablet)
12. [Daftar pekerjaan tiap shift](#12-daftar-pekerjaan-tiap-shift)
13. [Kalau ada masalah](#13-kalau-ada-masalah)
14. [Daftar istilah](#14-daftar-istilah)
15. [Siapa yang dihubungi](#15-siapa-yang-dihubungi)

---

## 1. Tugas Anda di aplikasi

Aplikasi ini menggantikan lembar Excel harian. Tugas Anda ada tiga:

| Tugas | Kapan | Di halaman |
|---|---|---|
| Mencatat jumlah **barang bagus** | Akhir shift | **Input Harian** |
| Mencatat **barang cacat** (reject) | Kalau ada, sesudah barang bagus dicatat | **Hasil Produksi** |
| Mengganti **status mesin** | Setiap mesin jalan, rusak, atau berhenti | **Lantai Produksi** |

Dari angka yang Anda ketik, aplikasi menghitung sendiri stok barang jadi dan bahan yang terpakai. Jadi angkanya harus
benar.

### Yang boleh dan yang tidak

| Boleh Anda kerjakan | Hanya boleh dilihat | Dikerjakan Admin |
|---|---|---|
| Mengisi Input Harian | Perintah Produksi | Membuat Perintah Produksi |
| Mencatat reject | Rencana vs Aktual | Mengisi atau memindah mesin di perintah |
| Membetulkan hasil yang salah | Kalender Shift | Mengaktifkan mesin yang tidak dipakai |
| Mengganti status mesin | Kapasitas Mesin | Mencatat bahan yang datang |

Penjualan, pembelian, stok gudang, dan harga tidak ada di menu Anda. Itu bukan kesalahan aplikasi.

---

## 2. Masuk, bahasa, password, dan keluar

### 2.1 Masuk

1. Buka alamat aplikasi dari Admin di browser, misalnya Chrome.
2. Isi kotak **Email** dan **Password** dari Admin.
3. Klik **Lanjutkan**. Halaman **Beranda** terbuka.

![Halaman masuk: isi email dan password.](gambar/op-01-login.png)

Tulisan kecil di bawah kotak masuk, misalnya `v0.0.7`, adalah nomor versi aplikasi. Sebutkan nomor ini waktu melapor
masalah.

![Nomor versi di bawah kotak masuk.](gambar/op-02-login-versi.png)

> **Lupa password?** Minta Admin menggantinya. Aplikasi tidak mengirim email.

### 2.2 Mengganti bahasa

Buku ini memakai tulisan bahasa Indonesia. Kalau layar Anda berbahasa Inggris:

1. Di **Beranda** (Home), klik **nama Anda** di kanan atas.
2. Klik **Bahasa Indonesia**. Halaman terbuka lagi dalam bahasa Indonesia.

![Klik nama Anda di kanan atas untuk membuka menu akun.](gambar/op-04-ganti-bahasa.png)

### 2.3 Mengganti password

Ganti password dari Admin dengan password Anda sendiri.

1. Di **Beranda**, klik **nama Anda** di kanan atas, lalu **Pengaturan**.
2. Di bagian **Profil**, klik **Ganti Password**.
3. Ketik password baru di **Isi Password Baru**.
4. Biarkan centang **Keluar dari semua perangkat setelah mengubah password**.
5. Klik **Ganti Password**. Muncul tulisan "Password diganti".

![Pengaturan, bagian Profil.](gambar/op-05-pengaturan-profil.png)

![Isi password baru, lalu klik Ganti Password.](gambar/op-06-ubah-sandi.png)

> **Tips.** Password yang terlalu gampang ditolak. Pakai beberapa kata ditambah angka.

### 2.4 Keluar

Di **Beranda**, klik **nama Anda** di kanan atas, lalu **Keluar**.

> **Peringatan.** Selalu keluar kalau komputer atau tablet dipakai bergantian. Semua yang dicatat memakai nama akun yang
> sedang masuk. Jangan pinjamkan password.

---

## 3. Beranda dan enam tombolnya

Beranda adalah halaman pertama sesudah masuk. Isinya enam tombol besar.

![Beranda akun Produksi.](gambar/op-08-beranda-produksi.png)

| Tombol | Gunanya | Bab |
|---|---|---|
| **Input Harian** | Mencatat barang bagus tiap shift | 4 |
| **Lantai Produksi** | Melihat semua mesin dan mengganti statusnya | 5 |
| **Perintah Produksi (WO)** | Melihat barang apa yang harus dibuat, di mesin mana | 8 |
| **Rencana vs Aktual** | Melihat target dan hasilnya | 9 |
| **Kalender Shift** | Melihat siapa masuk dan siapa libur | 10 |
| **Kapasitas Mesin** | Melihat kecepatan dan bahan tiap mesin | 10 |

Beberapa tombol menunjukkan angka:

- **Input Harian:** "Kemarin sudah lengkap", atau "1 shift kemarin belum diisi". Kalau belum diisi, isi dulu (Bab 4.6).
- **Lantai Produksi:** jumlah mesin yang sedang jalan.
- **Perintah Produksi (WO):** jumlah perintah yang sedang jalan.

### 3.1 Menu kiri dan kembali ke Beranda

Di halaman lain, enam tombol yang sama ada di menu sebelah kiri. Klik **Beranda** di paling atas untuk kembali.

![Menu kiri akun Produksi.](gambar/op-07-menu-kiri.png)

### 3.2 Tombol tanya

Kalau di kanan bawah ada tombol biru bulat bergambar tanda tanya (**Tanya asisten**), itu **Asisten**. Klik, ketik
pertanyaan, lalu tekan Enter. Tanya cara memakai aplikasi, misalnya "Cara mencatat reject?", atau datanya, misalnya "Berapa
hasil bagus tiap mesin bulan ini?".

- Kalau tombolnya tidak ada, asistennya belum dipasang.
- Asisten hanya membaca. Ia tidak bisa mencatat atau mengubah apa pun, dan hanya menjawab data yang boleh Anda lihat.
- Di bawahnya tertulis "Dijawab oleh AI.", jadi bisa salah. Kalau ragu, ikuti buku ini atau tanya Admin.
- Jangan menulis data pelanggan atau harga di sana.
- Satu orang bisa bertanya paling banyak 30 kali dalam satu jam.
- **Obrolan baru** menghapus obrolan. **Tutup** menutup jendelanya.

---

## 4. Input Harian: mencatat barang bagus

### 4.1 Mengenal halamannya

Bentuknya seperti lembar Excel yang lama.

![Halaman Input Harian.](gambar/op-20-input-harian.png)

- **Satu kotak** adalah satu Perintah Produksi: satu barang di satu mesin.
- **Satu baris** adalah satu tanggal. Baris hari ini selalu ada selama perintahnya belum selesai.
- **Shift 1** adalah pukul 08.00 sampai 20.00.
- **Shift 2** adalah pukul 20.00 sampai 08.00.
- **TOTAL** di bawah menjumlah semua barang bagus di kotak itu.

Cara mengenali kotak yang benar:

| Lihat | Artinya |
|---|---|
| **No. PO Pelanggan** atau **No. WO** | Nomor pesanan pelanggan. Kalau tidak ada, nomor perintahnya |
| **PO** | Jumlah yang harus dibuat |
| **Kemasan** | Isi tiap dus, karton, atau kemasan lain |
| Tulisan abu-abu yang bisa diklik | Nama barang. Diklik, perintahnya terbuka |
| **Merk** dan **Warna** | Merek dan warna barang |
| Sel merah muda di kanan | Mesinnya |
| **CLOSE/DONE** warna kuning | Perintahnya sudah selesai |

![Bagian atas satu kotak.](gambar/op-21-kepala-kotak.png)

> **Penting.** Shift 2 dicatat di **tanggal malam itu dimulai**. Shift 2 yang mulai Senin pukul 20.00 dan selesai Selasa
> pukul 08.00 dicatat di baris **Senin**.

### 4.2 Mencari kotaknya

1. Klik pilihan mesin yang bertuliskan **Semua mesin**. Daftarnya terbuka.
2. Ketik nomor mesin di kotak cari, lalu klik mesinnya. Hanya kotak mesin itu yang tampil.
3. Untuk melihat semuanya lagi, pilih **Semua mesin**.

![Pilihan mesin: klik, ketik nomornya, lalu pilih.](gambar/op-49-pilih-mesin.png)

Tombol **‹** dan **›** pindah minggu. **Minggu ini** kembali ke minggu sekarang.

- Perintah yang **belum selesai** selalu tampil, lengkap dengan semua tanggalnya, di minggu mana pun.
- Perintah yang **sudah selesai, dihentikan, atau ditutup** tampil di minggu terakhir perintah itu dicatat. Pakai **‹** untuk
  mencarinya.

![Tombol pindah minggu dan pilihan mesin.](gambar/op-22-minggu-filter.png)

### 4.3 Mengisi nama teknisi

Isi nama **sebelum** mengetik jumlah.

1. **Teknisi Pagi:** ketik nama teknisi Shift 1.
2. **Teknisi Malam:** ketik nama teknisi Shift 2.

![Nama teknisi pagi dan malam.](gambar/op-23-teknisi.png)

Kotaknya sudah berisi nama terakhir yang dipakai. Ganti hanya kalau orangnya beda. Nama itu ikut tersimpan pada setiap
jumlah yang Anda ketik sesudahnya. Tulisan "Minggu ini: ..." menunjukkan semua teknisi yang sudah dicatat minggu itu.

### 4.4 Mengetik jumlah

1. Cari kotak yang benar. Cocokkan **barang** dan **mesinnya**.
2. Di baris tanggal itu, klik kolom **Shift 1** atau **Shift 2**.
3. Ketik jumlah **barang bagus**, misalnya `1250` atau `1.250`.
4. Tekan **Enter**. Jumlahnya tersimpan sendiri. Tidak ada tombol Simpan.

![Ketik jumlahnya, lalu tekan Enter.](gambar/op-24-ketik-angka.png)

**Tanda sudah tersimpan:** angka **TOTAL** berubah dan tidak ada tulisan merah.

![TOTAL ikut bertambah.](gambar/op-25-total-naik.png)

> **Penting.** Isi angka bulat, tanpa koma. Isi barang **bagus** saja. Barang cacat dicatat di Bab 6, sesudah barang
> bagusnya masuk.

### 4.5 Mengisi Keterangan

Tulis kejadian penting, misalnya ganti cetakan, mesin mati, atau bahan terlambat.

1. Isi dulu jumlah barang bagusnya. Tanpa jumlah, keterangan ditolak.
2. Klik kolom **Keterangan** di baris tanggal itu.
3. Ketik, misalnya `Ganti cetakan jam 10`, lalu tekan **Enter**.

![Kolom Keterangan.](gambar/op-26-keterangan.png)

Satu tanggal punya satu keterangan untuk kedua shift. Untuk menghapusnya, kosongkan lalu tekan Enter.

### 4.6 Lupa mencatat hari sebelumnya

1. Di bawah kotak perintahnya, klik **+ Tambah tanggal**.
2. Pilih tanggalnya. Baris baru muncul.
3. Isi jumlahnya seperti biasa.

![+ Tambah tanggal, lalu pilih tanggalnya.](gambar/op-27-tambah-tanggal.png)

Tanggal besok ditolak. Tanggal sebelum perintahnya dibuat juga ditolak.

> **Tips.** Petugas Shift 2 yang mencatat pagi hari: kalau baris kemarin belum ada, tambah dulu tanggal kemarin.

### 4.7 Salah ketik

- **Angkanya salah:** klik angkanya, ketik yang benar, tekan **Enter**. Yang lama diganti sendiri.
- **Seharusnya kosong:** hapus angkanya, tekan **Enter**. Catatannya dibatalkan dan stoknya kembali.

![Mengganti angka yang sudah tersimpan.](gambar/op-28-ganti-angka.png)

Kotak yang sudah **CLOSE/DONE** masih bisa dibetulkan angkanya, tetapi tidak bisa ditambah tanggal baru. Kalau jumlahnya
menjadi kurang, perintahnya jalan lagi.

### 4.8 Angka bergaris bawah

Angka bergaris bawah tidak bisa diketik ulang di halaman ini. Biasanya karena shift itu sudah punya catatan reject. Klik
angkanya untuk membuka formulir **Hasil Produksi**, lalu betulkan di sana (Bab 7).

![Angka bergaris bawah.](gambar/op-29-angka-garis-bawah.png)

### 4.9 Angka ditolak

Kalau ditolak, tulisan merah muncul di bawah kotaknya. Angka itu **belum tersimpan**. Baca tulisannya, betulkan, lalu tekan
Enter lagi. Arti tiap pesan ada di Bab 13.

![Tulisan merah berarti belum tersimpan.](gambar/op-30-pesan-tolak.png)

### 4.10 Cetak dan Excel

- **Cetak** membuka lembar satu minggu di jendela baru, lalu jendela cetak muncul. Kertasnya A4 mendatar.
- **Excel** mengunduh lembar yang sama sebagai file Excel.

![Tombol Cetak dan Excel.](gambar/op-37-cetak-excel.png)

![Hasil cetaknya.](gambar/op-38-halaman-cetak.png)

Isinya selalu semua mesin, walaupun di layar Anda sedang memilih satu mesin saja.

---

## 5. Lantai Produksi: status mesin

### 5.1 Mengganti status mesin

1. Di Beranda, klik **Lantai Produksi**. Tunggu gambarnya muncul.
2. Klik mesinnya di gambar, atau klik barisnya di daftar **Mesin** di kiri.
3. Panel mesin terbuka. Klik status yang benar, misalnya **Masalah**.
4. Warna lampunya berubah. Tidak ada tombol Simpan.
5. Klik **×** untuk menutup panel.

![Panel mesin dengan enam pilihan status.](gambar/op-16-panel-status.png)

![Mesin yang statusnya Masalah.](gambar/op-17-status-masalah.png)

> **Penting.** Begitu mesin jalan lagi, kembalikan ke **Produksi**. Admin melihat layar yang sama.

### 5.2 Enam status mesin

| Status | Dipakai waktu | Lampu |
|---|---|---|
| **Produksi** | Mesin jalan dan membuat barang | Hijau |
| **Persiapan** | Mesin disiapkan, misalnya ganti cetakan | Kuning, berkedip pelan |
| **Menganggur** | Mesin siap, tetapi tidak ada pekerjaan | Kuning diam |
| **Masalah** | Mesin rusak atau berhenti tiba-tiba | Merah berkedip |
| **Pemeliharaan** | Mesin diperbaiki atau dirawat | Biru |
| **Mati** | Mesin dimatikan | Abu-abu gelap |

![Contoh warna lampu mesin.](gambar/op-15-warna-lampu.png)

Status ini hanya tanda. Mengganti status tidak menghentikan mesin yang asli dan tidak mengubah Input Harian.

### 5.3 Membaca layarnya

![Lantai Produksi.](gambar/op-10-lantai-produksi.png)

**Bar atas.** Tanda panah di kiri kembali ke Beranda. Di kanan ada jam. Titik **Live** berarti layar berubah sendiri saat ada
yang mengganti status. Kalau tertulis **Diperbarui** dan jamnya, layar diperbarui tiap satu menit.

![Bar atas.](gambar/op-11-bar-atas.png)

**Kartu angka:**

| Kartu | Artinya |
|---|---|
| **Mesin** | Jumlah semua mesin, dan berapa yang mati |
| **Berjalan** | Mesin yang statusnya Produksi |
| **Masalah** | Mesin yang bermasalah, dan yang sedang dirawat |
| **Perintah Produksi berjalan** | Perintah yang sedang jalan, dan yang belum mulai |
| **Hasil** | Barang bagus yang sudah jadi, dibanding rencananya |

![Kartu angka.](gambar/op-12-kartu-angka.png)

**Daftar Mesin.** Nomor, status, dan barang yang sedang dibuat tiap mesin. Klik judulnya untuk melipat atau membuka.

![Daftar mesin.](gambar/op-13-tabel-mesin.png)

**Perlu perhatian.** Semua mesin yang tidak sedang membuat barang. Yang paling mendesak ada di atas.

![Daftar Perlu perhatian.](gambar/op-14-perlu-perhatian.png)

> **Catatan.** Orang dan barang yang bergerak di gambar hanya animasi. Yang nyata adalah status, perintah, dan angkanya.

### 5.4 Isi panel mesin

Panel juga berisi merek, model, daya jepit, tahun, dan negara pembuat mesin. Di bawahnya ada Perintah Produksi yang sedang
jalan dan jumlah yang sudah jadi.

- Klik **nomor perintahnya** untuk membuka perintah itu.
- Klik **Buka mesin** untuk membuka data mesinnya.

Keduanya hanya untuk dilihat.

### 5.5 Mesin yang tidak dipakai

Mesin yang dinonaktifkan Admin selalu berstatus **Mati**. Kalau statusnya Anda ganti, muncul pesan "Mesin 01 tidak aktif.
Admin bisa mengaktifkannya di menu Mesin." Kalau mesin itu mau dipakai, minta Admin mengaktifkannya.

![Pesan mesin tidak aktif.](gambar/op-18-mesin-tidak-aktif.png)

### 5.6 Memutar dan memperbesar gambar

| Mau apa | Dengan mouse | Dengan jari |
|---|---|---|
| Memutar | Tahan tombol kiri, lalu tarik | Geser dengan satu jari |
| Memperbesar atau memperkecil | Putar roda mouse, atau klik **+** dan **−** | Cubit dengan dua jari |
| Menggeser | Tahan tombol kanan, lalu tarik | Geser dengan dua jari |
| Kembali ke awal | Klik tombol gambar rumah | Ketuk tombol gambar rumah |

![Tombol perbesar, perkecil, dan kembali ke awal.](gambar/op-19-tombol-kamera.png)

Kalau komputernya tidak kuat menampilkan gambar, aplikasi menampilkan tabel mesin biasa.

---

## 6. Mencatat reject

Reject adalah barang cacat. Reject dicatat di formulir **Hasil Produksi**, bukan di Input Harian.

> **Penting.** Urutannya: **barang bagus dulu** di Input Harian, **baru reject**. Kalau reject dicatat lebih dulu, angka shift
> itu terkunci (bergaris bawah) dan barang bagusnya tidak bisa diketik di Input Harian. Kalau sudah terlanjur, lihat Bab 7.2.

### 6.1 Membuka formulirnya

Formulir ini tidak ada di menu.

1. Klik kotak alamat di atas browser.
2. Di belakang alamat aplikasi, tulis `/desk/production-entry`, lalu tekan **Enter**. Contoh: `http://alamat-aplikasi/desk/production-entry`.
3. Klik **Tambah Hasil Produksi** di kanan atas.

![Daftar Hasil Produksi.](gambar/op-31-hasil-produksi-daftar.png)

> **Tips.** Simpan halaman ini sebagai bookmark (tanda bintang di browser), supaya besok tinggal diklik.

### 6.2 Mengisi formulirnya

1. **Perintah Produksi (WO):** klik, ketik nomornya, lalu pilih. **Mesin** terisi sendiri.
2. **Tanggal:** tanggal shift itu. Untuk Shift 2, tanggal malam itu dimulai.
3. **Shift:** pilih **Shift 1** atau **Shift 2**. **Jam Jalan** terisi 12.
4. **Teknisi:** nama orang yang menjalankan mesin.
5. **Jumlah Bagus:** isi `0`, karena barang bagusnya sudah dicatat di Input Harian.
6. Di tabel **Reject**, klik **Tambah Baris**. Pilih **Alasan**, lalu isi **Qty** dengan jumlah barang cacatnya.
7. Alasannya lebih dari satu? Tambah satu baris untuk tiap alasan.

![Bagian atas formulir.](gambar/op-32-form-hasil-atas.png)

![Satu baris untuk satu alasan.](gambar/op-33-tabel-reject.png)

**Jumlah Reject** dihitung sendiri. Alasan yang tersedia antara lain Short Shot, Flashing, Belang / Warna, Pecah / Retak,
Bubble, Sink Mark, dan Lainnya. Kalau memilih **Lainnya**, jelaskan di **Catatan**.

> **Peringatan.** Jangan mengisi barang bagus lagi di sini. Nanti terhitung dua kali.

### 6.3 Simpan, lalu Konfirmasi

1. Klik **Simpan**. Ini masih draf. Stok belum berubah.
2. Periksa sekali lagi.
3. Klik **Konfirmasi**, lalu **Ya**. Sekarang sudah resmi.

![Hasil Produksi yang sudah dikonfirmasi.](gambar/op-34-hasil-terkirim.png)

Sesudah dikonfirmasi:

- Barang reject masuk Gudang Reject dan bahannya ikut dihitung terpakai.
- Reject **tidak** mengurangi sisa perintah. Barang bagusnya tetap harus dibuat sampai cukup.
- Di Input Harian, angka shift itu menjadi bergaris bawah.

---

## 7. Membetulkan Hasil Produksi

Pakai cara ini untuk catatan yang sudah dikonfirmasi: reject yang salah, atau angka bergaris bawah.

### 7.1 Batalkan, lalu Perbaiki

1. Buka catatannya. Bisa lewat daftar Hasil Produksi (Bab 6.1), atau klik angka bergaris bawah di Input Harian.
2. Periksa **Tanggal**, **Shift**, dan jumlahnya. Satu shift bisa punya dua catatan: satu barang bagus, satu reject.
3. Klik **Batalkan**, lalu **Ya**. Stoknya kembali seperti semula.
4. Klik **Perbaiki**. Muncul salinannya.
5. Betulkan isinya. Klik **Simpan**, **Konfirmasi**, lalu **Ya**.

![Tombol Batalkan.](gambar/op-35-batalkan.png)

![Sesudah dibatalkan, tombol Perbaiki muncul.](gambar/op-36-amendemen.png)

> **Peringatan.** Jangan berhenti sesudah langkah 3 kalau catatannya masih diperlukan. Yang sudah dibatalkan tidak dihitung
> lagi.

### 7.2 Terlanjur mencatat reject lebih dulu

1. Di Input Harian, klik angka bergaris bawah di shift itu. Catatan rejectnya terbuka.
2. Klik **Batalkan**, **Ya**, lalu **Perbaiki**.
3. Ganti **Jumlah Bagus** dari `0` menjadi jumlah barang bagusnya. Rejectnya biarkan.
4. Klik **Simpan**, **Konfirmasi**, lalu **Ya**.

Jangan ketik barang bagusnya lagi di Input Harian.

---

## 8. Perintah Produksi

Perintah Produksi (WO) adalah perintah dari Admin untuk membuat sejumlah barang di satu mesin. Anda hanya melihatnya.

1. Di Beranda, klik **Perintah Produksi (WO)**.
2. Klik nomor perintahnya.

![Satu Perintah Produksi.](gambar/op-41-perintah-produksi.png)

| Bagian | Artinya |
|---|---|
| **Barang yang Dibuat** | Barangnya |
| **Jumlah yang Dibuat** | Jumlah yang harus jadi |
| **Qty Sudah Dibuat** | Barang bagus yang sudah dicatat |
| **Mesin** | Mesin tempat membuatnya |

| Status | Artinya | Bisa dicatat hasilnya? |
|---|---|---|
| **Belum Mulai** | Belum ada hasil | Ya |
| **Sedang Jalan** | Sudah ada hasil, belum cukup | Ya |
| **Selesai** | Jumlah bagusnya sudah cukup | Hanya membetulkan angka lama |
| **Dihentikan** | Dihentikan sementara oleh Admin | Tidak |
| **Ditutup** | Ditutup oleh Admin | Tidak |

**Catat Hasil** di bagian atas membuka Input Harian langsung di kotak perintah itu. Klik **Tampilkan semua** untuk melihat
perintah yang lain lagi.

![Tombol Catat Hasil.](gambar/op-42-catat-hasil.png)

- Perintah selesai sendiri kalau barang bagusnya sudah cukup. Anda tidak perlu menutupnya.
- Hasil boleh lebih paling banyak 10% dari jumlah yang diminta.
- Kalau ada catatan oranye, data barangnya belum lengkap. Beri tahu Admin.

---

## 9. Rencana vs Aktual

Laporan ini membandingkan target dengan hasil yang sudah dicatat.

1. Di Beranda, klik **Rencana vs Aktual**. Yang tampil adalah tujuh hari terakhir sampai kemarin.
2. Mau tanggal lain? Ganti dua kotak tanggal di kiri: yang pertama **Dari Tanggal**, yang kedua **Sampai Tanggal**.
3. Mau satu mesin saja? Pilih **Mesin**.
4. Mau susunan lain? Klik kotak **Kelompokkan per**, yang awalnya bertuliskan **Mesin + Hari**. Pilih misalnya **Barang** atau
   **Shift**.

Nama kotak yang sudah terisi tidak terlihat. Arahkan mouse ke kotaknya untuk membaca namanya.

![Pilihan di atas laporan.](gambar/op-39-rva-filter.png)

| Kolom | Artinya |
|---|---|
| **Target** | Jumlah yang direncanakan |
| **Bagus** | Barang bagus yang dicatat |
| **Reject** | Barang cacat yang dicatat |
| **Reject %** | Bagian yang cacat dari semua yang dibuat |
| **Tercapai %** | Hasil dibanding target |

Sesudah itu ada satu kolom untuk tiap alasan reject.

Warna **Tercapai %**: **hijau** berarti target tercapai (100% ke atas), **oranye** berarti hampir (85% ke atas), **merah**
berarti masih jauh.

![Warna Tercapai %.](gambar/op-40-rva-warna.png)

**Target dari**, kotak paling akhir, mengatur asal targetnya. **Perintah Produksi (WO)** membagi jumlah perintah ke hari-hari rencananya.
**Kapasitas** menghitung dari kecepatan mesin dan jam jalannya. Kalau tertulis **Tanpa kapasitas**, kecepatan barang itu belum
diisi. Beri tahu Admin.

---

## 10. Kalender Shift dan Kapasitas Mesin

Kedua halaman ini hanya untuk dilihat.

### 10.1 Kalender Shift

Kalender ini **khusus mesin Seal Cap** (Mesin 04 dan Mesin 14). Orangnya dibagi tiga group: A, B, dan C.

1. Di Beranda, klik **Kalender Shift**.
2. Cari nama Anda di tabel bawah untuk mengetahui group Anda.
3. Lihat tanggalnya di kalender.

![Kalender Shift satu bulan.](gambar/op-45-kalender-shift.png)

| Tulisan | Artinya |
|---|---|
| **Pagi** | Masuk pukul 08.00 sampai 20.00 |
| **Malam** | Masuk pukul 20.00 sampai 08.00 |
| **Libur** | Orangnya istirahat. Mesin tetap jalan |

- Polanya: 4 hari kerja, 2 hari libur, lalu tukar shift.
- **‹** dan **›** pindah bulan. **Bulan ini** kembali ke bulan sekarang. Kalendernya mulai Januari 2027.
- Tanggal yang diubah Admin diberi tanda **Berubah** atau catatannya, misalnya siapa menggantikan siapa.
- Tabel bawah menghitung jumlah hari pagi, malam, dan libur tiap group.

Kalender ini bukan absen dan tidak dipakai menghitung gaji. Kalau nama Anda belum ada atau salah, beri tahu Admin.

### 10.2 Kapasitas Mesin

Isinya kecepatan satu mesin membuat satu barang. Klik satu baris untuk membukanya.

![Satu baris Kapasitas Mesin.](gambar/op-09-kapasitas-lihat.png)

| Kolom | Artinya |
|---|---|
| **Waktu Siklus (detik)** | Lama satu kali tembakan mesin |
| **Kavitas** | Jumlah barang tiap tembakan |
| **Berat Produk (g)** | Berat satu barang |
| **Berat Runner (g)** | Berat sisa plastik saluran cetakan tiap tembakan |
| **Bahan** | Bahan bakunya |
| **Pcs per Jam** | Perkiraan hasil satu jam |

Kalau angkanya tidak cocok dengan mesin yang sebenarnya, beri tahu Admin.

---

## 11. Memakai HP atau tablet

Buka alamat yang sama di browser HP atau tablet, lalu masuk seperti biasa. HP harus tersambung ke jaringan yang bisa membuka
aplikasi. Kalau tidak terbuka, tanya Admin.

![Input Harian di HP.](gambar/op-43-ponsel-input.png)

- **Input Harian:** kolom Merk dan Warna disembunyikan supaya kolom shift muat. Kalau masih terpotong, geser tabelnya ke
  samping.
- Sesudah mengetik jumlah, tekan tombol Enter atau selesai di keyboard HP, atau ketuk tempat lain. Tunggu **TOTAL** berubah.
- **Lantai Produksi:** daftar **Mesin** dan **Perlu perhatian** terlipat. Ketuk judulnya untuk membuka. Panel mesin muncul dari
  bawah.
- **Reject:** lebih gampang diisi di komputer atau tablet, karena formulirnya panjang.

![Lantai Produksi di HP.](gambar/op-48-ponsel-lantai.png)

> **Peringatan.** Jangan menutup browser sebelum angkanya tersimpan. Kalau sinyal putus, muncul tulisan merah dan angkanya
> harus dimasukkan lagi.

---

## 12. Daftar pekerjaan tiap shift

### 12.1 Awal shift

| Sudah | Yang dikerjakan |
|---|---|
| ☐ | Masuk dengan akun sendiri |
| ☐ | Buka **Lantai Produksi**. Cocokkan status dengan mesin yang sebenarnya |
| ☐ | Buka **Perintah Produksi (WO)**. Lihat barang dan mesin hari ini |
| ☐ | Lihat **Input Harian** di Beranda. Kalau ada shift kemarin yang belum diisi, beri tahu petugasnya |

### 12.2 Selama shift

| Sudah | Yang dikerjakan |
|---|---|
| ☐ | Mesin rusak, dirawat, atau ganti cetakan: ganti statusnya |
| ☐ | Mesin jalan lagi: kembalikan ke **Produksi** |
| ☐ | Bahan hampir habis: beri tahu Admin |

### 12.3 Akhir shift

| Sudah | Yang dikerjakan |
|---|---|
| ☐ | Periksa nama teknisi di Input Harian |
| ☐ | Isi barang **bagus** untuk tiap mesin, di tanggal dan shift yang benar |
| ☐ | Pastikan **TOTAL** berubah dan tidak ada tulisan merah |
| ☐ | Tulis kejadian penting di **Keterangan** |
| ☐ | Catat **reject** kalau ada |
| ☐ | Keluar dari akun |

---

## 13. Kalau ada masalah

### 13.1 Masuk dan layar

| Masalah | Yang dilakukan |
|---|---|
| Email atau password ditolak | Periksa ketikannya, termasuk huruf besar. Masih ditolak? Minta Admin mengganti password |
| "Sesi Anda mungkin sudah berakhir: masuk lagi." | Muat ulang halaman, lalu masuk lagi |
| Layar berbahasa Inggris | Ganti bahasanya (Bab 2.2) |
| Halaman tertulis **Memuat...** lama sekali | Periksa jaringan, lalu muat ulang halaman |
| Menu yang dicari tidak ada | Memang bukan untuk akun Produksi. Tanya Admin |

### 13.2 Input Harian

| Pesan atau masalah | Yang dilakukan |
|---|---|
| "Isi jumlah pcs utuh, misalnya 13.384." | Hapus koma, tanda minus, atau hurufnya |
| "Stok tidak cukup: kurang ..." | Bahan, pigmen, atau kemasannya kurang di catatan gudang. Simpan angkanya di kertas, beri tahu Admin, lalu isi lagi sesudah dibereskan |
| "Belum ada mesin: Admin mengisinya di Perintah Produksi." | Minta Admin mengisi mesinnya |
| "Isi angkanya dulu: keterangan butuh entri untuk disimpan." | Isi jumlah barang bagus dulu, baru keterangannya |
| "Perintah Produksi ... tidak bisa diberi hasil: statusnya Dihentikan." | Minta Admin membukanya lagi |
| "Tanggal tidak boleh di masa depan." | Pilih tanggal hari ini atau sebelumnya |
| "Tanggalnya tidak boleh sebelum Perintah Produksi dibuat ..." | Periksa tanggalnya. Kalau memang benar, beri tahu Admin |
| "Tidak ada koneksi: coba lagi." | Angkanya belum tersimpan. Sesudah jaringan kembali, klik kotaknya, ketik ulang, tekan Enter |
| Ditolak karena jumlahnya terlalu banyak | Periksa angkanya. Lebihnya paling banyak 10%. Kalau memang lebih, beri tahu Admin |
| Kotak perintahnya tidak ada | Pilih **Semua mesin**. Masih tidak ada? Perintahnya belum dikonfirmasi Admin, atau sudah selesai (coba minggu sebelumnya) |
| Muncul "Tidak ada Perintah Produksi yang terbuka." | Belum ada perintah. Tanya Admin |
| Tidak bisa mengetik di kotaknya | Angkanya bergaris bawah, mesinnya belum diisi, atau perintahnya sudah dihentikan atau ditutup |
| Salah mengisi di kotak perintah lain | Kosongkan angka yang salah, tekan Enter, lalu isi di kotak yang benar |
| Nama teknisi salah di angka yang sudah tersimpan | Kosongkan angkanya, tekan Enter. Betulkan nama teknisinya, lalu ketik lagi angkanya |
| "Izinkan pop-up untuk situs ini agar bisa mencetak." | Izinkan pop-up di browser, lalu klik **Cetak** lagi |

### 13.3 Hasil Produksi dan reject

| Pesan atau masalah | Yang dilakukan |
|---|---|
| **Ada yang Belum Diisi** | Isi kotak yang disebutkan |
| "Isi jumlah bagus atau minimal satu reject." | Isi tabel Reject |
| "Baris ...: jumlah reject harus lebih dari 0." | Isi jumlahnya, atau hapus baris itu |
| "Jam jalan harus lebih dari 0 dan paling banyak 24." | Betulkan **Jam Jalan** |
| "Perintah Produksi ... jalan di ... Ganti dulu mesin di Perintah Produksi." | Pakai mesin yang ada di perintahnya. Kalau mesinnya memang pindah, minta Admin menggantinya |
| "Buka lagi dulu Perintah Produksi ..." | Perintahnya sedang dihentikan. Minta Admin membukanya lagi, baru batalkan |
| "Baris ...: alasan ... sudah dinonaktifkan." | Pilih alasan lain |
| Alasan yang cocok tidak ada | Pilih **Lainnya** dan jelaskan di **Catatan**. Minta Admin menambah alasannya |
| Nomor perintahnya tidak muncul waktu dicari | Perintahnya sudah selesai, dihentikan, atau ditutup. Tanya Admin |

### 13.4 Lantai Produksi

| Pesan atau masalah | Yang dilakukan |
|---|---|
| "Mesin ... tidak aktif. ..." | Minta Admin mengaktifkan mesinnya |
| "Server tidak dapat dihubungi. Coba lagi." | Periksa jaringan, lalu klik statusnya lagi |
| "Daftar mesin tidak dapat dimuat." | Muat ulang halaman |
| Perintah tidak tampil di mesinnya | Mesin di perintah itu belum diisi. Beri tahu Admin |
| Gambarnya lambat | Tutup tab lain. Status juga bisa diganti lewat daftar **Mesin** |

---

## 14. Daftar istilah

| Istilah | Artinya |
|---|---|
| Admin | Orang kantor yang membuat perintah dan mengurus data |
| Batalkan | Membuat catatan resmi tidak berlaku lagi. Stoknya kembali |
| CLOSE/DONE | Perintah sudah selesai |
| Draf | Sudah disimpan, tetapi belum resmi |
| Hasil Produksi | Catatan hasil satu mesin, satu shift, satu perintah |
| Jam Jalan | Berapa jam mesin jalan di shift itu |
| Kavitas | Jumlah barang tiap satu tembakan mesin |
| Konfirmasi | Membuat catatan menjadi resmi. Stok langsung berubah |
| Perbaiki | Membuat salinan dari catatan yang dibatalkan, untuk dibetulkan |
| Perintah Produksi (WO) | Perintah membuat sejumlah barang di satu mesin |
| Qty | Jumlah |
| Reject | Barang cacat |
| Runner | Sisa plastik dari saluran cetakan |
| Shift 1 dan Shift 2 | Pukul 08.00 sampai 20.00, dan pukul 20.00 sampai 08.00 |
| Simpan | Menyimpan sebagai draf |
| Teknisi | Orang yang menjalankan mesin di shift itu |

---

## 15. Siapa yang dihubungi

| Keperluan | Hubungi |
|---|---|
| Lupa password | Admin: ..................................... |
| Perintah salah, belum ada, atau mesinnya pindah | Admin |
| Bahan, pigmen, atau kemasan kurang | Admin |
| Mesin perlu diaktifkan | Admin |
| Aplikasi tidak bisa dibuka | Tim IT: ..................................... |

Waktu melapor, sebutkan halamannya, apa yang Anda klik, dan tulisan yang muncul. Foto layarnya sangat membantu.
