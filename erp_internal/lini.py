"""The factory's two lines, EPP and Pola Plastik (the Admin, 2026-12-30; spec 2027-01-02-dua-lini-design.md).

`erp_lini` is set by hand on items, customers and suppliers and computed on their documents. Empty means both lines:
shared, or a document that mixes them. The line an Admin works in is kept per user and narrows lists, dropdowns,
reports and Beranda's numbers (public/js/lini.js). It is a view, never a permission."""

import frappe
from frappe import _
from frappe.desk import query_report

from erp_internal import master
from erp_internal.seal_cap import TEMPLATE
from erp_internal.tampilan import PERAN_ADMIN

EPP, POLA = LINI = ("EPP", "Pola Plastik")
SEMUA = "semua"  # picked: no line, show everything
KUNCI = "erp_lini"  # the user default that keeps the pick, and the field's name

INDUK = {
	"Item": "item_group",
	"Customer": "customer_group",
	"Supplier": "supplier_name",
}  # the field → after this one
# Document → (the table with its items, or None; the item's field; the field of its customer or supplier).
DOKUMEN = {
	"Sales Order": ("Sales Order Item", "item_code", "customer"),
	"Delivery Note": ("Delivery Note Item", "item_code", "customer"),
	"Sales Invoice": ("Sales Invoice Item", "item_code", "customer"),
	"Purchase Order": ("Purchase Order Item", "item_code", "supplier"),
	"Purchase Receipt": ("Purchase Receipt Item", "item_code", "supplier"),
	"Purchase Invoice": ("Purchase Invoice Item", "item_code", "supplier"),
	"Stock Entry": ("Stock Entry Detail", "item_code", None),
	"Stock Reconciliation": ("Stock Reconciliation Item", "item_code", None),
	"Work Order": (None, "production_item", None),
	"Production Entry": (None, "item", None),
	"Machine Capacity": (None, "item", None),
	"BOM": (None, "item", None),
	"Item Price": (None, "item_code", None),
}
BAYAR = "Payment Entry"  # follows the invoices and orders it pays, so it comes after them
SATU_LINI = ("Sales Order", "Delivery Note", "Sales Invoice")  # both lines in one: refused
GRUP_LINI = ("Barang Jadi", "Bahan Baku")  # a new item of these belongs to a line; other groups are shared
MENU_LINI = {"shift-calendar": EPP, "region-prices": POLA}  # a link of one line's menu only
# Reports with a Line filter. ERPNext's two get it as a list of items (`run`, `export_query`).
LAPORAN_STOK = ("Stock Balance", "Stock Ledger")
LAPORAN = (
	"Order Progress",
	"Stock Sheet",
	"Sales List",
	"Order Readiness",
	"Plan vs Actual",
	"Missing Data",
	"Missing Documents",
	*LAPORAN_STOK,
)


def field() -> dict[str, list[dict]]:
	"""The custom fields, for `setup._field_aktif`."""
	dasar = {
		"fieldname": KUNCI,
		"label": "Line",
		"fieldtype": "Select",
		"options": "\n".join(("", *LINI)),
	}
	tampak = {"description": "Empty: shown in both lines."}
	# allow_on_submit: an item moved to the other line must not lock its submitted documents.
	diam = {
		"hidden": 1,
		"read_only": 1,
		"allow_on_submit": 1,
		"no_copy": 1,
		"print_hide": 1,
		"report_hide": 0,
	}
	induk = {dt: [{**dasar, **tampak, "insert_after": setelah}] for dt, setelah in INDUK.items()}
	induk["Item"][0]["read_only_depends_on"] = "variant_of"  # a variant follows its template
	return induk | {dt: [{**dasar, **diam}] for dt in (*DOKUMEN, BAYAR)}


# ---- the line of a record ----


def epp_awal() -> dict[str, set[str]]:
	"""EPP's own items (a template's variants follow it) and customer; everything else starts as Pola Plastik."""
	d = master.berkas("seal_cap.json")
	return {"Item": {TEMPLATE, d["bahan"]["kode"], *d["harga_kemasan"]}, "Customer": {d["pelanggan"]}}


def _bawaan(doctype: str, nama: str, grup: str | None, kini: str | None) -> str:
	"""The line of a record nobody gave one; `kini` is the line being worked in."""
	if nama in epp_awal().get(doctype, ()):
		return EPP
	if doctype == "Customer" or (doctype == "Item" and grup in GRUP_LINI):
		return kini or POLA
	return ""


def isi(doc, method=None) -> None:
	"""Every DocType's `before_validate` and `before_update_after_submit`: sets `erp_lini` on ours."""
	if doc.doctype in INDUK:
		if doc.get("variant_of"):
			doc.erp_lini = frappe.db.get_value("Item", doc.variant_of, KUNCI) or ""
		elif doc.is_new() and not doc.erp_lini:
			nama = doc.get("item_code") or doc.get("customer_name")
			doc.erp_lini = _bawaan(doc.doctype, nama, doc.get("item_group"), aktif())
		doc.erp_lini = doc.erp_lini or ""  # NULL means "not filled yet" to `lengkapi`
	elif doc.doctype in DOKUMEN:
		tabel, f, pihak = DOKUMEN[doc.doctype]
		barang = {d.get(f) for d in (doc.get("items") or [] if tabel else [doc])}
		per = _lini("Item", barang)
		if doc.doctype in SATU_LINI and len(set(per.values()) - {""}) > 1:
			_tolak(per)
		doc.erp_lini = _satu(per.values()) or (_lini_pihak(pihak, doc.get(pihak)) if _kosong(per) else "")
	elif doc.doctype == BAYAR:
		doc.erp_lini = _lini_bayar(
			[(r.reference_doctype, r.reference_name) for r in doc.references], doc.party_type, doc.party
		)


def _tolak(per: dict[str, str]) -> None:
	frappe.throw(
		_("One document holds one line. {0}. Make one document for each.").format(
			"; ".join(f"{n}: {', '.join(sorted(b for b, x in per.items() if x == n))}" for n in LINI)
		),
		title=_("EPP and Pola Plastik together"),
	)


def _lini(doctype: str, nama) -> dict[str, str]:
	nama = [n for n in set(nama) if n]
	if not nama:
		return {}
	return {
		r.name: r.erp_lini or ""
		for r in frappe.get_all(doctype, {"name": ("in", nama)}, ["name", KUNCI], limit=0)
	}


def _satu(nilai) -> str:
	"""The one line of `nilai`; empty for none or both."""
	ada = set(nilai) - {""}
	return ada.pop() if len(ada) == 1 else ""


def _kosong(per: dict[str, str]) -> bool:
	return not any(per.values())


def _lini_pihak(fieldname: str | None, nama: str | None) -> str:
	return (nama and fieldname and frappe.db.get_value(fieldname.title(), nama, KUNCI)) or ""


def _lini_bayar(acuan: list[tuple], jenis: str | None, pihak: str | None) -> str:
	lini = {}
	for dt in {a[0] for a in acuan} & set(DOKUMEN):
		lini |= _lini(dt, [n for d, n in acuan if d == dt])
	if not _kosong(lini):
		return _satu(lini.values())
	return _lini_pihak(jenis.lower(), pihak) if jenis in ("Customer", "Supplier") else ""


# ---- rows from before, and an item that moves ----


def lengkapi() -> None:
	"""Fill `erp_lini` where it is still NULL (every migrate; a filled row is never touched). Masters first."""
	for doctype in INDUK:
		kolom = ["name", "item_group", "variant_of"] if doctype == "Item" else ["name"]
		baris = frappe.get_all(doctype, {KUNCI: ("is", "not set")}, [*kolom, f"{KUNCI} as kini"], limit=0)
		baris = [b for b in baris if b.kini is None]
		# templates before their variants, which take the template's line
		hasil = {
			b.name: _bawaan(doctype, b.name, b.get("item_group"), None)
			for b in baris
			if not b.get("variant_of")
		}
		induk = _lini(doctype, [b.variant_of for b in baris if b.get("variant_of")]) | hasil
		_tulis(doctype, hasil | {b.name: induk.get(b.variant_of, "") for b in baris if b.get("variant_of")})
	for doctype, (tabel, f, pihak) in DOKUMEN.items():
		kolom = ["name", f"{KUNCI} as kini", *([pihak] if pihak else []), *([] if tabel else [f])]
		baris = [
			b for b in frappe.get_all(doctype, {KUNCI: ("is", "not set")}, kolom, limit=0) if b.kini is None
		]
		if not baris:
			continue
		if tabel:
			isi_dok = frappe.get_all(
				tabel,
				{"parent": ("in", [b.name for b in baris]), "parenttype": doctype},
				["parent", f],
				limit=0,
			)
			pasang = [(r.parent, r[f]) for r in isi_dok]
		else:
			pasang = [(b.name, b[f]) for b in baris]
		lini, per = _lini("Item", [p[1] for p in pasang]), {}
		for nama, barang in pasang:
			per.setdefault(nama, {})[barang] = lini.get(barang, "")
		pihak_lini = _lini(pihak.title(), [b[pihak] for b in baris]) if pihak else {}
		_tulis(
			doctype,
			{
				b.name: _satu(per.get(b.name, {}).values())
				or (pihak_lini.get(b[pihak], "") if pihak and _kosong(per.get(b.name, {})) else "")
				for b in baris
			},
		)
	bayar = frappe.get_all(
		BAYAR, {KUNCI: ("is", "not set")}, ["name", "party_type", "party", f"{KUNCI} as kini"], limit=0
	)
	hasil = {}
	for b in (b for b in bayar if b.kini is None):
		acuan = frappe.get_all(
			"Payment Entry Reference",
			{"parent": b.name},
			["reference_doctype", "reference_name"],
			as_list=True,
		)
		hasil[b.name] = _lini_bayar(acuan, b.party_type, b.party)
	_tulis(BAYAR, hasil)


def _tulis(doctype: str, hasil: dict[str, str]) -> None:
	for nilai in set(hasil.values()):
		nama = [n for n, v in hasil.items() if v == nilai]
		frappe.db.set_value(doctype, {"name": ("in", nama)}, KUNCI, nilai, update_modified=False)


def barang_berubah(doc, method=None) -> None:
	"""Item on_update: moved to the other line, its variants and every document of them move along."""
	lama = doc.get_doc_before_save()
	if not lama or (lama.get(KUNCI) or "") == (doc.erp_lini or "") or doc.variant_of:
		return
	varian = (
		frappe.get_all("Item", {"variant_of": doc.name}, pluck="name", limit=0) if doc.has_variants else []
	)
	_tulis("Item", dict.fromkeys(varian, doc.erp_lini or ""))
	for v in varian:
		frappe.clear_document_cache("Item", v)
	semua = [doc.name, *varian]
	for doctype, (tabel, f, _pihak) in DOKUMEN.items():
		if tabel:
			nama = frappe.get_all(
				tabel, {f: ("in", semua), "parenttype": doctype}, pluck="parent", distinct=True, limit=0
			)
		else:
			nama = frappe.get_all(doctype, {f: ("in", semua)}, pluck="name", limit=0)
		if not nama:
			continue
		_tulis(doctype, dict.fromkeys(nama))
		bayar = frappe.get_all(
			"Payment Entry Reference",
			{"reference_doctype": doctype, "reference_name": ("in", nama)},
			pluck="parent",
			limit=0,
		)
		_tulis(BAYAR, dict.fromkeys(bayar))
	lengkapi()


# ---- the line being worked in ----


def _bisa() -> bool:
	return bool({PERAN_ADMIN, "System Manager"} & set(frappe.get_roles()))


def _pilihan() -> str | None:
	# From the table, as `beranda.boot`: a request already running may still hold the old default in its cache.
	nilai = frappe.db.get_value("DefaultValue", {"parent": frappe.session.user, "defkey": KUNCI}, "defvalue")
	return nilai if nilai in (*LINI, SEMUA) else None


def aktif() -> str | None:
	"""The line the user works in; None for everything."""
	pilihan = _pilihan()
	return pilihan if pilihan in LINI and _bisa() else None


@frappe.whitelist(methods=["POST"])
def pilih(lini: str) -> str:
	"""Keep the caller's own pick."""
	if not _bisa():
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	if lini not in (*LINI, SEMUA):
		frappe.throw(_("Unknown line: {0}").format(lini))
	frappe.defaults.set_user_default(KUNCI, lini)
	user = frappe.session.user
	frappe.db.after_commit.add(
		lambda: frappe.clear_cache(user=user)
	)  # the boot, as in `beranda.simpan_tampilan`
	return lini


def boot(bootinfo) -> None:
	"""extend_bootinfo, after `menu_samping`: `erp_lini`, and the menu of the line. Boot must never fail."""
	try:
		bisa = _bisa()
		bootinfo.erp_lini = {"bisa": bisa}
		if not bisa:
			return
		kini = aktif()
		bootinfo.erp_lini |= {
			"pilihan": _pilihan(),
			"aktif": kini,
			"semua": list(LINI),
			"doctype": [*INDUK, *DOKUMEN, BAYAR],
			"cari": list(INDUK),
			"laporan": list(LAPORAN),
		}
		if not kini:
			return
		pelanggan = frappe.get_list("Customer", {KUNCI: kini, "disabled": 0}, pluck="name", limit=2)
		bootinfo.erp_lini["pelanggan"] = pelanggan[0] if len(pelanggan) == 1 else None
		buang = {link for link, lini in MENU_LINI.items() if lini != kini}
		for m in bootinfo.get("erp_menu") or []:
			m["items"] = [i for i in m["items"] if i["link_to"] not in buang]
		for langkah in bootinfo.get("erp_alur") or []:
			langkah["link"] = [t for t in langkah["link"] if t not in buang]
	except Exception:
		frappe.log_error("erp_internal: lini")


# ---- filters ----


def saring(lini: str | None) -> dict:
	"""get_all/get_list filters for the line: its own rows and the shared ones."""
	if not lini:
		return {}
	if lini not in LINI:
		frappe.throw(_("Unknown line: {0}").format(lini))
	return {KUNCI: ("in", (lini, ""))}


def barang(lini: str | None) -> list[str] | None:
	"""The items of the line and the shared ones; None without a line."""
	return frappe.get_all("Item", saring(lini), pluck="name", limit=0) if lini else None


def _saring_stok(report_name: str | None, filters) -> dict | str | None:
	"""ERPNext's stock reports know no line: give them the line's items."""
	if report_name not in LAPORAN_STOK or not filters:
		return filters
	f = frappe.parse_json(filters)
	lini = f.pop("lini", None)
	if lini:
		pilih_barang = f.get("item_code") or []
		if isinstance(pilih_barang, str):
			pilih_barang = [pilih_barang]
		boleh = barang(lini)
		# [""]: an empty list would mean every item
		f["item_code"] = ([b for b in pilih_barang if b in set(boleh)] if pilih_barang else boleh) or [""]
	return f


@frappe.whitelist()
@frappe.read_only()
def run(report_name: str, filters: str | dict | None = None, **lain) -> dict:
	"""Frappe's report runner (hooks `override_whitelisted_methods`) with the Line filter of LAPORAN_STOK."""
	lain.pop("cmd", None)
	return query_report.run(report_name, _saring_stok(report_name, filters), **lain)


@frappe.whitelist()
def export_query():
	"""Frappe's report export, as `run`."""
	form = frappe.local.form_dict
	if form.get("filters"):
		f = _saring_stok(form.get("report_name"), form.filters)
		form.filters = f if isinstance(f, str) else frappe.as_json(f)
	return query_report.export_query()
