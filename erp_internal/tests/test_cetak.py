"""The print formats: Samuel's PO layout, the Admin's delivery note and invoice, and the receipt for a batch of invoices."""

from datetime import date

import frappe
from erpnext.selling.doctype.sales_order.sales_order import make_delivery_note
from erpnext.selling.doctype.sales_order.sales_order import make_sales_invoice as make_sales_invoice_so
from erpnext.stock.doctype.delivery_note.delivery_note import make_sales_invoice
from frappe.tests import IntegrationTestCase
from frappe.utils import fmt_money

from erp_internal.cetak import (
	FORMAT_CETAK,
	angka_cetak,
	baris_alamat,
	isi_kemasan_cetak,
	tanda_terima,
	tanggal_panjang,
	terbilang,
)
from erp_internal.kertas import halaman_kertas
from erp_internal.setup import gudang
from erp_internal.tests.utils import (
	buat_barang,
	buat_pelanggan,
	buat_pemasok,
	buat_pengguna,
	buat_perusahaan,
	daftar_harga,
	lampirkan,
	stok_awal,
	tahun_fiskal,
)


class TestCetak(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(date(2026, 11, 1))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.jadi = gudang(cls.pabrik, "Gudang Barang Jadi")
		cls.tutup = buat_barang("_UJI-TUTUP", "Barang Jadi")
		cls.bahan = buat_barang("_UJI-BIJI-CT", "Bahan Baku", "Kg")
		cls.pelanggan = buat_pelanggan("_Uji Pelanggan")
		cls.pemasok = buat_pemasok("_Uji Pemasok")

	def pesanan_jual(
		self, qty: float, rate: float, kirim: date, po_no: str | None = None, baris: int = 1, **lain
	):
		so = frappe.get_doc(
			{
				"doctype": "Sales Order",
				"company": self.pabrik,
				"customer": self.pelanggan,
				"currency": "IDR",
				"selling_price_list": daftar_harga("_Uji Harga Jual", jual=True),
				"transaction_date": date(2026, 11, 20),
				"delivery_date": kirim,
				"po_no": po_no,
				**lain,
				"items": [
					{
						"item_code": self.tutup,
						"qty": qty,
						"rate": rate,
						"delivery_date": kirim,
						"warehouse": self.jadi,
					}
					for _i in range(baris)
				],
			}
		).insert(ignore_permissions=True)
		lampirkan("Sales Order", so.name)
		so.submit()
		return so

	def pesanan_beli(self, qty: float, rate: float, kirim: date):
		po = frappe.get_doc(
			{
				"doctype": "Purchase Order",
				"company": self.pabrik,
				"supplier": self.pemasok,
				"currency": "IDR",
				"buying_price_list": daftar_harga("_Uji Harga Beli", jual=False),
				"transaction_date": date(2026, 11, 20),
				"schedule_date": kirim,
				"items": [
					{
						"item_code": self.bahan,
						"qty": qty,
						"rate": rate,
						"warehouse": gudang(self.pabrik, "Gudang Bahan Baku"),
						"schedule_date": kirim,
					}
				],
			}
		).insert(ignore_permissions=True)
		lampirkan("Purchase Order", po.name)
		po.submit()
		return po

	def test_tanggal_panjang(self):
		self.assertEqual(tanggal_panjang(date(2026, 11, 27)), "27 November 2026")
		self.assertEqual(tanggal_panjang(date(2026, 8, 1)), "1 Agustus 2026")
		self.assertEqual(tanggal_panjang("2026-12-05"), "5 Desember 2026")

	def test_po_samuel(self):
		so = self.pesanan_jual(400_000, 24, date(2026, 11, 27))
		html = frappe.get_print("Sales Order", so.name, print_format="PO Samuel")
		for teks in (
			"NO.",
			"ORDER",
			"QTY",
			"SATUAN",
			"TGL KIRIM",
			"HARGA",
			"400.000",
			"PCS",
			"27 November 2026",
			"@24/pcs",
			"Rp. 9.600.000,00",
			"PURCHASE ORDER",
		):
			self.assertIn(teks, html)
		# no customer PO number: the document's own name stands in
		self.assertIn(so.name, html)

	def test_po_samuel_beberapa_baris_dan_pajak(self):
		so = self.pesanan_jual(
			1000, 24.5, date(2026, 12, 5), po_no="PO <b>X</b>", baris=2, discount_amount=1000
		)
		self.assertEqual(so.grand_total, 1000 * 24.5 * 2 - 1000)
		html = frappe.get_print("Sales Order", so.name, print_format="PO Samuel")
		self.assertIn("@24,5/pcs", html)
		self.assertIn("5 Desember 2026", html)
		self.assertEqual(html.count("@24,5/pcs"), 2)
		self.assertIn("Rp. " + fmt_money(so.grand_total, 2), html)
		# record values are escaped
		self.assertIn("PO &lt;b&gt;X&lt;/b&gt;", html)
		self.assertNotIn("PO <b>X</b>", html)

	def test_po_samuel_beli(self):
		po = self.pesanan_beli(250, 15000, date(2026, 11, 30))
		html = frappe.get_print("Purchase Order", po.name, print_format="PO Samuel Beli")
		for teks in ("250", "KG", "30 November 2026", "@15.000/kg", "Rp. 3.750.000,00", po.name):
			self.assertIn(teks, html)

	def surat_jalan(self, so, qty: float):
		stok_awal(self.pabrik, self.tutup, qty, "Gudang Barang Jadi")
		dn = make_delivery_note(so.name)
		dn.set_warehouse = self.jadi
		dn.items[0].qty = qty
		dn.insert(ignore_permissions=True)
		dn.submit()
		return dn

	def faktur(self, dn):
		si = make_sales_invoice(dn.name).insert(ignore_permissions=True)
		si.submit()
		return si

	def test_angka_dan_terbilang(self):
		self.assertEqual(
			[angka_cetak(n) for n in (300_000, 24.5, 0, -11600)], ["300.000", "24,5", "0", "-11.600"]
		)
		self.assertEqual(terbilang(6_900_000), "Enam Juta Sembilan Ratus Ribu Rupiah")
		self.assertEqual(terbilang(-11_100), "Minus Sebelas Ribu Seratus Rupiah")
		self.assertEqual(baris_alamat("Jl. A No.1<br>Jakarta<br>Indonesia<br>\n"), ["Jl. A No.1", "Jakarta"])
		self.assertEqual(baris_alamat(None), [])

	def test_isi_kemasan(self):
		def baris(uom, isi, qty, stok="Pcs"):
			return isi_kemasan_cetak(frappe._dict(uom=uom, stock_uom=stok, conversion_factor=isi, qty=qty))

		self.assertEqual(baris("Ball", 240, 10), {"isi": 20, "satuan": "Lusin", "total": 200})
		self.assertEqual(baris("Dus", 432, 2), {"isi": 3, "satuan": "Gross", "total": 6})
		self.assertEqual(baris("Dus", 144, 10), {"isi": 12, "satuan": "Lusin", "total": 120})  # Toples Nastar
		self.assertEqual(baris("Ball", 5, 2, "Ball Kecil"), {"isi": 5, "satuan": "Ball Kecil", "total": 10})
		self.assertIsNone(baris("Pcs", 1, 300_000))
		self.assertIsNone(baris("Lusin", 12, 5))

	def test_surat_jalan_dan_faktur(self):
		# A partial delivery of 400.000: the note and its invoice show what was sent and the customer's PO number.
		so = self.pesanan_jual(400_000, 23, date(2026, 11, 27), po_no="062-GJP/<i>EPP</i>")
		dn = self.surat_jalan(so, 300_000)
		html = frappe.get_print("Delivery Note", dn.name, print_format="Surat Jalan Kertas Polos")
		for teks in (
			"SURAT JALAN",
			dn.name,
			"300.000 PCS",
			"062-GJP/&lt;i&gt;EPP&lt;/i&gt;",
			"Diterima oleh",
		):
			self.assertIn(teks, html)
		self.assertNotIn("<i>EPP</i>", html)
		self.assertNotIn("6.900.000", html)  # no prices on a delivery note
		frappe.db.set_value("Company", self.pabrik, "erp_pembayaran", "_UJI BANK\n123 <b>4</b>")
		html = frappe.get_print("Sales Invoice", self.faktur(dn).name, print_format="Faktur Kertas Polos")
		for teks in (
			"FAKTUR",
			"062-GJP/",
			"6.900.000",
			"Enam Juta Sembilan Ratus Ribu Rupiah",
			"123 &lt;b&gt;4",
		):
			self.assertIn(teks, html)
		frappe.db.set_value("Company", self.pabrik, "erp_pembayaran", "")
		html = frappe.get_print(
			"Sales Invoice", frappe.get_last_doc("Sales Invoice").name, print_format="Faktur Kertas Polos"
		)
		self.assertNotIn("Pembayaran:", html)

	def letak(self, doc) -> list[dict]:
		"""The texts on each page of the factory's own paper: {text: (x, y)}."""
		return [{t["teks"]: (t["x"], t["y"]) for t in lembar} for lembar in halaman_kertas(doc)["lembar"]]

	def test_kertas_pabrik(self):
		so = self.pesanan_jual(400_000, 23, date(2026, 11, 27), po_no="064-GJP/<i>EPP</i>")
		dn = self.surat_jalan(so, 300_000)
		si = self.faktur(dn)
		html = frappe.get_print("Delivery Note", dn.name, print_format="Surat Jalan")
		self.assertNotIn("SURAT JALAN", html)  # the paper has its title already
		for lini, nomor_po in (("EPP", True), ("Pola Plastik", False)):
			dn.erp_lini = si.erp_lini = lini
			surat, faktur = self.letak(dn), self.letak(si)
			self.assertEqual((len(surat), len(faktur)), (1, 1))
			self.assertIn("300.000", surat[0])
			self.assertNotIn("6.900.000", surat[0])  # no prices on a delivery note
			self.assertIn("6.900.000", faktur[0])
			self.assertIn(si.name, faktur[0])
			self.assertEqual("PO. NO. 064-GJP/<i>EPP</i>" in surat[0], nomor_po)
		html = frappe.render_template(
			"erp_internal/templates/kertas.html", {"doc": si.update({"erp_lini": "EPP"})}
		)
		self.assertIn("064-GJP/&lt;i&gt;EPP&lt;/i&gt;", html)

	def test_kertas_pabrik_banyak_baris(self):
		# More lines than the paper holds go on a second sheet; the totals stand on the last one, the lines count on.
		so = self.pesanan_jual(10, 1000, date(2026, 11, 27), baris=18, discount_amount=500)
		si = make_sales_invoice_so(so.name)
		for lini, lembar in (("EPP", 2), ("Pola Plastik", 2)):
			si.erp_lini = lini
			semua = self.letak(si)
			self.assertEqual(len(semua), lembar)
			self.assertNotIn(angka_cetak(si.grand_total), semua[0])
			self.assertIn(angka_cetak(si.grand_total), semua[1])
			self.assertIn("Potongan", semua[1])

	def test_tanda_terima(self):
		so = self.pesanan_jual(1000, 23, date(2026, 11, 27), po_no="063-SAS")
		satu, dua = self.faktur(self.surat_jalan(so, 400)), self.faktur(self.surat_jalan(so, 600))
		html = tanda_terima(frappe.as_json([dua.name, satu.name]))
		for teks in (satu.name, dua.name, "9.200", "13.800", "23.000", 'rowspan="2">_Uji Pelanggan'):
			self.assertEqual(html.count(teks), 2, teks)  # once on each copy
		self.assertEqual(html.count("TANDA TERIMA</h1>"), 2)  # two copies on a page
		self.assertRaises(frappe.ValidationError, tanda_terima, "[]")
		draf = make_sales_invoice(self.surat_jalan(self.pesanan_jual(5, 23, date(2026, 11, 27)), 5).name)
		draf.insert(ignore_permissions=True)
		self.assertRaises(frappe.ValidationError, tanda_terima, frappe.as_json([draf.name]))
		with self.set_user(buat_pengguna("_uji.cetak@example.com", "Produksi", None, None)):
			self.assertRaises(frappe.PermissionError, tanda_terima, frappe.as_json([satu.name]))

	def test_format_bawaan(self):
		for dt, nama in FORMAT_CETAK.items():
			self.assertEqual(frappe.get_meta(dt).default_print_format, nama)
			self.assertEqual(frappe.db.get_value("Print Format", nama, "doc_type"), dt)
			self.assertEqual(frappe.db.get_value("Print Format", nama, "standard"), "Yes")
