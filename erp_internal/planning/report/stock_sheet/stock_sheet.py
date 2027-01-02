"""Stock Sheet: one warehouse, a row per document, and for every item what came in, went out and is left, like the
Admin's Excel "stok jembatan 3" (2026-12-30). Finished goods and materials apart (filter Item Group), finished goods
counted in their own packing (ball, dus) as in that sheet.

The report reads with the query builder, so it checks the caller's Company and Warehouse permission itself."""

from collections import defaultdict

import frappe
from frappe import _
from frappe.query_builder.functions import IfNull
from frappe.utils import flt, getdate

from erp_internal import lini
from erp_internal.setup import GRUP_PRODUK, GUDANG_GRUP, gudang

MAKS_BARANG = 60  # three columns each: more than this no browser table shows smoothly
# The warehouse of each item group when none is picked: finished goods are followed in Pluit (Jembatan 3).
GUDANG_BAWAAN = GUDANG_GRUP | {GRUP_PRODUK: "Gudang Pluit"}
BUKAN_HTML = str.maketrans({"<": "(", ">": ")", '"': "''", "`": ""})
SATUAN_ECER = ("Lusin", "Gross")  # a quantity word, not a packing


def execute(filters=None):
	f = frappe._dict(filters or {})
	if not f.company:
		frappe.throw(_("Select a company."))
	frappe.has_permission("Company", "read", doc=f.company, throw=True)
	frappe.has_permission("Stock Ledger Entry", "read", throw=True)
	if f.item_group not in GUDANG_BAWAAN:
		frappe.throw(_("Select an item group."))
	f.gudang = f.gudang or gudang(f.company, GUDANG_BAWAAN[f.item_group])
	if frappe.db.get_value("Warehouse", f.gudang, "company") != f.company:
		frappe.throw(_("Warehouse {0} does not belong to company {1}.").format(f.gudang, f.company))
	frappe.has_permission("Warehouse", "read", doc=f.gudang, throw=True)
	if not f.dari or not f.sampai or getdate(f.dari) > getdate(f.sampai):
		frappe.throw(_("The From date must be on or before the To date."))

	gerak = _gerak(f)
	awal = _awal(f)
	barang = _barang({g.item_code for g in gerak} | {k for k, v in awal.items() if v})
	pesan = None
	if len(barang) > MAKS_BARANG:
		pesan = _("Only the first {0} of {1} items are shown. Pick a line or items.").format(
			MAKS_BARANG, len(barang)
		)
		barang = barang[:MAKS_BARANG]
	return kolom(barang), data(f, gerak, awal, barang) if barang else [], pesan


def kolom(barang: list[dict]) -> list[dict]:
	hasil = [
		{"label": _("Date"), "fieldname": "tanggal", "fieldtype": "Date", "width": 115},
		{
			"label": _("Description", context="Stock Sheet"),
			"fieldname": "keterangan",
			"fieldtype": "Data",
			"width": 190,
		},
		{"label": _("Document Type"), "fieldname": "jenis", "fieldtype": "Data", "hidden": 1},
		{
			"label": _("Document"),
			"fieldname": "dokumen",
			"fieldtype": "Dynamic Link",
			"options": "jenis",
			"width": 170,
		},
	]
	for n, b in enumerate(barang):
		# The report table puts a title in as HTML, the Excel file as it is: no tag or attribute either way.
		nama = b.item_name.translate(BUKAN_HTML)
		for kunci, kata in (
			("m", _("Goods In")),
			("k", _("Goods Out")),
			("s", _("Left", context="Stock Sheet")),
		):
			hasil.append(
				{
					"label": f"{kata}: {nama} ({_(b.satuan)})",
					"fieldname": f"{kunci}{n}",
					"fieldtype": "Float",
					# The Excel file's headers (excel_admin.py), once per item.
					"item_name": b.item_name if kunci == "m" else None,
					"precision": 2,  # 44,50 and not 44,500, which reads as thousands
					"width": 170,
				}
			)
	return hasil


def data(f, gerak: list[dict], awal: dict[str, float], barang: list[dict]) -> list[dict]:
	urut = {b.item_code: (n, b.isi) for n, b in enumerate(barang)}
	saldo = {b.item_code: flt(awal.get(b.item_code)) for b in barang}

	def sisa() -> dict:
		return {f"s{n}": flt(saldo[kode] / isi, 3) for kode, (n, isi) in urut.items()}

	buka = f"{_('Opening Stock')} {_gudang(f.gudang)}"
	hasil = [frappe._dict(tanggal=getdate(f.dari), keterangan=buka, bold=1, **sisa())]
	total = defaultdict(float)
	kini = None
	keterangan = _keterangan(gerak)
	for g in gerak:
		if g.item_code not in urut:
			continue
		dokumen = (g.voucher_type, g.voucher_no)
		if kini is None or (kini.jenis, kini.dokumen) != dokumen:
			kini = frappe._dict(
				tanggal=g.posting_date,
				keterangan=keterangan.get(dokumen),
				jenis=g.voucher_type,
				dokumen=g.voucher_no,
			)
			hasil.append(kini)
		n, isi = urut[g.item_code]
		# A stock count stores only what is left, so every move is the difference with the row before it.
		beda = flt(g.qty_after_transaction) - saldo[g.item_code]
		saldo[g.item_code] = flt(g.qty_after_transaction)
		if beda:
			kunci = f"{'m' if beda > 0 else 'k'}{n}"
			kini[kunci] = flt(flt(kini.get(kunci)) + abs(beda) / isi, 3)
			total[kunci] += abs(beda) / isi
		kini.update(sisa())
	hasil.append(
		frappe._dict(
			keterangan=_("Total"), total=1, bold=1, **{k: flt(v, 3) for k, v in total.items()}, **sisa()
		)
	)
	return hasil


def _saring(f, query, sle):
	item = frappe.qb.DocType("Item")
	query = (
		query.inner_join(item)
		.on(item.name == sle.item_code)
		.where(
			(sle.is_cancelled == 0)
			& (sle.company == f.company)
			& (sle.warehouse == f.gudang)
			& (item.item_group == f.item_group)
		)
	)
	pilih = frappe.parse_json(f.item_code) if f.item_code else None
	if pilih:
		query = query.where(sle.item_code.isin([pilih] if isinstance(pilih, str) else pilih))
	if f.lini:
		query = query.where(IfNull(item.erp_lini, "").isin(lini.saring(f.lini)[lini.KUNCI][1]))
	return query


def _gerak(f) -> list[dict]:
	sle = frappe.qb.DocType("Stock Ledger Entry")
	query = frappe.qb.from_(sle).select(
		sle.item_code,
		sle.posting_date,
		sle.voucher_type,
		sle.voucher_no,
		sle.qty_after_transaction,
	)
	query = _saring(f, query, sle).where(sle.posting_date.between(getdate(f.dari), getdate(f.sampai)))
	return query.orderby(sle.posting_datetime, sle.creation).run(as_dict=True)


def _awal(f) -> dict[str, float]:
	"""What each item had left before the first day."""
	from erpnext.stock.utils import get_stock_balance

	sle = frappe.qb.DocType("Stock Ledger Entry")
	query = _saring(f, frappe.qb.from_(sle).select(sle.item_code).distinct(), sle)
	kode = query.where(sle.posting_date < getdate(f.dari)).run(pluck=True)
	return {k: flt(get_stock_balance(k, f.gudang, getdate(f.dari), "00:00:00")) for k in kode}


def _barang(kode: set[str]) -> list[dict]:
	"""The items by name, each with the unit it is counted in: its largest packing, else its stock unit."""
	if not kode:
		return []
	hasil = frappe.get_all(
		"Item",
		filters={"name": ["in", list(kode)]},
		fields=["name as item_code", "item_name", "item_group", "stock_uom"],
		order_by="item_name, name",
		limit=0,
	)
	kemasan = defaultdict(list)
	for u in frappe.get_all(
		"UOM Conversion Detail",
		filters={"parenttype": "Item", "parent": ["in", list(kode)], "uom": ["not in", SATUAN_ECER]},
		fields=["parent", "uom", "conversion_factor"],
		limit=0,
	):
		kemasan[u.parent].append((flt(u.conversion_factor), u.uom))
	for b in hasil:
		isi, satuan = max(kemasan[b.item_code], default=(1, b.stock_uom))
		if b.item_group != GRUP_PRODUK or isi <= 1:
			isi, satuan = 1, b.stock_uom
		b.update(isi=isi, satuan=satuan)
	return hasil


def _keterangan(gerak: list[dict]) -> dict[tuple, str]:
	"""Who or where: the customer, the supplier, the other warehouse, or what the document was."""
	per = defaultdict(set)
	for g in gerak:
		per[g.voucher_type].add(g.voucher_no)
	hasil = {}
	for doctype, nama in per.items():
		for n in nama:
			hasil[doctype, n] = _(doctype)
		pihak = {
			"Delivery Note": "customer_name",
			"Sales Invoice": "customer_name",
			"Purchase Receipt": "supplier_name",
			"Purchase Invoice": "supplier_name",
		}.get(doctype)
		if pihak:
			for d in frappe.get_all(
				doctype, {"name": ["in", list(nama)]}, ["name", pihak, "is_return"], limit=0
			):
				hasil[doctype, d.name] = (
					f"{d[pihak]} ({_('Return', context='Stock Sheet')})" if d.is_return else d[pihak]
				)
		elif doctype == "Stock Entry":
			for d in frappe.get_all(
				doctype,
				{"name": ["in", list(nama)]},
				["name", "purpose", "from_warehouse", "to_warehouse"],
				limit=0,
			):
				hasil[doctype, d.name] = (
					f"{_gudang(d.from_warehouse)} → {_gudang(d.to_warehouse)}"
					if d.purpose == "Material Transfer" and d.from_warehouse and d.to_warehouse
					else _(d.purpose)
				)
	return hasil


def _gudang(nama: str) -> str:
	return frappe.get_cached_value("Warehouse", nama, "warehouse_name") or nama
