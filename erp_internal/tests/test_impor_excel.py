"""Import from Excel: the templates open and come back, a preview writes nothing, a refused row stays out alone, the
stock count is only a draft, and who may import."""

import io

import frappe
from frappe.tests import IntegrationTestCase
from openpyxl import Workbook, load_workbook

from erp_internal.impor_excel import JENIS, MAKS_MITRA, pratinjau, template, terapkan
from erp_internal.setup import gudang
from erp_internal.tampilan import ADMIN, PRODUKSI
from erp_internal.tests.test_impor_kapasitas import buat_berkas
from erp_internal.tests.utils import buat_barang, buat_pengguna, buat_perusahaan, daftar_harga, stok_awal

NORMAL = "_Uji Harga Normal"


def berkas(*baris: list) -> str:
	buku = Workbook()
	for b in baris:
		buku.active.append(b)
	arsip = io.BytesIO()
	buku.save(arsip)
	return buat_berkas(f"_uji_impor_{frappe.generate_hash(length=8)}.xlsx", arsip.getvalue())


def hasil(h: dict) -> list[str]:
	return [b["hasil"] for b in h["baris"]]


class TestImporExcel(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.biji = buat_barang("_UJI-BIJI-PP", "Bahan Baku", "Kg")
		daftar_harga(NORMAL, jual=True)

	def setUp(self):
		self.addCleanup(frappe.set_user, "Administrator")
		frappe.db.savepoint("uji_impor")
		self.addCleanup(frappe.db.rollback, save_point="uji_impor")
		self.addCleanup(setattr, frappe.local, "lang", frappe.local.lang)
		frappe.local.lang = "en"
		frappe.db.set_single_value("Selling Settings", "selling_price_list", NORMAL)
		frappe.db.delete("Item Price", {"price_list": NORMAL})

	def test_pelanggan(self):
		url = berkas(
			["Nama Pelanggan", "No HP", "Alamat", "Kota", "Daftar Harga", "Catatan"],
			["_Uji Toko Baru", "0812-3456-7890", "Jl. Contoh 1", "Bandung", NORMAL],
			["_uji toko baru", "", "", "", ""],
			["_Uji Tanpa Kota", "", "Jl. Contoh 2", "", ""],
			["", "0812", "", "", ""],
			["_Uji Harga Salah", "", "", "", "Tidak Ada"],
		)
		sebelum = frappe.db.count("Customer")
		h = pratinjau("customer", url)
		self.assertEqual(hasil(h), ["New", "Refused", "Refused", "Refused", "Refused"])
		self.assertEqual(h["kolom_asing"], ["Catatan"])
		self.assertEqual(frappe.db.count("Customer"), sebelum)  # nothing written yet
		self.assertEqual(hasil(terapkan("customer", url))[0], "New")
		self.assertEqual(frappe.db.count("Customer"), sebelum + 1)
		doc = frappe.get_doc("Customer", {"customer_name": "_Uji Toko Baru"})
		self.assertEqual((doc.mobile_no, doc.default_price_list), ("0812-3456-7890", NORMAL))
		self.assertEqual(frappe.db.get_value("Address", doc.customer_primary_address, "city"), "Bandung")
		self.assertEqual(hasil(terapkan("customer", url))[0], "Unchanged")

	def test_terlalu_banyak(self):
		url = berkas(
			["Nama Pelanggan", "Telepon"], *([f"_Uji Banyak {i}", ""] for i in range(MAKS_MITRA + 1))
		)
		self.assertRaisesRegex(frappe.ValidationError, str(MAKS_MITRA), terapkan, "customer", url)
		self.assertFalse(frappe.db.exists("Customer", {"customer_name": "_Uji Banyak 0"}))

	def test_supplier_dan_barang(self):
		url = berkas(["Nama Supplier", "Telepon"], ["_Uji Supplier Impor", 81234567890])
		self.assertEqual(hasil(terapkan("supplier", url)), ["New"])
		self.assertTrue(frappe.db.exists("Supplier", {"supplier_name": "_Uji Supplier Impor"}))
		url = berkas(
			["Kode Barang", "Nama Barang", "Grup", "Satuan"],
			["_UJI-DUS-IMPOR", "Dus impor", "kemasan", "Buah"],
			["_UJI-SALAH", "Salah grup", "Entah", "Buah"],
			["_UJI-SALAH-2", "Salah satuan", "Kemasan", "Entah"],
		)
		self.assertEqual(hasil(terapkan("item", url)), ["New", "Refused", "Refused"])
		self.assertEqual(frappe.db.get_value("Item", "_UJI-DUS-IMPOR", "item_group"), "Kemasan")

	def test_harga(self):
		url = berkas(
			["Kode Barang", "Satuan", "Harga Baru"],
			[self.biji, "Kg", "15.000,50"],
			[self.biji, "Kg", 9],
			["_TIDAK-ADA", "Kg", 5],
			[self.biji, "Lusin", 5],
			[self.biji, "Kg", None],
		)
		self.assertEqual(hasil(pratinjau("price", url)), ["New", "Refused", "Refused", "Refused", "Skipped"])
		self.assertEqual(frappe.db.count("Item Price", {"price_list": NORMAL}), 0)
		terapkan("price", url)
		self.assertEqual(
			frappe.get_all("Item Price", {"price_list": NORMAL}, pluck="price_list_rate"), [15000.5]
		)
		# The template lists that price now; untouched it changes nothing.
		isi = self.unduh("price")
		self.assertIn((self.biji, "Kg", 15000.5), [(r[0], r[2], r[3]) for r in isi[1:]])
		self.assertEqual(set(hasil(pratinjau("price", berkas(*isi)))), {"Skipped"})

	def test_stok(self):
		stok_awal(self.pabrik, self.biji, 100, "Gudang Bahan Baku")
		wh = gudang(self.pabrik, "Gudang Bahan Baku")
		kini = lambda: frappe.db.get_value("Bin", {"item_code": self.biji, "warehouse": wh}, "actual_qty")  # noqa: E731
		sebelum = kini()
		url = berkas(
			["Kode Barang", "Gudang", "Jumlah Hitungan"],
			[self.biji, "Gudang Bahan Baku", sebelum + 5],
			[self.biji, "Entah", 5],
		)
		self.assertNotIn("dokumen", pratinjau("stock", url))
		h = terapkan("stock", url)
		self.assertEqual(hasil(h), ["Changed", "Refused"])
		doc = frappe.get_doc("Stock Reconciliation", h["dokumen"])
		self.assertEqual((doc.docstatus, doc.items[0].qty), (0, sebelum + 5))
		self.assertEqual(kini(), sebelum)  # only a draft
		doc.submit()
		self.assertEqual(kini(), sebelum + 5)
		self.assertIn(self.biji, [r[0] for r in self.unduh("stock")[1:]])

	def unduh(self, jenis: str) -> list[tuple]:
		template(jenis)
		isi = frappe.response.pop("filecontent")
		for k in ("filename", "type"):
			frappe.response.pop(k)
		return list(load_workbook(io.BytesIO(isi)).active.values)

	def test_template(self):
		for jenis, j in JENIS.items():
			self.assertEqual(list(self.unduh(jenis)[0]), [a[0] for a in j["kolom"].values()], jenis)
		self.assertRaises(frappe.ValidationError, template, "entah")

	def test_hak(self):
		url = berkas(["Nama Pelanggan", "Telepon"], ["_Uji Hak", "1"])
		admin = buat_pengguna("_uji.impor.admin@example.com", ADMIN, ADMIN, self.pabrik)
		frappe.db.set_value("File", {"file_url": url}, "owner", admin)
		frappe.set_user(admin)
		self.assertEqual(hasil(terapkan("customer", url)), ["New"])
		frappe.set_user(buat_pengguna("_uji.impor.produksi@example.com", PRODUKSI, PRODUKSI, self.pabrik))
		for jenis in JENIS:
			self.assertRaises(frappe.PermissionError, template, jenis)
			self.assertRaises(frappe.PermissionError, pratinjau, jenis, url)
			self.assertRaises(frappe.PermissionError, terapkan, jenis, url)
