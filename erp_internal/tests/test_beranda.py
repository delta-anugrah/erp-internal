"""Beranda (erp_internal/beranda.py): the layout kept per user, the numbers, and the page after login."""

from unittest.mock import patch

import frappe
from erpnext.buying.doctype.purchase_order.purchase_order import make_purchase_receipt
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today
from frappe.website.utils import get_role_home_page_via_hooks

from erp_internal import beranda
from erp_internal.setup import gudang
from erp_internal.tampilan import ADMIN, PRODUKSI, SUPER_ADMIN
from erp_internal.tests.test_tampilan import boot_menu, pengguna_profil
from erp_internal.tests.utils import (
	buat_barang,
	buat_bom,
	buat_hasil,
	buat_mesin,
	buat_pelanggan,
	buat_pemasok,
	buat_pengguna,
	buat_perusahaan,
	daftar_harga,
	lampirkan,
	stok_awal,
	tahun_fiskal,
)

JADI, PP = "_UJI-BRD-EMBER", "_UJI-BRD-PP"


class TestBeranda(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(getdate(today()))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.gudang = gudang(cls.pabrik, "Gudang Barang Jadi")
		buat_barang(JADI, "Barang Jadi")
		buat_barang(PP, "Bahan Baku", satuan="Kg")
		cls.bom = buat_bom(JADI, {PP: 0.05}, company=cls.pabrik)
		cls.mesin = buat_mesin(43)
		cls.pelanggan, cls.pemasok = buat_pelanggan("_Uji Pelanggan"), buat_pemasok("_Uji Pemasok")
		cls.harga = {
			True: daftar_harga("_Uji Harga Jual", jual=True),
			False: daftar_harga("_Uji Harga Beli", jual=False),
		}
		cls.admin = pengguna_profil(ADMIN, "beranda")
		cls.produksi = pengguna_profil(PRODUKSI, "beranda")
		cls.tanpa = buat_pengguna("_uji.beranda.tanpa@example.com", None, None, None)

	def setUp(self):
		frappe.db.savepoint("beranda")
		self.addCleanup(frappe.db.rollback, save_point="beranda")
		self.addCleanup(frappe.set_user, "Administrator")

	def angka(self, u: str) -> dict:
		frappe.set_user(u)
		try:
			return beranda.angka()
		finally:
			frappe.set_user("Administrator")

	def dokumen(self, doctype: str, ajukan: bool):
		jual = doctype in ("Sales Order", "Delivery Note")
		doc = frappe.get_doc(
			{
				"doctype": doctype,
				"company": self.pabrik,
				**({"customer": self.pelanggan} if jual else {"supplier": self.pemasok}),
				"currency": "IDR",
				"selling_price_list" if jual else "buying_price_list": self.harga[jual],
				"transaction_date": today(),
				"delivery_date": add_days(today(), 7),
				"schedule_date": add_days(today(), 7),
				"set_warehouse": self.gudang,
				# a finished good is made, not bought (beli.barang_jadi)
				"items": [
					{"item_code": JADI if jual else PP, "qty": 10, "rate": 1000, "warehouse": self.gudang}
				],
			}
		).insert()
		if ajukan:
			lampirkan(doctype, doc.name)
			doc.submit()
		return doc

	def order_kerja(self, tanggal: str | None = None) -> str:
		wo = frappe.get_doc(
			{
				"doctype": "Work Order",
				"production_item": JADI,
				"bom_no": self.bom,
				"qty": 1000,
				"company": self.pabrik,
				"erp_mesin": self.mesin,
				"skip_transfer": 1,
			}
		).insert()
		wo.submit()
		if tanggal:
			frappe.db.set_value("Work Order", wo.name, "creation", tanggal, update_modified=False)
		return wo.name

	def test_simpan_tampilan(self):
		self.assertEqual(self.pilihan(self.admin), {"tampilan": "alur", "bisa_ganti": True})
		lain = pengguna_profil(SUPER_ADMIN, "beranda")
		frappe.set_user(self.admin)
		beranda.simpan_tampilan("kelompok")
		self.assertRaises(frappe.ValidationError, beranda.simpan_tampilan, "tabel")
		frappe.set_user(self.produksi)
		self.assertRaises(frappe.PermissionError, beranda.simpan_tampilan, "kelompok")
		frappe.set_user("Administrator")
		self.assertEqual(self.pilihan(self.admin)["tampilan"], "kelompok")
		self.assertEqual(self.pilihan(lain)["tampilan"], "alur")  # one user's pick is not another's
		self.assertFalse(self.pilihan(self.produksi)["bisa_ganti"])
		frappe.defaults.set_user_default(beranda.KUNCI, "lama", self.admin)  # a value nobody knows any more
		self.assertEqual(self.pilihan(self.admin)["tampilan"], "alur")

	def pilihan(self, u: str) -> dict:
		frappe.set_user(u)
		boot = frappe._dict()
		beranda.boot(boot)
		frappe.set_user("Administrator")
		return boot.erp_beranda

	def test_angka_dokumen(self):
		dulu = self.angka(self.admin)
		so = self.dokumen("Sales Order", True)
		self.dokumen("Sales Order", False)  # a draft order is not one to deliver
		po = self.dokumen("Purchase Order", True)
		self.dokumen("Purchase Order", False)
		self.dokumen("Delivery Note", False)
		make_purchase_receipt(po.name).insert()
		buat_barang("_UJI-BRD-BARU", "Barang Jadi")
		kini = self.angka(self.admin)
		beda = {k: kini[k]["n"] - dulu[k]["n"] for k in beranda.HITUNG}
		self.assertEqual(
			beda,
			{
				"Sales Order": 1,
				"Purchase Order": 1,
				"Delivery Note": 1,
				"Sales Invoice": 0,
				"Purchase Receipt": 1,
				"Work Order": 0,
				"Customer": 0,
				"Supplier": 0,
				"Item": 1,
			},
		)
		so.update_status("Closed")
		self.assertEqual(self.angka(self.admin)["Sales Order"], dulu["Sales Order"])

	def test_angka_mesin(self):
		frappe.db.set_value("Workstation", self.mesin, "status", "Off")
		dulu = self.angka(self.produksi)["production-floor"]["n"]
		frappe.db.set_value("Workstation", self.mesin, "status", "Production")
		self.assertEqual(self.angka(self.produksi)["production-floor"]["n"], dulu + 1)

	def test_shift_kemarin(self):
		kemarin = add_days(today(), -1)
		frappe.db.set_value("Production Entry", {"posting_date": kemarin}, "docstatus", 2)
		frappe.db.set_value("Work Order", {"docstatus": 1}, "status", "Completed")
		self.assertNotIn("daily-input", self.angka(self.produksi))  # nothing open: no number
		stok_awal(self.pabrik, PP, 100, "Gudang Bahan Baku", tanggal=add_days(today(), -3))
		wo = self.order_kerja(add_days(today(), -3))
		self.assertEqual(self.angka(self.produksi)["daily-input"], {"n": 2})
		buat_hasil(wo, good=10, posting_date=kemarin, shift="Shift 1")
		self.assertEqual(self.angka(self.produksi)["daily-input"], {"n": 1})
		buat_hasil(wo, good=10, posting_date=kemarin, shift="Shift 2")
		self.assertEqual(self.angka(self.produksi)["daily-input"], {"n": 0})
		self.assertGreaterEqual(self.angka(self.admin)["Work Order"]["n"], 1)

	def test_angka_siap_order(self):
		from erp_internal.planning.report.order_readiness.order_readiness import execute

		frappe.defaults.set_user_default("Company", self.pabrik, self.admin)
		status = [r["status"] for r in execute({"company": self.pabrik})[1]]
		self.assertEqual(
			self.angka(self.admin)["Order Readiness"],
			{"siap": status.count("OK"), "kurang": len(status) - status.count("OK")},
		)

	def test_angka_tanpa_hak(self):
		# Left out, never 0.
		self.assertEqual(self.angka(self.tanpa), {})
		for link in ("Sales Order", "Purchase Order", "Delivery Note", "Customer", "Order Readiness"):
			self.assertNotIn(link, self.angka(self.produksi))

	def test_angka_satu_gagal(self):
		with patch.object(beranda, "_mesin_jalan", side_effect=ValueError("rusak")):
			hasil = self.angka(self.admin)
		self.assertNotIn("production-floor", hasil)
		self.assertIn("Item", hasil)

	def test_halaman_awal(self):
		for profil in (SUPER_ADMIN, ADMIN, PRODUKSI):
			u = pengguna_profil(profil, "beranda")
			frappe.set_user(u)
			try:
				self.assertEqual(get_role_home_page_via_hooks(), "desk/beranda")
				self.assertTrue(frappe.get_doc("Page", "beranda").is_permitted())
			finally:
				frappe.set_user("Administrator")
			self.assertIn("beranda", boot_menu(u).page_info, profil)
		self.assertNotIn("beranda", boot_menu(self.tanpa).page_info)  # bare /desk stays the Apps screen
