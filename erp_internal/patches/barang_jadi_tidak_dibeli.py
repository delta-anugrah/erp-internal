"""Finished goods made before `beli.barang_jadi` leave the Purchase Order's item list (2026-12-31). One that was ever bought
stays (ERPNext would refuse to receive, bill or amend its order), with its template and the other variants: a template's
save copies its tick to them."""

import frappe

from erp_internal.master import GRUP


def execute():
	dibeli = set()
	for doctype in ("Purchase Order Item", "Purchase Receipt Item", "Purchase Invoice Item"):
		dibeli |= set(frappe.get_all(doctype, pluck="item_code", distinct=True, order_by=None))
	barang = frappe.get_all("Item", {"item_group": GRUP, "is_purchase_item": 1}, ["name", "variant_of"])
	tetap = {b.variant_of or b.name for b in barang if b.name in dibeli}
	for b in barang:
		if (b.variant_of or b.name) not in tetap:
			frappe.db.set_value("Item", b.name, "is_purchase_item", 0, update_modified=False)
