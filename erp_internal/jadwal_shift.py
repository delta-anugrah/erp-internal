"""Shift Calendar: which group of people works which factory shift on a date (Samuel 2026-12-28).
Only the Seal Cap machines work this way.

Three groups on two shifts, so the machines never stop: 4 days on, 2 off, then the other shift. The rotation is
computed, never stored: a change here changes past months too, so freeze the schedule before anything is paid from it.
Only a date changed by hand is stored (DocType Shift Change, Abel 2026-12-29); deleting it brings the rotation back."""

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


def awal_bulan(bulan: str) -> date:
	"""The first day of `bulan` ("2027-01")."""
	cocok = POLA_BULAN.fullmatch(bulan or "")
	if not cocok:
		frappe.throw(_("Pick a month."))
	return date(int(cocok[1]), int(cocok[2]), 1)


def perubahan(awal: date, akhir: date) -> dict[date, dict]:
	"""Date → {"group": {name: shift}, "note"} of the Shift Changes in the period."""
	return {
		d.date: {"group": {nama: d[f"group_{nama.lower()}"] for nama in GROUP}, "note": d.note or ""}
		for d in frappe.get_all("Shift Change", {"date": ("between", [awal, akhir])}, ["*"])
	}


@frappe.whitelist(methods=["GET"])
def get_data(bulan: str | None = None) -> dict:
	"""The month `bulan` ("2027-01"; default the current one, never before MULAI's) and the groups' names and totals."""
	frappe.has_permission("Shift Group", "read", throw=True)
	hari_ini = getdate()
	awal = max(awal_bulan(bulan) if bulan else hari_ini.replace(day=1), MULAI)
	tanggal = [awal.replace(day=n + 1) for n in range(calendar.monthrange(awal.year, awal.month)[1])]
	ubahan = perubahan(tanggal[0], tanggal[-1])
	hari = []
	for d in tanggal:
		pola = {nama: giliran(nama, d) for nama in GROUP}
		ubah = ubahan.get(d)
		hari.append(
			{
				"tanggal": str(d),
				"group": ubah["group"] if ubah else pola,
				"pola": pola,
				"diubah": bool(ubah),
				"note": ubah["note"] if ubah else "",
			}
		)
	anggota = dict(frappe.get_all("Shift Group", fields=["name", "members"], as_list=True))

	group = []
	for nama in GROUP:
		isi = [h["group"][nama] for h in hari]
		group.append(
			{
				"nama": nama,
				"anggota": daftar_nama(anggota.get(nama)),
				**{x: isi.count(x) for x in (DAY, NIGHT, OFF)},
			}
		)
	return {
		"bulan": f"{awal:%Y-%m}",
		"bulan_awal": f"{MULAI:%Y-%m}",
		"hari_ini": str(hari_ini),
		"jam": dict(zip((DAY, NIGHT), JAM_SHIFT.values(), strict=True)),
		"mesin": sorted(HARGA_MESIN[TEMPLATE]),
		"hari": hari,
		"group": group,
		"boleh_ubah": bool(frappe.has_permission("Shift Group", "write")),
	}


@frappe.whitelist(methods=["POST"])
def save_members(group: str, members: str = "") -> None:
	"""Replace the names of `group` (one per line; Shift Group's own checks and permissions apply)."""
	doc = frappe.get_doc("Shift Group", group)
	doc.members = members
	doc.save()


@frappe.whitelist(methods=["POST"])
def save_day(tanggal: str, a: str, b: str, c: str, note: str = "") -> None:
	"""Set the three groups' shift on one date. The rotation's own shifts without a note leave nothing stored."""
	hari = getdate(tanggal)
	isi = dict(zip(GROUP, (a, b, c), strict=True))
	note = " ".join((note or "").split())
	nama = frappe.db.exists("Shift Change", {"date": hari})
	if not note and isi == {g: giliran(g, hari) for g in GROUP}:
		if nama:
			frappe.delete_doc("Shift Change", nama)
		else:
			frappe.has_permission("Shift Change", "write", throw=True)
		return
	doc = frappe.get_doc("Shift Change", nama) if nama else frappe.new_doc("Shift Change", date=hari)
	doc.update({f"group_{g.lower()}": shift for g, shift in isi.items()} | {"note": note})
	doc.save()


@frappe.whitelist(methods=["POST"])
def reset_month(bulan: str) -> int:
	"""Back to the rotation: delete the month's Shift Changes (Frappe keeps a copy of each in Deleted Document)."""
	frappe.has_permission("Shift Change", "delete", throw=True)
	awal = awal_bulan(bulan)
	akhir = awal.replace(day=calendar.monthrange(awal.year, awal.month)[1])
	daftar = frappe.get_all("Shift Change", {"date": ("between", [awal, akhir])}, pluck="name")
	for nama in daftar:
		frappe.delete_doc("Shift Change", nama)
	return len(daftar)
