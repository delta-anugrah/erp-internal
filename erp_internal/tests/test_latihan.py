"""Training mode per account: the tick on a User, the ticket the real site hands out, what the training site does with it."""

import os
import time
from types import SimpleNamespace
from unittest.mock import patch

import frappe
from frappe.auth import CookieManager, LoginManager
from frappe.tests import IntegrationTestCase
from frappe.utils import set_request

from erp_internal import latihan
from erp_internal.tampilan import ADMIN, SUPER_ADMIN
from erp_internal.tests import utils

KUNCI = "k" * 64
EMAIL = "_uji.latihan@example.com"


class TestLatihan(IntegrationTestCase):
	def setUp(self):
		for kunci in ("erp_latihan", "erp_latihan_kunci", "erp_situs_latihan"):
			lama = frappe.local.conf.pop(kunci, None)
			self.addCleanup(self.kembalikan, kunci, lama)
		frappe.set_user("Administrator")
		utils.buat_pengguna(EMAIL, ADMIN, ADMIN, None)
		frappe.db.set_value("User", EMAIL, "erp_latihan", 0)
		self.addCleanup(frappe.set_user, "Administrator")

	def kembalikan(self, kunci, lama):
		frappe.local.conf.pop(kunci, None)
		if lama is not None:
			frappe.local.conf[kunci] = lama

	def centang(self, email=EMAIL, nilai=1):
		doc = frappe.get_doc("User", email)
		doc.erp_latihan = nilai
		doc.save()
		return doc

	def masuk(self, email=EMAIL):
		"""The cookie the real site sets when `email` signs in."""
		frappe.local.cookie_manager = CookieManager()
		with patch.object(latihan, "_kunci_situs", return_value=KUNCI):
			latihan.masuk(SimpleNamespace(user=email))
		return frappe.local.cookie_manager.cookies.get(latihan.KUKI)

	def test_centang(self):
		with self.assertRaises(frappe.ValidationError):  # no training site
			self.centang()
		frappe.local.conf.erp_situs_latihan = "latihan.internal"
		self.centang()
		self.assertTrue(frappe.db.get_value("User", EMAIL, "erp_latihan"))
		self.centang(nilai=0)

	def test_admin_tidak_boleh_mencentang(self):
		frappe.local.conf.erp_situs_latihan = "latihan.internal"
		admin = utils.buat_pengguna("_uji.latihan.admin@example.com", ADMIN, ADMIN, None)
		frappe.set_user(admin)
		with self.assertRaises(frappe.PermissionError):
			self.centang()

	def test_tanpa_centang_tanpa_kuki(self):
		frappe.local.conf.erp_situs_latihan = "latihan.internal"
		self.assertIsNone(self.masuk())

	def test_situs_belum_siap_ditolak(self):
		# never the real data by mistake
		frappe.local.conf.erp_situs_latihan = "_tidak.ada"
		frappe.db.set_value("User", EMAIL, "erp_latihan", 1)
		with self.assertRaises(frappe.AuthenticationError):
			latihan.masuk(SimpleNamespace(user=EMAIL))
		frappe.local.conf.pop("erp_situs_latihan")
		with self.assertRaises(frappe.AuthenticationError):
			latihan.masuk(SimpleNamespace(user=EMAIL))

	def tiket_baru(self):
		frappe.local.conf.erp_situs_latihan = "latihan.internal"
		frappe.db.set_value("User", EMAIL, "erp_latihan", 1)
		kuki = self.masuk()
		self.assertTrue(kuki["httponly"])
		return kuki["value"]

	def test_isi_tiket(self):
		teks = self.tiket_baru()
		data = latihan.baca_tiket(teks, KUNCI)
		self.assertEqual((data["email"], data["profil"]), (EMAIL, ADMIN))
		self.assertIsNone(latihan.baca_tiket(teks, "lain"))
		palsu = latihan.buat_tiket({**data, "profil": SUPER_ADMIN}, "lain")
		self.assertIsNone(latihan.baca_tiket(palsu, KUNCI))
		isi_lain = latihan.buat_tiket({**data, "profil": SUPER_ADMIN}, KUNCI).split(".")[0]
		self.assertIsNone(latihan.baca_tiket(f"{isi_lain}.{teks.split('.')[1]}", KUNCI))
		tua = latihan.buat_tiket({**data, "sampai": time.time() - 1}, KUNCI)
		self.assertIsNone(latihan.baca_tiket(tua, KUNCI))
		self.assertIsNone(latihan.baca_tiket("", KUNCI))

	def di_situs_latihan(self, teks):
		"""One request with the cookie at the training site, as nobody; the account signed in, or None."""
		frappe.local.conf.update({"erp_latihan": 1, "erp_latihan_kunci": KUNCI})
		frappe.local.conf.pop("erp_situs_latihan", None)
		frappe.set_user("Guest")
		set_request(method="GET", path="/desk", headers={"Cookie": f"{latihan.KUKI}={teks}"})
		frappe.local.cookie_manager = CookieManager()
		frappe.local.cookie_manager.delete_cookie("sid")  # Frappe: the real site's session is unknown here
		frappe.local.login_manager = LoginManager.__new__(LoginManager)
		with patch.object(LoginManager, "login_as") as login_as, patch.object(frappe.db, "commit"):
			latihan.tiket()
		frappe.set_user("Administrator")
		return login_as.call_args.args[0] if login_as.called else None

	def test_sekali_pakai(self):
		teks = self.tiket_baru()
		self.assertEqual(self.di_situs_latihan(teks), EMAIL)
		self.assertEqual(frappe.local.cookie_manager.to_delete, [])
		self.assertIsNone(self.di_situs_latihan(teks))
		self.assertIn(latihan.KUKI, frappe.local.cookie_manager.to_delete)

	def test_tiket_rusak(self):
		for teks in ("x", "x.y", "a.b.c", "%C3%A9.1"):
			self.assertIsNone(self.di_situs_latihan(teks), teks)
			self.assertIn(latihan.KUKI, frappe.local.cookie_manager.to_delete)

	def test_situs_asli_mengeluarkan(self):
		# The cookie reached the real site (web server not set up): signed out, not on with the real data
		teks = self.tiket_baru()
		set_request(method="GET", path="/desk", headers={"Cookie": f"{latihan.KUKI}={teks}"})
		frappe.local.cookie_manager = CookieManager()
		frappe.local.login_manager = LoginManager.__new__(LoginManager)
		frappe.set_user(EMAIL)
		with patch.object(LoginManager, "logout") as logout, patch.object(frappe.db, "commit"):
			latihan.tiket()
		logout.assert_called_once()
		self.assertIn(latihan.KUKI, frappe.local.cookie_manager.to_delete)

	def di_situs_asli(self):
		"""One request at the real site as EMAIL without the cookie; True when it was signed out."""
		set_request(method="GET", path="/desk")
		frappe.local.login_manager = LoginManager.__new__(LoginManager)
		frappe.set_user(EMAIL)
		with patch.object(LoginManager, "logout") as logout, patch.object(frappe.db, "commit"):
			latihan.tiket()
		return logout.called

	def test_centang_dijaga_tanpa_kuki(self):
		# The tick decides, not the browser's cookie
		self.tiket_baru()
		self.assertFalse(self.di_situs_asli())  # the sign-in itself, which has just made the ticket
		frappe.local.cookie_manager = CookieManager()
		self.assertTrue(self.di_situs_asli())
		frappe.db.set_value("User", EMAIL, "erp_latihan", 0)
		self.assertFalse(self.di_situs_asli())

	def test_halaman_login(self):
		self.assertIsNone(latihan.di_login(frappe._dict(path="login")))
		frappe.local.conf.erp_latihan = 1
		set_request(method="GET", path="/login")
		self.assertIn("erp-latihan", latihan.di_login(frappe._dict(path="login"))["body_include"])
		set_request(method="GET", path="/login", headers={"Cookie": f"{latihan.KUKI}=x"})
		self.assertIn("location.reload", latihan.di_login(frappe._dict(path="login"))["body_include"])

	def test_nama_situs_sama_di_server(self):
		# The folder name stands in two server files
		akar = os.path.join(os.path.dirname(frappe.get_app_path("erp_internal")), "deploy", "server")
		if not os.path.isdir(akar):
			self.skipTest("no deploy folder in this install")
		with open(os.path.join(akar, "docker-compose.yml")) as f:
			self.assertIn('"~." latihan.internal;', f.read())
		with open(os.path.join(akar, "Makefile")) as f:
			self.assertIn("LATIHAN := latihan.internal\n", f.read())
