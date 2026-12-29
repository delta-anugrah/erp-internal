"""Shift Calendar: the rotation against Samuel's own picture of January 2027, and who may edit the names."""

from datetime import date, timedelta
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from erp_internal import jadwal_shift
from erp_internal.jadwal_shift import (
	DAY,
	GROUP,
	MULAI,
	NIGHT,
	OFF,
	get_data,
	giliran,
	reset_month,
	save_day,
	save_members,
)
from erp_internal.setup import pastikan_setup
from erp_internal.tampilan import ADMIN, KHUSUS_ADMIN, PRODUKSI, SIDEBAR
from erp_internal.tests.utils import buat_pengguna, buat_perusahaan

# His picture (2026-12-28), one letter per date 1..31: D day, N night, - off.
JANUARI = {
	"A": "NN--DDDD--NNNN--DDDD--NNNN--DDD",
	"B": "DDDD--NNNN--DDDD--NNNN--DDDD--N",
	"C": "--NNNN--DDDD--NNNN--DDDD--NNNN-",
}
HURUF = {"D": DAY, "N": NIGHT, "-": OFF}


class TestJadwalShift(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")

	def setUp(self):
		for nama in GROUP:
			frappe.db.set_value("Shift Group", nama, "members", None)
		frappe.db.delete("Shift Change")
		self.addCleanup(frappe.set_user, "Administrator")

	def masuk(self, profil: str) -> None:
		frappe.set_user(
			buat_pengguna(f"_uji.jadwal.{profil.lower()}@example.com", profil, profil, self.pabrik)
		)

	def test_sama_dengan_gambar(self):
		data = get_data("2027-01")
		self.assertEqual(len(data["hari"]), 31)
		for nama, pola in JANUARI.items():
			self.assertEqual([h["group"][nama] for h in data["hari"]], [HURUF[x] for x in pola], nama)
		total = {g["nama"]: (g["day"], g["night"], g["off"]) for g in data["group"]}
		self.assertEqual(total, {"A": (11, 10, 10), "B": (12, 9, 10), "C": (8, 12, 11)})
		self.assertEqual(data["mesin"], ["Mesin 04", "Mesin 14"])  # Seal Cap only (Samuel, through Abel)

	def test_selalu_lengkap(self):
		# Two years, a leap day included: one group on days, one on nights, one off, every date.
		for n in range(800):
			d = MULAI + timedelta(days=n)
			self.assertEqual({giliran(nama, d) for nama in GROUP}, {DAY, NIGHT, OFF}, d)
		self.assertEqual(len(get_data("2028-02")["hari"]), 29)

	def test_bulan(self):
		# No month, or one before the start: the current month, but never before the first.
		for hari_ini, harap in ((date(2026, 12, 28), "2027-01"), (date(2027, 3, 9), "2027-03")):
			with patch.object(jadwal_shift, "getdate", return_value=hari_ini):
				self.assertEqual(get_data()["bulan"], harap)
		self.assertEqual(get_data("2026-12")["bulan"], "2027-01")
		for salah in ("2027-13", "2027-1", "abc", "2027-01-01", "0000-01", "2027-01\n"):
			self.assertRaises(frappe.ValidationError, get_data, salah)

	def test_admin_isi_nama(self):
		self.masuk(ADMIN)
		save_members("A", "  Budi \n\nSiti  Aminah\n")
		data = get_data("2027-01")
		self.assertTrue(data["boleh_ubah"])
		self.assertEqual(data["group"][0]["anggota"], ["Budi", "Siti Aminah"])
		save_members("A", "")
		self.assertEqual(get_data("2027-01")["group"][0]["anggota"], [])

	def test_nama_dobel(self):
		save_members("A", "Budi")
		self.assertRaises(frappe.ValidationError, save_members, "A", "Budi\nbudi")
		self.assertRaises(frappe.ValidationError, save_members, "B", "BUDI")
		save_members("A", "Budi\nAndi")  # its own names are no clash

	def test_ubah_hari(self):
		self.masuk(ADMIN)
		save_day("2027-01-05", DAY, NIGHT, OFF, "  Budi diganti   Andi ")
		data = get_data("2027-01")
		hari = data["hari"][4]
		self.assertTrue(hari["diubah"])
		self.assertEqual(hari["group"], {"A": DAY, "B": NIGHT, "C": OFF})
		self.assertEqual(hari["pola"], {g: giliran(g, date(2027, 1, 5)) for g in GROUP})
		self.assertEqual(hari["note"], "Budi diganti Andi")
		self.assertEqual([h["diubah"] for h in data["hari"]].count(True), 1)
		for g in data["group"]:  # the totals follow the change
			self.assertEqual(g["day"], [h["group"][g["nama"]] for h in data["hari"]].count(DAY))
		# Saved again: the same record. The rotation's own shifts without a note: nothing stored.
		save_day("2027-01-05", OFF, OFF, OFF)
		self.assertEqual(frappe.db.count("Shift Change"), 1)
		save_day("2027-01-05", *hari["pola"].values())
		self.assertEqual(frappe.db.count("Shift Change"), 0)

	def test_ubah_hari_ditolak(self):
		self.masuk(ADMIN)
		self.assertRaises(frappe.ValidationError, save_day, "2027-01-05", "pagi", DAY, OFF)
		self.assertRaises(frappe.ValidationError, save_day, "2026-12-31", OFF, OFF, OFF)

	def test_kembali_ke_default(self):
		self.masuk(ADMIN)
		for tanggal in ("2027-01-31", "2027-02-01", "2027-02-28", "2027-03-01"):
			save_day(tanggal, OFF, OFF, OFF)
		self.assertRaises(frappe.ValidationError, reset_month, "")
		self.assertEqual(reset_month("2027-02"), 2)
		self.assertFalse(any(h["diubah"] for h in get_data("2027-02")["hari"]))
		self.assertEqual(
			frappe.get_all("Shift Change", pluck="date", order_by="date"),
			[date(2027, 1, 31), date(2027, 3, 1)],
		)

	def test_produksi_hanya_lihat(self):
		self.masuk(PRODUKSI)
		self.assertFalse(get_data("2027-01")["boleh_ubah"])
		pola = [giliran(g, date(2027, 1, 5)) for g in GROUP]
		for isi in (pola, [OFF, OFF, OFF]):
			self.assertRaises(frappe.PermissionError, save_day, "2027-01-05", *isi)
		self.assertRaises(frappe.PermissionError, reset_month, "2027-01")
		self.assertRaises(frappe.PermissionError, save_members, "A", "Budi")

	def test_tanpa_hak(self):
		frappe.set_user("Guest")
		self.assertRaises(frappe.PermissionError, get_data, "2027-01")
		self.assertRaises(frappe.PermissionError, save_members, "A", "Budi")
		self.assertRaises(frappe.PermissionError, save_day, "2027-01-05", OFF, OFF, OFF)
		self.assertRaises(frappe.PermissionError, reset_month, "2027-01")

	def test_group_tetap(self):
		# The rotation needs exactly these three: setup makes them, nobody adds or deletes one, names survive.
		save_members("A", "Budi")
		pastikan_setup()
		self.assertEqual(frappe.get_all("Shift Group", pluck="name", order_by="name"), sorted(GROUP))
		self.assertEqual(frappe.db.get_value("Shift Group", "A", "members"), "Budi")
		self.masuk(ADMIN)
		for hak in ("create", "delete"):
			self.assertFalse(frappe.has_permission("Shift Group", hak), hak)

	def test_di_menu(self):
		peran = {r.role for r in frappe.get_doc("Page", "shift-calendar").roles}
		self.assertEqual(peran, {r.role for r in frappe.get_doc("Page", "daily-input").roles})
		menu = SIDEBAR["Manufacturing"]
		self.assertLess(menu.index("shift-calendar"), menu.index(KHUSUS_ADMIN[0]))
