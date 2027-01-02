---
judul: Manual Super Admin
aplikasi: ERP Internal PT Delta Anugrah
peran: Super Admin (tim IT)
versi: v0.0.7
edisi: Edisi 1, Desember 2026
tinggi_gambar: 78mm
bab_menyambung: ya
---

# Manual Super Admin

| | |
|---|---|
| Untuk | Tim IT |
| Isi | Tugas khusus Super Admin. Pekerjaan Admin ada di Manual Admin |

---

## 1. Peran Super Admin

Peran ini untuk tim IT. Isinya semua akses Admin, ditambah kelompok menu **Super Admin**: **Perusahaan**, **Gudang**,
**Unduh Backup**, **Semua Aplikasi**, dan **Sistem**.

![Kelompok Super Admin di menu kiri](gambar/adm-114-sa-menu.png)

## 2. Perusahaan dan gudang

**Perusahaan** berisi nama, singkatan, dan mata uang. Jarang diubah.

Yang perlu diisi sekali: **Teks Pembayaran di Invoice** (nama, bank, nomor rekening, satu per baris). Kalau kosong, rekening
tidak tercetak di invoice. Rekening tercetak di invoice EPP dan di format Faktur Kertas Polos, tidak di invoice Pola Plastik untuk
kertas pabrik (di Excel pabrik juga tidak ada).

**Gudang** berisi empat gudang pabrik yang dibuat oleh aplikasi. Gudang Produksi yang lama sudah tidak dipakai. Jangan
mengganti nama gudang, karena aplikasi mencarinya lewat nama itu. Klik **All Warehouses** untuk membuka daftarnya.

![Daftar gudang](gambar/adm-32-gudang.png)

## 3. Backup

**Unduh Backup** berisi salinan data terbaru. Tombol **Installer Backup PC** memasang salinan harian ke PC kantor.
Langkahnya ada di `docs/cadangan-pc.md`. Simpan file backup di tempat aman, karena isinya seluruh data perusahaan.

## 4. Akun

- Hanya Super Admin yang bisa memberi peran Super Admin dan mengubah akunnya.
- **Profil Modul** terisi sendiri mengikuti **Profil Peran**.
- Kalau semua akun terkunci, jalankan `make akun` di server.
- **Mode Latihan:** centang di akun Admin atau operator yang mau belajar. Akun itu keluar sendiri, lalu masuk lagi di
  alamat yang sama dengan data latihan yang terpisah dari data asli. Hapus centangnya untuk kembali ke data asli.
  Centangnya hanya muncul kalau data latihan sudah disiapkan di server. Semua akun latihan memakai data latihan yang
  sama. Untuk mengosongkannya, jalankan `make latihan-ulang` di server.

![Pilihan Profil Peran untuk Super Admin](gambar/adm-90-sa-profil-peran.png)

## 5. Tombol Selesai

Hanya Super Admin yang melihat tombol **Selesai** di Perintah Produksi. Jangan dipakai untuk hasil harian. Hasil harian
selalu lewat Input Harian.

![Tombol Selesai di Perintah Produksi](gambar/adm-88-sa-selesai.png)

## 6. Asisten dan email

- **Asisten** baru muncul untuk pengguna lain sesudah kunci API-nya dipasang di server. Atur batas biaya bulanannya di
  akun penyedia AI.
- **Email** belum dipasang. Tombol yang memerlukan email disembunyikan, dan muncul lagi sesudah **Akun Email** untuk
  mengirim dipasang.

## 7. Semua Aplikasi dan Sistem

Keduanya membuka halaman bawaan Frappe untuk tim IT. Modul yang tidak dipakai pabrik, misalnya CRM, Aset, dan Penggajian,
dikunci untuk semua peran. Membukanya hanya lewat kode aplikasi.

## 8. Tidak ada di menu, tidak dipakai

- **Kehadiran dan cuti:** Kehadiran, Absen Masuk/Pulang, Jadwal Shift, Jenis Shift, Daftar Hari Libur, Jatah Cuti, dan
  Pengajuan Cuti.
- **Pembelian:** Invoice Pembelian dan Permintaan Barang.
- **Perencanaan:** Jadwal Produksi Induk dan Rencana Kebutuhan Material (MRP).
- **Pengaturan:** Pengaturan Stok, Penjualan, Pembelian, Produksi, Akun, Proyek, dan SDM.

Halaman pengaturan sudah diisi oleh aplikasi:

| Yang sudah diatur | Nilainya |
|---|---|
| Stok boleh minus | Tidak |
| Nilai stok | Barang yang masuk duluan keluar duluan (FIFO) |
| Penerimaan Barang | Harus dari Pesanan Pembelian |
| Hasil melebihi perintah produksi | Boleh sampai 10% |

> **Peringatan.** Sebagian pengaturan dipasang ulang setiap aplikasi diperbarui. Perubahan yang tetap harus dibuat di
> kode aplikasi.
