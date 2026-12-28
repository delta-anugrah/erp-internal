"""Shift Calendar: which group of people works which factory shift on a date (Samuel 2026-12-28).
Only the Seal Cap machines work this way.

Three groups on two shifts, so the machines never stop: 4 days on, 2 off, then the other shift. Computed, never
stored: a change here changes past months too, so freeze the schedule before anything is paid from it."""

import calendar
import re
from datetime import date

import frappe
from frappe import _
from frappe.utils import getdate

from erp_internal.seal_cap import HARGA_MESIN, TEMPLATE
from erp_internal.setup import JAM_SHIFT

DAY, NIGHT, OFF = "day", "night", "off"
SIKLUS = (DAY,) * 4 + (OFF,) * 2 + (NIGHT,) * 4 + (OFF,) * 2
MULAI = date(2027, 1, 1)  # the calendar's first date
# Group → its place in SIKLUS on MULAI (his picture), 4 days apart: always one on days, one on nights, one off.
GROUP = {"A": 8, "B": 0, "C": 4}
POLA_BULAN = re.compile(r"([1-9]\d{3})-(0[1-9]|1[0-2])")


def giliran(group: str, tanggal: date) -> str:
	"""DAY, NIGHT or OFF for `group` on `tanggal`."""
	return SIKLUS[(GROUP[group] + (tanggal - MULAI).days) % len(SIKLUS)]


def daftar_nama(teks: str | None) -> list[str]:
	"""The names in a one-per-line text: spaces tidied, empty lines dropped."""
	return [nama for baris in (teks or "").splitlines() if (nama := " ".join(baris.split()))]


@frappe.whitelist(methods=["GET"])
def get_data(bulan: str | None = None) -> dict:
	"""The month `bulan` ("2027-01"; default the current one, never before MULAI's) and the groups' names and totals."""
	frappe.has_permission("Shift Group", "read", throw=True)
	hari_ini = getdate()
	if bulan:
		cocok = POLA_BULAN.fullmatch(bulan)
		if not cocok:
			frappe.throw(_("Pick a month."))
		awal = date(int(cocok[1]), int(cocok[2]), 1)
	else:
		awal = hari_ini.replace(day=1)
	awal = max(awal, MULAI)
	tanggal = [awal.replace(day=n + 1) for n in range(calendar.monthrange(awal.year, awal.month)[1])]
	anggota = dict(frappe.get_all("Shift Group", fields=["name", "members"], as_list=True))

	group = []
	for nama in GROUP:
		pola = [giliran(nama, d) for d in tanggal]
		group.append(
			{
				"nama": nama,
				"anggota": daftar_nama(anggota.get(nama)),
				**{x: pola.count(x) for x in (DAY, NIGHT, OFF)},
			}
		)
	return {
		"bulan": f"{awal:%Y-%m}",
		"bulan_awal": f"{MULAI:%Y-%m}",
		"hari_ini": str(hari_ini),
		"jam": dict(zip((DAY, NIGHT), JAM_SHIFT.values(), strict=True)),
		"mesin": sorted(HARGA_MESIN[TEMPLATE]),
		"hari": [{"tanggal": str(d), "group": {nama: giliran(nama, d) for nama in GROUP}} for d in tanggal],
		"group": group,
		"boleh_ubah": bool(frappe.has_permission("Shift Group", "write")),
	}


@frappe.whitelist(methods=["POST"])
def save_members(group: str, members: str = "") -> None:
	"""Replace the names of `group` (one per line; Shift Group's own checks and permissions apply)."""
	doc = frappe.get_doc("Shift Group", group)
	doc.members = members
	doc.save()
