# Panduan Pembelian

> **Dipakai Admin sejak 2026-11-23** (Mas Samuel: PO dan Sales Order, cetak format PO Samuel). Surat jalan boleh
> tetap langsung tanpa Sales Order (`gudang.md`). Cuma **Admin** yang bisa membuka menu Buying.

Untuk **Admin**. Urutannya: **Purchase Order → Purchase Receipt**. Barang tidak bisa diterima tanpa Purchase Order;
sistem menolaknya. Menu **Buying** berisi Purchase Order (PO), Purchase Receipt dan Supplier; biaya ada di menu
**Costs**. **Material Request** dan **Purchase Invoice** belum dipakai (Mas Samuel belum minta), jadi tidak ada di menu.

Ganti bahasa: klik **Delta Anugrah** di pojok kiri atas menu samping, pilih **Bahasa Indonesia**. Nama tombol di sini ditulis seperti
di tampilan bahasa Inggris.

## 1. Pesan ke pemasok (Purchase Order)

1. Buka **Buying → Purchase Order → + Add Purchase Order**.
2. Isi **Supplier**. Belum punya alamat? Klik **Fill in the address** di catatan oranye; cukup sekali per pemasok.
   **PO Number** terisi sendiri mengikuti bentuk nomor PO terakhir (nomornya naik satu) dan boleh diganti; nomor yang sudah
   dipakai ditolak. **Required By** mulai dari tanggal PO.
3. Di **Items**: barang, **Quantity**. **Rate** (harga per kg, kemasan per buah) terisi sendiri dari daftar harga `Harga Bahan Baku`;
   ubah kalau harga supplier beda. Belum ada di daftar: dipakai harga pembelian terakhir (dari pemasok itu dulu), jadi cek
   lagi. Rate 0 berarti belum pernah dibeli. Gudang tujuan (**Gudang Bahan Baku**) terisi sendiri dan tidak tampil di tabel.
   Barang jadi tidak muncul di pilihan; yang ternyata dibeli: centang **Allow Purchase** di barangnya.
4. **PPN (%)** dibiarkan kosong; isi `11` cuma kalau pemasok memungut PPN.
5. **Save**, **Attach** foto atau scan dokumen aslinya (PO yang dicap atau dikirim), lalu **Submit**: tanpa
   lampiran sistem menolak. Kirim ke pemasok: **Print** (format PO Samuel Beli: tabel NO., ORDER, QTY, SATUAN,
   TGL KIRIM, HARGA dan kotak TOTAL merah, tanggal kirim dari **Required By**), lalu kirim PDF-nya lewat WA.
   Tombol **Email** baru muncul setelah server punya email.

![Purchase Order](gambar/pembelian-2.png)

**Pigmen** dibeli per **Kg** (satuan beli bawaannya Kg) tapi distok dalam **gram**: pesan `2` Kg, stok bertambah
2.000 g. Harga per Kg diisi di daftar harga `Harga Bahan Baku` (**Data & Settings → Item Price**, **UOM** `Kg`).
Pigmen dan kemasan harus sudah ada stoknya di **Gudang Bahan Baku** sebelum Produksi mencatat hasil produk
yang memakainya, kalau tidak pencatatan gagal (`produksi.md` "Pigmen", `admin.md` "Kemasan per produk").

**Kemasan** (plastik, karung, karton) dibeli seperti bahan baku: barang grup **Kemasan**, satuan **Buah**, gudang
bawaannya Gudang Bahan Baku, harganya di `Harga Bahan Baku`. Stoknya berkurang lewat BOM saat hasil produksi dicatat
(`produksi.md` "Kemasan"), dan pemakaiannya muncul di laporan Monthly Expenses (`admin.md`).

## 2. Terima barang (Purchase Receipt)

Biasanya dikerjakan Gudang saat truk datang.

1. Di Purchase Order: **Create → Purchase Receipt**.
2. Ubah **Quantity** ke jumlah yang benar-benar datang. Barang rusak: isi **Rejected Quantity**, lalu pilih **Rejected Warehouse** yang muncul di atas tabel.
3. **Save**, **Attach** foto atau scan surat jalan dari pemasok, lalu **Submit**: stok gudang langsung bertambah.
   Dokumen yang dibuat dari Purchase Order mulai tanpa lampiran, jadi lampirkan lagi.

![Purchase Receipt](gambar/pembelian-3.png)

## 3. Tagihan pemasok (Purchase Invoice, belum dipakai)

Belum dipakai dan tidak ada di menu. Kalau nanti perlu, langkahnya:

1. Di Purchase Receipt: **Create → Purchase Invoice**.
2. Samakan nomor dan tanggal dengan faktur pemasok (**Supplier Invoice No**, **Supplier Invoice Date**).
3. **Save**, **Attach** foto atau scan faktur pemasok, lalu **Submit**. Bayarnya nanti lewat **Create → Payment**
   (lampirkan juga bukti bayarnya sebelum Submit).

## Kalau salah

Sudah Submit: **Cancel**, lalu **Amend**. Batalkan dari yang paling akhir dulu.
