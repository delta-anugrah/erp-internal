"""Excel files of our reports in the Admin's own layouts (2027-01-02): the same columns, widths, row heights, letters and colours as

- Order Progress: "Lap Bulanan (Per PO)" (Tutup Tabung Gas.xlsx), a table per month;
- Stock Sheet: "stok jembatan 3" (Pola Plastik.xlsx), M / K / S per item;
- Sales List: "Pejualan" (Tutup Tabung Gas.xlsx), with the payment beside the invoices it paid.

Daily Input's file ("Laporan Hasil Harian") is made in `daily_input.buku`. The words in the cells are the Admin's, always Indonesian.
"""

import io
from itertools import groupby

import frappe
from frappe import _
from frappe.permissions import can_export
from frappe.utils import flt, getdate
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.properties import PageSetupProperties

from erp_internal import lini
from erp_internal.cetak import BULAN
from erp_internal.planning.report.order_progress import order_progress
from erp_internal.planning.report.sales_list import sales_list
from erp_internal.planning.report.stock_sheet import stock_sheet

TANGGAL = "[$-409]d\\-mmm\\-yy;@"
TANGGAL_BULAN = "d/m;@"
RUPIAH = '_-"Rp"* #,##0_-;\\-"Rp"* #,##0_-;_-"Rp"* "-"_-;_-@_-'
ANGKA = "#,##0"
MAGENTA, MERAH = "FF00FF", "FF0000"


class Lembar:
	"""One worksheet written cell by cell in one letter."""

	def __init__(
		self, nama: str, huruf: str, ukuran: float, tinggi: float, lebar: list[float], tepi: str = "thin"
	):
		self.buku = Workbook()
		self.ws = self.buku.active
		self.ws.title = nama
		self.ws.sheet_format.defaultRowHeight = tinggi
		self.ws.sheet_format.customHeight = True
		self.huruf, self.ukuran, self.tinggi = huruf, ukuran, tinggi
		sisi = Side(style=tepi)
		self.tepi = Border(left=sisi, right=sisi, top=sisi, bottom=sisi)
		for k, w in enumerate(lebar, 1):
			self.ws.column_dimensions[get_column_letter(k)].width = w

	def tulis(
		self,
		baris,
		kolom,
		nilai=None,
		*,
		sampai=None,
		ke=None,
		warna=None,
		tebal=False,
		huruf=None,
		ukuran=None,
		rata="center",
		format=None,
		kotak=True,
		bungkus=False,
	):
		"""Write `nilai` at (baris, kolom), merged to column `sampai` and row `ke`."""
		ws, sampai, ke = self.ws, sampai or kolom, ke or baris
		for b in range(baris, ke + 1):
			for k in range(kolom, sampai + 1):
				sel = ws.cell(b, k)
				# a text longer than the Admin's column gets smaller letters, never a wider column
				sel.alignment = Alignment(
					horizontal=rata, vertical="center", wrap_text=bungkus, shrink_to_fit=not bungkus
				)
				if warna:
					sel.fill = PatternFill("solid", fgColor=warna)
				if kotak:
					sel.border = self.tepi
		sel = ws.cell(baris, kolom, nilai)
		sel.font = Font(name=self.huruf, size=ukuran or self.ukuran, bold=tebal, color=huruf)
		if isinstance(nilai, str):
			sel.data_type = "s"  # a name such as "=1+1" stays text, never a formula
		if format:
			sel.number_format = format
		if sampai > kolom or ke > baris:
			ws.merge_cells(start_row=baris, start_column=kolom, end_row=ke, end_column=sampai)

	def tinggikan(self, baris: int, tinggi: float | None = None):
		self.ws.row_dimensions[baris].height = tinggi or self.tinggi


def _tahun(f) -> str:
	dari, sampai = getdate(f.dari).year, getdate(f.sampai).year
	return str(dari) if dari == sampai else f"{dari}-{sampai}"


def _baris(modul, f) -> list[dict]:
	"""The report's own rows, its permission checks included, without the total."""
	return [r for r in modul.execute(f)[1] if not r.get("total")]


# ---- Order Progress: "Lap Bulanan (Per PO)" --------------------------------------------------------------------------

KEPALA_PO = (
	"Tanggal PO",
	"Nomor PO",
	"MERK",
	"Warna",
	"QTY (PO)",
	"Tanggal Kirim Barang",
	"QTY (PCS)Kirim",
	"Keterangan",
	"Tanggal INV",
	"Nomor INV",
	"Jumlah Invoice",
)
LEBAR_PO = [15.4, 29.4, 25.3, 24.3, 15.4, 21.1, 21.1, 31.9, 18, 19.7, 21.1]
RUPIAH_PO = '_-[$Rp-421]* #,##0_-;\\-[$Rp-421]* #,##0_-;_-[$Rp-421]* "-"_-;_-@_-'


def per_po(f) -> Workbook:
	s = Lembar("Lap Bulanan (Per PO)", "Calibri", 11, 22.5, LEBAR_PO)
	s.ws.page_setup.orientation, s.ws.page_setup.paperSize, s.ws.page_setup.scale = "landscape", 9, 57
	judul = (
		"Laporan Produksi Seal Cap EPP - DELTA"
		if f.lini == lini.EPP
		else f"Laporan per PO {f.lini or ''}".strip()
	)
	s.tulis(1, 1, f"{judul} {_tahun(f)}", sampai=11, tebal=True, ukuran=20, kotak=False)
	s.tinggikan(1, 42.75)
	baris = 2
	for (tahun, bulan), isi in groupby(
		_baris(order_progress, f), lambda r: (r.tanggal.year, r.tanggal.month)
	):
		s.tulis(
			baris,
			1,
			f"{BULAN[bulan - 1].upper()} {tahun}",
			sampai=11,
			tebal=True,
			ukuran=22,
			huruf=MAGENTA,
			warna="EDEDED",
			kotak=False,
		)
		s.tinggikan(baris, 30)
		for k, teks in enumerate(KEPALA_PO, 1):
			s.tulis(baris + 1, k, teks, tebal=True, ukuran=12, warna="F4B084", bungkus=True)
		s.tinggikan(baris + 1, 37.5)
		baris += 2
		pesanan: list[list] = []
		for r in isi:  # a line of an order starts where its ordered quantity stands
			if r.get("dipesan") is not None or not pesanan:
				pesanan.append([])
			pesanan[-1].append(r)
		for p in pesanan:
			awal, akhir, r = baris, baris + len(p) - 1, p[0]
			barang = f"Seal Cap {r.merk}" if r.merk else r.item_name
			tetap = {
				1: r.tanggal,
				2: r.nomor_po,
				3: barang,
				4: r.warna,
				5: r.dipesan,
				8: f"{barang} ( {r.warna} )" if r.merk else r.item_name,
			}
			for k, nilai in tetap.items():
				s.tulis(awal, k, nilai, ke=akhir, warna="E7E6E6", format={1: TANGGAL, 5: ANGKA}.get(k))
			for x in p:
				for k, kunci, bentuk in (
					(6, "tanggal_kirim", TANGGAL),
					(7, "dikirim", ANGKA),
					(9, "tanggal_invoice", TANGGAL),
					(10, "invoice", None),
					(11, "amount", RUPIAH_PO),
				):
					s.tulis(
						baris,
						k,
						x.get(kunci),
						warna="E7E6E6",
						format=bentuk,
						rata=None if k == 11 else "center",
					)
				s.tinggikan(baris)
				baris += 1
		baris += 1  # a blank row between months
	return s.buku


# ---- Stock Sheet: "stok jembatan 3" ----------------------------------------------------------------------------------

WARNA_KELOMPOK = {
	"GANTUNGAN": "D0E5C1",
	"EMBER": "C2CBD8",
	"GAYUNG": "FFEAA7",
	"BASKOM": "FFABAB",
	"PIRING": "DEC8EE",
	"TOPLES": "9BD4FF",
	"SENDOK": "FFFFD1",
	"NAMPAN": "93B7FF",
	"TEMPAT SAMPAH": "BFBFBF",
	"POT": "FFB9FF",
}
WARNA_LAIN = ("FFA375", "BEFF7D", "D0E5C1", "C2CBD8")
HIJAU_TEMA = "70AD47"


def _kelompok(nama: str) -> tuple[str, str]:
	"""`Gantungan Dinda Super` → GANTUNGAN, DINDA SUPER: the sheet's two header rows."""
	nama = nama.upper()
	depan = "TEMPAT SAMPAH" if nama.startswith("TEMPAT SAMPAH") else nama.split(" ")[0]
	return depan, nama[len(depan) :].strip() or nama


def jembatan(f) -> Workbook:
	kolom, isi, _pesan = stock_sheet.execute(f)
	isi = [r for r in isi if not r.get("total")]
	barang = [k["item_name"] for k in kolom if k.get("item_name")]
	s = Lembar("Stok", "Franklin Gothic Heavy", 14, 19.5, [10, 0.7, 30, *([6, 6, 8] * len(barang))])
	for k, teks in enumerate(("TGL", "NO SJ", "KETERANGAN"), 1):
		s.tulis(1, k, teks, ke=3, tebal=True, warna="FFD1E8", bungkus=k == 2)
	n = 0
	for urut, (grup, anggota) in enumerate(groupby(barang, lambda b: _kelompok(b)[0])):
		anggota = list(anggota)
		warna = WARNA_KELOMPOK.get(grup) or WARNA_LAIN[urut % len(WARNA_LAIN)]
		judul = grup if " " in grup else " ".join(grup)
		s.tulis(1, 4 + 3 * n, judul, sampai=3 + 3 * (n + len(anggota)), tebal=True, warna=warna)
		for b in anggota:
			s.tulis(
				2, 4 + 3 * n, _kelompok(b)[1], sampai=6 + 3 * n, tebal=True, warna=warna, huruf=HIJAU_TEMA
			)
			for i, huruf in enumerate("MKS"):
				s.tulis(3, 4 + 3 * n + i, huruf, tebal=True, warna=warna)
			n += 1

	def saldo(baris, r, warna=None):
		for i in range(n):
			for j, kunci in enumerate("mks"):
				s.tulis(
					baris,
					4 + 3 * i + j,
					r.get(f"{kunci}{i}") if warna is None or kunci == "s" else None,
					rata=None,
				)

	baris, bulan = 4, None
	for no, r in enumerate(isi):
		bulan_ini = (r.tanggal.year, r.tanggal.month)
		if bulan_ini != bulan:  # the month's yellow row, with what was left before it
			s.tulis(baris, 1)
			s.tulis(baris, 2)
			s.tulis(baris, 3, BULAN[r.tanggal.month - 1], warna="FFFF00", huruf=MERAH, rata=None)
			saldo(baris, isi[max(no - 1, 0)], "bulan")
			bulan = bulan_ini
			baris += 1
		if not r.get("dokumen"):
			continue  # the opening row: its figures stand on the month's row
		masuk = any(r.get(f"m{i}") for i in range(n)) and not any(r.get(f"k{i}") for i in range(n))
		huruf = MAGENTA if masuk else None
		dari_dadap = (r.keterangan or "").startswith("Gudang Barang Jadi →")
		s.tulis(baris, 1, r.tanggal, format=TANGGAL_BULAN, huruf=huruf)
		s.tulis(baris, 2, r.dokumen)
		s.tulis(baris, 3, "DADAP" if dari_dadap else r.keterangan, huruf=huruf, rata=None)
		saldo(baris, r)
		baris += 1
	s.ws.freeze_panes = "D4"
	s.ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
	s.ws.page_setup.fitToHeight = 0  # one page wide, as the sheet prints
	s.ws.sheet_view.zoomScale = 77
	return s.buku


# ---- Sales List: "Pejualan" ------------------------------------------------------------------------------------------

LEBAR_JUAL = [7.7, 7.9, 34.7, 12.6, 13.9, 5, 17.3, 7.3, 6.3, 19.6]


def _bayar(faktur: set[str]) -> dict[str, tuple]:
	"""What paid each invoice: (the payments' names, the last date, how, what was received in all)."""
	p, d = frappe.qb.DocType("Payment Entry"), frappe.qb.DocType("Payment Entry Reference")
	baris = (
		frappe.qb.from_(d)
		.inner_join(p)
		.on(d.parent == p.name)
		.select(d.reference_name, p.name, p.posting_date, p.mode_of_payment, p.paid_amount)
		.distinct()
		.where(
			(p.docstatus == 1)
			& (d.reference_doctype == "Sales Invoice")
			& d.reference_name.isin(list(faktur) or [""])
		)
		.orderby(p.posting_date, p.name)
		.run(as_dict=True)
	)
	hasil = {}
	for nama, grup in groupby(sorted(baris, key=lambda r: r.reference_name), lambda r: r.reference_name):
		isi = list(grup)
		cara = ", ".join(dict.fromkeys(_(r.mode_of_payment) for r in isi if r.mode_of_payment))
		hasil[nama] = (
			tuple(r.name for r in isi),
			isi[-1].posting_date,
			cara,
			sum(flt(r.paid_amount) for r in isi),
		)
	return hasil


def penjualan(f) -> Workbook:
	isi = [frappe._dict(r) for r in _baris(sales_list, f)]
	frappe.has_permission("Payment Entry", "read", throw=True)
	bayar = _bayar({r.invoice for r in isi})
	pelanggan = {r.customer_name for r in isi}
	satu = next(iter(pelanggan)) if len(pelanggan) == 1 else None
	s = Lembar("Penjualan", "Futura Md BT", 11, 15.75, LEBAR_JUAL, "medium")
	judul = (
		f"{satu.upper()}{'(EPP)' if f.lini == lini.EPP else ''}" if satu else (f.lini or "PENJUALAN").upper()
	)
	s.tulis(3, 1, f"{judul} - {_tahun(f)}", sampai=10, tebal=True, warna="BDD7EE", kotak=False)
	s.tinggikan(3, 27.75)
	for k, teks in enumerate(
		("Tgl", "Fkt/Sj", "Nama Customer", "Harga", "Grand Total", "Sat", "Nett Tagihan"), 1
	):
		s.tulis(5, k, teks, ke=6, tebal=True, bungkus=True)
	s.tulis(5, 8, "Bayar", sampai=10, tebal=True)
	for k, teks in enumerate(("Tgl", "Via", "Jumlah"), 8):
		s.tulis(6, k, teks, tebal=True)
	for b in (4, 5, 6):
		s.tinggikan(b)
	pink = "FFCCFF"
	baris = 7
	for kunci, anggota in groupby(isi, lambda r: bayar.get(r.invoice, ((r.invoice,), None, None, None))):
		grup, (_nama, tanggal, cara, jumlah) = list(anggota), kunci
		for k, nilai, bentuk in ((8, tanggal, TANGGAL_BULAN), (9, cara, None), (10, jumlah, RUPIAH)):
			s.tulis(baris, k, nilai, ke=baris + len(grup) - 1, warna=pink, format=bentuk)
		for r in grup:
			nama = r.item_name if satu else f"{r.customer_name} - {r.item_name}"
			s.tulis(baris, 1, r.posting_date, warna=pink, format=TANGGAL_BULAN)
			s.tulis(baris, 2, r.invoice, warna=pink)
			s.tulis(baris, 3, nama, warna=pink)
			s.tulis(baris, 4, r.rate, warna=pink, format=RUPIAH, rata=None)
			s.tulis(baris, 5, r.qty, warna=pink, format="#,##0_);(#,##0)")
			s.tulis(baris, 6, (r.uom or "").lower(), warna=pink, rata=None)
			s.tulis(baris, 7, r.amount, warna=pink, format=RUPIAH, rata=None)
			s.tinggikan(baris)
			baris += 1
	return s.buku


LAPORAN = {"Order Progress": per_po, "Stock Sheet": jembatan, "Sales List": penjualan}


@frappe.whitelist(methods=["POST"])
def unduh(laporan: str, filters: str) -> None:
	"""Download a report of `LAPORAN` for the filters on screen; the caller needs the report and the right to export it."""
	if laporan not in LAPORAN:
		raise frappe.DoesNotExistError
	doc = frappe.get_doc("Report", laporan)
	if not doc.is_permitted():
		raise frappe.PermissionError
	can_export(doc.ref_doctype, raise_exception=True)
	f = frappe._dict(frappe.parse_json(filters) or {})
	arsip = io.BytesIO()
	LAPORAN[laporan](f).save(arsip)
	frappe.response["filename"] = f"{_(laporan)} {f.dari} {f.sampai}.xlsx"
	frappe.response["filecontent"] = arsip.getvalue()
	frappe.response["type"] = "binary"
