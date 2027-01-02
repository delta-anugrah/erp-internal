"""Stock Sheet: in, out and left per item and document of one warehouse, as in the Admin's "stok jembatan 3"."""

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from erp_internal.planning.report.stock_sheet.stock_sheet import execute
from erp_internal.planning.report.stock_sheet.stock_sheet import kolom as judul
from erp_internal.setup import gudang
from erp_internal.tests.utils import (
	buat_barang,
	buat_pelanggan,
	buat_perusahaan,
	daftar_harga,
	lampirkan,
	stok_awal,
	tahun_fiskal,
)

BOLA, BAHAN = "_UJI-BUKU-GAYUNG", "_UJI-BUKU-PP"


class TestStockSheet(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.hari_ini = getdate(today())
		cls.lalu = getdate(add_days(today(), -5))
		tahun_fiskal(cls.hari_ini)
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.jadi, cls.pluit, cls.gudang_bahan = (
			gudang(cls.pabrik, g) for g in ("Gudang Barang Jadi", "Gudang Pluit", "Gudang Bahan Baku")
		)
		cls.pelanggan = buat_pelanggan("_Uji Pelanggan")
		cls.harga = daftar_harga("_Uji Harga Jual", jual=True)
		buat_barang(BOLA, "Barang Jadi", konversi={"Ball": 240, "Gross": 144})
		buat_barang(BAHAN, "Bahan Baku", "Kg")

	def laporan(self, **lain):
		f = {
			"company": self.pabrik,
			"dari": self.hari_ini,
			"sampai": self.hari_ini,
			"item_group": "Barang Jadi",
			"item_code": [BOLA],
		}
		kolom, baris, pesan = execute(f | lain)
		return kolom, baris, pesan

	def pindah(self, qty):
		se = frappe.get_doc(
			{
				"doctype": "Stock Entry",
				"company": self.pabrik,
				"stock_entry_type": "Material Transfer",
				"from_warehouse": self.jadi,
				"to_warehouse": self.pluit,
				"items": [
					{"item_code": BOLA, "qty": qty, "s_warehouse": self.jadi, "t_warehouse": self.pluit}
				],
			}
		).insert()
		se.submit()
		return se.name

	def kirim(self, qty, **lain):
		dn = frappe.get_doc(
			{
				"doctype": "Delivery Note",
				"company": self.pabrik,
				"customer": self.pelanggan,
				"currency": "IDR",
				"selling_price_list": self.harga,
				"set_warehouse": self.pluit,
				"items": [
					# Two lines of one item: one cell.
					{"item_code": BOLA, "qty": qty / 2, "rate": 100, "warehouse": self.pluit},
					{"item_code": BOLA, "qty": qty / 2, "rate": 100, "warehouse": self.pluit},
				],
				**lain,
			}
		).insert()
		lampirkan("Delivery Note", dn.name)
		dn.submit()
		return dn.name

	def test_masuk_keluar_sisa(self):
		stok_awal(self.pabrik, BOLA, 2400, "Gudang Barang Jadi", tanggal=self.lalu)
		stok_awal(self.pabrik, BOLA, 480, "Gudang Pluit", tanggal=self.lalu)
		masuk, keluar = self.pindah(1200), self.kirim(720)
		kolom, baris, pesan = self.laporan()
		self.assertIsNone(pesan)
		self.assertIn("(Ball)", kolom[4]["label"])  # its packing, not Gross and not pieces
		self.assertEqual([c["fieldname"] for c in kolom[4:]], ["m0", "k0", "s0"])
		self.assertEqual(
			[(r.get("dokumen"), r.get("m0"), r.get("k0"), r.get("s0")) for r in baris],
			[
				(None, None, None, 2),  # no warehouse picked: Pluit
				(masuk, 5, None, 7),
				(keluar, None, 3, 4),
				(None, 5, 3, 4),
			],
		)
		self.assertEqual(baris[1].keterangan, "Gudang Barang Jadi → Gudang Pluit")
		self.assertEqual(
			baris[2].keterangan, frappe.db.get_value("Customer", self.pelanggan, "customer_name")
		)
		# A stock count that finds one ball less is one out.
		stok_awal(self.pabrik, BOLA, 720, "Gudang Pluit")
		self.assertEqual([self.laporan()[1][-2].get(k) for k in ("m0", "k0", "s0")], [None, 1, 3])
		# Dadap's own side, and the whole period from before the first stock.
		self.assertEqual(self.laporan(gudang=self.jadi)[1][-1].s0, 5)
		semua = self.laporan(dari=add_days(self.lalu, -1))[1]
		self.assertEqual((semua[0].s0, semua[-1].s0), (0, 3))

	def test_bahan_terpisah(self):
		stok_awal(self.pabrik, BAHAN, 150.5, "Gudang Bahan Baku")
		kolom, baris, _pesan = self.laporan(item_group="Bahan Baku", item_code=[BAHAN])
		self.assertIn("(Kg)", kolom[4]["label"])
		self.assertEqual(baris[-1].s0, 150.5)
		self.assertEqual(self.laporan(item_code=[BAHAN])[1], [])  # no finished good

	def test_judul_kolom_bukan_html(self):
		kolom = judul(
			[frappe._dict(item_name='Ember 10" onmouseover=alert(1) <img src=x> & Co', satuan="Pcs")]
		)
		for tanda in '<>"':
			self.assertNotIn(tanda, kolom[4]["label"])
		self.assertIn("& Co", kolom[4]["label"])

	def test_ditolak(self):
		lain = gudang(buat_perusahaan("_Uji Pabrik 2", "_UP2"), "Gudang Pluit")
		for f in ({"gudang": lain}, {"item_group": "Lain"}, {"sampai": "2020-01-01"}, {"company": None}):
			with self.assertRaises(frappe.ValidationError):
				self.laporan(**f)
