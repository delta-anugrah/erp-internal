"""The short Purchase Order (beli.py): its number, the PPN field, the last price paid, only bought goods."""

import frappe
from erpnext.buying.doctype.purchase_order.purchase_order import make_purchase_receipt
from frappe.tests import IntegrationTestCase
from frappe.utils import flt, getdate, today

from erp_internal import beli
from erp_internal.harga_daerah import apply_price_list
from erp_internal.patches import barang_jadi_tidak_dibeli
from erp_internal.tests.utils import (
	buat_barang,
	buat_pemasok,
	buat_pengguna,
	buat_perusahaan,
	daftar_harga,
	lampirkan,
	tahun_fiskal,
)

HARI = "2026-12-30"


class TestBeli(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(getdate(HARI))
		tahun_fiskal(getdate(today()))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.biji = buat_barang("_UJI-BIJI-PP", "Bahan Baku", "Kg")
		cls.pemasok = buat_pemasok("_Uji Pemasok")
		cls.lain = buat_pemasok("_Uji Pemasok Lain")
		cls.harga = daftar_harga("_Uji Harga Beli", jual=False)

	def setUp(self):
		frappe.db.savepoint("beli")
		self.addCleanup(frappe.db.rollback, save_point="beli")
		frappe.db.set_value("Purchase Order", {"company": self.pabrik}, "erp_nomor", None)
		frappe.db.delete("Item Price", {"item_code": self.biji})

	def po(self, rate: float = 10000, pemasok: str | None = None, submit: bool = False, **lain):
		doc = frappe.get_doc(
			{
				"doctype": "Purchase Order",
				"company": self.pabrik,
				"supplier": pemasok or self.pemasok,
				"currency": "IDR",
				"buying_price_list": self.harga,
				"transaction_date": HARI,
				"items": [{"item_code": self.biji, "qty": 10, "rate": rate}],
				**lain,
			}
		).insert()
		if submit:
			lampirkan("Purchase Order", doc.name)
			doc.reload().submit()
		return doc

	def test_nomor(self):
		self.assertEqual(beli.usul_nomor(self.pabrik, HARI), "PO-001/_UP/2026-12")
		a = self.po()
		self.assertEqual(a.erp_nomor, "PO-001/_UP/2026-12")
		self.assertEqual(beli.usul_nomor(self.pabrik, "2027-01-02"), "PO-002/_UP/2027-01")
		# The Admin's own shape is followed; a year alone and a number after the year too.
		for ini, berikut in (
			("12/BELI/2026", "13/BELI/2027"),
			("PB-2026-099", "PB-2027-100"),
			("tanpa angka", "PO-001/_UP/2027-01"),
		):
			a.erp_nomor = ini
			a.save()
			self.assertEqual(beli.usul_nomor(self.pabrik, "2027-01-02"), berikut)

	def test_perusahaan_tanpa_izin(self):
		# An Admin held to one company learns nothing of another one's numbers, tax account or prices.
		lain = buat_perusahaan("_Uji Pabrik 2", "_UP2")
		self.po(rate=12000, submit=True)
		admin = buat_pengguna("_uji.beli.admin@example.com", "Admin", None, lain)
		self.addCleanup(frappe.set_user, "Administrator")
		frappe.set_user(admin)
		self.assertTrue(beli.usul_nomor(lain, HARI))
		with self.assertRaises(frappe.PermissionError):
			beli.usul_nomor(self.pabrik, HARI)
		with self.assertRaises(frappe.PermissionError):
			beli.baris_ppn(self.pabrik, 11)
		self.assertEqual(beli.harga_terakhir(self.biji, self.pemasok, self.pabrik), 0)
		frappe.set_user("Administrator")
		self.assertEqual(beli.harga_terakhir(self.biji, self.pemasok, self.pabrik), 12000)

	def test_nomor_ganda(self):
		a = self.po(erp_nomor="PO-007/X")
		self.assertRaises(frappe.ValidationError, self.po, erp_nomor="PO-007/X")
		self.assertEqual(self.po(erp_nomor="PO-006/X").erp_nomor, "PO-006/X")
		self.assertEqual(beli.usul_nomor(self.pabrik, HARI), "PO-008/X")  # 007 is taken
		self.assertIsNone(frappe.copy_doc(a, ignore_no_copy=False).erp_nomor)
		with self.set_user("Guest"):
			self.assertRaises(frappe.PermissionError, beli.usul_nomor, self.pabrik, HARI)

	def test_nomor_tetap_saat_amandemen(self):
		a = self.po(erp_nomor="PO-007/X", submit=True)
		a.cancel()
		b = frappe.copy_doc(a)
		b.amended_from, b.docstatus = a.name, 0
		self.assertEqual(b.insert().erp_nomor, "PO-007/X")

	def test_tanggal_terisi(self):
		a = self.po()
		self.assertEqual((getdate(a.schedule_date), getdate(a.items[0].schedule_date)), (getdate(HARI),) * 2)
		self.assertEqual(a.items[0].warehouse, "Gudang Bahan Baku - _UP")

	def test_ppn(self):
		a = self.po()
		self.assertEqual((a.grand_total, len(a.taxes)), (100000, 0))
		for persen, total in ((11, 111000), (12, 112000)):
			a.erp_ppn = persen
			a.save()
			self.assertEqual((a.grand_total, len(a.taxes), a.taxes[0].rate), (total, 1, persen))
		a.erp_ppn = 0
		a.save()
		self.assertEqual((a.reload().grand_total, len(a.taxes)), (100000, 0))
		for salah in (101, -1):
			a.erp_ppn = salah
			self.assertRaises(frappe.ValidationError, a.save)

	def test_ppn_sampai_penerimaan(self):
		a = self.po(erp_ppn=11, submit=True)
		self.assertEqual(make_purchase_receipt(a.name).insert().grand_total, 111000)

	def test_pajak_lain_tidak_dihapus(self):
		# An order made with the tax table, before the field: its row stays.
		a = self.po(taxes=[beli.baris_ppn(self.pabrik, 11)])
		a.save()
		self.assertEqual((a.erp_ppn or 0, a.grand_total, len(a.taxes)), (0, 111000, 1))

	def harga_baru(self, pemasok, **lain):
		ctx = {
			"doctype": "Purchase Order",
			"item_code": self.biji,
			"company": self.pabrik,
			"supplier": pemasok,
			"currency": "IDR",
			"conversion_rate": 1,
			"buying_price_list": self.harga,
			"price_list": self.harga,
			"price_list_currency": "IDR",
			"plc_conversion_rate": 1,
			"transaction_date": HARI,
			"qty": 1,
			**lain,
		}
		return flt(beli.get_item_details(ctx).get("price_list_rate"))

	def test_harga_terakhir(self):
		self.po(9999)  # a draft is no price paid
		dasar = self.harga_baru(self.lain)
		self.po(12000, submit=True)
		self.po(13000, self.lain, submit=True)
		self.assertNotIn(dasar, (9999, 12000, 13000))
		self.assertEqual(self.harga_baru(self.pemasok), 12000)
		self.assertEqual(self.harga_baru(self.lain), 13000)
		self.assertEqual(self.harga_baru(None), 13000)  # nobody's: the newest
		self.assertEqual(beli.harga_terakhir(self.biji, self.pemasok, self.pabrik, 25), 300000)
		# Another unit or supplier afterwards.
		ctx = {
			"doctype": "Purchase Order",
			"company": self.pabrik,
			"supplier": self.pemasok,
			"currency": "IDR",
			"conversion_rate": 1,
			"price_list": self.harga,
			"items": [{"item_code": self.biji, "qty": 1, "uom": "Kg", "conversion_factor": 25}],
		}
		self.assertEqual(apply_price_list(ctx)["children"][0]["price_list_rate"], 300000)
		# Picking the item on the form asks the document itself.
		po = frappe.get_doc(
			{
				"doctype": "Purchase Order",
				"company": self.pabrik,
				"supplier": self.pemasok,
				"currency": "IDR",
				"conversion_rate": 1,
				"buying_price_list": self.harga,
				"price_list_currency": "IDR",
				"plc_conversion_rate": 1,
				"transaction_date": HARI,
				"items": [{"item_code": self.biji, "qty": 1}],
			}
		)
		po.items[0].idx = 1
		po.process_item_selection(1, True)
		self.assertEqual(po.items[0].rate, 12000)
		# The list wins; without the right to order there is no price to see.
		with self.set_user("Guest"):
			self.assertEqual(beli.harga_terakhir(self.biji, self.pemasok, self.pabrik), 0)
		frappe.get_doc(
			{
				"doctype": "Item Price",
				"item_code": self.biji,
				"price_list": self.harga,
				"uom": "Kg",
				"price_list_rate": 5000,
				"valid_from": None,
			}
		).insert()
		frappe.db.set_value("Item Price", {"item_code": self.biji}, "valid_from", None)
		self.assertEqual(self.harga_baru(self.pemasok), 5000)

	def test_harga_diketik_tidak_ditimpa(self):
		# The form writes every `price_list_rate` it gets over the line's price: a typed one must get none.
		def jawab(rate, daftar=0, faktor=1, **lain):
			ctx = {
				"doctype": "Purchase Order",
				"company": self.pabrik,
				"supplier": self.pemasok,
				"currency": "IDR",
				"conversion_rate": 1,
				"price_list": self.harga,
				"transaction_date": HARI,
				"items": [
					{
						"name": "a",
						"item_code": barang,
						"qty": 5,
						"uom": "Kg",
						"stock_uom": "Kg",
						"conversion_factor": faktor,
					}
				],
				**lain,
			}
			doc = {
				"doctype": "Purchase Order",
				"company": self.pabrik,
				"items": [
					{
						"doctype": "Purchase Order Item",
						"name": "a",
						"item_code": barang,
						"rate": rate,
						"price_list_rate": daftar,
					}
				],
			}
			return apply_price_list(ctx, doc=doc)["children"][0].get("price_list_rate")

		barang = buat_barang("_UJI-BIJI-BARU", "Bahan Baku", "Kg")
		self.assertIsNone(jawab(5000))  # never bought
		self.po(items=[{"item_code": barang, "qty": 1, "rate": 12000}], submit=True)
		self.po(
			items=[{"item_code": barang, "qty": 1, "rate": 13000}],
			pemasok=self.lain,
			transaction_date="2026-12-29",
			submit=True,
		)
		self.assertIsNone(jawab(12500))  # bought before, not when the line was made
		self.assertIsNone(jawab(12500, 12000))
		self.assertIsNone(jawab(13000, 12000, supplier=self.lain))
		self.assertIsNone(jawab(0, 12000))  # a free sample
		self.assertEqual(jawab(0), 12000)
		self.assertEqual(jawab(12000, 12000, faktor=25), 300000)  # untouched: follows the unit
		self.assertEqual(jawab(12000, 12000, supplier=self.lain), 13000)  # and the supplier
		self.assertEqual(beli.harga_terakhir(barang, self.pemasok, self.pabrik, 1, "USD"), 0)
		# A listed price: a typed one stays too, until the list has another price for the line.
		frappe.get_doc(
			{
				"doctype": "Item Price",
				"item_code": barang,
				"price_list": self.harga,
				"uom": "Kg",
				"price_list_rate": 5000,
			}
		).insert()
		frappe.db.set_value("Item Price", {"item_code": barang}, "valid_from", None)
		self.assertIsNone(jawab(5200, 5000))
		self.assertEqual((jawab(5000, 5000), jawab(5200, 4000)), (5000, 5000))

	def test_nomor_batal_tidak_dipakai_lagi(self):
		a = self.po(erp_nomor="PO-007/X", submit=True)
		a.cancel()
		self.assertEqual(beli.usul_nomor(self.pabrik, HARI), "PO-008/X")

	def test_barang_jadi_tidak_dibeli(self):
		def baru(kode, grup):
			return frappe.get_doc(
				{"doctype": "Item", "item_code": kode, "item_group": grup, "stock_uom": "Pcs"}
			).insert()

		jadi, bahan = baru("_UJI-JADI-BELI", "Barang Jadi"), baru("_UJI-BAHAN-BELI", "Bahan Baku")
		self.assertEqual((jadi.is_purchase_item, bahan.is_purchase_item), (0, 1))
		jadi.is_purchase_item = 1  # bought after all
		jadi.save()
		self.assertEqual(jadi.is_purchase_item, 1)
		dipesan = baru("_UJI-JADI-DIPESAN", "Barang Jadi")
		dipesan.is_purchase_item = 1
		dipesan.save()
		self.po(items=[{"item_code": dipesan.name, "qty": 1, "rate": 5}])
		barang_jadi_tidak_dibeli.execute()
		self.assertEqual(
			[frappe.db.get_value("Item", i.name, "is_purchase_item") for i in (jadi, bahan, dipesan)],
			[0, 1, 1],
		)
		# A bought variant keeps its template's tick: the template's next save would copy the other answer to it.
		induk = baru("_UJI-JADI-INDUK", "Barang Jadi")
		frappe.db.set_value("Item", induk.name, "is_purchase_item", 1)
		frappe.db.set_value("Item", dipesan.name, "variant_of", induk.name)
		barang_jadi_tidak_dibeli.execute()
		self.assertEqual(frappe.db.get_value("Item", induk.name, "is_purchase_item"), 1)

	def test_tab_pemasok(self):
		tab = [
			f.fieldname
			for f in frappe.get_meta("Supplier").fields
			if f.fieldtype == "Tab Break" and not f.hidden
		]
		self.assertEqual(tab, ["overview_tab", "details_tab", "contact_and_address_tab"])
