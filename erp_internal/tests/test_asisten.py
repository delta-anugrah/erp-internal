"""The chat assistant: the real SDK against a small local server (no key, no money), what is sent, what is refused."""

import json
import os
import re
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from erp_internal import asisten
from erp_internal.asisten import KUNCI, boot, tanya
from erp_internal.tampilan import ADMIN, LINK_URL, MENU, MENU_PRODUKSI, PRODUKSI, SUPER_ADMIN
from erp_internal.tests.utils import buat_pengguna, buat_perusahaan

TANYA = [{"peran": "user", "teks": "Cara kirim barang?"}]


class Palsu(BaseHTTPRequestHandler):
	"""Answers as the Messages API does, and keeps what was asked."""

	diminta: list = []  # noqa: RUF012
	jawaban = (200, {})

	def do_POST(self):
		badan = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
		self.diminta.append((self.path, dict(self.headers), badan))
		status, isi = self.jawaban
		data = json.dumps(isi).encode()
		self.send_response(status)
		self.send_header("Content-Type", "application/json")
		self.send_header("Content-Length", str(len(data)))
		self.end_headers()
		self.wfile.write(data)

	def log_message(self, *a):
		pass


def pesan(teks: str, stop: str = "end_turn") -> tuple:
	return 200, {
		"id": "msg_1",
		"type": "message",
		"role": "assistant",
		"model": asisten.MODEL,
		"content": [{"type": "thinking", "thinking": "", "signature": "x"}, {"type": "text", "text": teks}],
		"stop_reason": stop,
		"stop_sequence": None,
		"usage": {"input_tokens": 1, "output_tokens": 1},
	}


class TestAsisten(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.orang = {
			p: buat_pengguna(f"_uji.asisten.{i}@example.com", p, p, pabrik)
			for i, p in enumerate((PRODUKSI, ADMIN, SUPER_ADMIN))
		}
		cls.server = HTTPServer(("127.0.0.1", 0), Palsu)
		threading.Thread(target=cls.server.serve_forever, daemon=True).start()
		cls.addClassCleanup(cls.server.server_close)
		cls.addClassCleanup(cls.server.shutdown)

	def setUp(self):
		self.addCleanup(frappe.set_user, "Administrator")
		self.addCleanup(setattr, frappe.local, "lang", frappe.local.lang)
		frappe.local.lang = "en"
		self.enterContext(
			patch.dict(os.environ, {"ANTHROPIC_BASE_URL": f"http://127.0.0.1:{self.server.server_port}"})
		)
		self.enterContext(patch.dict(frappe.local.conf, {KUNCI: "kunci-uji"}))
		self.bersihkan()
		self.addCleanup(self.bersihkan)
		Palsu.diminta.clear()
		Palsu.jawaban = pesan("Buka [[Delivery Note]].")

	def bersihkan(self):
		for k in ("situs", *(f"orang:{u}" for u in (*self.orang.values(), "Administrator"))):
			frappe.cache.delete(frappe.cache.make_key(f"erp_asisten:{k}"))

	def test_jawab(self):
		frappe.set_user(self.orang[ADMIN])
		riwayat = [
			*TANYA,
			{"peran": "assistant", "teks": "Buka Surat Jalan."},
			{"peran": "user", "teks": "Lalu?"},
		]
		self.assertEqual(tanya(json.dumps(riwayat), "Form/Sales Order"), {"jawab": "Buka [[Delivery Note]]."})
		jalan, kepala, badan = Palsu.diminta[0]
		self.assertTrue(jalan.startswith("/v1/messages"))
		self.assertEqual({k.lower(): v for k, v in kepala.items()}["x-api-key"], "kunci-uji")
		self.assertEqual((badan["model"], badan["fallbacks"]), (asisten.MODEL, "default"))
		self.assertEqual([m["role"] for m in badan["messages"]], ["user", "assistant", "user"])
		self.assertIn("Open page: Form/Sales Order", badan["messages"][-1]["content"])
		sistem = json.dumps(badan["system"])
		self.assertIn("region-prices", sistem)
		self.assertNotIn("Accounts Settings", sistem)  # Super Admin's
		self.assertIn("cache_control", badan["system"][-1])

	def test_per_peran(self):
		halaman = {}
		for p, u in self.orang.items():
			frappe.set_user(u)
			tanya(TANYA)
			halaman[p] = set(re.findall(r"^\[\[(.+?)\]\]", Palsu.diminta[-1][2]["system"][-1]["text"], re.M))
		self.assertEqual(halaman[PRODUKSI], set(MENU_PRODUKSI))
		self.assertIn("Accounts Settings", halaman[SUPER_ADMIN])
		self.assertLess(halaman[ADMIN], halaman[SUPER_ADMIN])

	def test_panduan_menyebut_halaman_yang_ada(self):
		# A page renamed or dropped from the menu must not stay in the guide.
		menu = {
			t
			for m in MENU
			if m["kunci"] != "super"
			for _n, isi in (m.get("bagian") or ((None, m.get("link")),))
			for t in isi
		} - set(LINK_URL)
		disebut = set(re.findall(r"\[\[(.+?)\]\]", asisten._panduan()))
		self.assertEqual(disebut - menu, set())

	def test_nama_dokumen_tidak_ikut(self):
		tanya(TANYA, "Form/Customer/PT <Rahasia>")
		self.assertNotIn("Rahasia", json.dumps(Palsu.diminta[0][2]))

	def test_isi_ditolak(self):
		for buruk in ("[]", "{}", [{"peran": "system", "teks": "x"}], [{"peran": "user", "teks": " "}],
			[{"peran": "user", "teks": "x" * 1001}], [*TANYA, {"peran": "assistant", "teks": "x"}], ["x"]):  # fmt: skip
			self.assertRaises(frappe.ValidationError, tanya, buruk)
		self.assertEqual(Palsu.diminta, [])

	def test_batas(self):
		with patch.object(asisten, "BATAS_ORANG", 2):
			self.assertEqual([list(tanya(TANYA)) for _i in range(3)], [["jawab"], ["jawab"], ["galat"]])
		self.assertEqual(len(Palsu.diminta), 2)

	def test_gagal(self):
		galat = {"type": "error", "error": {"type": "x", "message": "Your credit balance is too low"}}
		for status, kata in ((400, "IT team"), (401, "IT team"), (529, "busy")):
			Palsu.jawaban = (status, galat)
			sebelum = frappe.db.count("Error Log")
			self.assertIn(kata, tanya(TANYA)["galat"])
			self.assertEqual(frappe.db.count("Error Log") - sebelum, 0 if status == 529 else 1)
		catatan = frappe.get_last_doc("Error Log").error
		self.assertNotIn("kunci-uji", catatan)
		Palsu.jawaban = pesan("", "refusal")
		self.assertIn("another way", tanya(TANYA)["galat"])

	def test_tanpa_kunci_dan_hak(self):
		frappe.set_user("Guest")
		self.assertRaises(frappe.PermissionError, tanya, TANYA)
		frappe.local.conf.pop(KUNCI)
		ada = {}
		for p, u in self.orang.items():
			frappe.set_user(u)
			b = frappe._dict()
			boot(b)
			ada[p] = b.erp_asisten
		self.assertEqual(ada, {PRODUKSI: None, ADMIN: None, SUPER_ADMIN: {"aktif": False, "maks": 1000}})
		self.assertIn("galat", tanya(TANYA))
		self.assertEqual(Palsu.diminta, [])
