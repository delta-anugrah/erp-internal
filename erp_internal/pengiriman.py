"""Delivery Note: every line ships from the warehouse the note names (Samuel 2026-11-23); its invoice shares its number."""

import frappe


def ikut_gudang(doc, method=None) -> None:
	"""Delivery Note `validate`: each line's warehouse follows the note's `set_warehouse` once it is set."""
	if doc.set_warehouse:
		for baris in doc.items:
			baris.warehouse = doc.set_warehouse


def nomor_invoice(doc, method=None) -> None:
	"""Sales Invoice `autoname`: made from one Delivery Note it takes that note's number, as on the Admin's paper
	(MAT-DN-2026-00012 → INV-2026-00012). Several notes, none, or a number already used: ERPNext's own series."""
	surat = {d.delivery_note for d in doc.items if d.delivery_note}
	if doc.is_return or len(surat) != 1:
		return
	_awal, dn, nomor = surat.pop().partition("DN-")
	if dn and not frappe.db.exists("Sales Invoice", f"INV-{nomor}"):
		doc.name = f"INV-{nomor}"
