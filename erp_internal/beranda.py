"""Beranda (page `beranda`), the first page after login: its numbers and each user's layout. The links themselves come
with the boot (`tampilan.menu_samping`)."""

import frappe
from frappe import _
from frappe.utils import add_days, getdate, today

from erp_internal import lini
from erp_internal.planning.doctype.production_entry.production_entry import STATUS_TERBUKA
from erp_internal.setup import SHIFT_PABRIK
from erp_internal.tampilan import PERAN_ADMIN

TAMPILAN = ("alur", "kelompok")  # the first one until the user picks
KUNCI = "erp_beranda"  # the user default that keeps the pick

_DRAF = {"docstatus": 0}
# Card → what its number counts (get_list, so only what the user may read).
HITUNG = {
	"Sales Order": {
		"docstatus": 1,
		"status": ("not in", ("Closed", "Completed")),
		"per_delivered": ("<", 100),
		"skip_delivery_note": 0,
	},
	"Purchase Order": {
		"docstatus": 1,
		"status": ("not in", ("Closed", "Completed", "Delivered")),
		"per_received": ("<", 100),
	},
	"Delivery Note": _DRAF,
	"Sales Invoice": {"docstatus": 1, "outstanding_amount": (">", 0)},
	"Purchase Receipt": _DRAF,
	"Work Order": {"docstatus": 1, "status": "In Process"},
	"Customer": {"disabled": 0},
	"Supplier": {"disabled": 0},
	"Item": {"disabled": 0, "has_variants": 0},
}


def boot(bootinfo) -> None:
	"""extend_bootinfo: `erp_beranda` = {tampilan, bisa_ganti}. Boot must never fail."""
	try:
		# From the table, not frappe.defaults: a request already running when the pick is saved caches the old one there.
		pilihan = frappe.db.get_value(
			"DefaultValue", {"parent": frappe.session.user, "defkey": KUNCI}, "defvalue"
		)
		bootinfo.erp_beranda = {
			"tampilan": pilihan if pilihan in TAMPILAN else TAMPILAN[0],
			"bisa_ganti": _bisa_ganti(),
		}
	except Exception:
		frappe.log_error("erp_internal: beranda")


def _bisa_ganti() -> bool:
	return bool({PERAN_ADMIN, "System Manager"} & set(frappe.get_roles()))


@frappe.whitelist(methods=["POST"])
def simpan_tampilan(tampilan: str) -> str:
	"""Keep the caller's own layout."""
	if not _bisa_ganti():
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	if tampilan not in TAMPILAN:
		frappe.throw(_("Unknown view: {0}").format(tampilan))
	frappe.defaults.set_user_default(KUNCI, tampilan)
	# The boot is cached per user; after the commit, or a page opened meanwhile would cache the old pick again.
	user = frappe.session.user
	frappe.db.after_commit.add(lambda: frappe.clear_cache(user=user))
	return tampilan


@frappe.whitelist(methods=["GET"])
def angka() -> dict[str, dict]:
	"""Menu link → its number, `{"n"}` (Order Readiness `{"siap", "kurang"}`). One the user may not read, or that
	fails, is left out: a 0 would be a lie."""
	hasil = {}
	kini = lini.saring(lini.aktif())
	for link, hitung in {
		**{dt: lambda dt=dt, f=f: {"n": _jumlah(dt, f | kini)} for dt, f in HITUNG.items()},
		"production-floor": _mesin_jalan,
		"daily-input": _shift_kosong,
		"Order Readiness": _siap_order,
	}.items():
		try:
			nilai = hitung()
		except frappe.PermissionError:
			continue
		except Exception:
			frappe.log_error(f"erp_internal: beranda {link}")
			continue
		if nilai is not None:
			hasil[link] = nilai
	return hasil


def _jumlah(doctype: str, filters: dict) -> int:
	frappe.has_permission(doctype, "read", throw=True)
	return frappe.get_list(doctype, filters=filters, fields=[{"COUNT": "*", "as": "n"}], order_by=None)[0].n


def _mesin_jalan() -> dict:
	return {"n": _jumlah("Workstation", {"erp_nomor": (">", 0), "status": "Production"})}


def _shift_kosong() -> dict | None:
	"""Yesterday's shifts in which nothing at all was recorded; None while no Work Order is open."""
	if not _jumlah("Work Order", {"docstatus": 1, "status": ("in", STATUS_TERBUKA)}):
		return None
	frappe.has_permission("Production Entry", "read", throw=True)
	isi = frappe.get_list(
		"Production Entry",
		filters={"docstatus": 1, "posting_date": add_days(getdate(today()), -1)},
		pluck="shift",
		limit=0,
	)
	return {"n": len({nama for nama, _jam in SHIFT_PABRIK} - set(isi))}


def _siap_order() -> dict | None:
	"""Order Readiness as the report opens it: the user's company and line, this month."""
	from erp_internal.planning.report.order_readiness.order_readiness import execute

	company = frappe.defaults.get_user_default("Company")
	if not company:
		return None
	if not frappe.get_doc("Report", "Order Readiness").is_permitted():
		raise frappe.PermissionError
	status = [r["status"] for r in execute({"company": company, "lini": lini.aktif()})[1]]
	siap = status.count("OK")
	return {"siap": siap, "kurang": len(status) - siap}
