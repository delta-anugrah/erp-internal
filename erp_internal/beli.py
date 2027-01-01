"""The Purchase Order made short (Abel 2026-12-31): a number of our own proposed by itself, one "PPN %" field instead of
the tax table, today as the date needed, the last price paid where the price list has none, and only goods that are bought."""

import copy
import re

import frappe
from erpnext.stock import get_item_details as erpnext_barang
from frappe import _
from frappe.utils import flt, getdate, today

from erp_internal.master import GRUP as GRUP_PRODUK
from erp_internal.setup import PAJAK

BULAN = re.compile(r"(?<!\d)20\d\d-(?:0[1-9]|1[0-2])(?!\d)")
TAHUN = re.compile(r"(?<!\d)20\d\d(?!\d)")


def siapkan(doc, method=None) -> None:
	"""Purchase Order before_validate: what the short form leaves out."""
	if not doc.schedule_date and not any(d.schedule_date for d in doc.items):
		doc.schedule_date = doc.transaction_date or today()
	if not doc.erp_nomor:
		doc.erp_nomor = _nomor(doc.company, doc.transaction_date or today())
	elif _dipakai(doc.company, doc.erp_nomor, doc.name):
		frappe.throw(
			_("PO Number {0} is already used.").format(frappe.bold(frappe.utils.escape_html(doc.erp_nomor)))
		)
	_isi_ppn(doc)


# ---- the number ----


@frappe.whitelist()
def usul_nomor(company: str, tanggal: str) -> str:
	frappe.has_permission("Purchase Order", "create", throw=True)
	frappe.has_permission("Company", "read", doc=company, throw=True)
	return _nomor(company, tanggal)


def _nomor(company: str, tanggal) -> str:
	"""The number after the newest order's, in the shape the Admin gave it: its first digits that are no year or month go
	up by one, its year and month become those of `tanggal`. PO-001/<company>/<year-month> when there is none yet."""
	hari = getdate(tanggal)
	awal = f"PO-000/{frappe.get_cached_value('Company', company, 'abbr')}/2000-01"
	akhir = frappe.get_all(
		"Purchase Order",
		{"company": company, "erp_nomor": ("is", "set")},
		pluck="erp_nomor",
		order_by="creation desc",
		limit=1,
	)
	for contoh in (*akhir, awal):
		# \x00 and \x01 keep the year and month out of the search for the running number
		pola = TAHUN.sub("\x01", BULAN.sub("\x00", contoh))
		if urut := re.search(r"\d+", pola):
			break
	n = int(urut[0])
	while True:
		n += 1
		nomor = f"{pola[: urut.start()]}{n:0{len(urut[0])}d}{pola[urut.end() :]}"
		nomor = nomor.replace("\x00", f"{hari:%Y-%m}").replace("\x01", f"{hari:%Y}")
		# A cancelled order's too: its amendment keeps the number.
		if not frappe.db.exists("Purchase Order", {"company": company, "erp_nomor": nomor}):
			return nomor


def _dipakai(company: str, nomor: str, selain: str | None) -> bool:
	return bool(
		frappe.db.exists(
			"Purchase Order",
			{"company": company, "erp_nomor": nomor, "docstatus": ("<", 2), "name": ("!=", selain or "")},
		)
	)


# ---- PPN ----


@frappe.whitelist()
def baris_ppn(company: str, persen: float) -> dict:
	"""The tax row behind the field "PPN %"."""
	frappe.has_permission("Company", "read", doc=company, throw=True)
	return _baris_ppn(company, persen)


def _baris_ppn(company: str, persen: float) -> dict:
	persen = flt(persen)
	if not 0 <= persen <= 100:
		frappe.throw(_("PPN must be between 0 and 100 percent."))
	return {
		"category": "Total",
		"add_deduct_tax": "Add",
		"charge_type": "On Net Total",
		"account_head": f"{PAJAK['beli'][1]} - {frappe.get_cached_value('Company', company, 'abbr')}",
		"description": f"PPN {persen:g}%",
		"rate": persen,
	}


def _isi_ppn(doc) -> None:
	"""Keep the tax row equal to `erp_ppn`. A row the field did not make is left alone, and the form shows it."""
	baris = _baris_ppn(doc.company, flt(doc.erp_ppn))
	milik = [
		t
		for t in doc.taxes
		if (t.account_head, t.charge_type) == (baris["account_head"], baris["charge_type"])
	]
	if baris["rate"]:
		if milik:
			milik[0].update(baris)
		else:
			doc.append("taxes", baris)
	elif (lama := doc.get_doc_before_save()) and lama.erp_ppn:
		for t in milik:
			doc.remove(t)


# ---- the price ----


class PurchaseOrder:
	"""Mixed into ERPNext's Purchase Order (hooks `extend_doctype_class`): picking an item asks the document."""

	def fetch_item_details(self, item):
		return _isi_harga(
			super().fetch_item_details(item),
			item.get("item_code"),
			self.supplier,
			self.company,
			self.currency,
		)


@frappe.whitelist()
def get_item_details(
	ctx: str | dict,
	doc: str | dict | None = None,
	for_validate: bool | str | None = False,
	overwrite_warehouse: bool | str = True,
):
	"""ERPNext's `get_item_details` (the Update Items window, and the forms with `use_legacy_js_reactivity`)."""
	ctx = frappe._dict(frappe.parse_json(ctx))
	hasil = erpnext_barang.get_item_details(copy.deepcopy(ctx), doc, for_validate, overwrite_warehouse)
	if ctx.doctype == "Purchase Order":
		_isi_harga(hasil, ctx.item_code, ctx.supplier, ctx.company, ctx.currency)
	return hasil


def _isi_harga(hasil: dict, item: str, pemasok: str | None, company: str, mata_uang: str | None) -> dict:
	"""A new line without a price in the list starts at the last one paid."""
	if not hasil.get("price_list_rate"):
		if harga := harga_terakhir(item, pemasok, company, hasil.get("conversion_factor"), mata_uang):
			hasil["price_list_rate"] = harga
	return hasil


def harga_ulang(ctx, children: list[dict], doc) -> None:
	"""ERPNext asks again on every change of quantity, unit or supplier, and the form then writes `price_list_rate` over
	the line's price. Typing changes `rate` alone, so a line whose two prices differ holds a typed one (0 too: a free
	sample) and gets no answer, unless the list has another price for it now (another unit or list)."""
	baris = {d.get("name"): d for d in (frappe.parse_json(doc) or {}).get("items") or []}
	for c, d in zip(children, ctx["items"], strict=True):
		lama = baris.get(d.get("name")) or {}
		daftar = flt(lama.get("price_list_rate"))
		diketik = abs(flt(lama.get("rate")) - daftar) >= 0.01
		if c.get("price_list_rate"):
			if diketik and daftar and abs(flt(c["price_list_rate"]) - daftar) < 0.01:
				del c["price_list_rate"]
		elif not diketik and (
			harga := harga_terakhir(
				d.get("item_code"), ctx.supplier, ctx.company, d.get("conversion_factor"), ctx.currency
			)
		):
			c["price_list_rate"] = harga


def harga_terakhir(
	item: str, pemasok: str | None, company: str, faktor: float | None = 1, mata_uang: str | None = None
) -> float:
	"""The price of `item` on the newest submitted Purchase Order, this supplier's first, per unit of `faktor` stock
	units; 0 when it was never bought, the order is in another currency than the company's, or the caller may not make
	Purchase Orders or read `company`: this reads past User Permissions."""
	if (
		not item
		or not company
		or not frappe.has_permission("Purchase Order", "create")
		or not frappe.has_permission("Company", "read", doc=company)
	):
		return 0
	if mata_uang and mata_uang != frappe.get_cached_value("Company", company, "default_currency"):
		return 0
	po, d = frappe.qb.DocType("Purchase Order"), frappe.qb.DocType("Purchase Order Item")
	baris = (
		frappe.qb.from_(d)
		.join(po)
		.on(po.name == d.parent)
		.select(po.supplier, d.base_rate, d.conversion_factor)
		.where((po.docstatus == 1) & (po.company == company) & (d.item_code == item) & (d.base_rate > 0))
		.orderby(po.transaction_date, po.creation, order=frappe.qb.desc)
	)
	hasil = baris.where(po.supplier == (pemasok or "")).limit(1).run(as_dict=True) or baris.limit(1).run(
		as_dict=True
	)
	return flt(hasil[0].base_rate / (hasil[0].conversion_factor or 1) * (flt(faktor) or 1), 2) if hasil else 0


# ---- what is bought ----


def barang_jadi(doc, method=None) -> None:
	"""Item before_insert: a finished good is made, not bought, so no Purchase Order offers it. One that is bought after
	all: tick Allow Purchase on the item, for a variant on its template (a template's save copies its tick)."""
	if doc.item_group == GRUP_PRODUK:
		doc.is_purchase_item = 0
