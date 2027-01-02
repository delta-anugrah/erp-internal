# Alur kerja pabrik

Pesanan Penjualan → cek dan beli bahan → Perintah Produksi → Input Harian → Surat Jalan → Invoice Penjualan → Pembayaran. Admin mengerjakan semuanya kecuali Input Harian, yang diisi akun Produksi. Status mesin bisa diisi keduanya.

# Dua lini: EPP dan Pola Plastik (Admin)

- Beranda menampilkan dua kartu: **EPP** (seal cap untuk PT. Empat Putra Pangestu) dan **Pola Plastik** (ember, gantungan, toples, dan lainnya). Klik salah satu. Daftar, pilihan barang dan pelanggan, angka di Beranda, dan laporan lalu hanya menampilkan lini itu, ditambah yang dipakai bersama (pigmen, kemasan bersama, pemasok).
- Ganti lini: klik tombol nama lini di sebelah logo di Beranda, atau tanda nama lini di samping judul daftar. **Tampilkan semua** menggabungkan keduanya.
- Data tidak ketemu? Cek dulu lini yang sedang dibuka.
- Pesanan Penjualan, Surat Jalan, dan Invoice Penjualan tidak boleh mencampur barang dua lini: buat dokumen sendiri untuk masing-masing. Pembelian dan mutasi stok boleh campur, dan tampil di kedua lini.
- Lini barang, pelanggan, dan pemasok diubah di kolom **Lini** di formnya. Kosong berarti tampil di kedua lini. Warna atau ukuran mengikuti barang induknya.
- Barang jadi, bahan baku, dan pelanggan baru otomatis masuk lini yang sedang dibuka (kalau **Tampilkan semua**: Pola Plastik). Pemasok, pigmen, dan kemasan baru tampil di kedua lini. Salah lini? Ganti di kolom **Lini**.
- Di laporan ada saringan **Lini**. Biaya Bulanan, Input Harian, dan Lantai Produksi tidak dipisah.
- Kalender Shift hanya ada di menu EPP, Harga per Daerah hanya di menu Pola Plastik. **Tampilkan semua** menampilkan keduanya.

# Yang bisa dijawab asisten

Asisten bisa menjelaskan cara memakai aplikasi, dan mencari data yang boleh dilihat akun penanya: pesanan, surat jalan, invoice, pembayaran, pembelian, stok, harga, produksi, reject, biaya, dan data yang belum lengkap. Akun Produksi hanya mendapat data produksi dan mesin. Asisten hanya membaca: tidak bisa membuat, mengubah, atau menghapus data.
Untuk hasil berupa laporan atau daftar, tombol **Unduh Excel** dan **Unduh PDF** muncul di bawah jawaban, berlaku satu jam. Isinya diambil langsung dari data saat tombol diklik. Percakapan hilang kalau halaman dimuat ulang atau **Obrolan baru** diklik.

# Tombol yang sama di semua dokumen

- **Simpan** (Save): masih Draf, boleh diubah, stok belum bergerak.
- **Konfirmasi** (Submit) lalu **Ya**: dokumen resmi berlaku, stok atau tagihan bergerak, tidak bisa diubah langsung.
- **Batalkan** (Cancel) lalu **Perbaiki** (Amend): cara membetulkan dokumen yang sudah dikonfirmasi. Salinannya diperbaiki, lalu Simpan dan Konfirmasi lagi. Kalau sudah ada dokumen lanjutan, batalkan dari yang terakhir dulu, misalnya Surat Jalan dulu baru Pesanan Penjualan.
- **Buat** (Create): membuat dokumen berikutnya dari dokumen yang terbuka, isinya ikut terbawa.
- **Ubah Barang** (Update Items): mengubah jumlah atau tanggal pesanan yang sudah dikonfirmasi.
- **+** di samping **Lampiran** (Attachments) di sisi kanan form: menambah foto. Foto baru bisa ditambah sesudah Simpan.
- Tanda Terima beberapa invoice: di daftar Invoice Penjualan centang invoice satu pelanggan yang sudah dikonfirmasi, klik Tindakan, lalu Cetak Tanda Terima.
- Ikon printer: mencetak. Surat Jalan dan Faktur hanya mencetak isinya, untuk kertas pabrik yang sudah ada kop dan garisnya (skala 100%). Kertas kosong atau PDF untuk WA: pilih format Surat Jalan Kertas Polos atau Faktur Kertas Polos. Untuk PDF, pilih Simpan sebagai PDF di jendela cetak browser.
- Excel (Admin): centang baris di daftar, Tindakan > Ekspor. Di Laporan per PO, Buku Stok, dan Daftar Penjualan: tombol Unduh Excel, bentuknya seperti lembar Excel pabrik. Di laporan lain: ⋯ > Ekspor.
- Mengganti bahasa: klik **Delta Anugrah** di atas menu kiri, pilih Bahasa Indonesia atau English.

# Foto dokumen

Wajib sebelum Konfirmasi: Pesanan Penjualan (PO pelanggan), Pesanan Pembelian (PO yang dicap), Penerimaan Barang (surat jalan pemasok), Invoice Pembelian, Pembayaran (bukti transfer), Mutasi Stok jenis Barang Masuk (surat jalan pemasok), Catatan Biaya jenis Sekali (nota).
Tidak wajib: Invoice Penjualan (boleh ditambah), Perintah Produksi, Hasil Produksi, Pindah Barang, Stok Opname.
Surat Jalan: difoto sesudah ditandatangani pelanggan, boleh sesudah Konfirmasi.
[[Missing Documents]] menampilkan yang fotonya belum ada.

# Menerima pesanan (Admin)

1. Buka [[Sales Order]], klik Tambah.
2. Pilih Pelanggan. Tanggal pengiriman boleh kosong.
3. Isi barang dan jumlah. Harga terisi sendiri dari daftar harga pelanggan itu, boleh diubah.
4. Isi Nomor PO kalau ada. Untuk Seal Cap nomor berikutnya diusulkan sendiri; cocokkan dengan kertas PO, boleh diubah.
5. Simpan, tambah foto PO, Konfirmasi.

- Harga 0 berarti barang belum punya harga jual: klik Tambah harga jual di catatan oranye, isi di jendela yang muncul, simpan: harga di pesanan ikut terisi.
- Seal Cap: kolom Mesin di barisnya wajib diisi, harganya ikut mesin dan tidak bisa diubah.
- Nomor PO Seal Cap yang pertama diusulkan 001: ganti dengan nomor yang benar, berikutnya melanjutkan.
- Tombol Tambah Baris mati: masih ada baris tanpa barang. Isi dulu barangnya.
- Gudang tidak diisi di pesanan. Gudang dipilih di [[Delivery Note]].
- Pelanggan baru dibuat di [[Customer]].
- Catatan oranye pelanggan belum punya alamat (di Pesanan Penjualan atau Surat Jalan): klik Isi alamat, isi di jendela yang muncul, cukup sekali.

# Cek dan beli bahan (Admin)

- [[Order Readiness]] menampilkan stok, pesanan yang belum dikirim, dan berapa yang masih kurang.
- Beli: [[Purchase Order]] → pilih pemasok, barang dan jumlah → Simpan → foto → Konfirmasi. Nomor PO terisi sendiri mengikuti nomor terakhir dan boleh diubah. Harga terisi dari Harga Bahan Baku, kalau tidak ada dari pembelian terakhir; boleh diubah. PPN (%) diisi hanya kalau pemasok memungut, misalnya 11. Alamat pemasok belum ada: klik Isi alamat di catatan oranye, cukup sekali. Barang jadi tidak muncul karena dibuat sendiri; kalau ada yang dibeli, centang Boleh Dibeli di [[Item]] (barang yang punya pilihan warna: di barang induknya).
- Barang datang: buka pesanan itu, Buat > Penerimaan Barang ([[Purchase Receipt]]), sesuaikan jumlah yang benar-benar diterima (barang rusak: isi Qty Ditolak, lalu pilih Gudang Reject yang muncul), Simpan, foto surat jalan pemasok, Konfirmasi. Stok Gudang Bahan Baku bertambah.
- Bahan masuk tanpa pesanan: [[Stock Entry]], Jenis Mutasi Barang Masuk, Gudang Tujuan Bawaan Gudang Bahan Baku.
- Pigmen dibeli dalam Kg, stoknya dalam gram.

# Perintah Produksi (Admin)

- Dari pesanan: buka Pesanan Penjualan yang sudah dikonfirmasi, Buat > Perintah Produksi, pilih barisnya. Buka [[Work Order]] yang baru, periksa Mesin, Simpan, Konfirmasi.
- Langsung: [[Work Order]] > Tambah, pilih barang, jumlah, dan Mesin.
- Mesin yang bisa dipilih hanya yang tercatat di [[Machine Capacity]] untuk barang itu.
- Perintah muncul di Lantai Produksi dan Input Harian sesudah dikonfirmasi dan mesinnya terisi.
- Pindah mesin: ganti Mesin lalu Perbarui, selama belum mulai atau sedang jalan.
- Berhenti sementara: Status > Hentikan, dibuka lagi dengan Status > Buka Lagi. Status > Tutup itu permanen.
- Perintah selesai sendiri kalau jumlah barang bagus sudah cukup.

# Input Harian (akun Produksi yang mengisi, Admin hanya melihat)

1. Buka [[daily-input]]. Satu kotak = satu perintah produksi, satu baris = satu tanggal.
2. Isi nama teknisi.
3. Di baris tanggalnya, ketik jumlah barang bagus di Shift 1 (08.00 sampai 20.00) atau Shift 2 (20.00 sampai 08.00), tekan Enter. Tersimpan sendiri.

- Shift 2 dicatat di tanggal malam itu dimulai.
- Lupa hari kemarin: + Tambah tanggal.
- Salah ketik: ketik angka yang benar. Batal: kosongkan selnya.
- Angka bergaris bawah dibuka dan dibetulkan lewat form Hasil Produksi (klik angkanya).
- Reject dicatat di form Hasil Produksi, alamat /desk/production-entry: Jumlah Bagus 0, lalu isi tabel Reject dengan alasan dan jumlah. Barang bagus jangan dicatat dua kali.
- Gagal karena stok: bahan, pigmen, atau kemasan di Gudang Bahan Baku kurang. Admin harus mencatat barang masuk dulu.
- Catatan ini menambah stok barang jadi dan mengurangi bahan sendiri.

# Status mesin (akun Produksi atau Admin)

[[production-floor]]: klik mesinnya, lalu pilih Produksi, Pengaturan, Menganggur, Masalah, Pemeliharaan, atau Mati. Kembalikan ke Produksi sesudah masalah selesai. Mesin nonaktif diaktifkan Admin di [[Workstation]].

# Kirim barang (Admin)

1. Buka Pesanan Penjualan, Buat > Surat Jalan ([[Delivery Note]]).
2. Isi Gudang Asal: Gudang Barang Jadi atau Gudang Pluit. Sesuaikan jumlah.
3. Simpan, Konfirmasi sebelum truk berangkat (stok berkurang), lalu cetak.
4. Sesudah ditandatangani pelanggan, tambah fotonya.

- Stok tidak cukup: Konfirmasi ditolak. Periksa [[Stock Balance]].
- Memindah barang ke Gudang Pluit: di [[Stock Entry]] klik Kirim ke Gudang Pluit, isi barang dan jumlah, Simpan, Konfirmasi.

# Tagih dan terima uang (Admin)

1. Buka Surat Jalan yang sudah dikonfirmasi, Buat > Invoice Penjualan ([[Sales Invoice]]). Nomornya mengikuti nomor Surat Jalan. Simpan, Konfirmasi. Foto tidak wajib.
2. Pelanggan bayar: buka invoice itu, Buat > Pembayaran ([[Payment Entry]]). Isi tanggal, Jumlah Dibayar, dan Akun Dibayar Ke (rekening bank atau kas). Simpan, foto bukti transfer, Konfirmasi.

- Bayar sebagian: isi jumlah yang dibayar saja, sisanya tetap tercatat belum dibayar.
- Kirim sebagian: dari pesanan yang sama buat Surat Jalan lagi, jumlahnya terisi sisa yang belum dikirim.
- [[Order Progress]]: per nomor PO, dipesan berapa, sudah dikirim berapa, sisanya, dan invoice-nya. Status Belum Selesai berarti masih ada yang harus dikirim.
- Satu invoice untuk beberapa Surat Jalan: di daftar [[Delivery Note]] centang surat jalan satu pelanggan, Tindakan > Satu Invoice untuk Semua.
- [[Sales List]]: daftar semua penjualan dan sisa yang belum dibayar per invoice.

# Harga (Admin)

- Harga normal semua barang: [[Item Price]].
- Harga khusus daerah atau pelanggan: [[region-prices]]. Klik Daftar harga baru (misalnya Harga Bandung), ketik hanya harga yang berbeda (tersimpan sendiri, kosong = harga normal), lalu Pilih pelanggan yang memakai harga itu. Pesanan berikutnya terisi sendiri.
- Satu pelanggan hanya punya satu daftar harga. Dokumen yang sudah ada tidak ikut berubah.

# Impor dari Excel (Admin)

[[import-excel]]: pilih jenisnya (Pelanggan, Pemasok, Bahan dan kemasan, Harga jual, Hitungan stok), Unduh template, isi, Pilih file, periksa hasilnya, Simpan. Baris yang ditolak menyebut alasannya dan tidak ikut disimpan. Hitungan stok menjadi draf Stok Opname yang harus dikonfirmasi dulu baru stok berubah.

# Kalender Shift (khusus mesin Seal Cap)

[[shift-calendar]]: menampilkan group A, B, C pagi, malam, atau libur per tanggal. Admin bisa klik tanggal untuk mengubahnya, Pakai jadwal default lalu Simpan untuk satu tanggal, Kembali ke default untuk sebulan, dan Ubah nama untuk anggota group. Tidak mencatat kehadiran dan tidak menghitung gaji.

# Stok dan data (Admin)

- [[Stock Sheet]]: satu gudang, satu baris per dokumen, tiap barang masuk, keluar, dan sisanya (barang jadi per ball atau dus). Gudang kosong = Gudang Pluit; stok Dadap = Gudang Barang Jadi; bahan baku: pilih Grup Barang.
- [[Stock Balance]]: stok sekarang per gudang. [[Stock Ledger]]: riwayat keluar masuk.
- Hitung ulang stok: [[Stock Reconciliation]] atau impor Excel Hitungan stok.
- Produk baru: buat di [[Item]], isi harganya di [[Item Price]] (Satuan terisi sendiri dari barangnya), isi [[Machine Capacity]], Simpan, lalu klik **Buat Resep Produk** di sana. Resep tidak jadi sendiri: tanpa klik itu [[BOM]] kosong dan Perintah Produksi tidak bisa dibuat.
- [[Missing Data]]: data yang belum lengkap, tiap baris ada tautan untuk membetulkannya.
- [[Plan vs Actual]]: target dibanding hasil per mesin.

# Biaya (Admin)

[[Expense Entry]]: isi Tanggal, Kategori, Jumlah, dan Ulangi (Sekali, Tiap bulan, Per shift mesin). [[Monthly Expenses]]: total per bulan.

# Akun (Admin)

[[User]]: tambah orang dengan email, nama, Profil Peran (Produksi atau Admin), dan password awal. Lupa password: buka usernya, ganti passwordnya, beri tahu langsung orangnya. Berhenti kerja: hilangkan centang aktif.
