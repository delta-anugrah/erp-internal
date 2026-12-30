"""Training mode, per account (Abel 2026-12-30): one address, two databases, so practice never touches real data.

A Super Admin ticks Training Mode on a User. That account then signs in as always, with its own password, but lands
in the training site: the factory's starting items, machines and prices, no transactions until somebody practises.

How (server; `make latihan` in deploy/server/Makefile sets it up):

- the training site is a second site of the same bench, `erp_situs_latihan` in the real site's config;
- `masuk` (on_login, real site): a ticked account gets the cookie `erp_latihan`, a signed ticket;
- the web server sends every request that carries the cookie to the training site (docker-compose.yml, `erp_situs`);
- `tiket` (auth_hooks, training site): a valid ticket, once, signs its account in, made on the spot when new;
- signing out, or a session that ended there, drops the cookie, so the login page is always the real site's.

The cookie alone gives nothing: without a valid ticket the training site drops it. `erp_latihan` in the training
site's config puts TRAINING MODE on every screen (public/js/latihan.js). Realtime updates do not work there.
"""

import base64
import hashlib
import hmac
import json
import os
import time

import frappe
from frappe import _

from erp_internal import setup
from erp_internal.tampilan import PROFIL_PERAN, SUPER_ADMIN
from erp_internal.tests import utils

KUKI = "erp_latihan"
NAMA = ("first_name", "last_name", "full_name", "language")  # copied to the training site's account
UMUR = 120  # seconds a ticket may be used: it is spent by the first page after signing in


def boot(bootinfo) -> None:
	"""extend_bootinfo: the training site's sign, and whether the User form offers the tick."""
	bootinfo.erp_latihan = bool(frappe.conf.get("erp_latihan"))
	bootinfo.erp_latihan_ada = bool(frappe.conf.get("erp_situs_latihan"))


def _kunci_situs(situs: str) -> str | None:
	"""The training site's `erp_latihan_kunci`, read from its own config (same bench)."""
	try:
		with open(os.path.join(frappe.local.sites_path, situs, "site_config.json")) as f:
			return json.load(f).get("erp_latihan_kunci")
	except OSError, ValueError:
		return None


def _cap(isi: str, kunci: str) -> str:
	return hmac.new(kunci.encode(), isi.encode(), hashlib.sha256).hexdigest()


def buat_tiket(data: dict, kunci: str) -> str:
	isi = base64.urlsafe_b64encode(json.dumps(data).encode()).decode().rstrip("=")
	return f"{isi}.{_cap(isi, kunci)}"


def baca_tiket(teks: str, kunci: str) -> dict | None:
	"""The ticket's data, or None when it is forged, broken or too old."""
	isi, _titik, cap = teks.partition(".")
	if not hmac.compare_digest(cap.encode(), _cap(isi, kunci).encode()):
		return None
	data = json.loads(base64.urlsafe_b64decode(isi + "=" * (-len(isi) % 4)))
	return data if data["sampai"] >= time.time() else None


def _profil(user: str) -> str | None:
	punya = frappe.get_all("User Role Profile", {"parent": user, "parenttype": "User"}, pluck="role_profile")
	return next((p for p in PROFIL_PERAN if p in punya), None)


def cek_user(doc, method=None) -> None:
	"""User validate: only a System Manager ticks it, only where a training site exists, only for our profiles."""
	sebelum = None if doc.is_new() else doc.get_doc_before_save()
	if bool(doc.get("erp_latihan")) == bool(sebelum and sebelum.get("erp_latihan")):
		return
	if frappe.session.user != "Administrator" and "System Manager" not in frappe.get_roles():
		frappe.throw(_("Only a Super Admin can change Training Mode."), frappe.PermissionError)
	if not doc.erp_latihan:
		return
	if not frappe.conf.get("erp_situs_latihan"):
		frappe.throw(_("This server has no training site yet."))
	if doc.name in frappe.STANDARD_USERS or not any(
		r.role_profile in PROFIL_PERAN for r in doc.role_profiles
	):
		frappe.throw(_("Training Mode needs an account with one of our Role Profiles."))


def user_berubah(doc, method=None) -> None:
	"""User on_update: the change counts from the next sign-in, so the account signs in again now."""
	if doc.has_value_changed("erp_latihan") and doc.get_doc_before_save() and doc.name != frappe.session.user:
		frappe.sessions.clear_sessions(user=doc.name, keep_current=False, force=True)


def masuk(login_manager) -> None:
	"""on_login (before the session is made), real site: the ticket for a ticked account. Without a ready training
	site the sign-in is refused: a ticked account must never work on real data by mistake."""
	user = login_manager.user
	if frappe.conf.get("erp_latihan") or not frappe.get_meta("User").has_field("erp_latihan"):
		return  # the field comes with migrate: a new version must not lock everybody out before it
	if not frappe.db.get_value("User", user, "erp_latihan"):
		return
	situs = frappe.conf.get("erp_situs_latihan")
	kunci = _kunci_situs(situs) if situs else None
	profil = _profil(user)
	if not kunci or not profil:
		frappe.throw(_("The training site is not ready. Ask the developer."), frappe.AuthenticationError)
	nama = frappe.db.get_value("User", user, NAMA, as_dict=True)
	data = {
		**nama,
		"email": user,
		"profil": profil,
		"sampai": int(time.time()) + UMUR,
		"sekali": frappe.generate_hash(length=20),
	}
	frappe.local.cookie_manager.set_cookie(KUKI, buat_tiket(data, kunci), httponly=True, max_age=7 * 86400)


def _kuki() -> str | None:
	permintaan = getattr(frappe.local, "request", None)
	return permintaan.cookies.get(KUKI) if permintaan else None


def tiket() -> None:
	"""auth_hooks. Training site: sign the ticket's account in, or drop a cookie that is no use any more."""
	teks = _kuki()
	if not frappe.conf.get("erp_latihan"):
		_jaga_asli(teks)
		return
	if not teks:
		return
	if frappe.session.user != "Guest":
		return
	kunci = frappe.conf.get("erp_latihan_kunci")
	try:
		data = baca_tiket(teks, kunci) if kunci else None
	except ValueError, KeyError, TypeError:
		data = None
	if not data or not _pakai(data["sekali"]):
		frappe.local.cookie_manager.delete_cookie(KUKI)
		return
	_masuk(data)


def _jaga_asli(teks: str | None) -> None:
	"""Real site: never go on with the real data when the cookie came here (web server not set up), nor for a ticked
	account without it (cookie removed, an API key). Only the sign-in itself passes: it has just made the ticket."""
	user = frappe.session.user
	if teks:
		frappe.local.cookie_manager.delete_cookie(KUKI)
	elif (
		user == "Guest"
		or KUKI in frappe.local.cookie_manager.cookies
		or not frappe.get_cached_doc("User", user).get("erp_latihan")
	):
		return
	if user != "Guest":
		frappe.local.login_manager.logout()
		frappe.db.commit()  # nosemgrep: a GET would be rolled back, and the session with it


def _pakai(sekali: str) -> bool:
	"""True the first time only."""
	kunci = frappe.cache.make_key(f"erp_latihan_tiket:{sekali}")
	return bool(frappe.cache.set(kunci, 1, nx=True, ex=UMUR * 2))


def _masuk(data: dict) -> None:
	email, profil = data["email"], data["profil"]
	company = None if profil == SUPER_ADMIN else (setup.perusahaan() or [None])[0]
	frappe.set_user("Administrator")
	utils.buat_pengguna(email, profil, profil, company)
	nama = {k: data.get(k) for k in NAMA}
	frappe.db.set_value("User", email, {**nama, "enabled": 1})
	frappe.clear_cache(user=email)
	frappe.set_user("Guest")
	# The browser still sent the real site's session: Frappe has answered it with Guest's cookies and a request to
	# drop them, which would end the new session at once
	frappe.local.cookie_manager.cookies.clear()
	frappe.local.cookie_manager.to_delete.clear()
	frappe.local.login_manager.login_as(email)
	frappe.db.commit()  # nosemgrep: the first page is a GET, which Frappe rolls back


def keluar(login_manager=None) -> None:
	"""on_logout, training site: the next sign-in is the real site's."""
	if frappe.conf.get("erp_latihan") and _kuki():
		frappe.local.cookie_manager.delete_cookie(KUKI)


def di_login(context) -> dict | None:
	"""update_website_context, training site's login page. Reached with our cookie (signed out, session over): the
	answer has dropped the cookie, so a reload is the real login page. Without it (a computer's own training site,
	tools/situs_latihan.sh) the page stays, with a notice."""
	if context.get("path") != "login" or not frappe.conf.get("erp_latihan"):
		return None
	if _kuki():
		skrip = "<script>location.reload();</script>"
	else:
		teks = json.dumps(_("TRAINING MODE: this is not the real data."))
		skrip = (
			"<script>document.querySelectorAll('.login-content').forEach(function (k) {"
			"var p = document.createElement('p'); p.className = 'erp-latihan text-p-base text-center mb-0';"
			"p.style.cssText = 'background:#b45309;color:#fff;border-radius:8px;padding:8px 12px;font-weight:600';"
			f"p.textContent = {teks}; k.prepend(p); }});</script>"
		)
	return {"body_include": (context.get("body_include") or "") + skrip}
