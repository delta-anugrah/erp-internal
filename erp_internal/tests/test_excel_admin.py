"""The reports' Excel files in the Admin's own layouts (excel_admin.py); the sales sheet with real invoices is in test_alur_jual_beli."""

import io
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import getdate
from openpyxl import load_workbook

from erp_internal import excel_admin
from erp_internal.tests.utils import buat_pengguna, buat_perusahaan

F = frappe._dict(dari="2026-11-01", sampai="2026-12-31")


def lebar(ws) -> list[float]:
	return [d.width for _k, d in sorted(ws.column_dimensions.items())]


def gabung(ws) -> set[str]:
	return {str(r) for r in ws.merged_cells.ranges}


class TestBentuk(IntegrationTestCase):
	"""The layouts, from rows made here: sizes, positions and colours measured on the Admin's sheets."""

	def buka(self, modul, hasil, fungsi, f=F):
		with patch.object(modul, "execute", return_value=hasil):
			arsip = io.BytesIO()
			fungsi(f).save(arsip)
		return load_workbook(arsip).active

	def test_per_po(self):
		def baris(tanggal, po, dipesan, dikirim, **lain):
			return frappe._dict(
				tanggal=getdate(tanggal),
				nomor_po=po,
				merk="GJP",
				warna="Hijau",
				dipesan=dipesan,
				dikirim=dikirim,
				**lain,
			)

		isi = [
			baris("2026-11-02", "=1+1", 300000, 300000, invoice="INV-1", amount=7200000),
			baris("2026-11-06", "039", 400000, 39200),
			baris("2026-11-06", "039", None, 360800),
			baris("2026-12-01", "049", 1000, 1000),
			{"total": 1},
		]
		ws = self.buka(excel_admin.order_progress, ([], isi), excel_admin.per_po)
		self.assertEqual(lebar(ws), excel_admin.LEBAR_PO)
		self.assertEqual([ws.row_dimensions[b].height for b in (1, 2, 3, 4)], [42.75, 30, 37.5, 22.5])
		self.assertEqual((ws["A2"].value, ws["A8"].value), ("NOVEMBER 2026", "DESEMBER 2026"))  # row 7 blank
		self.assertEqual([ws.cell(3, k).value for k in range(1, 12)], list(excel_admin.KEPALA_PO))
		self.assertEqual((ws["B4"].value, ws["B4"].data_type), ("=1+1", "s"))  # text, never a formula
		self.assertEqual((ws["C4"].value, ws["H4"].value), ("Seal Cap GJP", "Seal Cap GJP ( Hijau )"))
		# One order, two deliveries: the order's cells span both rows, the deliveries do not.
		self.assertTrue({"A5:A6", "E5:E6", "H5:H6", "A1:K1", "A2:K2"} <= gabung(ws))
		self.assertEqual([ws["G5"].value, ws["G6"].value], [39200, 360800])
		self.assertEqual(ws.page_setup.scale, 57)
		self.assertIsNone(ws["A11"].value)  # the report's total is not in the sheet

	def test_jembatan(self):
		kolom = [
			{"fieldname": f"{k}{n}", "item_name": nama if k == "m" else None}
			for n, nama in enumerate(("Gantungan Super", "Gantungan Pita", "Tempat Sampah Besar"))
			for k in "mks"
		]
		isi = [
			frappe._dict(tanggal=getdate("2026-11-01"), s0=8, s1=5, s2=0),
			frappe._dict(
				tanggal=getdate("2026-11-02"),
				dokumen="MAT-STE-1",
				keterangan="Gudang Barang Jadi → Gudang Pluit",
				m0=2,
				s0=10,
				s1=5,
				s2=0,
			),
			frappe._dict(
				tanggal=getdate("2026-12-03"), dokumen="DN-1", keterangan="Toko A", k0=4, s0=6, s1=5, s2=0
			),
			{"total": 1},
		]
		ws = self.buka(excel_admin.stock_sheet, (kolom, isi, None), excel_admin.jembatan)
		self.assertEqual(lebar(ws)[:6], [10, 0.7, 30, 6, 6, 8])
		self.assertEqual(ws["D1"].value, "G A N T U N G A N")
		self.assertEqual(
			[ws[s].value for s in ("D2", "G2", "J1", "J2")], ["SUPER", "PITA", "TEMPAT SAMPAH", "BESAR"]
		)
		self.assertTrue({"A1:A3", "D1:I1", "D2:F2", "J1:L1"} <= gabung(ws))
		self.assertEqual([ws.cell(3, k).value for k in range(4, 10)], list("MKSMKS"))
		# A month starts with a yellow row holding what was left before it.
		self.assertEqual(
			[(ws.cell(b, 3).value, ws.cell(b, 6).value) for b in range(4, 8)],
			[("November", 8), ("DADAP", 10), ("Desember", 10), ("Toko A", 6)],
		)
		self.assertEqual((ws["C4"].fill.fgColor.rgb[-6:], ws["C5"].font.color.rgb[-6:]), ("FFFF00", "FF00FF"))
		self.assertIsNone(ws["A8"].value)

	def test_hak(self):
		perusahaan = buat_perusahaan("_Uji Pabrik", "_UP")
		operator = buat_pengguna("_uji_excel_operator@example.com", "Produksi", "Produksi", perusahaan)
		admin = buat_pengguna("_uji_excel_admin@example.com", "Admin", "Admin", perusahaan)
		self.addCleanup(frappe.set_user, "Administrator")
		f = frappe.as_json({**F, "company": perusahaan, "item_group": "Barang Jadi"})
		for laporan in excel_admin.LAPORAN:
			frappe.set_user(operator)
			self.assertRaises(frappe.PermissionError, excel_admin.unduh, laporan, f)
			frappe.set_user(admin)
			excel_admin.unduh(laporan, f)
			self.assertEqual(frappe.response["type"], "binary")
			self.assertTrue(frappe.response["filename"].endswith("2026-12-31.xlsx"))
			load_workbook(io.BytesIO(frappe.response["filecontent"]))
		self.assertRaises(frappe.DoesNotExistError, excel_admin.unduh, "General Ledger", f)
