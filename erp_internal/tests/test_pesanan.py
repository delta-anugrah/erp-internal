"""The short Sales Order (spec 2026-12-30-rapikan-form): no delivery date needed, the proposed PO number, and the forms
without the fields nobody uses."""

import json

import frappe
from erpnext.controllers.accounts_controller import update_child_qty_rate
from erpnext.selling.doctype.sales_order.sales_order import make_delivery_note
from erpnext.stock.doctype.delivery_note.delivery_note import make_sales_invoice
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, get_first_day, getdate, today

from erp_internal import master
from erp_internal.pesanan import usul_nomor_po
from erp_internal.planning.report.order_readiness.order_readiness import execute as order_readiness
from erp_internal.seal_cap import TEMPLATE
from erp_internal.setup import TATA_FORM, gudang
from erp_internal.tests.test_seal_cap import varian
from erp_internal.tests.utils import (
	buat_barang,
	buat_bom,
	buat_order,
	buat_pelanggan,
	buat_perusahaan,
	stok_awal,
	tahun_fiskal,
)


class TestPesanan(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(getdate(today()))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.ember = buat_barang("_UJI-EMBER", "Barang Jadi")
		cls.pelanggan = buat_pelanggan("_Uji Pelanggan")
		master.muat()

	def setUp(self):
		frappe.db.savepoint("pesanan")
		self.addCleanup(frappe.db.rollback, save_point="pesanan")

	def pesanan(self, qty: float = 10, kirim=None, submit: bool = True):
		return buat_order(
			self.pabrik, self.pelanggan, self.ember, qty, getdate(today()), kirim, submit=submit
		)

	def nomor(self, *po_no: str, docstatus: int = 0):
		"""Only these PO numbers exist."""
		frappe.db.set_value("Sales Order", {"po_no": ("is", "set")}, "po_no", None)
		for n in po_no:
			so = self.pesanan(submit=False)
			frappe.db.set_value("Sales Order", so.name, {"po_no": n, "docstatus": docstatus})

	def test_tanpa_tanggal_kirim(self):
		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		so = self.pesanan()
		self.assertEqual((so.docstatus, so.delivery_date, so.items[0].delivery_date), (1, None, None))
		self.assertIn("TGL KIRIM", frappe.get_print("Sales Order", so.name, "PO Samuel"))

		# Update Items on the submitted order, then a delivery note and its invoice.
		d = so.items[0]
		baris = {"docname": d.name, "item_code": d.item_code, "qty": 12, "rate": d.rate, "uom": d.uom}
		update_child_qty_rate(
			"Sales Order", json.dumps([{**baris, "conversion_factor": d.conversion_factor}]), so.name
		)
		so.reload()
		self.assertEqual((so.items[0].qty, so.items[0].delivery_date), (12, None))
		dn = make_delivery_note(so.name)
		dn.set_warehouse = gudang(self.pabrik, "Gudang Barang Jadi")
		dn.insert()
		dn.submit()
		si = make_sales_invoice(dn.name).insert()
		self.assertEqual(si.items[0].sales_order, so.name)

	def test_tanggal_kirim_tetap_dicek(self):
		kemarin = add_days(today(), -1)
		self.assertRaises(frappe.ValidationError, self.pesanan, kirim=kemarin, submit=False)
		# A date on the line alone still becomes the order's, as in ERPNext.
		so = self.pesanan(submit=False)
		so.items[0].delivery_date = add_days(today(), 3)
		so.save()
		self.assertEqual(getdate(so.delivery_date), getdate(add_days(today(), 3)))
		# Cleared again on both (the form clears the lines with the order's date).
		so.delivery_date = so.items[0].delivery_date = None
		so.save()
		self.assertFalse(so.reload().delivery_date)

	def test_siap_order_tanpa_tanggal(self):
		sebelum = self.siap()
		self.pesanan(100000)
		sesudah = self.siap()
		self.assertEqual(sesudah.terbuka - sebelum.terbuka, 100000)

	def siap(self):
		return next(
			frappe._dict(r)
			for r in order_readiness({"company": self.pabrik, "bulan": get_first_day(today())})[1]
			if r["item_code"] == self.ember
		)

	def test_nomor_po(self):
		pas = varian("PAS")
		self.nomor()
		self.assertEqual(usul_nomor_po([pas], "2026-12-30"), "PO-001-PAS/EPP/DA/2026-12")  # a shape to edit
		self.nomor("PO 12", "061 PAS EPP DA", "No. PO. 001 - MHG/EPP/DA/2026-06")
		self.assertEqual(usul_nomor_po([pas], "2026-12-30"), "PO-002-PAS/EPP/DA/2026-12")
		self.nomor("061-PAS/EPP/DA/2026-12", "PO-009-NKP/EPP/DA/2026-08")
		self.assertEqual(
			usul_nomor_po(json.dumps([self.ember, pas]), "2027-01-02"), "PO-062-PAS/EPP/DA/2027-01"
		)
		cn = varian("CN")
		kunci = {"parent": cn, "attribute": "Merk"}
		frappe.db.set_value("Item Variant Attribute", kunci, "attribute_value", "PT CN")
		self.assertEqual(usul_nomor_po([cn], "2026-12-30"), "PO-062-CN/EPP/DA/2026-12")
		self.assertIsNone(usul_nomor_po([self.ember, TEMPLATE], "2026-12-30"))
		self.nomor("061-PAS/EPP/DA/2026-12", docstatus=2)
		self.assertEqual(usul_nomor_po([pas], "2026-12-30"), "PO-001-PAS/EPP/DA/2026-12")

	def test_nomor_po_perlu_izin(self):
		pas = varian("PAS")
		with self.set_user("Guest"):
			self.assertRaises(frappe.PermissionError, usul_nomor_po, [pas], "2026-12-30")

	def test_pajak_tampil_kalau_ada(self):
		# Hidden tax must never count unseen: the sections show again on a document with tax rows.
		for doctype in ("Sales Order", "Delivery Note", "Sales Invoice"):
			meta = frappe.get_meta(doctype)
			urutan = [f.fieldname for f in meta.fields]
			for field in ("taxes_and_charges", "taxes", "total_taxes_and_charges"):
				bagian = next(
					f for f in reversed(meta.fields[: urutan.index(field)]) if f.fieldtype == "Section Break"
				)
				self.assertEqual(bagian.depends_on, "eval:doc.taxes?.length", f"{doctype}.{field}")
				self.assertFalse(bagian.hidden)

	def test_seri_bawaan(self):
		# The hidden number series is filled by itself, on every form that hides it.
		for doctype, tata in TATA_FORM.items():
			if "naming_series" in tata.get("syarat", {}):
				df = frappe.get_meta(doctype).get_field("naming_series")
				self.assertEqual(df.default, df.options.split("\n")[0], doctype)

	def test_mesin_dan_pelanggan_baru(self):
		ws = frappe.get_doc({"doctype": "Workstation", "workstation_name": "_Uji Mesin Rapi"}).insert()
		self.assertEqual(ws.production_capacity, 1)
		c = frappe.get_doc(
			{"doctype": "Customer", "customer_name": "_Uji Toko Rapi", "customer_type": "Company"}
		)
		self.assertTrue(c.insert().name)
		tab = [
			f.fieldname
			for f in frappe.get_meta("Customer").fields
			if f.fieldtype == "Tab Break" and not f.hidden
		]
		self.assertEqual(tab, ["overview_tab", "details_tab", "contact_and_address_tab"])

	def test_wo_tanpa_tanggal(self):
		buat_barang("_UJI-BIJI-PP", "Bahan Baku", "Kg")
		bom = buat_bom(self.ember, {"_UJI-BIJI-PP": 0.5}, company=self.pabrik)
		so = self.pesanan()
		wo = frappe.get_doc(
			{
				"doctype": "Work Order",
				"company": self.pabrik,
				"production_item": self.ember,
				"bom_no": bom,
				"qty": 10,
				"sales_order": so.name,
				"wip_warehouse": gudang(self.pabrik, "Gudang Barang Jadi"),
				"fg_warehouse": gudang(self.pabrik, "Gudang Barang Jadi"),
			}
		).insert()
		self.assertFalse(wo.expected_delivery_date)
