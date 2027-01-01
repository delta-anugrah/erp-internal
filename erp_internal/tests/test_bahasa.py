"""Indonesian by default, English per user: the switch, and a translation for every string of ours."""

import csv
import re

import frappe
from frappe.tests import IntegrationTestCase
from frappe.translate import get_messages_for_app

from erp_internal.bahasa import ganti
from erp_internal.tests.utils import buat_pengguna


def kunci(sumber: str, konteks: str | None) -> str:
	"""Frappe's translation key: `source`, or `source:context` for a row with a context."""
	return f"{sumber}:{konteks}" if konteks else sumber


def baris_csv() -> dict[str, str]:
	with open(frappe.get_app_path("erp_internal", "translations", "id.csv"), newline="") as f:
		return {kunci(r[0], r[2] if len(r) > 2 else None): r[1] for r in csv.reader(f) if r}


# The words Abel approved (design 2026-12-29, section 3): what the user reads, asked the way the screens ask for it.
KATA_WAJIB = {
	"Submit": "Konfirmasi",
	"Submitted": "Sudah Dikonfirmasi",
	"To Deliver": "Belum Dikirim",
	"To Receive": "Belum Diterima",
	"To Bill": "Belum Ditagih",
	"Stock Entry Type": "Jenis Mutasi",
	"Required By": "Dibutuhkan Tanggal",
	"Left:Employee": "Sudah Keluar",
	"Re-open": "Buka Lagi",
	"Amend": "Perbaiki",
	"Grand Total": "Total Akhir",
	"Letter Head": "Kop Surat",
	"Get Items": "Ambil Barang",
	"Email": "Email",
	"Maintain Stock": "Catat Stok",
	"Qty To Manufacture": "Jumlah yang Dibuat",
	"Item": "Barang",
	"Brand": "Merek",
	"Workstation": "Mesin",
	"Password": "Password",
	"Sales Order": "Pesanan Penjualan (SO)",
	"Purchase Order": "Pesanan Pembelian (PO)",
	"Work Order": "Perintah Produksi (WO)",
	"Delivery Note": "Surat Jalan (DO)",
	"BOM": "Resep Produk (BOM)",
	"Sales Invoice": "Invoice Penjualan",
	"Purchase Invoice": "Invoice Pembelian",
	"Customer PO No.": "No. PO Pelanggan",
	"WO No.": "No. WO",
	"No.Po.": "No.Po.",
}
# Other words for the same things, kept out of our own Indonesian.
KATA_LAIN = (
	r"\b([Kk]amu|[Ss]andi|[Ss]ubmit|[Ff]aktur|[Ss]urel|Perintah Kerja|Stasiun Kerja|Workstation|Persediaan)\b"
)


class TestBahasa(IntegrationTestCase):
	def test_kata_wajib(self):
		semua = frappe.translate.get_all_translations("id")
		self.assertEqual({k: semua.get(k) for k in KATA_WAJIB}, KATA_WAJIB)

	def test_satu_kata_satu_hal(self):
		salah = {k: v for k, v in baris_csv().items() if re.search(KATA_LAIN, v)}
		self.assertEqual(salah, {})

	def test_open_status_dan_tombol(self):
		# "Open" is a status on a document and a button elsewhere: the context tells them apart.
		semua = frappe.translate.get_all_translations("id")
		self.assertEqual((semua["Open"], semua["Open:Project"]), ("Buka", "Terbuka"))
		# "No" answers a question, but heads the row number column of Daily Input.
		self.assertEqual((semua["No"], semua["No:Daily Input"]), ("Tidak", "No"))

	def test_label_kita_dipakai(self):
		semua = frappe.translate.get_all_translations("id")
		for sumber, target in baris_csv().items():
			self.assertEqual(semua.get(sumber), target, sumber)

	def test_ganti_bahasa(self):
		u = buat_pengguna("_uji.bahasa@example.com", "Produksi", None, None)
		frappe.set_user(u)
		self.addCleanup(frappe.set_user, "Administrator")
		ganti("id")
		self.assertEqual(frappe.db.get_value("User", u, "language"), "id")
		ganti("en")
		self.assertEqual(frappe.db.get_value("User", u, "language"), "en")

	def test_cache_kosong_sesudah_commit(self):
		# A request that runs while the language changes caches the old boot again: the clearing comes after the commit.
		u = buat_pengguna("_uji.bahasa@example.com", "Produksi", None, None)
		frappe.set_user(u)
		self.addCleanup(frappe.set_user, "Administrator")
		self.addCleanup(frappe.cache.hdel, "bootinfo", u)
		ganti("en")
		frappe.cache.hset("bootinfo", u, {"lang": "id"})
		frappe.db.after_commit.run()
		self.assertIsNone(frappe.cache.hget("bootinfo", u))

	def test_bahasa_lain_ditolak(self):
		self.assertRaises(frappe.ValidationError, ganti, "fr")

	def test_tamu_ditolak(self):
		frappe.set_user("Guest")
		self.addCleanup(frappe.set_user, "Administrator")
		self.assertRaises(frappe.PermissionError, ganti, "id")

	def test_semua_teks_kita_diterjemahkan(self):
		# Navbar rows come from every app's Navbar Settings; only ours (the language switch) count here. The built
		# bundles are skipped: a minified three.js has calls like _("x","y",...) that the scanner reads as messages.
		# Not deduplicated: a text found in a bundle first hid its own source file (six words, only CI saw them).
		pesan = {
			# Frappe's Python scanner splits a two-letter text in two: "PO" comes back with the context "O".
			kunci(m[1], m[2] if len(m) > 2 and m[2] != m[1][1:] else None)
			for m in get_messages_for_app("erp_internal", deduplicate=False)
			if m[0] != "Navbar:" and "/public/dist/" not in (m[0] or "")
		}
		pesan |= {i["item_label"] for i in frappe.get_hooks("standard_navbar_items", app_name="erp_internal")}
		self.assertEqual(sorted(pesan - set(baris_csv())), [])

	def test_tombol_password_beda_kata(self):
		# user.js removes "Reset Password" by its translated label: the same word on "Change Password" removed that too.
		kata = baris_csv()
		self.assertNotEqual(kata["Reset Password"], kata["Change Password"])

	def test_layar_diterjemahkan(self):
		# Shortcut labels and counts, and renamed modules, are shown through _() / __() as well.
		from erp_internal.tampilan import (
			ALUR,
			KETERANGAN,
			LABEL,
			LINK_URL,
			MENU,
			NAMA_APLIKASI,
			NAMA_MENU,
			PINTASAN,
		)

		teks = set(LABEL.values()) | set(NAMA_APLIKASI.values()) | set(KETERANGAN.values())
		teks |= set(NAMA_MENU.values()) | {u["label"] for u in LINK_URL.values()}
		teks |= {t for label, ket, _link in ALUR for t in (label, ket)}
		for m in MENU:
			teks |= {m["label"], *(nama for nama, _link in m.get("bagian") or ())}
		for daftar in PINTASAN.values():
			teks |= {p["label"] for p in daftar} | {p["format"] for p in daftar if p.get("format")}
		self.assertEqual(sorted(teks - set(baris_csv())), [])
