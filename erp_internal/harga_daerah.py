"""Prices per region or customer (the Admin's Excel, Abel 2026-12-29): one selling Price List per region, or per special
customer, set on the customer (`default_price_list`). A Sales Order, Delivery Note or Sales Invoice then fills its
prices by itself.

A list holds only what differs. An item without a price in it takes the normal price (the Selling Settings default
list): ERPNext does that when an item is picked (`fallback_to_default_price_list`, setup.PENGATURAN_ALUR), and
`apply_price_list` here when the customer or the unit changes afterwards, where ERPNext would keep the old price.
Items priced by machine (`seal_cap.HARGA_MESIN`) stay out: their price follows the machine."""

import copy
import math

import frappe
from erpnext.stock import get_item_details
from frappe import _
from frappe.utils import flt, today

from erp_internal.planning.kapasitas import ATRIBUT_JENIS
from erp_internal.seal_cap import HARGA_MESIN


def harga_normal() -> str:
	return frappe.db.get_single_value("Selling Settings", "selling_price_list")


@frappe.whitelist()
def apply_price_list(ctx: str | dict, as_doc: bool = False, doc: str | dict | None = None):
	"""ERPNext's `apply_price_list`, with the normal price for a selling line its list has no price for."""
	ctx = frappe._dict(frappe.parse_json(ctx))
	hasil = get_item_details.apply_price_list(copy.deepcopy(ctx), as_doc, doc)
	if ctx.doctype == "Purchase Order" and not as_doc:
		from erp_internal.beli import harga_ulang

		harga_ulang(ctx, hasil["children"], doc)
		return hasil
	normal = harga_normal()
	# The form sends `price_list` only, and a buying form does too.
	daftar = ctx.selling_price_list or ctx.price_list
	if as_doc or not daftar or daftar == normal or not frappe.db.get_value("Price List", daftar, "selling"):
		return hasil
	children = hasil["children"]
	if normal and not all(c.get("price_list_rate") for c in children):
		cadangan = get_item_details.apply_price_list(
			ctx | {"selling_price_list": normal, "price_list": normal}, as_doc, doc
		)["children"]
		hasil["children"] = [
			c if c.get("price_list_rate") else n for c, n in zip(children, cadangan, strict=True)
		]
	return hasil


def _izin() -> None:
	for doctype in ("Item Price", "Price List", "Customer"):
		frappe.has_permission(doctype, "write", throw=True)


def _cek_daftar(daftar: str) -> None:
	"""`daftar` is an enabled selling list other than the normal one."""
	if daftar == harga_normal() or not frappe.db.exists(
		"Price List", {"name": daftar, "selling": 1, "enabled": 1}
	):
		frappe.throw(_("Pick a price list."))


def _harga(daftar: str) -> dict[tuple[str, str], dict]:
	"""(item, unit) → the price record of `daftar` valid today, without a customer's or a batch's own."""
	hasil = {}
	for d in frappe.get_all(
		"Item Price",
		{"price_list": daftar, "customer": ("is", "not set"), "batch_no": ("is", "not set")},
		["name", "item_code", "uom", "price_list_rate", "valid_from", "valid_upto"],
		order_by="valid_from asc, creation asc",  # the newest wins, as in ERPNext
	):
		hari = frappe.utils.getdate(today())
		if (d.valid_from and d.valid_from > hari) or (d.valid_upto and d.valid_upto < hari):
			continue
		hasil[d.item_code, d.uom] = d
	return hasil


@frappe.whitelist(methods=["GET"])
def get_data(daftar: str | None = None) -> dict:
	"""The price lists, and of `daftar` its customers and one row per product, type, unit and price (colours of the same
	price together)."""
	_izin()
	normal = harga_normal()
	semua = frappe.get_all(
		"Price List",
		{"selling": 1, "enabled": 1, "name": ("not in", [normal or "", "Standard Selling"])},
		pluck="name",
		order_by="name asc",
	)
	if daftar:
		_cek_daftar(daftar)
	return {
		"normal": normal,
		"daftar": semua,
		"pilih": daftar,
		"pelanggan": frappe.get_all(
			"Customer",
			{"default_price_list": daftar},
			["name", "customer_name"],
			order_by="customer_name asc",
		)
		if daftar
		else [],
		"baris": _baris(normal, daftar) if daftar else [],
	}


def _baris(normal: str, daftar: str) -> list[dict]:
	harga, sendiri = _harga(normal), _harga(daftar)
	kode = {k for k, _uom in (*harga, *sendiri)}
	if not kode:
		return []
	barang = {
		i.name: i
		for i in frappe.get_all(
			"Item",
			{"name": ("in", list(kode)), "disabled": 0, "is_sales_item": 1},
			["name", "item_name", "variant_of"],
		)
		if (i.variant_of or i.name) not in HARGA_MESIN
	}
	induk = dict(
		frappe.get_all(
			"Item",
			{"name": ("in", list({i.variant_of for i in barang.values() if i.variant_of}))},
			["name", "item_name"],
			as_list=True,
		)
	)
	atribut = {}
	for a in frappe.get_all(
		"Item Variant Attribute",
		{"parent": ("in", list(barang)), "parenttype": "Item"},
		["parent", "attribute", "attribute_value"],
		order_by="idx asc",
	):
		atribut.setdefault(a.parent, {})[a.attribute] = a.attribute_value

	grup = {}
	for item, uom in sorted({*harga, *sendiri}):
		i = barang.get(item)
		if not i:
			continue
		ciri = dict(atribut.get(item, {}))
		jenis = ciri.pop(ATRIBUT_JENIS, "")
		n = harga.get((item, uom), {}).get("price_list_rate")
		h = sendiri.get((item, uom), {}).get("price_list_rate")
		nama = induk.get(i.variant_of) or i.item_name
		r = grup.setdefault(
			(nama, i.variant_of or item, jenis, uom, n, h),
			{
				"barang": nama,
				"jenis": jenis,
				"warna": [],
				"satuan": uom,
				"normal": n,
				"harga": h,
				"items": [],
			},
		)
		r["items"].append(item)
		r["warna"] += [v for v in ciri.values() if v not in r["warna"]]
	return list(grup.values())


@frappe.whitelist(methods=["POST"])
def save_price(daftar: str, items: str | list, satuan: str, harga: str | float | None = None) -> None:
	"""Set the price of `items` per `satuan` in `daftar`; an empty price removes it (the normal price counts again)."""
	_izin()
	_cek_daftar(daftar)
	items = frappe.parse_json(items)  # a list from the page, or JSON text
	if not isinstance(items, list) or not items:
		frappe.throw(_("Pick an item."))
	kosong = harga in (None, "")
	nilai = 0 if kosong else flt(harga)
	if not kosong and (not math.isfinite(nilai) or nilai <= 0):
		frappe.throw(_("The price must be above 0. Leave it empty to use the normal price."))
	tulis_harga(daftar, items, satuan, None if kosong else nilai)


def tulis_harga(
	daftar: str, items: list[str], satuan: str, nilai: float | None, ada: dict | None = None
) -> None:
	"""Set or (None) remove the price of each item in `daftar`; Item Price's own checks and permissions apply. `ada`:
	`_harga(daftar)` when the caller has it already."""
	kosong = nilai is None
	ada = _harga(daftar) if ada is None else ada
	for item in items:
		lama = ada.get((item, satuan))
		if kosong:
			if lama:
				frappe.delete_doc("Item Price", lama.name)
			continue
		doc = (
			frappe.get_doc("Item Price", lama.name)
			if lama
			else frappe.new_doc("Item Price", price_list=daftar, item_code=item, uom=satuan)
		)
		doc.price_list_rate = nilai
		doc.save()
		if not lama:
			# The default is today, put back by insert when empty: a document dated earlier would miss the price.
			doc.db_set("valid_from", None)


@frappe.whitelist(methods=["POST"])
def create_list(nama: str) -> str:
	"""A new selling price list in Rupiah, empty: every item at the normal price."""
	_izin()
	nama = " ".join((nama or "").split())
	if not nama:
		frappe.throw(_("Give the price list a name."))
	if frappe.db.exists("Price List", nama):
		frappe.throw(_("There is already a price list with this name."))
	return (
		frappe.get_doc(
			{"doctype": "Price List", "price_list_name": nama, "selling": 1, "currency": "IDR", "enabled": 1}
		)
		.insert()
		.name
	)


@frappe.whitelist(methods=["POST"])
def set_customers(daftar: str, pelanggan: str | list) -> None:
	"""Exactly these customers buy at `daftar`; one taken off goes back to the normal price."""
	_izin()
	_cek_daftar(daftar)
	baru = set(frappe.parse_json(pelanggan) or [])
	lama = set(frappe.get_all("Customer", {"default_price_list": daftar}, pluck="name"))
	for nama in sorted(baru ^ lama):
		doc = frappe.get_doc("Customer", nama)
		doc.check_permission("write")
		doc.default_price_list = daftar if nama in baru else None
		doc.flags.ignore_mandatory = True  # a customer loaded without a group is not this page's business
		doc.save()
