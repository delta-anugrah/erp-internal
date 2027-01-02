"""Order Progress: every ordered item of a period, what was delivered and billed for it, and what is left, like the
Admin's Excel "Lap Bulanan (Per PO)" (2026-12-30).

One row per delivery and invoice of an order's line; the ordered and the left quantity stand on the line's first row
only, so the columns add up. Complete or not is computed from the deliveries: ERPNext's own Hold blocks them.
The report reads with the query builder, so it checks the caller's permissions itself."""

from collections import defaultdict

import frappe
from frappe import _
from frappe.query_builder.functions import IfNull
from frappe.utils import flt, getdate

from erp_internal import lini

BELUM, SELESAI, TUTUP = "Outstanding", "Complete", "Closed"
STATUS = (BELUM, SELESAI, TUTUP)


def execute(filters=None):
	f = frappe._dict(filters or {})
	if not f.company:
		frappe.throw(_("Select a company."))
	frappe.has_permission("Company", "read", doc=f.company, throw=True)
	for doctype in ("Sales Order", "Delivery Note", "Sales Invoice"):
		frappe.has_permission(doctype, "read", throw=True)
	if not f.dari or not f.sampai or getdate(f.dari) > getdate(f.sampai):
		frappe.throw(_("The From date must be on or before the To date."))
	baris = data(f)
	if baris:
		total = {"total": 1, "customer_name": _("Total"), "bold": 1}
		total["amount"] = sum(flt(r.get("amount")) for r in baris)
		if len({r.uom for r in baris}) == 1:  # pieces and dozens do not add up
			total |= {k: sum(flt(r.get(k)) for r in baris) for k in ("dipesan", "dikirim", "sisa")}
		baris.append(total)
	return kolom(), baris


def kolom() -> list[dict]:
	def k(label, fieldname, fieldtype="Data", width=100, options=None):
		return {
			"label": label,
			"fieldname": fieldname,
			"fieldtype": fieldtype,
			"width": width,
			"options": options,
		} | ({"align": "left"} if fieldtype == "Data" else {})

	return [
		k(_("Order Date"), "tanggal", "Date", 115),
		k(_("PO Number"), "nomor_po", width=150),
		k(_("Customer"), "customer_name", width=160),
		k(_("Item"), "item_name", width=190),
		k(_("Merk"), "merk", width=75),
		k(_("Warna"), "warna", width=95),
		k(_("Unit"), "uom", width=70),
		k(_("Ordered"), "dipesan", "Float", 95),
		k(_("Sent On"), "tanggal_kirim", "Date", 115),
		k(_("Delivery Note"), "delivery_note", "Link", 170, "Delivery Note"),
		k(_("Sent"), "dikirim", "Float", 95),
		k(_("Not sent yet"), "sisa", "Float", 115),
		k(_("Status"), "status", width=140),
		k(_("Invoice Date"), "tanggal_invoice", "Date", 115),
		k(_("Invoice"), "invoice", "Link", 150, "Sales Invoice"),
		k(_("Amount"), "amount", "Currency", 125),
		k(_("Sales Order"), "sales_order", "Link", 170, "Sales Order"),
	]


def data(f) -> list[dict]:
	baris = _pesanan(f)
	kirim = _per_baris("Delivery Note", [b.baris for b in baris])
	tagih = _per_baris("Sales Invoice", [b.baris for b in baris])
	merk, warna = (_atribut({b.item_code for b in baris}, a) for a in ("Merk", "Warna"))
	hasil = []
	for b in baris:
		# An order's line and its deliveries may be in different units: everything in the order's.
		isi = flt(b.conversion_factor) or 1
		rinci = []
		faktur = defaultdict(list)
		for i in tagih[b.baris]:
			faktur[i.dn_detail].append(i)
		for d in kirim[b.baris]:
			surat = {
				"tanggal_kirim": d.posting_date,
				"delivery_note": d.parent,
				"dikirim": flt(d.stock_qty) / isi,
			}
			for n, i in enumerate(faktur.pop(d.name, None) or [None]):
				rinci.append((surat if n == 0 else {}) | _faktur(i))
		# Billed straight from the order.
		rinci += [_faktur(i) for sisa in faktur.values() for i in sisa]
		dikirim = flt(sum(r.get("dikirim", 0) for r in rinci), 3)
		sisa = max(flt(b.qty - dikirim, 3), 0)
		status = SELESAI if not sisa else TUTUP if b.status == TUTUP else BELUM
		if f.status and f.status != status:
			continue
		tetap = {
			"tanggal": b.po_date or b.transaction_date,
			"nomor_po": b.po_no or b.sales_order,
			"sales_order": b.sales_order,
			"customer_name": b.customer_name,
			"item_name": b.item_name,
			"merk": merk.get(b.item_code) or b.brand,
			"warna": warna.get(b.item_code),
			"uom": b.uom,
			"selesai": status != BELUM,
			"status": _(status, context="Order Progress"),
		}
		for n, r in enumerate(rinci or [{}]):
			angka = {"dipesan": b.qty, "sisa": sisa if status == BELUM else 0} if n == 0 else {}
			hasil.append(frappe._dict(tetap | angka | r))
	return hasil


def _pesanan(f) -> list[dict]:
	so, d = frappe.qb.DocType("Sales Order"), frappe.qb.DocType("Sales Order Item")
	query = (
		frappe.qb.from_(d)
		.inner_join(so)
		.on(d.parent == so.name)
		.select(
			d.name.as_("baris"),
			so.name.as_("sales_order"),
			so.transaction_date,
			so.po_date,
			so.po_no,
			so.customer_name,
			so.status,
			d.item_code,
			d.item_name,
			d.brand,
			d.uom,
			d.qty,
			d.conversion_factor,
		)
		.where(
			(so.docstatus == 1)
			& (so.company == f.company)
			& so.transaction_date.between(getdate(f.dari), getdate(f.sampai))
		)
		.orderby(so.transaction_date, so.name, d.idx)
	)
	if f.customer:
		query = query.where(so.customer == f.customer)
	if f.lini:
		query = query.where(IfNull(so.erp_lini, "").isin(lini.saring(f.lini)[lini.KUNCI][1]))
	return query.run(as_dict=True)


def _per_baris(doctype: str, pesanan: list[str]) -> dict[str, list]:
	"""The submitted delivery or invoice lines of each order line, oldest first; a return counts as less."""
	hasil = defaultdict(list)
	if not pesanan:
		return hasil
	p, d = frappe.qb.DocType(doctype), frappe.qb.DocType(f"{doctype} Item")
	kunci = d.so_detail
	query = (
		frappe.qb.from_(d)
		.inner_join(p)
		.on(d.parent == p.name)
		.select(d.name, d.parent, kunci, p.posting_date, d.stock_qty)
		.where((p.docstatus == 1) & kunci.isin(pesanan))
		.orderby(p.posting_date, p.name, d.idx)
	)
	if doctype == "Sales Invoice":
		query = query.select(d.dn_detail, d.net_amount)
	for r in query.run(as_dict=True):
		hasil[r.so_detail].append(r)
	return hasil


def _faktur(i) -> dict:
	return {"tanggal_invoice": i.posting_date, "invoice": i.parent, "amount": i.net_amount} if i else {}


def _atribut(barang: set[str], atribut: str) -> dict[str, str]:
	if not barang:
		return {}
	return dict(
		frappe.get_all(
			"Item Variant Attribute",
			filters={"parent": ["in", list(barang)], "attribute": atribut},
			fields=["parent", "attribute_value"],
			as_list=True,
		)
	)
