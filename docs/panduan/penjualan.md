# Panduan Penjualan

> **Dipakai Admin sejak 2026-11-23** (Mas Samuel: PO dan Sales Order, cetak format PO Samuel). Surat jalan boleh
> tetap langsung tanpa Sales Order (`gudang.md`). Cuma **Admin** yang bisa membuka menu Selling.

Untuk **Admin**. Urutannya: **Sales Order → Delivery Note → Sales Invoice → Payment Entry**. Menu **Selling** berisi
keempatnya, Order Progress, Sales List dan Customer. Sales History tidak ada di menu (`/desk/sales-history`).

Tampilan aslinya bahasa Inggris. Mau bahasa Indonesia: klik **Delta Anugrah** di pojok kiri atas menu samping,
pilih **Bahasa Indonesia**. Nama tombol di panduan ini ditulis seperti di tampilan bahasa Inggris.

## 1. Catat pesanan pelanggan (Sales Order)

1. Buka **Selling → Sales Order → + Add Sales Order**.
2. Isi **Customer**. Belum punya alamat? Klik **Fill in the address** di catatan oranye; cukup sekali per pelanggan. **Delivery Date** (tanggal kirim) boleh kosong kalau pelanggan tidak minta tanggal.
   **PO Number**: nomor PO dari pelanggan, boleh kosong. Untuk Seal Cap nomor berikutnya diusulkan sendiri begitu barangnya
   dipilih (`PO-062-PAS/EPP/DA/2026-12`); cocokkan dengan kertas PO-nya dan ubah kalau beda. Nomor yang diketik sendiri tidak
   ditimpa. Kalau belum ada pesanan dengan nomor seperti itu, usulannya mulai dari 001: ganti dengan nomor yang benar, usulan
   berikutnya melanjutkan dari situ.
3. Di tabel **Items**: pilih barang, isi **Quantity**. **Rate** (harga satuan) terisi sendiri dari daftar harga
   pelanggan (bawaannya `Harga Pola 2026`); ubah kalau harganya beda. Rate 0 berarti barang itu belum punya harga di daftar: form
   menampilkan catatan oranye ("Line 1: ... has no selling price.") dengan link **Add a selling price** yang
   membuka jendela harga di halaman yang sama; sesudah Save, harga di baris ikut terisi (`admin.md` "Data belum lengkap").
   Kalau pelanggan pesan per karton, pilih **UOM** `Karton`; sistem menghitung isinya sendiri.
   **Seal Cap** (pelanggan PT. Empat Putra Pangestu): pilih juga **Machine** di baris itu (daftarnya hanya Mesin 04 dan Mesin 14). Harganya ikut mesin:
   Mesin 04 = Rp24, Mesin 14 = Rp23 per pcs, terisi sendiri begitu mesinnya dipilih (dan dihitung ulang saat
   Save). Baris Seal Cap tanpa mesin ditolak saat Save ("pick the machine, the price follows it"). Diskon atau
   margin per baris tidak berlaku untuk Seal Cap (dihapus saat Save); kalau perlu potongan, isi diskon di level
   pesanan (**Additional Discount** di bawah tabel). Sesudah Submit, **Update Items** tidak bisa mengubah harga
   Seal Cap (ditolak "on Mesin 04 the price is 24"); jumlahnya boleh diubah. Work Order yang
   dibuat dari Sales Order ini ikut memakai mesin baris itu, dan cetakan PO menulis mesinnya dengan merah setelah
   nama barang (" - Mesin 04").
   Satu Sales Order, Delivery Note, atau Sales Invoice hanya untuk satu lini: barang EPP dan Pola Plastik yang dicampur
   ditolak saat Save ("One document holds one line"). Buat dokumen sendiri untuk masing-masing.
4. Klik **Save**, cek lagi. **Lampirkan foto atau scan dokumen aslinya** (pesanan dari pelanggan) lewat
   **Attach** di kanan form; selama belum ada lampiran, form menampilkan catatan oranye dan **Submit** ditolak.
5. Klik **Submit**. Pesanan yang belum di-Submit belum dihitung.
6. Cetak: **Print**. Hasilnya langsung format PO Samuel (tabel NO., ORDER, QTY, SATUAN, TGL KIRIM, HARGA dan kotak
   TOTAL merah). Nomor di atasnya adalah **PO Number** kalau diisi, kalau kosong nomor Sales Order.

![Sales Order](gambar/penjualan-1.png)

## 2. Kirim barang (Delivery Note)

1. Di Sales Order yang sudah Submit: **Create → Delivery Note**.
2. Cek jumlah yang benar-benar dikirim hari ini (boleh sebagian; sisanya tetap di pesanan).
3. Cek **Set Source Warehouse** (wajib): `Gudang Barang Jadi` atau `Gudang Pluit`, sesuai tempat barangnya diambil.
   **Save**, lalu **Submit**: stok langsung berkurang.
4. Cetak surat jalan: **Print** (format Surat Jalan untuk kertas pabrik, tanpa harga; kertas kosong: Surat Jalan Kertas Polos; nomor PO pelanggan ikut tercetak di surat jalan EPP).
5. Surat jalan boleh di-Submit tanpa lampiran. Setelah pelanggan menandatangani, lampirkan fotonya lewat **Attach**
   (bisa setelah Submit). Yang belum dilampiri muncul di laporan **Data & Settings → Missing Documents**.

Stok tidak cukup? Sistem menolak Submit. Cek stoknya dulu; stok tidak boleh minus.

![Delivery Note](gambar/penjualan-2.png)

## 3. Tagih pelanggan (Sales Invoice)

1. Di Delivery Note yang sudah Submit: **Create → Sales Invoice**.
2. Perusahaan tidak PKP: kolom pajak hanya tampil di dokumen yang memang berisi pajak. Nomornya mengikuti nomor Delivery Note.
3. **Save**, cek totalnya, lalu **Submit**. Tidak perlu foto. Cetak dengan **Print** (format Faktur untuk kertas pabrik, dengan terbilang; kertas kosong: Faktur Kertas Polos).
   Rekening pembayaran di faktur: diisi sekali oleh Super Admin di form Company, kolom **Payment Text on Invoices**.
   Tercetak di faktur EPP dan di Faktur Kertas Polos; faktur Pola Plastik di kertas pabrik tidak memuatnya, seperti di Excel Admin.
   **Tanda Terima** untuk beberapa invoice: di daftar Sales Invoice centang invoice satu pelanggan yang sudah Submit, lalu
   **Actions** → **Print Tanda Terima**. Satu halaman berisi dua salinan.

![Sales Invoice](gambar/penjualan-3.png)

## 4. Catat pembayaran (Payment Entry)

1. Di Sales Invoice: **Create → Payment**.
2. Isi tanggal dan jumlah yang diterima, pilih rekening atau kas. **Save**, **Attach** bukti pembayarannya (foto atau scan), lalu **Submit**.
3. Sisa kirim per PO: **Selling → Order Progress**. Satu invoice untuk beberapa Delivery Note: centang di daftarnya,
   **Actions → One Invoice for All**. Cara lengkap: `../manual/admin.md` Bab 11.10.
4. Siapa yang belum lunas: **Selling → Sales List**. Bayar sebagian dan satu transfer untuk beberapa invoice:
   `../manual/admin.md` Bab 11.8.

## Kalau salah

- Belum Submit: ubah saja, lalu **Save**.
- Sudah Submit: **Cancel**, lalu **Amend** untuk membuat versi yang benar. Batalkan dari yang paling akhir dulu
  (pembayaran, faktur, surat jalan, baru pesanan).
