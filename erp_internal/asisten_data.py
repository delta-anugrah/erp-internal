"""What the chat assistant (`asisten.py`) may look up, and the Excel/PDF made from it (Abel 2026-12-30).

Claude never reaches the database: it fills in a form (a document type and columns of `KOLOM`, or a report of
`LAPORAN` with its filters) and this module checks every word of it, then reads through Frappe's own permission checks
(`frappe.get_list`, the report runner) as the person who asks. Nothing here writes, takes SQL, a method, a file or an
address. Left out on purpose: users, roles, settings, logs, employees, addresses and phone numbers."""

import json
from datetime import date, datetime, timedelta
from io import BytesIO

import frappe
from frappe import _
from frappe.permissions import can_export
from frappe.utils import cint, escape_html, flt, fmt_money, formatdate, getdate, now_datetime, strip_html

from erp_internal import lini
from erp_internal.lini import LINI

MAKS_BARIS = 50  # rows Claude sees of one search
MAKS_KARAKTER = 12000  # characters Claude sees of one result
MAKS_DOKUMEN = 5000  # rows of an Excel file, and rows read for a grouped total
MAKS_PDF = 6000  # cells of a PDF: about 15 seconds to lay out; the Excel file has the rest
MAKS_NILAI = 140  # characters of one filter value
UMUR_TOKEN = 3600  # seconds a download button works

# Document type → its columns. `items.x` is a column of its table, `item_code.x` one of the linked item.
KOLOM = {
	"Sales Order": """name erp_lini customer customer_name transaction_date delivery_date status docstatus company po_no
		selling_price_list total_qty grand_total per_delivered per_billed items.item_code items.item_name items.erp_mesin
		items.qty items.uom items.rate items.amount items.delivered_qty items.delivery_date""",
	"Delivery Note": """name erp_lini customer customer_name posting_date status docstatus company po_no total_qty grand_total
		per_billed is_return items.item_code items.item_name items.qty items.uom items.warehouse
		items.against_sales_order""",
	"Sales Invoice": """name erp_lini customer customer_name posting_date due_date status docstatus company po_no total_qty
		grand_total outstanding_amount is_return items.item_code items.item_name items.qty items.uom items.rate
		items.amount items.delivery_note items.sales_order""",
	"Payment Entry": """name erp_lini payment_type party_type party party_name posting_date status docstatus company paid_amount
		unallocated_amount mode_of_payment reference_no reference_date""",
	"Purchase Order": """name erp_lini supplier supplier_name transaction_date schedule_date status docstatus company total_qty
		grand_total per_received per_billed items.item_code items.item_name items.qty items.uom items.rate items.amount
		items.received_qty items.schedule_date""",
	"Purchase Receipt": """name erp_lini supplier supplier_name posting_date status docstatus company supplier_delivery_note
		total_qty grand_total items.item_code items.item_name items.qty items.uom items.warehouse items.purchase_order""",
	"Purchase Invoice": """name erp_lini supplier supplier_name posting_date due_date status docstatus company bill_no grand_total
		outstanding_amount items.item_code items.item_name items.qty items.uom items.rate items.amount""",
	"Stock Entry": """name erp_lini stock_entry_type posting_date docstatus company work_order from_warehouse to_warehouse
		items.item_code items.item_name items.qty items.uom items.s_warehouse items.t_warehouse""",
	"Stock Reconciliation": """name erp_lini purpose posting_date docstatus company items.item_code items.item_name
		items.warehouse items.qty items.current_qty""",
	"Bin": """item_code item_code.item_name item_code.item_group warehouse actual_qty reserved_qty ordered_qty planned_qty
		projected_qty stock_uom stock_value company""",
	"Work Order": """name erp_lini production_item item_name erp_mesin bom_no qty produced_qty sales_order status docstatus company
		planned_start_date planned_end_date expected_delivery_date stock_uom""",
	"Production Entry": """name erp_lini posting_date shift workstation work_order item technician hours good_qty reject_qty
		notes docstatus company rejects.reason rejects.qty""",
	"Workstation": "name workstation_name status disabled erp_nomor erp_merek erp_model erp_tonase erp_tahun",
	"Machine Capacity": """name erp_lini item item_name jenis workstation disabled cycle_time cavities part_weight runner_weight
		material masterbatch pcs_per_hour material_per_pcs""",
	"Reject Reason": "name",
	"Item": """name erp_lini item_code item_name item_group stock_uom disabled has_variants variant_of brand safety_stock
		is_stock_item""",
	"Item Price": "item_code item_name price_list uom price_list_rate currency customer valid_from valid_upto",
	"Item Lead Time": "item_code item_name capacity_per_day manufacturing_time_in_mins purchase_time buffer_time",
	"BOM": """name erp_lini item item_name erp_mesin quantity uom is_active is_default docstatus company total_cost
		items.item_code items.item_name items.qty items.uom items.rate items.amount""",
	"Customer": "name erp_lini customer_name customer_group territory default_price_list disabled",
	"Supplier": "name erp_lini supplier_name supplier_group disabled",
	"Price List": "name currency enabled buying selling",
	"Warehouse": "name warehouse_name company disabled is_group",
	"Brand": "name erp_jumlah_insert description",
	"Sales History": "item_code item_name bulan qty stock_uom company",
	"Expense Entry": "name posting_date category amount repeat until docstatus company",
}

TANGGAL, BULAN, TEKS, CENTANG = "date YYYY-MM-DD", "first day of the month YYYY-MM-DD", "text", "0 or 1"
# Report → its filters: a tuple is a choice, "Link X" the name of one X, "Links X" one or more. `company` is filled in.
LAPORAN = {
	"Stock Balance": {
		"lini": LINI,
		"from_date": TANGGAL,
		"to_date": TANGGAL,
		"item_group": "Link Item Group",
		"item_code": "Links Item",
		"warehouse": "Links Warehouse",
		"include_zero_stock_items": CENTANG,
	},
	"Stock Sheet": {
		"lini": LINI,
		"dari": TANGGAL,
		"sampai": TANGGAL,
		"item_group": ("Barang Jadi", "Bahan Baku", "Bahan Penolong", "Kemasan", "Pigmen"),
		"gudang": "Link Warehouse",
		"item_code": "Links Item",
	},
	"Stock Ledger": {
		"lini": LINI,
		"from_date": TANGGAL,
		"to_date": TANGGAL,
		"item_code": "Links Item",
		"warehouse": "Links Warehouse",
		"item_group": "Link Item Group",
		"voucher_no": TEKS,
	},
	"Order Progress": {
		"lini": LINI,
		"dari": TANGGAL,
		"sampai": TANGGAL,
		"customer": "Link Customer",
		"status": ("Outstanding", "Complete", "Closed"),
	},
	"Sales List": {"lini": LINI, "dari": TANGGAL, "sampai": TANGGAL, "customer": "Link Customer"},
	"Order Readiness": {
		"lini": LINI,
		"bulan": BULAN,
		"gudang": "Link Warehouse",
		"item_group": "Link Item Group",
	},
	"Plan vs Actual": {
		"lini": LINI,
		"from_date": TANGGAL,
		"to_date": TANGGAL,
		"group_by": ("Machine", "Machine + Day", "Day", "Item", "Work Order", "Shift"),
		"target_dari": ("Work Order", "Capacity"),
		"workstation": "Link Workstation",
		"item": "Link Item",
		"work_order": "Link Work Order",
		"shift": TEKS,
	},
	"Monthly Expenses": {"bulan": BULAN},
	"Missing Data": {"lini": LINI, "item": "Link Item"},
	"Missing Documents": {"lini": LINI},
}
# Columns of ERPNext's reports that say nothing here.
KOLOM_BUANG = {"company", "description", "brand", "project", "reserved_stock", "serial_no", "batch_no"}

# Nobody has an export right on Bin; the same figures leave through Stock Balance, so its right counts.
EKSPOR = {"Bin": "Stock Ledger Entry"}

BANDING = ("=", "!=", ">", ">=", "<", "<=", "contains", "in", "not in", "between", "is set", "is not set")
ANGKA = ("Int", "Float", "Currency", "Percent", "Check")
WAKTU = ("Date", "Datetime")

ALAT = [
	{
		"name": "search_records",
		"description": "Look up records of the ERP, or count and add them up. Read-only, with the asker's own rights. "
		"The document types and columns are in <data> of the system prompt. Without group_by and measures it lists "
		"rows; with them it returns one row per group with `count` and `sum` columns, over all matching records. "
		"Drafts and cancelled documents are left out of totals, and cancelled ones out of lists, unless you filter on "
		"docstatus or status. Use it for anything about specific orders, customers, prices, production or current stock (Bin).",
		"input_schema": {
			"type": "object",
			"additionalProperties": False,
			"required": ["doctype"],
			"properties": {
				"doctype": {"type": "string", "enum": list(KOLOM)},
				"columns": {
					"type": "array",
					"items": {"type": "string"},
					"description": "Columns to list. Only those needed for the answer.",
				},
				"filters": {
					"type": "array",
					"items": {
						"type": "object",
						"additionalProperties": False,
						"required": ["column", "op"],
						"properties": {
							"column": {"type": "string"},
							"op": {"type": "string", "enum": list(BANDING)},
							"value": {
								"description": "Text or number; a list for in, not in and between (two values). "
								"Dates as YYYY-MM-DD. Use contains for a name the person typed.",
							},
						},
					},
				},
				"group_by": {
					"type": "array",
					"items": {"type": "string"},
					"description": "At most 3 columns.",
				},
				"by_month": {"type": "boolean", "description": "Group the date in group_by by month."},
				"sum": {
					"type": "array",
					"items": {"type": "string"},
					"description": "Number columns to add up.",
				},
				"count": {"type": "boolean", "description": "Count the rows (per group, or all)."},
				"sort": {"type": "string", "description": "A column of the result, or `count`."},
				"descending": {"type": "boolean"},
				"limit": {
					"type": "integer",
					"description": f"Rows to return, 1 to {MAKS_BARIS}. Default 20.",
				},
			},
		},
	},
	{
		"name": "run_report",
		"description": "Run one of the app's reports with the asker's own rights. Filters per report (the company is "
		"filled in; without dates a report of a period takes this month): "
		+ "; ".join(
			f"{nama}: "
			+ (
				", ".join(f"{k} ({' | '.join(j) if isinstance(j, tuple) else j})" for k, j in isi.items())
				or "none"
			)
			for nama, isi in LAPORAN.items()
		)
		+ ". Stock Balance: stock per item and warehouse in a period. Stock Ledger: every movement in and out. Sales "
		"List: invoice lines. Order Readiness: what is short for the orders. Plan vs Actual: target against result. "
		"Monthly Expenses: what the factory spent. Missing Data and Missing Documents: what still has to be filled in.",
		"input_schema": {
			"type": "object",
			"additionalProperties": False,
			"required": ["report"],
			"properties": {
				"report": {"type": "string", "enum": list(LAPORAN)},
				"filters": {"type": "object", "description": "Filter name to value."},
			},
		},
	},
	{
		"name": "offer_document",
		"description": "Put the buttons Unduh Excel and Unduh PDF under your answer, for one earlier result of this "
		"question. The app makes the file itself from the same search or report, with all its rows. Use it when the "
		"answer is a report or a list somebody may want to keep or print, or when a file is asked for.",
		"input_schema": {
			"type": "object",
			"additionalProperties": False,
			"required": ["result", "title"],
			"properties": {
				"result": {"type": "string", "description": "The id of the result, such as H1."},
				"title": {"type": "string", "description": "Title of the document, in the asker's language."},
			},
		},
	},
]


class Tolak(Exception):
	"""A request of Claude that is refused; the text goes back to Claude, never to the person."""


def katalog() -> str:
	"""The document types and columns this user may read, for the prompt."""
	baris = []
	for dt, kolom in KOLOM.items():
		if not frappe.has_permission(dt, "read"):
			continue
		isi = []
		for k in kolom.split():
			df = _kolom(dt, k)
			pilihan = [o for o in (df.options or "").split("\n") if o] if df.fieldtype == "Select" else []
			isi.append(k + (f" ({' | '.join(pilihan)})" if pilihan else ""))
		baris.append(f"{dt}: {', '.join(isi)}")
	return "\n".join(baris)


def _kolom(dt: str, k) -> frappe._dict:
	"""The column `k` of `dt`, from the allowlist only: {kunci, label, fieldtype, options, sql, dt, nama, anak}."""
	if not isinstance(k, str) or dt not in KOLOM or k not in KOLOM[dt].split():
		raise Tolak(f"Unknown column {str(k)[:60]!r} of {dt}. Columns: {' '.join(KOLOM.get(dt, '').split())}")
	meta, anak, nama = frappe.get_meta(dt), False, k
	if "." in k:
		induk, nama = k.split(".")
		df = meta.get_field(induk)
		anak = df.fieldtype == "Table"
		meta = frappe.get_meta(df.options)
	if nama == "name":
		df = frappe._dict(label=_(meta.name), fieldtype="Data")
	elif nama == "docstatus":
		df = frappe._dict(label=_("Status"), fieldtype="Docstatus")
	else:
		df = meta.get_field(nama)
	return frappe._dict(
		kunci=k,
		label=_(df.label, context=meta.name),
		fieldtype=df.fieldtype,
		options=df.options,
		dt=meta.name,
		nama=nama,
		anak=anak,
		tautan="." in k and not anak,
		sql=f"`tab{meta.name}`.`{nama}`",
	)


def _daftar(isi: dict, nama: str, maks: int) -> list:
	nilai = isi.get(nama) or []
	if not isinstance(nilai, list) or len(nilai) > maks:
		raise Tolak(f"{nama} must be a list of at most {maks}.")
	return nilai


def _nilai(k, v):
	"""One filter value: plain text or a number, a real date for a date column. Never a list, dict or column."""
	if isinstance(v, bool):
		return int(v)
	if not isinstance(v, str | int | float) or len(str(v)) > MAKS_NILAI:
		raise Tolak(f"The value for {k.kunci} must be a short text or a number.")
	if k.fieldtype in WAKTU:
		try:
			return str(getdate(v))
		except Exception:
			raise Tolak(f"{k.kunci} needs a date as YYYY-MM-DD.") from None
	if k.fieldtype in (*ANGKA, "Docstatus") and isinstance(v, str):
		try:
			return float(v)
		except ValueError:
			raise Tolak(f"{k.kunci} needs a number.") from None
	return v


def _saring(dt: str, saring: list) -> tuple[list, list[str]]:
	"""The filters for `get_list` and the same in words, for the document."""
	hasil, kata = [], []
	for s in saring:
		if not isinstance(s, dict) or s.get("op") not in BANDING:
			raise Tolak(f"A filter needs a column, an op of {', '.join(BANDING)}, and a value.")
		k, op, v = _kolom(dt, s.get("column")), s["op"], s.get("value")
		if k.tautan:
			raise Tolak(f"{k.kunci} cannot be a filter. Look the item up first, then filter on item_code.")
		if op in ("is set", "is not set"):
			v, op_sql = op[3:], "is"
		elif op in ("in", "not in", "between"):
			if not isinstance(v, list) or not 1 <= len(v) <= 50 or (op == "between" and len(v) != 2):
				raise Tolak(f"{op} needs a list of values.")
			v, op_sql = [_nilai(k, x) for x in v], op
			if op == "between" and k.fieldtype not in WAKTU:
				hasil += [[k.dt, k.nama, ">=", v[0]], [k.dt, k.nama, "<=", v[1]]]
				kata.append(f"{k.label}: {v[0]} - {v[1]}")
				continue
		elif op == "contains":
			if not isinstance(v, str):
				raise Tolak("contains needs a text.")
			v, op_sql = f"%{_nilai(k, v)}%", "like"
		else:
			v, op_sql = _nilai(k, v), op
		hasil.append([k.dt, k.nama, op_sql, v])
		tampil = [teks(x, k) for x in (v if isinstance(v, list) else [v])]
		kata.append(
			f"{k.label}: " + (" - " if op == "between" else ", ").join(tampil).strip("%")
			if op in ("=", "in", "between", "contains")
			else f"{k.label} {op} {'' if op_sql == 'is' else ', '.join(tampil)}".strip()
		)
	return hasil, kata


def cari(isi: dict, penuh: bool = False) -> dict:
	"""`search_records`. `penuh`: every row, for a document."""
	dt = str(isi.get("doctype"))
	if dt not in KOLOM:
		raise Tolak(f"That document type cannot be read. Allowed: {', '.join(KOLOM)}")
	if not frappe.has_permission(dt, "read"):
		raise frappe.PermissionError
	grup = [_kolom(dt, k) for k in _daftar(isi, "group_by", 3)]
	jumlah = [_kolom(dt, k) for k in _daftar(isi, "sum", 5)]
	rekap = bool(grup or jumlah or isi.get("count"))
	saring, kata = _saring(dt, _daftar(isi, "filters", 10))
	catatan = []
	meta = frappe.get_meta(dt)
	ada = {s[1] for s in saring if s[0] == dt}
	if meta.is_submittable and not ada & {"docstatus", "status"}:
		saring.append([dt, "docstatus", "=", 1] if rekap else [dt, "docstatus", "!=", 2])
		catatan.append("Only confirmed documents." if rekap else "Cancelled documents are left out.")
	if meta.has_field("company") and "company" not in ada and (pt := perusahaan()):
		saring.append([dt, "company", "=", pt])

	if not rekap:
		kolom = [_kolom(dt, k) for k in _daftar(isi, "columns", 15)] or [_kolom(dt, KOLOM[dt].split()[0])]
		urut = None
		if isi.get("sort"):
			k = _kolom(dt, isi["sort"])
			letak = next((i for i, x in enumerate(kolom) if x.kunci == k.kunci), None)
			if letak is None and "." in k.kunci:
				raise Tolak(f"To sort by {k.kunci}, put it in columns too.")
			urut = f"{k.sql if letak is None else f'k{letak}'} {'desc' if isi.get('descending') else 'asc'}"
		batas = MAKS_DOKUMEN if penuh else min(max(cint(isi.get("limit")) or 20, 1), MAKS_BARIS)
		data = frappe.get_list(
			dt,
			fields=[_pilih(k, i) for i, k in enumerate(kolom)],
			filters=saring,
			order_by=urut,
			limit=batas + 1,
		)
		baris = [[r.get(f"k{i}") for i in range(len(kolom))] for r in data[:batas]]
		if len(data) > batas:
			n = frappe.get_list(dt, fields=[{"COUNT": "name", "as": "n"}], filters=saring, order_by="")[0].n
			catatan.append(f"Cut: {batas} rows shown, {n} documents match.")
	else:
		if any(k.tautan for k in jumlah) or any(k.fieldtype not in ANGKA for k in jumlah):
			raise Tolak("sum takes number columns only.")
		beranak = any(k.anak for k in grup + jumlah) or any(s[0] != dt for s in saring)
		if beranak and any(not k.anak for k in jumlah):
			raise Tolak(
				"A total of the whole document cannot be split per line: it would count double. Sum an items column."
			)
		data = frappe.get_list(
			dt,
			fields=[
				*(_pilih(k, i) for i, k in enumerate(grup)),
				*({"SUM": k.sql, "as": f"s{i}"} for i, k in enumerate(jumlah)),
				{"COUNT": "name", "as": "n"},
			],
			filters=saring,
			group_by=", ".join(f"k{i}" for i in range(len(grup))) or None,
			order_by="",
			limit=MAKS_DOKUMEN + 1,
		)
		if len(data) > MAKS_DOKUMEN:
			raise Tolak("Too many groups. Filter more, for example a shorter period.")
		lipat = {}
		for r in data:
			kunci = [r.get(f"k{i}") for i in range(len(grup))]
			if isi.get("by_month"):
				kunci = [
					str(v)[:7] if k.fieldtype in WAKTU and v else v for k, v in zip(grup, kunci, strict=True)
				]
			angka = lipat.setdefault(tuple(kunci), [0] * (len(jumlah) + 1))
			for i in range(len(jumlah)):
				angka[i] += flt(r.get(f"s{i}"))
			angka[-1] += r.n
		if isi.get("by_month"):
			grup = [frappe._dict(k, fieldtype="Data") if k.fieldtype in WAKTU else k for k in grup]
		hitung = frappe._dict(
			kunci="count", label=_("Rows") if beranak else _("Number of documents"), fieldtype="Int"
		)
		kolom = [*grup, *jumlah, *([hitung] if isi.get("count") or not jumlah else [])]
		baris = [[*k, *v][: len(kolom)] for k, v in lipat.items()]
		urut = isi.get("sort")
		letak = next((i for i, k in enumerate(kolom) if k.kunci == urut), None)
		if urut and letak is None:
			raise Tolak("sort must be a column of the result, or count.")
		turun = bool(isi.get("descending")) if urut else False
		baris.sort(key=lambda b: _urutan(b[letak or 0]), reverse=turun)
		batas = MAKS_DOKUMEN if penuh else min(max(cint(isi.get("limit")) or 20, 1), MAKS_BARIS)
		if len(baris) > batas:
			catatan.append(f"Cut: {batas} of {len(baris)} groups shown.")
			baris = baris[:batas]
	return {
		"kolom": kolom,
		"baris": baris,
		"total": None,
		"catatan": catatan,
		"saring": kata,
		"ekspor": EKSPOR.get(dt, dt),
	}


def _pilih(k, i: int) -> str:
	return f"{k.kunci if k.tautan else k.sql} as k{i}"


def _urutan(v):
	return (v is not None, v if isinstance(v, int | float) else 0, str(v or "").lower())


def perusahaan() -> str | None:
	"""The user's default company, else the first one they may see."""
	bawaan = frappe.defaults.get_user_default("Company")
	if bawaan or not frappe.has_permission("Company", "read"):
		return bawaan
	return next(iter(frappe.get_list("Company", pluck="name", order_by="creation", limit=1)), None)


def laporan(isi: dict, penuh: bool = False) -> dict:
	"""`run_report`: Frappe's report runner checks the report's roles and the asker's rights on its document type."""
	nama, minta = str(isi.get("report")), isi.get("filters") or {}
	if nama not in LAPORAN:
		raise Tolak(f"That report cannot be run. Allowed: {', '.join(LAPORAN)}")
	if not isinstance(minta, dict):
		raise Tolak("filters must be an object of filter name to value.")
	saring = {"company": perusahaan()}
	hari_ini = getdate()
	awal = str(hari_ini.replace(day=1))
	saring.update(
		{
			k: awal if k in ("dari", "from_date", "bulan") else str(hari_ini)
			for k in LAPORAN[nama]
			if k in ("dari", "sampai", "from_date", "to_date", "bulan")
		}
	)
	if nama == "Plan vs Actual":
		saring |= {"group_by": "Machine", "target_dari": "Work Order"}
	for k, v in minta.items():
		if k == "company" and v == saring["company"]:
			continue
		if k not in LAPORAN[nama]:
			raise Tolak(
				f"Unknown filter {str(k)[:40]!r} of {nama}. Filters: {', '.join(LAPORAN[nama]) or 'none'}"
			)
		if v not in (None, "", []):
			saring[k] = _nilai_laporan(k, LAPORAN[nama][k], v)
	hasil = lini.run(nama, saring, ignore_prepared_report=True, are_default_filters=False)
	semua = [frappe._dict(k) for k in hasil.get("columns") or []]
	data = hasil.get("result") or []
	baris = [r if isinstance(r, list | tuple) else [r.get(k.fieldname) for k in semua] for r in data]
	total = None
	if data and (
		hasil.get("add_total_row")
		or (isinstance(data[-1], dict) and (data[-1].get("total") or data[-1].get("bold")))
	):
		total = baris.pop()
	for r, b in zip(data, baris, strict=False):
		if isinstance(r, dict) and r.get("indent") and b and isinstance(b[0], str):
			b[0] = f"- {b[0]}"
	pakai = [
		i
		for i, k in enumerate(semua)
		if not k.hidden and k.fieldname not in KOLOM_BUANG and any(b[i] not in (None, "") for b in baris)
	]
	kolom = [
		frappe._dict(
			kunci=semua[i].fieldname,
			label=semua[i].label,
			fieldtype=semua[i].fieldtype,
			options=semua[i].options,
		)
		for i in pakai
	]
	catatan = [strip_html(str(hasil["message"]))[:500]] if hasil.get("message") else []
	return {
		"kolom": kolom,
		"baris": [[b[i] for i in pakai] for b in baris[: MAKS_DOKUMEN if penuh else None]],
		"total": [total[i] for i in pakai] if total else None,
		"catatan": catatan,
		"saring": [
			" - ".join(formatdate(v) for k, v in saring.items() if LAPORAN[nama].get(k) in (TANGGAL, BULAN)),
			*(_kata(v) for k, v in saring.items() if LAPORAN[nama].get(k) not in (TANGGAL, BULAN, None)),
		],
		"ekspor": frappe.db.get_value("Report", nama, "ref_doctype"),
	}


def _kata(v) -> str:
	return ", ".join(map(str, v)) if isinstance(v, list) else _(str(v))


def _nilai_laporan(k: str, jenis, v):
	if isinstance(jenis, tuple):
		if v not in jenis:
			raise Tolak(f"{k} must be one of: {', '.join(jenis)}")
		return v
	if jenis.startswith("Link"):
		banyak, dt = jenis.split(" ", 1)
		nama = v if isinstance(v, list) and banyak == "Links" else [v]
		if len(nama) > 50 or any(not isinstance(n, str) or len(n) > MAKS_NILAI for n in nama):
			raise Tolak(f"{k} must be the name of a {dt}.")
		for n in nama:
			if not frappe.has_permission(dt, "read"):
				raise frappe.PermissionError
			if not frappe.db.exists(dt, n):
				raise Tolak(f"There is no {dt} named {n!r}. Look its exact name up first.")
			frappe.has_permission(dt, "read", doc=n, throw=True)
		return nama if banyak == "Links" else v
	df = frappe._dict(kunci=k, fieldtype="Date" if jenis in (TANGGAL, BULAN) else "Data")
	v = _nilai(df, v)
	return cint(v) if jenis == CENTANG else v


PENCARI = {"search_records": cari, "run_report": laporan}


def _polos(v):
	"""A value as Claude reads it: short, exact, no HTML."""
	if isinstance(v, float):
		v = round(v, 3)
		return int(v) if v == int(v) else v
	if isinstance(v, datetime):
		return v.strftime("%Y-%m-%d %H:%M")
	if isinstance(v, date | timedelta):
		return str(v)
	return strip_html(v)[:300] if isinstance(v, str) else v


def untuk_ai(id_hasil: str, hasil: dict) -> str:
	"""The result as text for Claude, at most `MAKS_KARAKTER`; says so when rows are left out."""
	kolom = hasil["kolom"]
	baris = [[_polos(_terjemah(v, k)) for v, k in zip(b, kolom, strict=True)] for b in hasil["baris"]]
	catatan = list(hasil["catatan"])
	tampil, panjang = [], 0
	for b in baris:
		panjang += len(json.dumps(b, ensure_ascii=False, default=str))
		if panjang > MAKS_KARAKTER:
			catatan.append(f"Cut: {len(tampil)} of {len(baris)} rows shown. The document holds them all.")
			break
		tampil.append(b)
	return json.dumps(
		{
			"id": id_hasil,
			"columns": [k.label for k in kolom],
			"rows": tampil,
			**({"total": [_polos(v) for v in hasil["total"]]} if hasil["total"] else {}),
			"notes": catatan,
		},
		ensure_ascii=False,
		default=str,
	)


def _terjemah(v, k):
	if k.fieldtype == "Docstatus":
		return (_("Draft"), _("Submitted"), _("Cancelled"))[cint(v)]
	pilihan = k.fieldtype == "Select" or k.options == "DocType" or k.kunci == "status"
	return _(v) if pilihan and v else v


def teks(v, k) -> str:
	"""A value as a person reads it, in the site's own number and date format."""
	v = _terjemah(v, k)
	if v is None or v == "":
		return ""
	if k.fieldtype in WAKTU or isinstance(v, date):
		return formatdate(v)
	if isinstance(v, int | float) and not isinstance(v, bool):
		return fmt_money(v, precision=0 if round(v, 2) == int(v) else 2)
	return strip_html(str(v))


# --- Documents ---


def _boleh_ekspor(dt: str) -> None:
	if not can_export(dt):
		raise frappe.PermissionError


def simpan_dokumen(alat: str, isi: dict, dt: str, judul: str) -> dict:
	"""Keep the search (not its rows) for one hour under a random token of this user: {judul, token}."""
	_boleh_ekspor(dt)
	judul = " ".join(strip_html(str(judul)).split())[:100] or _("Report")
	token = frappe.generate_hash(length=40)
	frappe.cache.set_value(
		f"erp_asisten:dokumen:{token}",
		{"user": frappe.session.user, "alat": alat, "isi": isi, "judul": judul},
		expires_in_sec=UMUR_TOKEN,
	)
	return {"judul": judul, "token": token}


def buat_dokumen(token: str, jenis: str) -> tuple[str, bytes]:
	"""(file name, content): the search run again now, with the rights the person has now."""
	d = None
	if isinstance(token, str) and token.isalnum() and len(token) == 40:
		d = frappe.cache.get_value(f"erp_asisten:dokumen:{token}")
	if not d or d["user"] != frappe.session.user or jenis not in ("excel", "pdf"):
		frappe.throw(_("This download has expired. Ask the assistant again."))
	hasil = PENCARI[d["alat"]](d["isi"], penuh=True)
	_boleh_ekspor(hasil["ekspor"])
	nama = "-".join("".join(c if c.isalnum() else " " for c in d["judul"]).lower().split()) or "laporan"
	if jenis == "excel":
		return f"{nama}.xlsx", _excel(d["judul"], hasil)
	return f"{nama}.pdf", _pdf(d["judul"], hasil)


def _kepala(hasil: dict) -> str:
	dibuat = _("Made on {0}").format(f"{formatdate(now_datetime())} {now_datetime():%H.%M}")
	return " · ".join(k for k in (dibuat, *hasil["saring"]) if k)


def _excel(judul: str, hasil: dict) -> bytes:
	import xlsxwriter

	arsip, kolom = BytesIO(), hasil["kolom"]
	buku = xlsxwriter.Workbook(arsip)
	lembar = buku.add_worksheet()
	tebal, besar = buku.add_format({"bold": True}), buku.add_format({"bold": True, "font_size": 14})
	kepala = buku.add_format(
		{"bold": True, "bg_color": "#DCE6F4", "border": 1, "text_wrap": True, "valign": "top"}
	)
	gaya = {
		(j, t): buku.add_format({"num_format": f, "border": 1, "bold": t})
		for j, f in (("teks", "@"), ("angka", "#,##0.##"), ("bulat", "#,##0"), ("tanggal", "dd-mm-yyyy"))
		for t in (False, True)
	}
	# write_string, never write: text that starts with = + - @ stays text and never becomes a formula.
	lembar.write_string(0, 0, perusahaan() or "", tebal)
	lembar.write_string(1, 0, judul, besar)
	lembar.write_string(2, 0, _kepala(hasil))
	lebar = [len(str(k.label)) for k in kolom]
	for i, k in enumerate(kolom):
		lembar.write_string(4, i, str(k.label), kepala)
	semua = [(b, False) for b in hasil["baris"]] + ([(hasil["total"], True)] if hasil["total"] else [])
	for n, (b, total) in enumerate(semua, 5):
		for i, (v, k) in enumerate(zip(b, kolom, strict=True)):
			if isinstance(v, int | float) and k.fieldtype != "Docstatus":
				v = round(v, 3)
				lembar.write_number(n, i, v, gaya["bulat" if v == int(v) else "angka", total])
			elif isinstance(v, date):
				lembar.write_datetime(n, i, v, gaya["tanggal", total])
			else:
				lembar.write_string(n, i, teks(v, k)[:32000], gaya["teks", total])
			lebar[i] = max(lebar[i], len(teks(v, k)))
	for i, w in enumerate(lebar):
		lembar.set_column(i, i, min(max(w + 2, 10), 45))
	lembar.freeze_panes(5, 0)
	if hasil["baris"]:
		lembar.autofilter(4, 0, 4 + len(hasil["baris"]), len(kolom) - 1)
	lembar.set_paper(9)
	lembar.fit_to_pages(1, 0)
	lembar.repeat_rows(4)
	if len(kolom) > 6:
		lembar.set_landscape()
	buku.close()
	return arsip.getvalue()


GAYA_PDF = """@page { size: A4 %s; margin: 14mm 12mm; @bottom-right { content: counter(page) " / " counter(pages);
	font: 8pt sans-serif; color: #555 } }
body { font: %spt/1.35 Inter, Helvetica, Arial, sans-serif; color: #111; margin: 0 }
.pt { font-weight: 700; font-size: 11pt } h1 { font-size: 15pt; margin: 2pt 0 } .ket { color: #555; margin: 0 0 8pt }
table { table-layout: fixed; border-collapse: collapse; width: 100%% } thead { display: table-header-group } tr { break-inside: avoid }
th, td { border: 0.5pt solid #999; padding: 2.5pt 4pt; text-align: left; vertical-align: top; overflow-wrap: anywhere }
th { background: #dce6f4 } .a { text-align: right } td.a { white-space: nowrap } .t td { font-weight: 700; background: #f1f4f8 }"""


def _pdf(judul: str, hasil: dict) -> bytes:
	from weasyprint import HTML, URLFetcher

	kolom, baris = hasil["kolom"], hasil["baris"]
	ket = _kepala(hasil)
	muat = max(MAKS_PDF // max(len(kolom), 1), 1)
	if len(baris) > muat:
		ket += " · " + _("First {0} of {1} rows. The Excel file has them all.").format(muat, len(baris))
	kelas = ["a" if k.fieldtype in ANGKA else "" for k in kolom]

	def sel(tag, isi):
		return "".join(
			f'<{tag} class="{c}">{escape_html(t)}</{tag}>' for c, t in zip(kelas, isi, strict=True)
		)

	def isi(b):
		return [teks(v, k) for v, k in zip(b, kolom, strict=True)]

	tampil = [isi(b) for b in baris[:muat]]
	total = [isi(hasil["total"])] if hasil["total"] else []
	judul_kolom = [str(k.label) for k in kolom]
	# Widths from the longest text of each column: the browser-like automatic layout takes twice as long.
	panjang = [
		min(max(len(t) for t in teks_kolom), 30) + 3
		for teks_kolom in zip(judul_kolom, *tampil, *total, strict=True)
	]
	col = "".join(f'<col style="width:{100 * p / sum(panjang):.1f}%">' for p in panjang)
	badan = "".join(f"<tr>{sel('td', b)}</tr>" for b in tampil)
	badan += "".join(f'<tr class="t">{sel("td", b)}</tr>' for b in total)
	lebar = len(kolom)
	html = f"""<html><head><meta charset="utf-8"><title>{escape_html(judul)}</title>
<style>{GAYA_PDF % ("landscape" if lebar > 6 else "portrait", 9 if lebar <= 10 else 7)}</style></head><body>
<div class="pt">{escape_html(perusahaan() or "")}</div><h1>{escape_html(judul)}</h1><p class="ket">{escape_html(ket)}</p>
<table>{col}<thead><tr>{sel("th", judul_kolom)}</tr></thead><tbody>{badan}</tbody></table></body></html>"""
	# No address may be opened while the page is laid out, whatever the text says.
	return HTML(string=html, url_fetcher=URLFetcher(allowed_protocols=())).write_pdf()
