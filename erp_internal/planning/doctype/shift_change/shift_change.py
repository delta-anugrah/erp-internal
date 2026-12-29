import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import getdate


class ShiftChange(Document):
	"""One date of the Shift Calendar changed by hand (Abel 2026-12-29): all three groups' shift on it."""

	def validate(self):
		from erp_internal.jadwal_shift import MULAI

		if getdate(self.date) < MULAI:
			frappe.throw(_("The Shift Calendar starts on {0}.").format(frappe.format(MULAI, "Date")))
