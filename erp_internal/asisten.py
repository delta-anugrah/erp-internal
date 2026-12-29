"""The chat assistant (Abel 2026-12-29): answers "how do I ..." about this app, in the desk's chat bubble
(`public/js/asisten.js`).

It explains, it does nothing: Claude gets the guide `asisten.md`, the pages of the asker's role, the name of the open
page and the chat itself. No record of the ERP is read or sent. The key is in the site config only (`erp_claude_kunci`);
without one the bubble shows for a Super Admin alone, with how to switch it on. The money limit is the spend limit of
the Claude Console; `BATAS_*` keep one person or one bad day from using it up."""

import re
from functools import lru_cache

import frappe
from frappe import _

from erp_internal.tampilan import (
	KETERANGAN,
	LINK_URL,
	MENU,
	MENU_PRODUKSI,
	NAMA_LINK,
	NAMA_MENU,
	PERAN_ADMIN,
	PERAN_USER,
)

MODEL = "claude-opus-5-6"
KUNCI = "erp_claude_kunci"
MAKS_TANYA = 1000  # characters of one question; the page's own limit is the same
MAKS_JAWAB = 6000  # characters of an earlier answer sent back as history
MAKS_PESAN = 11  # the question and the five exchanges before it
BATAS_ORANG = 30  # questions of one user per hour
BATAS_SITUS = 150  # questions of everybody per day

ATURAN = """You are the help assistant inside the ERP of a plastics factory in Indonesia. The people asking are office and \
factory staff who are not used to computers. You explain how to do their work in this app.

- Answer in {bahasa}, unless the question is in another language. Use short, everyday sentences.
- Give the answer first. For a task, give numbered steps, one action per step, at most 8. Leave out what was not asked.
- Use only the guide and the page list below. If they do not cover the question, say you do not know and tell the person \
to ask their Admin (or, for an Admin, the IT team). Never invent a button, page or rule.
- Name a page as [[key]], with a key from the page list, exactly: the app turns it into a link with the right name. \
Write only pages in that list; if the task belongs to another role, say whose job it is.
- Name buttons and fields in bold, in the language of the answer: the guide gives the Indonesian name, and the English \
one in brackets where it differs from plain translation.
- Format: plain lines, "1." steps, "- " bullets and **bold** only. No headings, tables, code or other links.
- You cannot see or change any data: no stock, prices, customers or orders. Say so when asked, and name the page that shows it.
- Politely turn down anything that is not about using this app."""


def _aktif() -> bool:
	return bool(frappe.conf.get(KUNCI))


def boot(bootinfo) -> None:
	"""extend_bootinfo: `erp_asisten` = {aktif}, absent when this user gets no bubble."""
	if _aktif() or "System Manager" in frappe.get_roles():
		bootinfo.erp_asisten = {"aktif": _aktif(), "maks": MAKS_TANYA}


@lru_cache(maxsize=1)
def _panduan() -> str:
	with open(frappe.get_app_path("erp_internal", "asisten.md"), encoding="utf-8") as f:
		return f.read()


def _halaman(peran: set[str]) -> str:
	"""The pages of this role, `key = name: what it is for`. By role and not by user, so the prompt stays cached."""
	if not peran & {PERAN_ADMIN, "System Manager"}:
		link = list(MENU_PRODUKSI)
	else:
		grup = [m for m in MENU if m["kunci"] != "super" or "System Manager" in peran]
		link = [
			t for m in grup for _nama, isi in (m.get("bagian") or ((None, m.get("link", ())),)) for t in isi
		]
	return "\n".join(
		f"[[{t}]] = {_(NAMA_MENU.get(t) or NAMA_LINK.get(t, t))}"
		+ (f": {_(KETERANGAN[t])}" if KETERANGAN.get(t) else "")
		for t in link
		if t not in LINK_URL
	)


def _sistem() -> list[dict]:
	peran = set(frappe.get_roles())
	jabatan = (
		"Super Admin (IT)"
		if "System Manager" in peran
		else "Admin"
		if PERAN_ADMIN in peran
		else "Produksi (records the output of the machines)"
	)
	bahasa = "Indonesian" if frappe.local.lang == "id" else "English"
	return [
		{"type": "text", "text": f"{ATURAN.format(bahasa=bahasa)}\n\n<guide>\n{_panduan()}\n</guide>"},
		{
			"type": "text",
			"text": f"The person asking has the role {jabatan}. Their pages:\n<pages>\n{_halaman(peran)}\n</pages>",
			"cache_control": {"type": "ephemeral"},
		},
	]


def _pesan(riwayat, halaman: str | None) -> list[dict]:
	"""The chat as the API wants it, checked: it comes from the browser."""
	riwayat = frappe.parse_json(riwayat)
	if not isinstance(riwayat, list) or not riwayat:
		frappe.throw(_("Type your question first."))
	pesan = []
	for p in riwayat[-MAKS_PESAN:]:
		peran, teks = (p.get("peran"), p.get("teks")) if isinstance(p, dict) else (None, None)
		if peran not in ("user", "assistant") or not isinstance(teks, str) or not teks.strip():
			frappe.throw(_("Type your question first."))
		if peran == "user" and len(teks) > MAKS_TANYA:
			frappe.throw(_("The question is too long: at most {0} characters.").format(MAKS_TANYA))
		pesan.append({"role": peran, "content": teks.strip()[:MAKS_JAWAB]})
	while pesan and pesan[0]["role"] != "user":
		pesan.pop(0)
	if not pesan or pesan[-1]["role"] != "user":
		frappe.throw(_("Type your question first."))
	# Only the kind of page, never the document's name: that can be a customer.
	if halaman and re.fullmatch(r"[\w \-/&]{1,100}", halaman):
		pesan[-1]["content"] += f"\n\n(Open page: {halaman})"
	return pesan


def _jatah() -> str | None:
	"""Count this question; the reason when the asker or the site has had enough."""
	for kunci, batas, detik, alasan in (
		(
			f"orang:{frappe.session.user}",
			BATAS_ORANG,
			3600,
			_("That was a lot of questions. Try again in an hour."),
		),
		("situs", BATAS_SITUS, 86400, _("The assistant has reached today's limit. Try again tomorrow.")),
	):
		k = frappe.cache.make_key(f"erp_asisten:{kunci}")
		frappe.cache.set(k, 0, ex=detik, nx=True)
		if frappe.cache.incrby(k, 1) > batas:
			return alasan
	return None


@frappe.whitelist(methods=["POST"])
def tanya(riwayat: str | list, halaman: str | None = None) -> dict:
	"""{jawab} or {galat}. A failure is an answer, not an exception, so its Error Log is kept."""
	if not set(frappe.get_roles()) & {PERAN_USER, PERAN_ADMIN, "System Manager"}:
		raise frappe.PermissionError
	if not _aktif():
		return {"galat": _("The assistant is not switched on yet.")}
	pesan = _pesan(riwayat, halaman)
	if alasan := _jatah():
		return {"galat": alasan}

	import anthropic  # here: only this call needs it, and it is slow to load

	sibuk = _("The assistant is busy. Try again in a moment.")
	try:
		hasil = anthropic.Anthropic(
			api_key=frappe.conf.get(KUNCI), timeout=45, max_retries=1
		).beta.messages.create(
			model=MODEL,
			max_tokens=4000,
			system=_sistem(),
			messages=pesan,
			output_config={"effort": "low"},
			# A question the model declines is tried on another model before we say no.
			betas=["server-side-fallback-2026-07-01"],
			fallbacks="default",
		)
	except anthropic.APIConnectionError:
		return {"galat": sibuk}
	except anthropic.APIStatusError as e:
		if e.status_code == 429 or e.status_code >= 500:
			return {"galat": sibuk}
		# A wrong key, no credit left, a refused request: somebody must look. The message holds no key or question.
		frappe.log_error("erp_internal: asisten", f"{e.status_code} {e.message}")
		return {
			"galat": _("The assistant cannot answer now. Tell the IT team: the reason is in the Error Log.")
		}
	teks = "".join(b.text for b in hasil.content if b.type == "text").strip()
	if hasil.stop_reason == "refusal" or not teks:
		return {"galat": _("The assistant cannot answer that. Ask it in another way.")}
	return {"jawab": teks}
