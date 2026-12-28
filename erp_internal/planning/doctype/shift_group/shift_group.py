"""Shift Group: the people of one rotating group (A, B, C; `jadwal_shift.GROUP`, made by setup), one name per line."""

import frappe
from frappe import _
from frappe.model.document import Document

from erp_internal.jadwal_shift import daftar_nama


class ShiftGroup(Document):
	def validate(self):
		nama = daftar_nama(self.members)
		lain = {
			n.casefold(): g.name
			for g in frappe.get_all("Shift Group", {"name": ("!=", self.name)}, ["name", "members"])
			for n in daftar_nama(g.members)
		}
		dilihat = set()
		for n in nama:
			kunci = n.casefold()
			if kunci in dilihat:
				frappe.throw(_("{0} is in the list twice.").format(frappe.bold(frappe.utils.escape_html(n))))
			if kunci in lain:
				frappe.throw(
					_("{0} is already in group {1}.").format(
						frappe.bold(frappe.utils.escape_html(n)), lain[kunci]
					)
				)
			dilihat.add(kunci)
		self.members = "\n".join(nama)
