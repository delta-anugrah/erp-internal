"""Sales List: the submitted Sales Invoices of a period, one row per line, like the Admin's monthly Excel (2026-12-29).

The report reads with the query builder, so it checks the caller's Company and Sales Invoice permission itself."""

import frappe
from frappe import _
from frappe.query_builder.functions import IfNull
from frappe.utils import flt, getdate

from erp_internal import lini


def execute(filters=None):
	f = frappe._dict(filters or {})
	if not f.company:
		frappe.throw(_("Select a company."))
	frappe.has_permission("Company", "read", doc=f.company, throw=True)
	frappe.has_permission("Sales Invoice", "read", throw=True)
	if not f.dari or not f.sampai or getdate(f.dari) > getdate(f.sampai):
		frappe.throw(_("The From date must be on or before the To date."))
	baris = data(f)
	if baris:
		baris.append(
			{
				"total": 1,
				"customer_name": _("Total"),
				"amount": sum(flt(r.amount) for r in baris),
				"sisa": sum(flt(r.sisa) for r in baris),
				"bold": 1,
			}
		)
	return kolom(), baris


def kolom() -> list[dict]:
	return [
		{"label": _("Date"), "fieldname": "posting_date", "fieldtype": "Date", "width": 115},
		{
			"label": _("Invoice"),
			"fieldname": "invoice",
			"fieldtype": "Link",
			"options": "Sales Invoice",
			"width": 150,
		},
		{
			"label": _("Delivery Note"),
			"fieldname": "delivery_note",
			"fieldtype": "Link",
			"options": "Delivery Note",
			"width": 180,
		},
		{"label": _("Customer"), "fieldname": "customer_name", "fieldtype": "Data", "width": 160},
		{"label": _("Item"), "fieldname": "item_name", "fieldtype": "Data", "width": 170},
		{"label": _("Qty"), "fieldname": "qty", "fieldtype": "Float", "precision": 0, "width": 70},
		{"label": _("Unit"), "fieldname": "uom", "fieldtype": "Data", "width": 65},
		{"label": _("Price"), "fieldname": "rate", "fieldtype": "Currency", "width": 105},
		{"label": _("Amount"), "fieldname": "amount", "fieldtype": "Currency", "width": 120},
		{"label": _("Not paid yet"), "fieldname": "sisa", "fieldtype": "Currency", "width": 120},
	]


def data(f) -> list[dict]:
	si, d = frappe.qb.DocType("Sales Invoice"), frappe.qb.DocType("Sales Invoice Item")
	query = (
		frappe.qb.from_(d)
		.inner_join(si)
		.on(d.parent == si.name)
		.select(
			si.posting_date,
			si.name.as_("invoice"),
			d.delivery_note,
			si.customer_name,
			d.item_name,
			d.qty,
			d.uom,
			d.net_rate.as_("rate"),
			d.net_amount.as_("amount"),
			si.outstanding_amount.as_("sisa"),
		)
		.where(
			(si.docstatus == 1)
			& (si.company == f.company)
			& si.posting_date.between(getdate(f.dari), getdate(f.sampai))
		)
		.orderby(si.posting_date, si.name, d.idx)
	)
	if f.customer:
		query = query.where(si.customer == f.customer)
	if f.lini:
		query = query.where(IfNull(si.erp_lini, "").isin(lini.saring(f.lini)[lini.KUNCI][1]))
	baris = query.run(as_dict=True)
	# What is still owed belongs to the invoice: on its first line only, so the column adds up.
	lewat = set()
	for r in baris:
		if r.invoice in lewat:
			r.sisa = None
		lewat.add(r.invoice)
	return baris
