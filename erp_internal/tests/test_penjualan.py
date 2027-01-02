"""Samuel's sales Excel (`penjualan.muat`): every row's months land in Sales History in full, spread over the
colour variants; the new types, raw materials with their price, minimum stock; nothing written by a second run."""

import frappe
from erpnext.controllers.item_variant import create_variant
from frappe.tests import IntegrationTestCase
from frappe.utils import getdate

from erp_internal import master, penjualan
from erp_internal.tests.utils import buat_perusahaan


class TestPenjualan(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.company = buat_perusahaan("_Uji Pabrik", "_UP")
		master.muat()
		cls.hasil = penjualan.muat(cls.company)
		cls.data = master.berkas(penjualan.BERKAS)

	def test_bagi(self):
		self.assertEqual(penjualan.bagi(10, 3), [4, 3, 3])
		self.assertEqual(penjualan.bagi(2, 4), [1, 1, 0, 0])
		self.assertEqual(sum(penjualan.bagi(73680, 7)), 73680)

	def test_jumlah_sama_excel(self):
		# Each Excel row and month, summed over its variants, equals the Excel figure in the stock UOM.
		self.assertEqual(self.hasil["baris_excel"], 33)
		for b in self.data["penjualan"]:
			kode = [k for t, j in b["barang"] for k in penjualan.varian(t, j)]
			self.assertTrue(kode, b["nama"])
			faktor = penjualan._faktor(kode[0], b["satuan"])
			for bulan, qty in b["qty"].items():
				ada = frappe.get_all(
					"Sales History",
					{"company": self.company, "item_code": ("in", kode), "bulan": getdate(f"{bulan}-01")},
					pluck="qty",
				)
				self.assertEqual(sum(ada), qty * faktor, f"{b['nama']} {bulan}")

	def test_dibagi_rata(self):
		# Piring Rotan Super, January: 360 lusin = 4,320 pcs over the mixed colours and Coklat.
		kode = penjualan.varian("PIRING-ROTAN", "Super")
		self.assertEqual(len(kode), 2)
		qty = [
			frappe.db.get_value(
				"Sales History",
				{"company": self.company, "item_code": k, "bulan": getdate("2026-01-01")},
				"qty",
			)
			for k in kode
		]
		self.assertEqual(qty, [2160, 2160])
		# Gayung Bajigur "DX, Soft" spreads over both types.
		self.assertEqual(
			len(penjualan.riwayat({"penjualan": [self.data["penjualan"][18]]}, master.Hasil())), 2
		)

	def test_barang_baru(self):
		self.assertEqual(frappe.db.get_value("Item", "SENDOK-BEBEK-CMP", "stock_uom"), "Ball Kecil")
		self.assertEqual(frappe.db.get_value("Item", "TOPLES-NASTAR-BNG-BNG", "stock_uom"), "Pcs")
		# Contents from the Admin's packing table (2026-12-30).
		for kode, uom, isi in (
			("SENDOK-BEBEK-CMP", "Ball", 5),
			("TOPLES-NASTAR-BNG-BNG", "Dus", 144),
			("GANTUNGAN-DINDA-HTM-HTM", "Dus", 720),
			("EMBER-VINCENT-3G-DX-CMP", "Ball", 48),
		):
			self.assertEqual(penjualan._faktor(kode, uom), isi, kode)
		self.assertEqual(len(penjualan.varian("GAYUNG-LUMBA", "Soft")), 1)
		self.assertEqual(len(penjualan.varian("GANTUNGAN-DINDA", "Hitam")), 1)
		# Sendok Panjang JSW is Sendok Makan Pack, sold per pack.
		self.assertEqual(
			frappe.db.get_value(
				"Sales History",
				{
					"company": self.company,
					"item_code": "SENDOK-MAKAN-PACK-BNG",
					"bulan": getdate("2026-08-01"),
				},
				"qty",
			)
			+ frappe.db.get_value(
				"Sales History",
				{
					"company": self.company,
					"item_code": "SENDOK-MAKAN-PACK-PTS",
					"bulan": getdate("2026-08-01"),
				},
				"qty",
			),
			120,
		)

	def test_bahan_baku(self):
		self.assertEqual(self.hasil["bahan_baku"], 7)
		self.assertEqual(
			frappe.db.get_value("Item", "BB-PP-WARNA", ["item_group", "stock_uom", "valuation_rate"]),
			("Bahan Baku", "Kg", 11850),
		)
		self.assertEqual(
			frappe.db.get_value(
				"Item Price",
				{"item_code": "BB-IMPECT-ORI", "price_list": penjualan.HARGA_BAHAN},
				"price_list_rate",
			),
			27000,
		)
		self.assertEqual(
			frappe.db.get_value("Price List", penjualan.HARGA_BAHAN, ["buying", "selling"]), (1, 0)
		)
		# A new Purchase Order takes its rates from it (it came at price 0 from "Standard Buying").
		self.assertEqual(
			frappe.db.get_single_value("Buying Settings", "buying_price_list"), penjualan.HARGA_BAHAN
		)
		self.assertEqual(frappe.db.get_default("buying_price_list"), penjualan.HARGA_BAHAN)

	def test_riwayat_warna_lama_pindah(self):
		# A colour switched off by `master.gabung_warna`: its months now stand on the mixed item, not twice.
		lama = create_variant("GAYUNG-LUMBA", {"Jenis": "Super", "Warna": "Biru"})
		lama.insert(ignore_permissions=True)
		penjualan._riwayat(self.company, {lama.name: {"2026-01": 99}}, master.Hasil())
		penjualan.muat(self.company)
		self.assertEqual(frappe.db.get_value("Item", lama.name, "disabled"), 1)
		self.assertFalse(frappe.db.exists("Sales History", {"item_code": lama.name}))
		self.test_jumlah_sama_excel()

	def test_stok_minimum(self):
		# Gayung Lumba Super: 6,140 lusin in 9 months: 73,680 / 9 / 2 = 4,093.3 -> 4,094.
		self.assertEqual(frappe.db.get_value("Item", "GAYUNG-LUMBA-SPR-CMP", "safety_stock"), 4094)
		# Gantungan BabyLove DX sold only 6 gross in August.
		for k in penjualan.varian("GANTUNGAN-BABY-LOVE", "DX"):
			self.assertLessEqual(frappe.db.get_value("Item", k, "safety_stock"), 864 / 9 / 2 + 1)

	def test_pigmen(self):
		# The pigment template: stocked in grams, bought per Kg, variants per colour (spec section 8, A1).
		item = frappe.get_doc("Item", "PIGMEN")
		self.assertEqual(
			(item.item_group, item.stock_uom, item.purchase_uom, item.has_variants),
			("Pigmen", "Gram", "Kg", 1),
		)
		self.assertEqual([a.attribute for a in item.attributes], ["Warna"])
		self.assertEqual({u.uom: u.conversion_factor for u in item.uoms}, {"Gram": 1, "Kg": 1000})

	def test_kedua_kali_tidak_menulis(self):
		self.assertEqual(penjualan.muat(self.company)["ditulis"], 0)
