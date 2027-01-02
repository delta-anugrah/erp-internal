"""Print helpers: Samuel's PO layout for Sales Order and Purchase Order (templates/po_samuel.html); the Admin's delivery note and
invoice (templates/surat_faktur.html) and the receipt for a batch of invoices, Tanda Terima (templates/tanda_terima.html). Delivery note and invoice on the
factory's own paper: kertas.py; surat_faktur.html is the version for plain paper."""

from datetime import date

import frappe
from frappe import _
from frappe.utils import flt, fmt_money, getdate, strip_html
from num2words import num2words

# Default print format of each DocType (setup `_format_cetak` writes the Property Setter).
FORMAT_CETAK = {
	"Sales Order": "PO Samuel",
	"Purchase Order": "PO Samuel Beli",
	"Delivery Note": "Surat Jalan",
	"Sales Invoice": "Faktur",
}

BULAN = (
	"Januari",
	"Februari",
	"Maret",
	"April",
	"Mei",
	"Juni",
	"Juli",
	"Agustus",
	"September",
	"Oktober",
	"November",
	"Desember",
)


def tanggal_panjang(tanggal: date | str | None) -> str:
	"""`27 November 2026` with Indonesian month names; "" for no date."""
	if not tanggal:
		return ""
	d = getdate(tanggal)
	return f"{d.day} {BULAN[d.month - 1]} {d.year}"


def tanggal_pendek(tanggal: date | str) -> str:
	"""`30-Des-2026`, as on the Admin's receipt."""
	d = getdate(tanggal)
	return f"{d.day}-{BULAN[d.month - 1][:3]}-{d.year}"


def angka_cetak(n: float) -> str:
	"""`400.000`, `24,5`: at most two decimals, none when whole."""
	n = flt(n, 2)
	teks = fmt_money(n, 0 if n == int(n) else 2)
	return teks.rstrip("0").rstrip(",") if "," in teks else teks


def terbilang(n: float) -> str:
	"""`Enam Juta Sembilan Ratus Ribu Rupiah`, in whole rupiah."""
	teks = num2words(abs(round(flt(n))), lang="id").title()
	return f"{'Minus ' if flt(n) < 0 else ''}{teks} Rupiah"


def baris_alamat(alamat: str | None) -> list[str]:
	"""The lines of an address as the document holds it (HTML with `<br>`), without tags, empty lines or the home country."""
	teks = (alamat or "").replace("<br>", "\n").replace("<br/>", "\n").replace("<br />", "\n")
	return [b.strip() for b in strip_html(teks).split("\n") if b.strip() not in ("", "Indonesia")]


def nomor_pesanan(doc) -> str:
	"""The customer's PO numbers behind a delivery note or invoice, as the order holds them."""
	kolom = "sales_order" if doc.doctype == "Sales Invoice" else "against_sales_order"
	pesanan = dict.fromkeys(d.get(kolom) for d in doc.items if d.get(kolom))
	nomor = [frappe.db.get_value("Sales Order", so, "po_no") for so in pesanan] or [doc.po_no]
	return ", ".join(dict.fromkeys(n for n in nomor if n))


def isi_kemasan_cetak(baris) -> dict | None:
	"""A packed line as the Admin writes it: 10 BALL, @ 20 LUSIN, 200 LUSIN. None for a line in pieces, dozens or gross."""
	isi = flt(baris.conversion_factor)
	if baris.uom in (baris.stock_uom, "Lusin", "Gross") or isi <= 1:
		return None
	# One pack of exactly 144 pieces is 12 dozen on the Admin's paper; gross is used for packs of several.
	satuan, per = next(
		(
			(s, n)
			for s, n in (("Gross", 144), ("Lusin", 12))
			if baris.stock_uom == "Pcs" and isi % n == 0 and isi > n
		),
		(baris.stock_uom, 1),
	)
	return {"isi": isi / per, "satuan": satuan, "total": flt(baris.qty) * isi / per}


SALINAN_TANDA_TERIMA = 2  # on one page, as in the Admin's Excel: one for the customer, one comes back signed


@frappe.whitelist(methods=["GET"])
def tanda_terima(faktur: str) -> str:
	"""The receipt a customer signs for a batch of confirmed invoices (`faktur`: a JSON list of names), as a printable page."""
	nama = list(dict.fromkeys(frappe.parse_json(faktur) or []))
	if not nama:
		frappe.throw(_("Pick the invoices first."))
	baris = []
	for n in nama:
		doc = frappe.get_doc("Sales Invoice", n)
		doc.check_permission("print")
		if doc.docstatus != 1:
			frappe.throw(_("{0} is not confirmed yet.").format(n))
		baris.append(doc)
	if len({(d.customer, d.company) for d in baris}) > 1:
		frappe.throw(_("Pick invoices of one customer."))
	baris.sort(key=lambda d: (d.posting_date, d.name))
	tanggal = [d.posting_date for d in baris]
	isi = [
		{
			"name": d.name,
			"posting_date": d.posting_date,
			"jumlah": d.rounded_total or d.grand_total,
			# One merged cell for invoices of the same day: its height on the first of them, 0 on the others.
			"sama_tanggal": 0 if i and tanggal[i - 1] == d.posting_date else tanggal.count(d.posting_date),
		}
		for i, d in enumerate(baris)
	]
	return frappe.render_template(
		"erp_internal/templates/tanda_terima.html",
		{
			"faktur": isi,
			"total": sum(flt(i["jumlah"]) for i in isi),
			"perusahaan": baris[0].company,
			"pelanggan": baris[0].customer_name or baris[0].customer,
			"salinan": SALINAN_TANDA_TERIMA,
			"tanggal_pendek": tanggal_pendek,
		},
	)
