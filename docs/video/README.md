# Video panduan

Naskah video panduan aplikasi, untuk orang yang mulai dari nol. Ada dua versi:

- **Ringkas**: kerja harian saja. Tonton ini dulu.
- **Lengkap**: semua fitur per topik. Buka kalau perlu detail.

Setiap naskah berisi tabel adegan: apa yang terjadi di layar, teks di bawah layar, dan narasi untuk suara.
Tampilan aplikasi dalam bahasa Indonesia. Video direkam dengan `tools/rekam_demo.mjs` di situs contoh
`erp.localhost`; teks layar di skrip harus sama persis dengan kolom "Teks layar" di sini, karena perekam mencari
narasinya dari situ (teks yang tidak ada di naskah membuat rekaman berhenti).

Suara: `edge-tts` suara `id-ID-ArdiNeural`, kecepatan `-10%` (Abel 2026-11-26), dipasang di
`~/.local/share/edge-tts-venv` (`python3 -m venv ~/.local/share/edge-tts-venv && ~/.local/share/edge-tts-venv/bin/pip install edge-tts`).
Narasi dibacakan **per kalimat** (dipotong di `. ` `? ` `! `): `teks(...)` di skrip membacakan kalimat pertama baris itu,
setiap `lalu()` kalimat berikutnya, tepat sebelum aksi yang diceritakannya, jadi suara selalu cocok dengan layar.
Kalimat menunggu kalimat sebelumnya selesai. Jumlah `lalu()` per baris harus sama dengan jumlah kalimat dikurangi satu
(sisa kalimat dibacakan sebelum teks layar berikutnya). Ganti lewat `ERP_SUARA`, `ERP_TEMPO`; `ERP_TANPA_SUARA=1`
merekam tanpa suara (dry run cepat). Hasil: `~/Desktop/Projects/media/erp-next/video-panduan/<naskah>.mp4`. Kalau layanan suara menjawab
`NoAudioReceived` (sering saat banyak kalimat baru beruntun), perekam mencoba lagi sampai 5 kali dengan jeda.
Ada kalimat yang selalu ditolak (misalnya "Jumlah rijek dihitung secara otomatis."): ganti kata-katanya di naskah,
cek dulu dengan `edge-tts --voice id-ID-ArdiNeural --rate=-10% --text "..." --write-media coba.mp3`.
Kalau rekaman H1 gagal di tengah, pembersihannya (sebagai superadmin@) membatalkan lalu menghapus Jadwal Shift, Jatah Cuti, Cuti, dan Absensi Fajar,
lalu menghapus Fajar; karyawan yang tidak bisa dihapus diberi nama lain dan dibuat Inactive. Libur "Idul Fitri"
di H1 jatuh 30 hari lagi, kecuali lewat akhir tahun: lalu hari kerja terakhir tahun itu (daftar liburnya per tahun).

Istilah Inggris dibaca cara Inggris (Abel 2026-12-01): tabel `LAFAL` di `rekam_demo.mjs` mengeja ulang kata untuk
suara saja (Tim IT jadi "ai-ti", Seal Cap "sil kep", template "templet", Purchase Order, Excel, reject, shift, item,
tab, dan lainnya); teks layar tetap. Tambah kata ke tabel itu kalau rekaman masih membacanya cara Indonesia. Kalimat
yang kena tabel dibuat ulang suaranya (kunci cache berubah).

Aturan naskah (Abel 2026-11-26):

- Nama tombol ditulis seperti di layar bahasa Indonesia: Simpan, Konfirmasi (bukan Submit), Buat, Batalkan, Ya, ikon printer.
- Singkatan: teks layar menulis nama lengkap dan singkatannya, "Purchase Order (PO)"; narasi hanya nama lengkapnya.
- Setiap kalimat narasi menceritakan satu aksi yang memang terlihat, urut sama dengan kolom "Di layar".
- Baris 2 setiap naskah adalah `Daftar isi`. Perekam memasang kartu daftar isi di situ setelah rekaman selesai, dengan
  menit mulai tiap bab dari `bab("...")` di skrip. Bab yang sama juga ditulis sebagai chapter di MP4 dan di
  `<video>.bab.txt` (baris `0:00 Judul`, siap ditempel ke deskripsi YouTube).
- Perekam menunggu status mesin benar-benar berubah sebelum lanjut (`pilihStatus`).
- Narasi yang menyebut stok berubah wajib menunjukkan angkanya: setelah Kirim, buka **Tampilan**, **Kartu Stok**
  (`bukuStok()`) dan tunjuk selnya (`selLaporan("In Qty")`, `"Out Qty"`, `"Balance Qty"`; label Inggris, diterjemahkan sendiri).
- Tanggal di tabel dipilih lewat kalender (`pilihTanggal`), bukan diketik. Baris tabel butuh sekitar 0,3 detik
  untuk siap: huruf yang diketik lebih cepat dari itu hilang ("10-12-2026" jadi "12-2026", lalu "Invalid date"),
  jadi `isiSel` selalu jeda dulu sebelum mengetik.
- Setiap ketikan (`ketik`) jeda 1 detik setelah kolom diklik, seperti orang melihat kolomnya dulu (Abel 2026-11-27).
- Kolom pilihan dipilih dari daftarnya, tidak diketik (Abel 2026-11-30): `pilihDariDaftar` membuka daftar dulu dan
  mengetik hanya kalau pilihannya tidak ada di daftar pertama (daftar panjang seperti barang). Yang diketik adalah nama
  datanya, bukan terjemahannya: Jenis Kelamin dicari "Male", tampil "Laki-laki".
- Video Admin dan Produksi tidak menampilkan akun atau peran Super Admin (aplikasi menyembunyikannya dari Admin), dan
  suara serta teks video menyebut peran itu "Tim IT" (Abel 2026-11-30). Label di layar video S1 tetap "Super Admin".
- Absen tidak dibahas: kantor memakai mesin sidik jari (Abel 2026-11-30).

Dry run juga wajib lewat `caffeinate -i` (2026-11-27: laptop tidur satu jam di tengah dry run A4).
Laptop harus longgar saat rekam: memori penuh (swap hampir habis) membuat Lantai Produksi butuh 60 detik untuk tampil
dan klik status tidak dijawab. Tutup aplikasi dan container yang tidak dipakai, dan colokkan charger.

```bash
caffeinate -i node --env-file=../erp-internal-bench/.env tools/rekam_demo.mjs ringkas-operator ~/Desktop/Projects/media/erp-next/video-panduan/ringkas-operator.mp4
```

## Ringkas

| Video | Untuk | Naskah |
|---|---|---|
| Operator: kerja harian | Produksi | [ringkas-operator.md](ringkas-operator.md) |
| Admin: kerja harian | Admin | [ringkas-admin.md](ringkas-admin.md) |

## Lengkap

| Kode | Video | Untuk | Naskah |
|---|---|---|---|
| P1 | Operator: mulai | Produksi | [lengkap-p1-operator-mulai.md](lengkap-p1-operator-mulai.md) |
| P2 | Operator: kerja harian lengkap | Produksi | [lengkap-p2-operator-kerja-harian.md](lengkap-p2-operator-kerja-harian.md) |
| A1 | Admin: mulai | Admin | [lengkap-a1-admin-mulai.md](lengkap-a1-admin-mulai.md) |
| A2 | Data barang | Admin | [lengkap-a2-data-barang.md](lengkap-a2-data-barang.md) |
| A3 | Mesin dan resep | Admin | [lengkap-a3-mesin-dan-resep.md](lengkap-a3-mesin-dan-resep.md) |
| A4 | Stok awal | Admin | [lengkap-a4-stok-awal.md](lengkap-a4-stok-awal.md) |
| A5 | Pembelian | Admin | [lengkap-a5-pembelian.md](lengkap-a5-pembelian.md) |
| A6 | Penjualan | Admin | [lengkap-a6-penjualan.md](lengkap-a6-penjualan.md) |
| A7 | Produksi dari sisi Admin | Admin | [lengkap-a7-produksi.md](lengkap-a7-produksi.md) |
| A8 | Gudang dan kirim | Admin | [lengkap-a8-gudang-dan-kirim.md](lengkap-a8-gudang-dan-kirim.md) |
| A9 | Biaya | Admin | [lengkap-a9-biaya.md](lengkap-a9-biaya.md) |
| A10 | Cek data dan rencana | Admin | [lengkap-a10-cek-data-dan-rencana.md](lengkap-a10-cek-data-dan-rencana.md) |
| H1 | HR: karyawan, shift, cuti | Admin | [lengkap-h1-hr.md](lengkap-h1-hr.md) |
| S1 | Tim IT (peran Super Admin) | Tim IT | [lengkap-s1-super-admin.md](lengkap-s1-super-admin.md) |

Projects (proyek dan timesheet) tidak dibuat videonya: belum dipakai di pabrik.

## Menu dan nama tombol berubah sesudah direkam

Naskah di sini sama dengan rekaman terakhir (sampai 2026-12-29), jadi masih memakai menu dan nama lama. Layar yang
sekarang ada di `../manual/admin.md` dan `../manual/operator.md`. Waktu merekam ulang, ubah naskah dan skrip bersamaan,
karena teks layarnya harus sama persis.

| Di naskah | Sekarang |
|---|---|
| Kirim, Amendemen, Perbaruan, Perbarui Item | Konfirmasi, Perbaiki, Perbarui, Ubah Barang |
| Kata sandi, Atur Kata Sandi Baru | Password, Isi Password Baru |
| Satuan Ukuran Bawaan, tabel Packing, Kuantitas, Ulang | Satuan Utama, tabel Kemasan, Qty, Ulangi |
| Jenis Entri Saham: Nota Penerimaan Barang, Transfer Barang | Jenis Mutasi: Barang Masuk, Pindah Barang |
| Dinonaktifkan, Memiliki Varian, Rekonsiliasi Persediaan | Nonaktif, Punya Varian, Stok Opname |
| status mesin Pengaturan | Persiapan |
| lima gudang, dengan Gudang Produksi | empat gudang |
| kartu di halaman Pengaturan (Pengguna, Stok Awal & Stok Opname, Data Belum Lengkap) | **Data & Pengaturan** |
| Perusahaan, Gudang | hanya di menu Super Admin |
| Merek, Alasan Reject, Riwayat Penjualan, Jadwal Produksi Induk, SDM, Proyek | tidak ada di menu |
| Faktur Penjualan dan Pembayaran belum dipakai | dipakai, di menu **Penjualan** |

## Status rekaman

Riwayat: rekam ulang 2026-12-01 dini hari (Abel 2026-11-30: kolom pilihan dipilih dari daftar, Super Admin tidak
tampil di video Admin, sebutan "Tim IT", H1 tanpa absen) ke `~/Desktop/video-panduan/ulang-2026-12-01/` sudah
diganti oleh rekaman malam di bawah. Pelajaran dari sana: worker lama dari sebelum Frappe v16.61 (`ImportError`)
membuat laporan Saldo Stok A4 tetap Queued sampai `bench start` di-restart.

Menu dipangkas 2026-12-01 (Admin dan Produksi hanya melihat yang diminta Mas Samuel): naskah A3 (kartu **Mesin**),
A5 (tanpa Permintaan Barang, Faktur Pembelian, Pembayaran), A6 (tanpa Faktur Penjualan dan Pembayaran), A10 (tanpa
MRP) dan H1 (tanpa Jenis Shift) diubah, begitu juga A1 dan S1 (sandi di dialog Pengguna Baru, tanpa langkah Profil
Modul). Semua 16 direkam ulang 2026-12-01 malam sampai 2026-12-02 pagi ke
`ulang-2026-12-01-malam/` (suara baru dengan `contoh-lafal.mp3` yang disetujui).

Folder video sekarang `~/Desktop/Projects/media/erp-next/video-panduan/` (pindah dari `~/Desktop/video-panduan/`).

Pemeriksaan 2026-12-28 (cuplikan gambar tiap 15 detik dicocokkan dengan naskah) menemukan tiga video yang layarnya
tidak cocok dengan narasinya, padahal cek bingkainya lulus. Skripnya sudah dibetulkan:

- A2 baris 3: pola kartu "Barang" ikut cocok dengan kartu Mutasi Stok. Sekarang memakai judul kartunya, dan saringan
  daftar yang tersimpan dari rekaman lama dibersihkan dulu.
- A6 baris 11: memilih barang yang sama di baris yang sama tidak mengisi harga. Sekarang barisnya dihapus lalu ditambah
  lagi, dan rekaman berhenti kalau harganya tidak terisi.
- A9 baris 15 sampai 20: bulan berjalan belum punya data. Sekarang bulannya dicari dari laporannya.

P2 dan A7 mendapat bab **Kalender Shift** (halaman baru 2026-12-28). A7 mengubah nama grup A lalu langsung
mengembalikannya. Kelimanya direkam ulang ke `ulang-2026-12-28/`; lihat tabel untuk statusnya.

| Video | Skenario di `rekam_demo.mjs` | Rekaman |
|---|---|---|
| `ringkas-operator` | ada (narasi per kalimat, daftar isi) | direkam ulang 2026-12-01/02 (4:32), menunggu penilaian Abel |
| `ringkas-admin` | ada (narasi per kalimat, daftar isi) | direkam ulang 2026-12-01/02 (10:36), menunggu penilaian Abel |
| `lengkap-p1-operator-mulai` | ada (narasi per kalimat, daftar isi; mengganti sandi lalu mengembalikannya) | direkam ulang 2026-12-01/02 (4:07), menunggu penilaian Abel |
| `lengkap-p2-operator-kerja-harian` | ada (Jumlah Bagus 0 di form reject; tampilan ponsel sebagai bingkai 390 px di atas halaman) | direkam ulang 2026-12-29 (9:00), menunggu penilaian Abel |
| `lengkap-a1-admin-mulai` | ada (mengganti sandi admin@ lalu mengembalikannya; budi@ dihapus di akhir lewat superadmin@) | direkam ulang 2026-12-01/02 (5:43), menunggu penilaian Abel |
| `lengkap-a2-data-barang` | ada (membuat varian pigmen untuk warna tanpa pigmen, lalu menonaktifkannya) | direkam ulang 2026-12-28 (4:58), menunggu penilaian Abel |
| `lengkap-a3-mesin-dan-resep` | ada (impor CSV yang semua barisnya Tidak berubah; draf Perintah Produksi dihapus) | direkam ulang 2026-12-01/02 (5:13), menunggu penilaian Abel |
| `lengkap-a4-stok-awal` | ada (memilih bahan, kemasan, produk yang belum punya transaksi; stok awal dibatalkan di akhir) | direkam ulang 2026-12-01/02 (5:25), menunggu penilaian Abel |
| `lengkap-a5-pembelian` | ada (pesanan pembelian langsung, tanpa Permintaan Barang; rantai dibatalkan; pemasok uji diganti nama dan dinonaktifkan) | direkam ulang 2026-12-01/02 (5:17), menunggu penilaian Abel |
| `lengkap-a6-penjualan` | ada (harga satu produk berstok dibuat untuk rekaman; pelanggan uji diganti nama dan dinonaktifkan) | direkam ulang 2026-12-28 (6:47), menunggu penilaian Abel |
| `lengkap-a7-produksi` | ada (Pesanan Seal Cap dibuat lewat API dengan lampiran; perintah produksi uji dihentikan dan ditutup) | direkam ulang 2026-12-29 (6:49), menunggu penilaian Abel |
| `lengkap-a8-gudang-dan-kirim` | ada (dokumen dibatalkan di akhir; foto yang dilampirkan ke dokumen contoh dihapus lagi) | direkam ulang 2026-12-01/02 (6:29), menunggu penilaian Abel |
| `lengkap-a9-biaya` | ada (biaya Bensin dibatalkan, draf Gaji Operator dihapus) | direkam ulang 2026-12-28 (4:51), menunggu penilaian Abel |
| `lengkap-a10-cek-data-dan-rencana` | ada (tombol Buat MPS; perkiraan, jadwal, dan lama produksi uji dibersihkan) | direkam ulang 2026-12-01/02 (5:58), menunggu penilaian Abel |
| `lengkap-h1-hr` | ada (Fajar, jadwal, jatah, cuti uji dibersihkan; baris libur Idul Fitri dihapus; tanpa absen sejak 2026-11-30) | direkam ulang 2026-12-01/02 (5:24), menunggu penilaian Abel |
| `lengkap-s1-super-admin` | ada (pengguna operator.baru@ dihapus di akhir) | direkam ulang 2026-12-01/02 (4:38), menunggu penilaian Abel |

Penolong form di `rekam_demo.mjs` (`menu`, `baru`, `isiLink`, `isiKolom`, `isiSel`, `simpan`, `ajukan`,
`lampirkan`, `cetak`, `bukuStok`, `selLaporan`, `bacaBaris`, `siapkanDokumen`, `bukaForm`, `menuGrup`, `buatDari`,
`saringLaporan`, `hasilkanLaporan` untuk laporan background seperti Saldo Stok, `kartuLayar`, `jeda`,
`hapusSebagaiSuperAdmin`, `hapusPihak` (pemasok atau pelanggan uji yang tidak bisa dihapus karena dokumen akuntansinya
yang dibatalkan diganti nama lalu dinonaktifkan), `muatUlangForm`, `bukaLantai`, `klikMesinLantai`, `simpanLampirKirim`). Suara ditulis ke file sementara lalu
diganti nama setelah utuh, jadi koneksi putus tidak meninggalkan file rusak di cache. Dialog keluar dari form yang belum
disimpan diterima; dialog lain ditutup dipakai ulang untuk skenario berikutnya. Label layar bahasa
Indonesia bisa beda dari naskah: "Material Receipt" tampil "Barang Masuk", tombol status mesin
"Produksi", "Masalah", dan seterusnya.
