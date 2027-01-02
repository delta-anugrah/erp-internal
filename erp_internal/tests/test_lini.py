"""The two lines, EPP and Pola Plastik (lini.py): which line a record gets, the pick, and what it narrows."""

from unittest.mock import patch

import frappe
from erpnext.accounts.doctype.payment_entry.payment_entry import get_payment_entry
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from erp_internal import beranda, lini
from erp_internal.kelengkapan import periksa
from erp_internal.lini import EPP, POLA, SEMUA
from erp_internal.planning.report.missing_documents.missing_documents import data as tanpa_berkas
from erp_internal.planning.report.order_progress.order_progress import execute as per_po
from erp_internal.planning.report.order_readiness.order_readiness import execute as siap_order
from erp_internal.planning.report.sales_list.sales_list import execute as daftar_jual
from erp_internal.setup import gudang
from erp_internal.tampilan import ADMIN, PRODUKSI
from erp_internal.tests.test_tampilan import boot_menu, pengguna_profil
from erp_internal.tests.utils import (
	buat_barang,
	buat_order,
	buat_pelanggan,
	buat_pemasok,
	buat_perusahaan,
	buat_varian,
	daftar_harga,
	lampirkan,
	stok_awal,
	tahun_fiskal,
)

E, P, NETRAL = "_UJI-LINI-EPP", "_UJI-LINI-POLA", "_UJI-LINI-PIGMEN"


class TestLini(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(getdate(today()))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.jadi = gudang(cls.pabrik, "Gudang Barang Jadi")
		buat_barang(E, "Barang Jadi", erp_lini=EPP)
		buat_barang(P, "Barang Jadi")
		buat_barang(NETRAL, "Pigmen", satuan="Gram")
		cls.pelanggan, cls.pemasok = buat_pelanggan("_Uji Pelanggan Lini"), buat_pemasok("_Uji Pemasok Lini")
		cls.admin = pengguna_profil(ADMIN, "lini")
		cls.produksi = pengguna_profil(PRODUKSI, "lini")

	def setUp(self):
		frappe.db.savepoint("lini")
		self.addCleanup(frappe.db.rollback, save_point="lini")
		self.addCleanup(frappe.set_user, "Administrator")

	def order(self, *kode, submit=False):
		so = buat_order(
			self.pabrik, self.pelanggan, kode[0], 5, getdate(today()), getdate(today()), submit=False
		)
		for k in kode[1:]:
			so.append("items", {"item_code": k, "qty": 1, "rate": 1000, "warehouse": self.jadi})
		so.save()
		if submit:
			lampirkan("Sales Order", so.name)
			so.reload().submit()
		return so

	def lini(self, doctype, nama):
		return frappe.db.get_value(doctype, nama, "erp_lini")

	def test_barang_baru(self):
		self.assertEqual([self.lini("Item", k) for k in (E, P, NETRAL)], [EPP, POLA, ""])
		# EPP's own names, and a new item or customer made while working in EPP.
		self.assertEqual(lini._bawaan("Item", "SEAL-CAP", "Barang Jadi", None), EPP)
		self.assertEqual(lini._bawaan("Item", "Karung", "Kemasan", None), EPP)
		self.assertEqual(lini._bawaan("Customer", "PT. Empat Putra Pangestu", None, POLA), EPP)
		with patch.object(lini, "aktif", return_value=EPP):
			self.assertEqual(self.lini("Item", buat_barang("_UJI-LINI-BARU", "Barang Jadi")), EPP)
			self.assertEqual(self.lini("Customer", buat_pelanggan("_Uji Pelanggan EPP")), EPP)
			self.assertEqual(self.lini("Supplier", buat_pemasok("_Uji Pemasok EPP")), "")

	def test_dokumen(self):
		self.assertEqual(self.order(E).erp_lini, EPP)
		self.assertEqual(self.order(P, NETRAL).erp_lini, POLA)
		self.assertEqual(self.order(NETRAL).erp_lini, POLA)  # only shared items: the customer's line
		with self.assertRaisesRegex(frappe.ValidationError, E):
			self.order(E, P)

	def test_beli_boleh_campur(self):
		def po(*kode):
			return frappe.get_doc(
				{
					"doctype": "Purchase Order",
					"company": self.pabrik,
					"supplier": self.pemasok,
					"currency": "IDR",
					"buying_price_list": daftar_harga("_Uji Harga Beli", jual=False),
					"transaction_date": today(),
					"items": [{"item_code": k, "qty": 1, "rate": 1000} for k in kode],
				}
			).insert()

		frappe.db.set_value("Item", {"name": ("in", (E, P))}, "is_purchase_item", 1)
		frappe.clear_cache(doctype="Item")
		self.assertEqual(po(E, NETRAL).erp_lini, EPP)
		self.assertEqual(po(E, P).erp_lini, "")
		self.assertEqual(po(NETRAL).erp_lini, "")

	def test_bayar_ikut_dokumen(self):
		so = self.order(E, submit=True)
		pe = get_payment_entry("Sales Order", so.name)
		pe.update({"reference_no": "1", "reference_date": today()})
		self.assertEqual(pe.insert().erp_lini, EPP)
		pe.set("references", [])
		pe.save()
		self.assertEqual(pe.erp_lini, POLA)  # an advance: the customer's line

	def test_pindah_lini(self):
		so = self.order(P, submit=True)
		pe = get_payment_entry("Sales Order", so.name)
		pe.update({"reference_no": "1", "reference_date": today()})
		pe.insert()
		lain = self.order(E)
		barang = frappe.get_doc("Item", P)
		barang.erp_lini = EPP
		barang.save()
		self.assertEqual(self.lini("Sales Order", so.name), EPP)
		self.assertEqual(self.lini("Payment Entry", pe.name), EPP)
		self.assertEqual(self.lini("Sales Order", lain.name), EPP)

	def test_varian_ikut_template(self):
		templat = "_UJI-LINI-TEMPLAT"
		varian = buat_varian(templat, ["Besar"], ["Merah", "Biru"])
		self.assertEqual({self.lini("Item", v) for v in varian}, {POLA})
		doc = frappe.get_doc("Item", templat)
		doc.erp_lini = EPP
		doc.save()
		self.assertEqual({self.lini("Item", v) for v in varian}, {EPP})

	def test_lengkapi(self):
		so, netral = self.order(E), self.order(P)
		for nama in (so.name, netral.name):
			frappe.db.set_value("Sales Order", nama, "erp_lini", None, update_modified=False)
		frappe.db.set_value("Item", P, "erp_lini", None)
		lini.lengkapi()
		self.assertEqual(self.lini("Item", P), POLA)
		self.assertEqual(self.lini("Sales Order", so.name), EPP)
		self.assertEqual(self.lini("Sales Order", netral.name), POLA)
		# A second run writes nothing, and a line set by hand stays.
		frappe.db.set_value("Item", P, "erp_lini", "")
		with patch.object(frappe.db, "set_value") as tulis:
			lini.lengkapi()
		tulis.assert_not_called()

	def test_pilih(self):
		frappe.set_user(self.produksi)
		self.assertRaises(frappe.PermissionError, lini.pilih, EPP)
		b = frappe._dict()
		lini.boot(b)
		self.assertEqual(b.erp_lini, {"bisa": False})
		frappe.set_user(self.admin)
		self.assertRaises(frappe.ValidationError, lini.pilih, "Lain")
		self.assertIsNone(lini.aktif())
		for nilai, kini in ((EPP, EPP), (SEMUA, None), (POLA, POLA)):
			lini.pilih(nilai)
			self.assertEqual(lini.aktif(), kini)

	def test_menu(self):
		for nilai, ada, tidak in (
			(EPP, "shift-calendar", "region-prices"),
			(POLA, "region-prices", "shift-calendar"),
		):
			frappe.set_user(self.admin)
			lini.pilih(nilai)
			b = boot_menu(self.admin)
			frappe.set_user(self.admin)
			lini.boot(b)
			link = {i["link_to"] for m in b.erp_menu for i in m["items"]}
			self.assertIn(ada, link)
			self.assertNotIn(tidak, link)
			self.assertEqual(b.erp_lini["aktif"], nilai)

	def test_daftar_dan_angka(self):
		a, b = self.order(E, submit=True), self.order(P, submit=True)
		frappe.db.set_value("Sales Order", b.name, "erp_lini", None)  # NULL counts as shared
		nama = frappe.get_list("Sales Order", lini.saring(EPP), pluck="name", limit=0)
		self.assertIn(a.name, nama)
		self.assertIn(b.name, nama)
		frappe.db.set_value("Sales Order", b.name, "erp_lini", POLA)
		self.assertNotIn(b.name, frappe.get_list("Sales Order", lini.saring(EPP), pluck="name", limit=0))
		frappe.set_user(self.admin)
		lini.pilih(SEMUA)
		semua = beranda.angka()["Sales Order"]["n"]
		lini.pilih(EPP)
		self.assertLess(beranda.angka()["Sales Order"]["n"], semua)

	def test_laporan_stok(self):
		for k in (E, P):
			stok_awal(self.pabrik, k, 7, "Gudang Barang Jadi")
		f = {"company": self.pabrik, "from_date": add_days(today(), -1), "to_date": today()}

		def kode(report, **lain):
			baris = lini.run(report, frappe.as_json(f | lain), are_default_filters=False)["result"]
			return {r.get("item_code") for r in baris if isinstance(r, dict)}

		for report in lini.LAPORAN_STOK:
			self.assertLessEqual({E, P}, kode(report))
			self.assertIn(E, kode(report, lini=EPP))
			self.assertNotIn(P, kode(report, lini=EPP))
			self.assertNotIn(P, kode(report, lini=EPP, item_code=[P]))  # never every item instead
			self.assertNotIn(E, kode(report, lini=EPP, item_code=[P]))

	def test_ekspor_stok(self):
		frappe.local.form_dict = frappe._dict(
			report_name="Stock Balance", filters=frappe.as_json({"company": self.pabrik, "lini": EPP})
		)
		self.addCleanup(setattr, frappe.local, "form_dict", frappe._dict())
		with patch.object(lini.query_report, "export_query") as asli:
			lini.export_query()
		asli.assert_called_once()
		f = frappe.parse_json(frappe.local.form_dict.filters)
		self.assertNotIn("lini", f)
		self.assertIn(E, f["item_code"])
		self.assertNotIn(P, f["item_code"])

	def test_laporan_kita(self):
		a, b = self.order(E, submit=True), self.order(P, submit=True)
		for so in (a, b):
			so.db_set("erp_lini", so.erp_lini)
			frappe.db.delete("File", {"attached_to_name": so.name})
		nama = {r["name"] for r in tanpa_berkas(self.pabrik, EPP)}
		self.assertIn(a.name, nama)
		self.assertNotIn(b.name, nama)
		kode = {r["item_code"] for r in siap_order({"company": self.pabrik, "lini": EPP})[1]}
		self.assertIn(E, kode)
		self.assertNotIn(P, kode)
		kurang = {r["nama"] for r in periksa(company=self.pabrik, lini=EPP)}
		self.assertIn(E, kurang)
		self.assertNotIn(P, kurang)
		f = {"company": self.pabrik, "dari": today(), "sampai": today(), "lini": EPP}
		self.assertNotIn(P, {r.get("item_name") for r in daftar_jual(f)[1]})
		self.assertEqual({r.get("item_name") for r in per_po(f)[1] if not r.get("total")}, {E})
		with self.assertRaises(frappe.ValidationError):
			daftar_jual(f | {"lini": "Lain"})
