"""The Sales Order made short (the factory's Admin, 2026-12-30): no delivery date needed, and the PO number of a Seal Cap
order proposed by itself."""

import re

import frappe
from frappe.utils import getdate

from erp_internal.seal_cap import ATRIBUT_MERK, TEMPLATE

# "PO-068-ZPU/EPP/DA/2026-12", in the Admin's Excel also "061-PAS/EPP/DA/2026-12" and "No. PO. 001 - MHG/EPP/DA/2026-06".
NOMOR_PO = re.compile(
	r"(?<!\d)(\d{1,6})\s*-\s*[^/]+/\s*EPP\s*/\s*DA\s*/\s*\d{4}\s*-\s*\d{1,2}\s*$", re.IGNORECASE
)


class SalesOrder:
	"""Mixed into ERPNext's Sales Order (hooks `extend_doctype_class`)."""

	def validate_delivery_date(self):
		"""ERPNext refuses an order without a date. Customers often name none, so none at all is fine; with one, its
		own check runs as it is."""
		if self.delivery_date or any(d.delivery_date for d in self.items):
			return super().validate_delivery_date()
		self.validate_sales_mntc_quotation()


@frappe.whitelist()
def usul_nomor_po(items: str | list[str], tanggal: str) -> str | None:
	"""The next PO number for the first Seal Cap in `items`: the highest number so far plus one, its brand, the
	month of `tanggal`; 001 while no order has such a number, to be typed over. None without a Seal Cap."""
	frappe.has_permission("Sales Order", "create", throw=True)
	merk = next((m for m in map(_merk, frappe.parse_json(items)) if m), None)
	if not merk:
		return None
	semua = frappe.get_all(
		"Sales Order", {"po_no": ("like", "%EPP%DA%"), "docstatus": ("<", 2)}, pluck="po_no", limit=0
	)
	nomor = [int(m[1]) for m in map(NOMOR_PO.search, semua) if m]
	return f"PO-{max(nomor, default=0) + 1:03d}-{merk}/EPP/DA/{getdate(tanggal):%Y-%m}"


def _merk(item_code: str) -> str | None:
	"""The brand of a Seal Cap as the PO number writes it ("PT CN" is CN there); None for another item."""
	if not item_code or frappe.db.get_value("Item", item_code, "variant_of") != TEMPLATE:
		return None
	merk = frappe.db.get_value(
		"Item Variant Attribute", {"parent": item_code, "attribute": ATRIBUT_MERK}, "attribute_value"
	)
	return merk and merk.removeprefix("PT ")
