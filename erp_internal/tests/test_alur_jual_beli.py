"""The factory's sales and purchasing flow: order first, PPN templates, stock without journal entries."""

import frappe
from erpnext.accounts.doctype.payment_entry.payment_entry import get_payment_entry
from erpnext.buying.doctype.purchase_order.purchase_order import make_purchase_receipt
from erpnext.selling.doctype.sales_order.sales_order import make_delivery_note
from erpnext.stock.doctype.delivery_note.delivery_note import make_sales_invoice
from frappe.model.mapper import map_docs
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from erp_internal import excel_admin
from erp_internal.setup import PAJAK, PENGATURAN_ALUR, TARIF_PPN, TEMPLATE_PAJAK, gudang
from erp_internal.tests.utils import (
	buat_barang,
	buat_pelanggan,
	buat_pemasok,
	buat_perusahaan,
	daftar_harga,
	lampirkan,
	stok_awal,
	tahun_fiskal,
)

MAKE_INVOICE = "erpnext.stock.doctype.delivery_note.delivery_note.make_sales_invoice"


def stok(kode: str, warehouse: str) -> float:
	return frappe.db.get_value("Bin", {"item_code": kode, "warehouse": warehouse}, "actual_qty") or 0


class TestAlurJualBeli(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(getdate(today()))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.jadi = gudang(cls.pabrik, "Gudang Barang Jadi")
		cls.bahan = gudang(cls.pabrik, "Gudang Bahan Baku")
		cls.ember = buat_barang("_UJI-EMBER", "Barang Jadi")
		cls.biji = buat_barang("_UJI-BIJI-PP", "Bahan Baku", "Kg")
		cls.pelanggan = buat_pelanggan("_Uji Pelanggan")
		cls.pemasok = buat_pemasok("_Uji Pemasok")
		cls.harga_jual = daftar_harga("_Uji Harga Jual", jual=True)
		cls.harga_beli = daftar_harga("_Uji Harga Beli", jual=False)

	def pesanan_jual(self, qty: float = 100, rate: float = 10000):
		so = frappe.get_doc(
			{
				"doctype": "Sales Order",
				"company": self.pabrik,
				"customer": self.pelanggan,
				"currency": "IDR",
				"selling_price_list": self.harga_jual,
				"transaction_date": today(),
				"delivery_date": add_days(today(), 7),
				"set_warehouse": self.jadi,
				"items": [{"item_code": self.ember, "qty": qty, "rate": rate, "warehouse": self.jadi}],
			}
		)
		so.insert()
		lampirkan("Sales Order", so.name)
		so.submit()
		return so

	def surat_jalan(self, so):
		dn = make_delivery_note(so.name)
		dn.insert()
		dn.submit()
		return dn

	def test_pengaturan_alur(self):
		for doctype, nilai in PENGATURAN_ALUR.items():
			for field, isi in nilai.items():
				self.assertEqual(frappe.db.get_single_value(doctype, field), isi, f"{doctype}.{field}")
		self.assertEqual(frappe.db.get_value("Company", self.pabrik, "enable_perpetual_inventory"), 0)
		for jenis, (judul, akun) in PAJAK.items():
			tmpl = frappe.get_doc(TEMPLATE_PAJAK[jenis], f"{judul} - _UP")
			self.assertEqual(tmpl.is_default, 0)
			self.assertEqual(
				[(t.charge_type, t.account_head, t.rate) for t in tmpl.taxes],
				[("On Net Total", f"{akun} - _UP", TARIF_PPN)],
			)
			self.assertEqual(frappe.db.get_value("Account", f"{akun} - _UP", "account_type"), "Tax")

	def test_alur_penjualan(self):
		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		so = self.pesanan_jual(100, 10000)
		dn = self.surat_jalan(so)
		self.assertEqual(stok(self.ember, self.jadi), 400)

		si = make_sales_invoice(dn.name)
		si.taxes_and_charges = f"{PAJAK['jual'][0]} - _UP"
		si.set("taxes", [])
		si.set_taxes()
		si.insert()
		si.submit()  # made in the app: no photo needed (Abel 2026-12-29)
		self.assertEqual(si.grand_total, 1_110_000)
		self.assertEqual(si.items[0].sales_order, so.name)

	def test_surat_jalan_langsung(self):
		# Samuel 2026-11-02: a Delivery Note is made directly, without a Sales Order (setup.PENGATURAN_ALUR).
		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		dn = self.surat_jalan_langsung(set_warehouse=self.jadi)
		dn.insert()
		dn.submit()
		self.assertEqual(stok(self.ember, self.jadi), 490)

	def test_nomor_invoice_ikut_surat_jalan(self):
		# The Admin's paper (2026-12-29): a delivery note and its invoice share one number.
		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		dn = [self.surat_jalan(self.pesanan_jual(10, 10000)) for _n in range(2)]
		nomor = dn[0].name.partition("DN-")[2]
		si = make_sales_invoice(dn[0].name)
		si.insert()
		self.assertEqual(si.name, f"INV-{nomor}")
		si.submit()
		si.cancel()
		# The number is taken, or the invoice covers two notes: ERPNext's own series.
		self.assertNotIn("INV-", make_sales_invoice(dn[0].name).insert().name[:4])
		dua = make_sales_invoice(dn[1].name, make_sales_invoice(dn[0].name))
		self.assertEqual(len({d.delivery_note for d in dua.items}), 2)
		self.assertNotIn("INV-", dua.insert().name[:4])

	def test_daftar_penjualan(self):
		from erp_internal.planning.report.sales_list.sales_list import execute

		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		dn = self.surat_jalan(self.pesanan_jual(10, 10000))
		si = make_sales_invoice(dn.name)
		si.append("items", {"item_code": self.ember, "qty": 1, "rate": 500, "warehouse": self.jadi})
		si.insert()
		f = {"company": self.pabrik, "dari": today(), "sampai": today(), "customer": self.pelanggan}
		self.assertNotIn(si.name, [r.get("invoice") for r in execute(f)[1]])  # a draft is no sale yet
		si.submit()
		_kolom, baris = execute(f)
		milik = [r for r in baris if r.get("invoice") == si.name]
		self.assertEqual([(r.qty, r.rate, r.amount) for r in milik], [(10, 10000, 100000), (1, 500, 500)])
		self.assertEqual(milik[0].delivery_note, dn.name)
		self.assertEqual([r.sisa for r in milik], [100500, None])  # owed once per invoice
		self.assertEqual(baris[-1]["amount"], sum(r["amount"] for r in baris[:-1]))
		self.assertEqual(execute({**f, "dari": "2020-01-01", "sampai": "2020-01-31"})[1], [])
		self.assertRaises(frappe.ValidationError, execute, {**f, "dari": today(), "sampai": "2020-01-31"})

	def test_excel_penjualan(self):
		# One payment for two invoices is one cell beside both, as in the Admin's sheet "Pejualan".
		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		faktur = []
		for qty in (10, 20, 5):
			si = make_sales_invoice(self.surat_jalan(self.pesanan_jual(qty, 10000)).name).insert()
			si.submit()
			faktur.append(si)
		pe = get_payment_entry("Sales Invoice", faktur[0].name)
		pe.append(
			"references",
			{
				"reference_doctype": "Sales Invoice",
				"reference_name": faktur[1].name,
				"allocated_amount": 200000,
			},
		)
		pe.paid_amount = pe.received_amount = 300000
		pe.reference_no, pe.reference_date = "1", today()
		pe.insert()
		lampirkan("Payment Entry", pe.name)
		pe.submit()
		f = frappe._dict(company=self.pabrik, dari=today(), sampai=today(), customer=self.pelanggan)
		ws = excel_admin.penjualan(f).active
		lebar = [d.width for _k, d in sorted(ws.column_dimensions.items())]
		self.assertEqual(lebar, excel_admin.LEBAR_JUAL)
		self.assertEqual(ws.row_dimensions[3].height, 27.75)
		judul = [ws.cell(5, k).value for k in (1, 2, 7, 8)]
		self.assertEqual(judul, ["Tgl", "Fkt/Sj", "Nett Tagihan", "Bayar"])
		baris = {ws.cell(b, 2).value: b for b in range(7, ws.max_row + 1)}
		a, b, c = (baris[si.name] for si in faktur)
		self.assertEqual(b, a + 1)
		self.assertEqual((ws.cell(a, 10).value, ws.cell(c, 10).value), (300000, None))
		self.assertIn(f"J{a}:J{b}", {str(r) for r in ws.merged_cells.ranges})
		self.assertEqual([ws.cell(a, k).value for k in (4, 5, 7)], [10000, 10, 100000])
		self.assertTrue(ws.cell(a, 2).alignment.shrink_to_fit)  # a long number stays whole in a narrow column

	def test_laporan_per_po(self):
		from erp_internal.planning.report.order_progress.order_progress import execute

		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		so = self.pesanan_jual(100, 10000)
		f = {"company": self.pabrik, "dari": today(), "sampai": today(), "customer": self.pelanggan}

		def milik(**lain):
			return [r for r in execute(f | lain)[1] if r.get("sales_order") == so.name]

		def angka(baris):
			return [(r.get("dipesan"), r.get("dikirim"), r.get("sisa"), r.get("amount")) for r in baris]

		self.assertEqual(angka(milik(status="Outstanding")), [(100, None, 100, None)])
		self.assertEqual(milik()[0].nomor_po, so.name)  # no PO number typed: the order's own
		surat = []
		for qty in (60, 30):  # two partial deliveries
			dn = make_delivery_note(so.name)
			self.assertEqual(dn.items[0].qty, 100 if not surat else 40)  # ERPNext proposes what is left
			dn.items[0].qty = qty
			dn.insert()
			self.assertNotIn(dn.name, [r.get("delivery_note") for r in milik()])  # a draft is not sent
			dn.submit()
			surat.append(dn.name)
		self.assertEqual(angka(milik()), [(100, 60, 10, None), (None, 30, None, None)])
		# One invoice for both notes, as the list's "One Invoice for All" makes it.
		si = map_docs(MAKE_INVOICE, frappe.as_json(surat), frappe.new_doc("Sales Invoice").as_json())
		si.insert()
		si.submit()
		self.assertEqual(angka(milik()), [(100, 60, 10, 600000), (None, 30, None, 300000)])
		self.assertEqual({r.invoice for r in milik()}, {si.name})
		self.assertEqual(milik(status="Complete"), [])
		# Closed with 10 never sent: nothing is left to send.
		so.reload()
		so.update_status("Closed")
		self.assertEqual(angka(milik(status="Closed"))[0], (100, 60, 0, 600000))
		so.update_status("Draft")
		self.surat_jalan(so)
		selesai = milik(status="Complete")
		self.assertEqual(angka(selesai)[0][2], 0)
		self.assertEqual(sum(r.dikirim for r in selesai), 100)
		self.assertEqual(milik(status="Outstanding"), [])
		self.assertRaises(frappe.ValidationError, execute, {**f, "dari": today(), "sampai": "2020-01-31"})

	def surat_jalan_langsung(self, **lain):
		return frappe.get_doc(
			{
				"doctype": "Delivery Note",
				"company": self.pabrik,
				"customer": self.pelanggan,
				"currency": "IDR",
				"selling_price_list": self.harga_jual,
				"items": [{"item_code": self.ember, "qty": 10, "rate": 10000, "warehouse": self.jadi}],
				**lain,
			}
		)

	def test_gudang_kirim_wajib(self):
		# Samuel 2026-11-23: every delivery note names the warehouse it ships from (Gudang Pluit or Gudang
		# Barang Jadi); the lines follow it.
		dn = self.surat_jalan_langsung()
		with self.assertRaises(frappe.MandatoryError):
			dn.insert()
		dn = self.surat_jalan_langsung(set_warehouse=gudang(self.pabrik, "Gudang Pluit"))
		dn.insert()
		self.assertEqual({i.warehouse for i in dn.items}, {dn.set_warehouse})

	def test_tata_form(self):
		# Abel 2026-11-27: unused fields hidden, moved fields right after their target; a rerun writes nothing.
		from erp_internal.setup import TATA_FORM, _tata_form

		_tata_form()
		jumlah = frappe.db.count("Property Setter")
		_tata_form()
		self.assertEqual(frappe.db.count("Property Setter"), jumlah)
		for doctype, tata in TATA_FORM.items():
			meta = frappe.get_meta(doctype)
			for field in tata.get("sembunyi", ()):
				self.assertTrue(meta.get_field(field).hidden, f"{doctype}.{field}")
			for field in tata.get("cepat", ()):
				df = meta.get_field(field)
				self.assertEqual((df.hidden, df.allow_in_quick_entry), (0, 1), f"{doctype}.{field}")
			urutan = [f.fieldname for f in meta.fields]
			for field, setelah in tata.get("pindah", {}).items():
				self.assertEqual(urutan.index(field), urutan.index(setelah) + 1, f"{doctype}.{field}")

	def test_alur_pembelian(self):
		sebelum = stok(self.biji, self.bahan)
		po = frappe.get_doc(
			{
				"doctype": "Purchase Order",
				"company": self.pabrik,
				"supplier": self.pemasok,
				"currency": "IDR",
				"buying_price_list": self.harga_beli,
				"transaction_date": today(),
				"schedule_date": add_days(today(), 7),
				"set_warehouse": self.bahan,
				"items": [
					{
						"item_code": self.biji,
						"qty": 50,
						"rate": 15000,
						"warehouse": self.bahan,
						"schedule_date": add_days(today(), 7),
					}
				],
			}
		)
		po.insert()
		lampirkan("Purchase Order", po.name)
		po.submit()
		pr = make_purchase_receipt(po.name)
		pr.insert()
		lampirkan("Purchase Receipt", pr.name)
		pr.submit()
		self.assertEqual(stok(self.biji, self.bahan), sebelum + 50)

		tanpa_po = frappe.get_doc(
			{
				"doctype": "Purchase Receipt",
				"company": self.pabrik,
				"supplier": self.pemasok,
				"currency": "IDR",
				"buying_price_list": self.harga_beli,
				"items": [{"item_code": self.biji, "qty": 5, "rate": 15000, "warehouse": self.bahan}],
			}
		)
		with self.assertRaisesRegex(frappe.ValidationError, frappe._("Purchase Order")):
			tanpa_po.insert()

	def test_tanpa_jurnal_stok(self):
		stok_awal(self.pabrik, self.ember, 500, "Gudang Barang Jadi")
		dn = self.surat_jalan(self.pesanan_jual(20, 10000))
		self.assertEqual(frappe.db.count("GL Entry", {"voucher_no": dn.name}), 0)
