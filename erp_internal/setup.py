"""Site setup, re-applied on every install and migrate (`after_install`, `after_migrate`).

Each helper writes only what differs, so running it twice changes nothing. Company steps wait for the
setup wizard: before it is complete there is no company, root item group or root warehouse to build on.
"""

import json
from datetime import date

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields
from frappe.utils import cint, get_time, getdate, today

from erp_internal import tampilan

# System Settings. The UI is Indonesian by default (each user may switch to English); an account with a language
# stored on it keeps that one. Dates, numbers, time zone and currency are Indonesian in both.
PENGATURAN_SISTEM = {
	"language": "id",
	"time_zone": "Asia/Jakarta",
	"country": "Indonesia",
	"date_format": "dd-mm-yyyy",
	"number_format": "#.###,##",
	"first_day_of_the_week": "Monday",
	"allow_error_traceback": 0,
	"enable_password_policy": 1,
	"minimum_password_score": "2",
	"app_name": "Delta Anugrah",
	# Frappe's "New updates are available" popup: versions are pinned in versi.json and raised on purpose.
	"disable_system_update_notification": 1,
	"enable_combobox_link_field": 1,  # searchable dropdowns (Abel 2026-12-30); public/js/isian.js completes them
}
GLOBAL_DEFAULTS = {"default_currency": "IDR", "country": "Indonesia"}

# The brand: PT Delta Anugrah's mark on the login page, the Apps screen, the loading splash and the browser
# tab. The files sit in `public/images/` (served as-is, no build): `delta-anugrah.svg` is the vector, redrawn
# from the original JPEG kept beside it; the PNGs are rendered from the SVG (the favicon stays PNG). The Apps
# screen tiles and the rail's top slot have their own icons (`tampilan.IKON_APLIKASI`).
LOGO = "/assets/erp_internal/images/delta-anugrah.svg"
MEREK = {
	"Website Settings": {
		"app_name": "Delta Anugrah",
		"app_logo": LOGO,
		"splash_image": LOGO,
		"favicon": "/assets/erp_internal/images/favicon-32.png",
	},
	"Navbar Settings": {"app_logo": LOGO},
}

# One company runs everything: the factory (stock, sales, purchasing, production) and the office (attendance,
# projects). Setup builds both for each company with this box ticked; ERPNext's own test companies have it off.
FIELD_AKTIF = {
	"fieldname": "erp_aktif",
	"label": "Run by ERP Internal",
	"fieldtype": "Check",
	"default": "0",
	"insert_after": "abbr",
	"description": "Setup builds this company's warehouses, production defaults, holiday lists and PPN templates.",
}

# Printed under "Pembayaran" on the invoice (templates/surat_faktur.html). Typed on the site, never in this repo.
FIELD_PEMBAYARAN = {
	"fieldname": "erp_pembayaran",
	"label": "Payment Text on Invoices",
	"fieldtype": "Small Text",
	"insert_after": "erp_aktif",
	"description": "The bank account customers pay to, one line each: name, bank, number. Empty: nothing is printed.",
}

# The injection moulding machines (`master.py` loads them from `data/mesin.json`): one Workstation each, with
# the machine's plate and its place in the floor order (the 3D view's layout).
FIELD_MESIN = [
	{
		"fieldname": "erp_nomor",
		"label": "Machine No.",
		"fieldtype": "Int",
		"insert_after": "workstation_type",
		"description": "Order on the factory floor, 1 is the first machine.",
	},
	{"fieldname": "erp_merek", "label": "Machine Brand", "fieldtype": "Data", "insert_after": "erp_nomor"},
	{"fieldname": "erp_model", "label": "Machine Model", "fieldtype": "Data", "insert_after": "erp_merek"},
	{
		"fieldname": "erp_tonase",
		"label": "Clamping Force (Ton)",
		"fieldtype": "Int",
		"insert_after": "erp_model",
	},
	{"fieldname": "erp_tahun", "label": "Year Made", "fieldtype": "Int", "insert_after": "erp_tonase"},
	{"fieldname": "erp_negara", "label": "Made In", "fieldtype": "Data", "insert_after": "erp_tahun"},
]

# The machine a Work Order runs on (the Production Floor page shows the order on that machine). Only the
# numbered machines are offered; Workstations made for other uses are not.
FIELD_WO_MESIN = {
	"fieldname": "erp_mesin",
	"label": "Machine",
	"fieldtype": "Link",
	"options": "Workstation",
	"insert_after": "production_item",
	"link_filters": json.dumps([["Workstation", "erp_nomor", ">", 0]]),
	# A submitted order's machine can change while it runs (a machine breaks down; `kapasitas.kunci_mesin`); Plan vs
	# Actual then moves its whole target.
	"allow_on_submit": 1,
}

# The machine and the capacity row a BOM was made from (`kapasitas.buat_bom_kapasitas`). A BOM without them was
# made by hand and is never touched.
FIELD_BOM = [
	{
		"fieldname": "erp_mesin",
		"label": "Machine",
		"fieldtype": "Link",
		"options": "Workstation",
		"insert_after": "item",
		"read_only": 1,
	},
	{
		"fieldname": "erp_kapasitas",
		"label": "Machine Capacity",
		"fieldtype": "Link",
		"options": "Machine Capacity",
		"insert_after": "erp_mesin",
		"read_only": 1,
	},
]

# A pigment's ratio, in g per kg of resin (spec section 8): its capacity BOM line is part kg x ratio, in grams.
FIELD_PIGMEN = {
	"fieldname": "erp_rasio_pigmen",
	"label": "Pigment Ratio (g per kg)",
	"fieldtype": "Float",
	"default": "1",
	"insert_after": "item_group",
	"depends_on": "eval:doc.variant_of=='PIGMEN'",
}
# A product's packing (spec A2): which packing items it goes in and how many pieces fit in one, read from the
# variant, else its template (`kapasitas.kemasan`). Shown on templates, variants and finished goods, never on
# the groups below.
GRUP_PRODUK = "Barang Jadi"
GRUP_TANPA_KEMASAN = ("Kemasan", "Pigmen")
FIELD_KEMASAN = {
	"fieldname": "erp_kemasan",
	"label": "Packing",
	"fieldtype": "Table",
	"options": "Item Packing",
	"insert_after": "erp_rasio_pigmen",
	"depends_on": (
		f"eval:(doc.has_variants || doc.variant_of || doc.item_group=={GRUP_PRODUK!r})"
		f" && !{list(GRUP_TANPA_KEMASAN)!r}.includes(doc.item_group)"
	),
}

# A Seal Cap brand's mould inserts (spec A4): the count Admin keeps current on the Brand.
FIELD_MEREK = {
	"fieldname": "erp_jumlah_insert",
	"label": "Inserts (pcs)",
	"fieldtype": "Int",
	"insert_after": "brand",
	"in_list_view": 1,
}

# Training mode (latihan.py): the account works on the training site instead of the real data.
FIELD_LATIHAN = {
	"fieldname": "erp_latihan",
	"label": "Training Mode",
	"fieldtype": "Check",
	"insert_after": "enabled",
	"description": "Signs in to separate practice data. The real data stays untouched.",
	"no_copy": 1,
}

# beli.py: the purchase order's own number (proposed, typed over freely) and the supplier's PPN, instead of the tax table.
FIELD_PO = [
	{
		"fieldname": "erp_nomor",
		"label": "PO Number",
		"fieldtype": "Data",
		"insert_after": "supplier_name",
		"in_list_view": 1,
		"no_copy": 1,
	},
	{
		"fieldname": "erp_ppn",
		"label": "PPN (%)",
		"fieldtype": "Percent",
		"insert_after": "in_words",
		"non_negative": 1,
		"description": "Example: 11. Empty: no tax.",
	},
]

# The machine a Sales Order line is made on: for a `seal_cap.HARGA_MESIN` item the price follows it, and a Work
# Order made from the line takes it (`seal_cap.py`).
FIELD_SO_MESIN = {**FIELD_WO_MESIN, "insert_after": "item_code", "allow_on_submit": 0, "in_list_view": 1}

GRUP_BARANG = ("Barang Jadi", "Bahan Baku", "Bahan Penolong", "Kemasan", "Sparepart", "Pigmen")
# Gross, Ball, Dus, Ikat and Pack are the price list's packings (`master.py`); Ball Kecil the sales Excel's
# (`penjualan.py`); Gram the pigments' stock UOM (bought per Kg).
SATUAN = (
	"Pcs",
	"Lusin",
	"Gross",
	"Karton",
	"Ball",
	"Ball Kecil",
	"Dus",
	"Ikat",
	"Pack",
	"Sak",
	"Roll",
	"Kg",
	"Gram",
	"Buah",
)
# Buah: the packing items' stock UOM (a capacity BOM uses 1/560 of a bag per piece).
SATUAN_KEMASAN = "Buah"
SATUAN_BAWAAN = "Pcs"
# ERPNext's own item groups: nothing of ours uses them, and "Raw Material" reads as a second "Bahan Baku".
GRUP_ERPNEXT = ("Products", "Raw Material", "Services", "Sub Assemblies", "Consumable")
SATUAN_PECAHAN = ("Kg", "Gram", SATUAN_KEMASAN)  # every other UOM takes whole numbers only
# A variant keeps its own packings (one colour's Dus holds 3 Gross, another's 5): a template's save then no
# longer copies its UOM table over its variants'.
PENGATURAN_VARIAN = {"allow_different_uom": 1}  # Item Variant Settings
GUDANG_PABRIK = (
	"Gudang Bahan Baku",
	"Gudang Barang Jadi",
	"Gudang Reject",
	"Gudang Pluit",
)
# Retired: Work Orders skip the material transfer (BAWAAN_WO), so nothing passes through it (Abel 2026-12-29).
GUDANG_PENSIUN = ("Gudang Produksi",)
# Where finished goods are sold from (Samuel 2026-11-23): a Delivery Note picks one, Order Readiness counts both.
GUDANG_JUAL = ("Gudang Barang Jadi", "Gudang Pluit")

# The sales and purchasing flow: a Delivery Note is made directly (Samuel 2026-11-02; Sales Orders came back 2026-11-23 but stay optional before a delivery),
# every purchase receipt starts from an order; stock never goes negative and is valued FIFO.
PENGATURAN_ALUR = {
	# No price made by itself from a typed rate: with the fallback below it would copy the normal price into a region's list.
	"Stock Settings": {
		"allow_negative_stock": 0,
		"valuation_method": "FIFO",
		"auto_insert_price_list_rate_if_missing": 0,
	},
	# A region's or customer's price list holds only what differs (harga_daerah.py): the rest at the normal price.
	"Selling Settings": {"so_required": "No", "dn_required": "No", "fallback_to_default_price_list": 1},
	"Buying Settings": {"po_required": "Yes", "pr_required": "No"},
}
# DocTypes the Data Import tool may take although v16 ships them with `allow_import` off: the opening stock
# is imported as a Stock Reconciliation (docs/impor.md, `test_impor_stok_awal`).
IMPOR_BOLEH = ("Stock Reconciliation",)
# Per company: stock moves post no journal entries (perpetual inventory off).
PENGATURAN_PERUSAHAAN = {"enable_perpetual_inventory": 0}

# PPN: one sales and one purchase template per company, never the default: the company is not PKP (Samuel,
# 2026-10-28), so invoices only record sales and purchases.
TARIF_PPN = 11
PAJAK = {
	"jual": ("PPN 11%", "PPN Keluaran"),
	"beli": ("PPN Masukan 11%", "PPN Masukan"),
}  # (template, account)
TEMPLATE_PAJAK = {"jual": "Sales Taxes and Charges Template", "beli": "Purchase Taxes and Charges Template"}
INDUK_PAJAK = "Duties and Taxes"  # the chart's group for tax accounts

# Production. v16 keeps the Work Order's default warehouses on the Company.
GUDANG_PRODUKSI = {
	"default_fg_warehouse": "Gudang Barang Jadi",
	"default_scrap_warehouse": "Gudang Reject",
}
# Manufacturing Settings. 10 % over a Work Order's qty lets a last shift's real count be entered (Daily Input).
PENGATURAN_PRODUKSI = {
	"backflush_raw_materials_based_on": "BOM",
	"overproduction_percentage_for_work_order": 10,
}
# The factory's shifts (name, hours) for Production Entry: its Shift choices and the default run hours (Samuel
# 2026-11-02: two shifts of 12 h). Written as a Property Setter on Production Entry.shift.
SHIFT_PABRIK = (("Shift 1", 12), ("Shift 2", 12))
# Each shift's clock times, shown in Daily Input. Shift 2 belongs to the date its evening started.
JAM_SHIFT = {"Shift 1": "08.00-20.00", "Shift 2": "20.00-08.00"}
# The Reject Reasons setup makes when missing (until Samuel lists his). Admin may add more; none is deleted.
ALASAN_REJECT = (
	"Short Shot",
	"Flashing",
	"Belang / Warna",
	"Pecah / Retak",
	"Bubble",
	"Sink Mark",
	"Lainnya",
)
# The Expense Categories setup makes when missing (spec section 5), in the Monthly Expenses report's order. Admin
# may add more; none is deleted.
KATEGORI_BIAYA = ("Gaji Operator", "Gaji Karyawan Tetap", "Listrik", "Bensin", "Lainnya")
# Item Group → the warehouse its items default to, per company.
GUDANG_GRUP = {
	"Barang Jadi": "Gudang Barang Jadi",
	"Bahan Baku": "Gudang Bahan Baku",
	"Bahan Penolong": "Gudang Bahan Baku",
	"Kemasan": "Gudang Bahan Baku",
	"Pigmen": "Gudang Bahan Baku",
}

# Attendance. One shift for everyone, attendance by phone with location (Samuel's question 5; until he answers,
# 08:00-17:00). `auto_update_last_sync` lets HRMS's hourly job move the sync point, without which auto attendance
# never runs. `process_attendance_after` is site config `erp_mulai_absen`, else the day the shift is created.
SHIFT_KANTOR = {
	"name": "Kantor",
	"start_time": "08:00:00",
	"end_time": "17:00:00",
	"enable_auto_attendance": 1,
	"auto_update_last_sync": 1,
	"determine_check_in_and_check_out": "Alternating entries as IN and OUT during the same shift",
	"working_hours_calculation_based_on": "First Check-in and Last Check-out",
	"begin_check_in_before_shift_start_time": 60,
	"allow_check_out_after_shift_end_time": 120,
	"late_entry_grace_period": 10,
	"enable_late_entry_marking": 1,
	"early_exit_grace_period": 10,
	"enable_early_exit_marking": 1,
}
PENGATURAN_HR = {"allow_employee_checkin_from_mobile_app": 1, "allow_geolocation_tracking": 1}
# Per company and year, a Holiday List "Libur <abbr> <year>" with these weekly offs, assigned to the
# company (v16 HRMS resolves holidays through Holiday List Assignment). HR adds the national holidays (SKB).
LIBUR_MINGGUAN = ("Saturday", "Sunday")
TAHUN_LIBUR = (0, 1)  # this year and next
JENIS_CUTI = {
	"Cuti Tahunan": {"max_leaves_allowed": 12, "is_lwp": 0},
	"Sakit": {"is_lwp": 0},
	"Izin": {"is_lwp": 1},
}

# Projects: what a timesheet row is spent on. No billing or costing rates (internal work).
JENIS_KEGIATAN = ("Pengembangan", "Rapat", "Dukungan Klien", "Administrasi")
# (DocType, role, permlevel, rights) added to ERPNext's own (a Custom DocPerm copy):
# - Employee creates and writes timesheets in v16 but cannot submit them; `proyek.cek_pemilik_timesheet` keeps a
#   User to their own.
# - Manufacturing User does not read Company in v16, yet every production and stock form reads its company's
#   defaults ("No permission for Company" on a new Stock Entry, seen by tools/cek_layar.mjs).
# - The Admin role manages users (roles sit on permlevel 1) and reads the profiles it hands out; what it may give
#   is limited by `pengguna.cek_user`. Projects Settings is System Manager's only in v16.
# - The Produksi role (PERAN_USER, its only role) reads the machines (the Production Floor, a Production Entry's
#   machine; `production_floor.set_status` changes only the status), the Work Orders it records output for, and
#   the Company every form reads its defaults from.
IZIN_TAMBAHAN = (
	("Timesheet", "Employee", 0, ("submit",)),
	("Company", "Manufacturing User", 0, ("read",)),
	("User", tampilan.PERAN_ADMIN, 0, ("read", "write", "create")),
	("User", tampilan.PERAN_ADMIN, 1, ("read", "write")),
	("Role Profile", tampilan.PERAN_ADMIN, 0, ("read",)),
	("Module Profile", tampilan.PERAN_ADMIN, 0, ("read",)),
	("Projects Settings", "Projects Manager", 0, ("read", "write")),
	("Workstation", tampilan.PERAN_USER, 0, ("read",)),
	("Work Order", tampilan.PERAN_USER, 0, ("read",)),
	("Company", tampilan.PERAN_USER, 0, ("read",)),
	# The Work Order's material rates and amounts sit on permlevel 1 (`HARGA_TERSEMBUNYI`): Admin's roles read
	# them, Produksi (permlevel 0 only) does not.
	("Work Order", "Manufacturing Manager", 1, ("read", "write")),
	("Work Order", "Manufacturing User", 1, ("read", "write")),
	# Excel export for Admin only (Abel 2026-12-30), also of the reports on them (Sales List, Missing Documents).
	("Purchase Order", tampilan.PERAN_ADMIN, 0, ("read", "export")),
	("Sales Invoice", tampilan.PERAN_ADMIN, 0, ("read", "export")),
	("Delivery Note", tampilan.PERAN_ADMIN, 0, ("read", "export")),
)
# Grants of IZIN_TAMBAHAN taken back (same shape): `_cabut_izin` clears exactly these rights. The old User read
# these for the delivery note and Material Receipt forms, now Admin's (Samuel, 2026-11-23).
IZIN_DICABUT = (
	("Price List", tampilan.PERAN_USER, 0, ("read",)),
	("Account", tampilan.PERAN_USER, 0, ("read",)),
	("Stock Settings", tampilan.PERAN_USER, 0, ("read",)),
	("Customer Group", tampilan.PERAN_USER, 0, ("read",)),
)
# New Work Orders' defaults (a Property Setter `default` per field): no material transfer, so Produksi's entries
# never wait for Admin's Start; the material leaves Gudang Bahan Baku as output is entered. Admin may untick it.
BAWAAN_WO = {"skip_transfer": 1}
# Price fields Produksi must not see (Samuel, 2026-11-23): moved to permlevel 1 by a Property Setter; IZIN_TAMBAHAN
# gives the Manufacturing roles that level on the parent DocType.
HARGA_TERSEMBUNYI = {"Work Order Item": ("rate", "amount")}

# Tidier forms (Abel 2026-11-27): per DocType, standard fields we never use are hidden (Property Setter `hidden`),
# and a field moved to sit right after another (`pindah`: field -> the field it follows), written as the DocType's
# `field_order` like Customize Form does. Fields ERPNext adds later still find their place by `insert_after`.
# `cepat`: a field shown in the New ... dialog (quick entry: Property Setters `hidden` 0, `allow_in_quick_entry` 1).
# `saring` (Abel 2026-12-30): all the quick filter boxes above its list, besides the ID and the name (Property Setter
# `in_standard_filter`). Anything else is found with the Filter button.
# The Admin's meeting (2026-12-30): `nama` a field's label, `daftar` fields shown as a column in the list, `bawaan` a default
# (a required field may only be hidden with one), `syarat` a `depends_on`: the tax sections show only on a document that has
# tax rows, so no tax is ever counted unseen.
ADA_PAJAK = "eval:doc.taxes?.length"
# A tax row the field "PPN %" did not make (an older order): never counted out of sight.
ADA_PAJAK_LAIN = "eval:(doc.taxes?.length || 0) > (doc.erp_ppn ? 1 : 0)"
# One total (Abel 2026-12-31): the grand total. The others show only when they say something else: the subtotal with a
# discount or tax, the rounding when there is one. The "Company Currency" twins never show: ERPNext hides them by script, but
# forgets it on the second form opened (it remembers the currency, not the form). `depends_on` survives its scripts.
SATU_TOTAL = {
	**dict.fromkeys(("base_total", "base_net_total", "base_totals_section"), "eval:false"),
	"total": "eval:doc.total != doc.grand_total",
	"net_total": "eval:doc.net_total != doc.total",
	**dict.fromkeys(("rounding_adjustment", "rounded_total"), "eval:doc.rounding_adjustment"),
}
# The number series: one choice, so never shown; a selling or receiving document has a second one, for returns.
TANPA_SERI = {"naming_series": "eval:false"}
SERI_RETUR = {"naming_series": "eval:doc.is_return"}
TATA_FORM = {
	# One row: Customer and PO Number | Date | Delivery Date. Order Type is always Sales; subcontracting is locked (MODUL_MATI).
	"Sales Order": {
		"bawaan": {"naming_series": "SAL-ORD-.YYYY.-"},  # the one series there is, so never shown (`syarat`)
		"sembunyi": ("order_type", "is_subcontracted"),
		"pindah": {"delivery_date": "column_break1", "po_no": "customer_name"},
		"nama": {"po_no": "PO Number"},
		"daftar": ("po_no",),
		"syarat": {
			**dict.fromkeys(("taxes_section", "section_break_40", "section_break_43"), ADA_PAJAK),
			**TANPA_SERI,  # ERPNext's form script shows it again when only `hidden`
			**SATU_TOTAL,
		},
		"saring": ("transaction_date", "status"),
	},
	# The rest (Abel 2026-11-27): a lone field moved up into the top row, unused features hidden (no POS, debit
	# notes, tax withholding, transit warehouses, putaway, inspection or alternative items; IDR only).
	"Delivery Note": {
		"bawaan": {"naming_series": "MAT-DN-.YYYY.-"},
		"pindah": {"set_warehouse": "column_break_10"},
		"syarat": {
			**dict.fromkeys(("taxes_section", "section_break_41", "section_break_44"), ADA_PAJAK),
			**SERI_RETUR,
			**SATU_TOTAL,
		},
		"saring": ("posting_date", "status"),
	},
	"Sales Invoice": {
		"sembunyi": ("is_pos", "is_debit_note", "apply_tds"),
		"bawaan": {"naming_series": "ACC-SINV-.YYYY.-"},
		"pindah": {"due_date": "column_break_14"},
		"syarat": {
			**dict.fromkeys(("taxes_section", "section_break_40", "section_break_43"), ADA_PAJAK),
			**SERI_RETUR,
			**SATU_TOTAL,
		},
		"saring": ("posting_date", "status"),
	},
	"Payment Entry": {
		"sembunyi": ("book_advance_payments_in_separate_party_account", "apply_tds"),
		"pindah": {"party_type": "payment_type", "party": "party_type", "party_name": "party"},
		"saring": ("payment_type", "posting_date"),
	},
	"Purchase Order": {
		"sembunyi": ("is_subcontracted",),
		"bawaan": {"naming_series": "PUR-ORD-.YYYY.-"},
		"pindah": {
			"erp_nomor": "supplier_name",
			"schedule_date": "column_break1",
			"set_warehouse": "schedule_date",
			"erp_ppn": "totals_section",
			"grand_total": "column_break4",
		},
		"syarat": {
			**dict.fromkeys(("taxes_section", "section_break_52", "totals"), ADA_PAJAK_LAIN),
			**TANPA_SERI,
			**SATU_TOTAL,
		},
		"saring": ("erp_nomor", "transaction_date", "status"),
	},
	# The item's own warehouse and the order's date fill these; both stay in the line's detail window.
	"Purchase Order Item": {"lepas": ("schedule_date", "warehouse")},
	"Purchase Receipt": {
		"sembunyi": ("apply_putaway_rule", "is_subcontracted"),
		"bawaan": {"naming_series": "MAT-PRE-.YYYY.-"},
		"pindah": {"set_warehouse": "column_break_12"},
		"syarat": {
			# the PPN comes from the order
			**dict.fromkeys(("taxes_charges_section", "taxes_section", "totals"), ADA_PAJAK),
			**SERI_RETUR,
			**SATU_TOTAL,
			# ERPNext refuses a rejected quantity without its warehouse, so it shows as soon as there is one
			"sec_warehouse": "eval:doc.items?.some((d) => d.rejected_qty)",
		},
		"saring": ("posting_date", "status"),
	},
	"Purchase Invoice": {
		"sembunyi": ("apply_tds", "is_subcontracted"),
		"pindah": {"bill_no": "supplier", "bill_date": "bill_no"},
		"saring": ("posting_date", "status"),
	},
	"Stock Entry": {
		"sembunyi": ("add_to_transit", "apply_putaway_rule", "inspection_required"),
		"pindah": {"from_warehouse": "stock_entry_type", "to_warehouse": "posting_time"},
		"saring": ("stock_entry_type", "posting_date"),
	},
	"Stock Reconciliation": {"pindah": {"set_warehouse": "purpose"}, "saring": ("posting_date",)},
	"Work Order": {"sembunyi": ("allow_alternative_item",), "saring": ("status",)},
	"Item": {"sembunyi": ("allow_alternative_item",), "saring": ("item_group",)},
	"Item Price": {"saring": ("price_list",)},
	"Material Request": {"saring": ("transaction_date", "status")},
	"Warehouse": {"saring": ()},
	# The New Customer dialog asks which price list the customer buys at (harga_daerah.py).
	"Customer": {
		"sembunyi": ("default_currency", "customer_group"),
		"pindah": {"disabled": "territory"},  # its own tab, Settings, is hidden (tampilan.SEMBUNYI)
		"cepat": ("default_price_list",),
		"saring": ("territory",),
	},
	"Supplier": {"sembunyi": ("default_currency",), "pindah": {"disabled": "country"}},  # as Customer
	"Workstation": {"bawaan": {"production_capacity": "1"}, "sembunyi": ("production_capacity",)},
	"Employee": {"sembunyi": ("middle_name", "salutation")},
	# The New User dialog asks for the password (Abel 2026-11-27). The form keeps it in its hidden Change Password
	# section; pengguna.cek_user still refuses it on a Super Admin's account.
	"User": {"cepat": ("new_password",), "saring": ("enabled",)},
}


def pastikan_setup() -> None:
	"""Bring the site to the state this app expects. Idempotent; safe before the setup wizard."""
	_pengaturan()
	_field_aktif()
	_impor_boleh()
	_tata_form()
	_laporan_langsung()
	_halaman_lama()
	tampilan.pastikan_peran()  # the Admin role, before IZIN_TAMBAHAN names it
	if not frappe.is_setup_complete():
		return
	_grup_barang()
	_satuan()
	_varian()
	_pigmen()
	for company in perusahaan():
		_gudang_pabrik(company)
	_gudang_kirim()
	_bawaan()
	_alur_jual_beli()
	_produksi()
	_bawaan_wo()
	_harga_tersembunyi()
	_shift_pabrik()
	_format_cetak()
	_alasan_reject()
	_kategori_biaya()
	_group_shift()
	_kantor()
	_proyek()
	tampilan.terapkan()


def _laporan_langsung() -> None:
	"""Stock Balance opens with its rows. ERPNext makes it a background report ("Generate New Report" first), meant for
	sites with far more stock movements."""
	frappe.db.set_value(
		"Report",
		"Stock Balance",
		{"prepared_report": 0, "disable_prepared_report_automation": 1},
		update_modified=False,
	)


def _halaman_lama() -> None:
	"""Delete the Production Floor's old Page (`lantai-produksi`, now `production-floor`) if it still exists."""
	if frappe.db.exists("Page", "lantai-produksi"):
		frappe.delete_doc("Page", "lantai-produksi", force=True, ignore_permissions=True)


def perusahaan() -> list[str]:
	"""The companies setup builds for (`erp_aktif` ticked; one on a real site), by name."""
	return frappe.get_all("Company", {"erp_aktif": 1}, pluck="name", order_by="name asc")


def gudang(company: str, nama: str) -> str:
	"""The name of warehouse `nama` of `company`: `"<nama> - <abbr>"`."""
	return f"{nama} - {frappe.get_cached_value('Company', company, 'abbr')}"


def _pengaturan() -> None:
	system = frappe.get_single("System Settings")
	beda = {k: v for k, v in PENGATURAN_SISTEM.items() if system.get(k) != v}
	if beda:
		system.update(beda)
		system.flags.ignore_mandatory = True
		system.save(ignore_permissions=True)

	if not frappe.db.get_single_value("Website Settings", "disable_signup"):
		frappe.db.set_single_value("Website Settings", "disable_signup", 1)

	# Frappe ships dynamic client registration on, with guest endpoints; this site is no OAuth provider.
	# A separate doctype, saved on its own.
	oauth = frappe.get_single("OAuth Settings")
	if oauth.get("enable_dynamic_client_registration"):
		oauth.enable_dynamic_client_registration = 0
		oauth.save(ignore_permissions=True)

	for doctype, nilai in MEREK.items():
		doc = frappe.get_single(doctype)
		beda = {k: v for k, v in nilai.items() if doc.get(k) != v}
		if beda:
			doc.update(beda)
			doc.flags.ignore_mandatory = True
			doc.save(ignore_permissions=True)

	defaults = frappe.get_single("Global Defaults")
	beda = {k: v for k, v in GLOBAL_DEFAULTS.items() if defaults.get(k) != v}
	if beda:
		defaults.update(beda)
		defaults.save(ignore_permissions=True)


def _impor_boleh() -> None:
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	for dt in IMPOR_BOLEH:
		if not frappe.get_meta(dt).allow_import:
			make_property_setter(dt, None, "allow_import", 1, "Check", for_doctype=True)


def _field_aktif() -> None:
	from erp_internal import lini  # imports this module

	# create_custom_fields saves only a field that is missing or differs.
	create_custom_fields(
		{
			"Company": [FIELD_AKTIF, FIELD_PEMBAYARAN],
			"Workstation": FIELD_MESIN,
			"Work Order": [FIELD_WO_MESIN],
			"Sales Order Item": [FIELD_SO_MESIN],
			"Purchase Order": FIELD_PO,
			"BOM": FIELD_BOM,
			"Item": [FIELD_PIGMEN, FIELD_KEMASAN],
			"Brand": [FIELD_MEREK],
			"User": [FIELD_LATIHAN],
		},
		update=True,
	)
	create_custom_fields(lini.field(), update=True)
	lini.lengkapi()


def _grup_barang() -> None:
	# The root is the group without a parent: the wizard may have translated its name.
	akar = frappe.db.get_value("Item Group", {"is_group": 1, "parent_item_group": ("is", "not set")}, "name")
	for nama in GRUP_BARANG:
		if not frappe.db.exists("Item Group", nama):
			frappe.get_doc(
				{"doctype": "Item Group", "item_group_name": nama, "parent_item_group": akar, "is_group": 0}
			).insert(ignore_permissions=True)


def _satuan() -> None:
	for nama in SATUAN:
		bulat = int(nama not in SATUAN_PECAHAN)
		if not frappe.db.exists("UOM", nama):
			frappe.get_doc({"doctype": "UOM", "uom_name": nama, "must_be_whole_number": bulat}).insert(
				ignore_permissions=True
			)
		elif frappe.db.get_value("UOM", nama, "must_be_whole_number") != bulat:
			frappe.db.set_value("UOM", nama, "must_be_whole_number", bulat)

	_satuan_bawaan()
	_satuan_tersembunyi()


def _satuan_bawaan() -> None:
	"""A new item starts at Pcs. ERPNext's default is "Nos", which reads "Buah" on screen, like our own Buah."""
	if frappe.db.get_single_value("Stock Settings", "stock_uom") in (None, "", "Nos"):
		frappe.db.set_single_value("Stock Settings", "stock_uom", SATUAN_BAWAAN)
	if frappe.db.get_default("stock_uom") in (None, "", "Nos"):
		frappe.db.set_default("stock_uom", SATUAN_BAWAAN)


def _satuan_tersembunyi() -> None:
	"""Switch off ERPNext's 240 other units (Abampere, Acre, ...), so the unit list holds the factory's own. A unit in
	use or set as the default stays on (ERPNext refuses a document with a disabled one), and so does one somebody
	switched on again: `modified` tells (ours is not written)."""
	with open(frappe.get_app_path("erpnext", "setup", "setup_wizard", "data", "uom_data.json")) as f:
		bawaan = {u["uom_name"] for u in json.load(f)} - set(SATUAN)
	uom = frappe.qb.DocType("UOM")
	mati = set(
		frappe.qb.from_(uom)
		.select(uom.name)
		.where((uom.enabled == 1) & (uom.modified == uom.creation) & uom.name.isin(sorted(bawaan)))
		.run(pluck=True)
	)
	if mati:
		dipakai = set(frappe.get_all("Item", pluck="stock_uom", distinct=True))
		dipakai |= {
			frappe.db.get_default("stock_uom"),
			frappe.db.get_single_value("Stock Settings", "stock_uom"),
		}
		for doctype in ("UOM Conversion Detail", "Item Price"):
			dipakai |= set(frappe.get_all(doctype, pluck="uom", distinct=True))
		if mati := mati - dipakai:
			frappe.db.set_value("UOM", {"name": ("in", sorted(mati))}, "enabled", 0, update_modified=False)


def daftar_grup_barang(user=None) -> str:
	"""Item Group permission_query_conditions: lists and dropdowns leave out ERPNext's own groups while no item uses
	them (`GRUP_ERPNEXT`, in English or as the site's setup wizard translated them)."""
	nama = {n for g in GRUP_ERPNEXT for n in (g, frappe._(g, "id"))} - set(GRUP_BARANG)
	return (
		f"(`tabItem Group`.name not in ({', '.join(frappe.db.escape(n) for n in sorted(nama))})"
		" or exists (select 1 from `tabItem` i where i.item_group = `tabItem Group`.name))"
	)


def _pigmen() -> None:
	"""The PIGMEN template (`penjualan._pigmen`) on a site whose colours exist (Samuel's data or the sample data
	loaded), so a migrate brings it to a site loaded earlier. Writes nothing once it is right."""
	from erp_internal import master, penjualan
	from erp_internal.planning.kapasitas import ATRIBUT_WARNA

	if frappe.db.exists("Item Attribute", ATRIBUT_WARNA):
		penjualan._pigmen(master.Hasil())


def _varian() -> None:
	for field, nilai in PENGATURAN_VARIAN.items():
		if frappe.db.get_single_value("Item Variant Settings", field) != nilai:
			frappe.db.set_single_value("Item Variant Settings", field, nilai)


def _gudang_pabrik(company: str) -> None:
	"""The `GUDANG_PABRIK` warehouses under the company's root; every other unused one is disabled."""
	akar = frappe.db.get_value(
		"Warehouse", {"company": company, "is_group": 1, "parent_warehouse": ("is", "not set")}, "name"
	)
	milik = set()
	for nama in GUDANG_PABRIK:
		wh = gudang(company, nama)
		milik.add(wh)
		if not frappe.db.exists("Warehouse", wh):
			frappe.get_doc(
				{
					"doctype": "Warehouse",
					"warehouse_name": nama,
					"company": company,
					"parent_warehouse": akar,
					"is_group": 0,
				}
			).insert(ignore_permissions=True)
		elif frappe.db.get_value("Warehouse", wh, "disabled"):
			frappe.db.set_value("Warehouse", wh, "disabled", 0)

	pensiun = {gudang(company, nama) for nama in GUDANG_PENSIUN}
	for wh in frappe.get_all("Warehouse", {"company": company, "is_group": 0, "disabled": 0}, pluck="name"):
		# A warehouse with stock history stays; disabling it would hide stock that exists.
		if wh not in milik | pensiun and not frappe.db.exists("Stock Ledger Entry", {"warehouse": wh}):
			frappe.db.set_value("Warehouse", wh, "disabled", 1)
	for wh in pensiun:
		_pensiunkan_gudang(company, wh)


def _pensiunkan_gudang(company: str, wh: str) -> None:
	"""Disable `wh` and take it off the company's defaults. One that holds stock or serves an open Work Order stays."""
	if frappe.db.exists("Bin", {"warehouse": wh, "actual_qty": ("!=", 0)}) or frappe.db.exists(
		"Work Order",
		{"wip_warehouse": wh, "docstatus": 1, "status": ("not in", ("Completed", "Closed"))},
	):
		return
	if frappe.db.get_value("Company", company, "default_wip_warehouse") == wh:
		frappe.db.set_value("Company", company, "default_wip_warehouse", None)
	frappe.db.set_value("Warehouse", wh, "disabled", 1)


def _tata_form() -> None:
	"""Apply `TATA_FORM`: hide the unused fields and move the listed ones, writing only what differs."""
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	for doctype, tata in TATA_FORM.items():
		meta = frappe.get_meta(doctype)
		isi = [(f, "label", n, "Data") for f, n in tata.get("nama", {}).items()]
		isi += [(f, "in_list_view", 1, "Check") for f in tata.get("daftar", ())]
		isi += [(f, "in_list_view", 0, "Check") for f in tata.get("lepas", ())]
		isi += [(f, "default", n, "Text") for f, n in tata.get("bawaan", {}).items()]
		isi += [(f, "depends_on", n, "Code") for f, n in tata.get("syarat", {}).items()]
		for field, prop, nilai, jenis in isi:
			if meta.get_field(field).get(prop) != nilai:
				make_property_setter(doctype, field, prop, nilai, jenis, validate_fields_for_doctype=False)
		for field in tata.get("sembunyi", ()):
			if not meta.get_field(field).hidden:
				make_property_setter(doctype, field, "hidden", 1, "Check", validate_fields_for_doctype=False)
		for field in tata.get("cepat", ()):
			df = meta.get_field(field)
			for prop, nilai in (("hidden", 0), ("allow_in_quick_entry", 1)):
				if df.get(prop) != nilai:
					make_property_setter(
						doctype, field, prop, nilai, "Check", validate_fields_for_doctype=False
					)
		if "saring" in tata:
			for df in meta.fields:
				mau = int(df.fieldname in tata["saring"])
				if int(df.in_standard_filter or 0) != mau:
					make_property_setter(
						doctype,
						df.fieldname,
						"in_standard_filter",
						mau,
						"Check",
						validate_fields_for_doctype=False,
					)
		urutan = [f.fieldname for f in meta.fields]
		for field, setelah in tata.get("pindah", {}).items():
			urutan.remove(field)
			urutan.insert(urutan.index(setelah) + 1, field)
		if urutan != [f.fieldname for f in meta.fields]:
			make_property_setter(doctype, None, "field_order", json.dumps(urutan), "Data", for_doctype=True)
		frappe.clear_cache(doctype=doctype)


def _gudang_kirim() -> None:
	"""A Delivery Note must name its warehouse (Property Setter `reqd` on `set_warehouse`)."""
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	if not frappe.get_meta("Delivery Note").get_field("set_warehouse").reqd:
		make_property_setter(
			"Delivery Note", "set_warehouse", "reqd", "1", "Check", validate_fields_for_doctype=False
		)


def _bawaan() -> None:
	"""Defaults so nobody picks twice: a company's documents default to its Gudang Barang Jadi (v16 keeps the
	default warehouse on the Company, not in Stock Settings), and a user's only Company permission is their
	default."""
	for company in perusahaan():
		wh = gudang(company, "Gudang Barang Jadi")
		if (
			frappe.db.exists("Warehouse", wh)
			and frappe.db.get_value("Company", company, "default_warehouse") != wh
		):
			frappe.db.set_value("Company", company, "default_warehouse", wh)

	izin = {}
	for row in frappe.get_all("User Permission", {"allow": "Company"}, ["name", "user", "is_default"]):
		izin.setdefault(row.user, []).append(row)
	for rows in izin.values():
		if len(rows) == 1 and not rows[0].is_default:
			doc = frappe.get_doc("User Permission", rows[0].name)
			doc.is_default = 1
			doc.save(ignore_permissions=True)


def _alur_jual_beli() -> None:
	"""Order-first selling and buying, no negative stock, no stock journal entries, PPN templates."""
	for doctype, nilai in PENGATURAN_ALUR.items():
		doc = frappe.get_single(doctype)
		beda = {k: v for k, v in nilai.items() if doc.get(k) != v}
		if beda:
			doc.update(beda)
			doc.flags.ignore_mandatory = True
			doc.save(ignore_permissions=True)

	for company in perusahaan():
		for field, nilai in PENGATURAN_PERUSAHAAN.items():
			if frappe.db.get_value("Company", company, field) != nilai:
				frappe.db.set_value("Company", company, field, nilai)
		# ERPNext caches the perpetual flag per request (erpnext.is_perpetual_inventory_enabled).
		getattr(frappe.local, "enable_perpetual_inventory", {}).pop(company, None)

		for jenis, (judul, nama_akun) in PAJAK.items():
			akun = _akun_pajak(company, nama_akun)
			if akun:
				_template_pajak(company, TEMPLATE_PAJAK[jenis], judul, akun)


def _akun_pajak(company: str, nama: str) -> str | None:
	"""Get or create the tax account `"<nama> - <abbr>"` under the company's Duties and Taxes group."""
	akun = f"{nama} - {frappe.get_cached_value('Company', company, 'abbr')}"
	if frappe.db.exists("Account", akun):
		if frappe.db.get_value("Account", akun, "account_type") != "Tax":
			frappe.db.set_value("Account", akun, "account_type", "Tax")
		return akun

	induk = frappe.db.get_value(
		"Account", {"company": company, "account_name": INDUK_PAJAK, "is_group": 1}, "name"
	) or frappe.db.get_value(
		"Account", {"company": company, "account_type": "Tax", "is_group": 1}, "name", order_by="lft asc"
	)
	if not induk:
		# A chart without a tax group: leave the templates out rather than fail the migrate.
		frappe.log_error(
			f"No {INDUK_PAJAK} group in {company}; PPN accounts not created", "erp_internal setup"
		)
		return None
	frappe.get_doc(
		{
			"doctype": "Account",
			"account_name": nama,
			"parent_account": induk,
			"company": company,
			"account_type": "Tax",
			"tax_rate": TARIF_PPN,
			"is_group": 0,
		}
	).insert(ignore_permissions=True)
	return akun


def _template_pajak(company: str, doctype: str, judul: str, akun: str) -> None:
	"""Get or create a tax template with one On Net Total row at `TARIF_PPN`. A new template is not the
	default; an existing one keeps its `is_default`, set by hand only if the company becomes PKP."""
	baris = {"charge_type": "On Net Total", "account_head": akun, "description": judul, "rate": TARIF_PPN}
	if doctype == TEMPLATE_PAJAK["beli"]:
		baris.update({"category": "Total", "add_deduct_tax": "Add"})

	nama = f"{judul} - {frappe.get_cached_value('Company', company, 'abbr')}"
	if not frappe.db.exists(doctype, nama):
		frappe.get_doc(
			{"doctype": doctype, "title": judul, "company": company, "is_default": 0, "taxes": [baris]}
		).insert(ignore_permissions=True)
		return

	doc = frappe.get_doc(doctype, nama)
	kini = [(t.charge_type, t.account_head, t.rate) for t in doc.taxes]
	if kini != [(baris["charge_type"], akun, TARIF_PPN)]:
		doc.set("taxes", [baris])
		doc.save(ignore_permissions=True)


def _produksi() -> None:
	"""Work Orders default to the company's warehouses, and items to their group's warehouse."""
	doc = frappe.get_single("Manufacturing Settings")
	beda = {k: v for k, v in PENGATURAN_PRODUKSI.items() if doc.get(k) != v}
	if beda:
		doc.update(beda)
		doc.flags.ignore_mandatory = True
		doc.save(ignore_permissions=True)

	pabrik = perusahaan()
	for company in pabrik:
		for field, nama in GUDANG_PRODUKSI.items():
			wh = gudang(company, nama)
			if frappe.db.exists("Warehouse", wh) and frappe.db.get_value("Company", company, field) != wh:
				# db.set_value: Company's own save rebuilds its default accounts.
				frappe.db.set_value("Company", company, field, wh)

	for grup, nama in GUDANG_GRUP.items():
		if not frappe.db.exists("Item Group", grup):
			continue
		doc = frappe.get_doc("Item Group", grup)
		ubah = False
		for company in pabrik:
			wh = gudang(company, nama)
			if not frappe.db.exists("Warehouse", wh):
				continue
			baris = next((d for d in doc.item_group_defaults if d.company == company), None)
			if baris is None:
				doc.append("item_group_defaults", {"company": company, "default_warehouse": wh})
				ubah = True
			elif baris.default_warehouse != wh:
				baris.default_warehouse = wh
				ubah = True
		if ubah:
			doc.save(ignore_permissions=True)


def jam_shift(nama: str) -> float:
	"""The hours of factory shift `nama` (`SHIFT_PABRIK`), 0 for an unknown shift."""
	return float(dict(SHIFT_PABRIK).get(nama, 0))


def _bawaan_wo() -> None:
	"""BAWAAN_WO as Property Setter defaults on Work Order."""
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	meta = frappe.get_meta("Work Order")
	for field, nilai in BAWAAN_WO.items():
		if str(meta.get_field(field).default) != str(nilai):
			make_property_setter(
				"Work Order", field, "default", str(nilai), "Text", validate_fields_for_doctype=False
			)


def _harga_tersembunyi() -> None:
	"""HARGA_TERSEMBUNYI's fields on permlevel 1 (a Property Setter each)."""
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	for doctype, fields in HARGA_TERSEMBUNYI.items():
		meta = frappe.get_meta(doctype)
		for field in fields:
			if meta.get_field(field).permlevel != 1:
				make_property_setter(doctype, field, "permlevel", 1, "Int", validate_fields_for_doctype=False)


def _shift_pabrik() -> None:
	"""Production Entry's Shift choices: a blank, then the SHIFT_PABRIK names."""
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	pilihan = "\n".join(("", *(nama for nama, _jam in SHIFT_PABRIK)))
	if frappe.get_meta("Production Entry").get_field("shift").options != pilihan:
		make_property_setter(
			"Production Entry", "shift", "options", pilihan, "Text", validate_fields_for_doctype=False
		)


def _format_cetak() -> None:
	"""cetak.FORMAT_CETAK as the default print format of its DocTypes (a Property Setter)."""
	from frappe.custom.doctype.property_setter.property_setter import make_property_setter

	from erp_internal.cetak import FORMAT_CETAK

	for doctype, nama in FORMAT_CETAK.items():
		if frappe.db.exists("Print Format", nama) and frappe.get_meta(doctype).default_print_format != nama:
			make_property_setter(doctype, None, "default_print_format", nama, "Link", for_doctype=True)


def _alasan_reject() -> None:
	for nama in ALASAN_REJECT:
		if not frappe.db.exists("Reject Reason", nama):
			frappe.get_doc({"doctype": "Reject Reason", "reason_name": nama}).insert(ignore_permissions=True)


def _kategori_biaya() -> None:
	for nama in KATEGORI_BIAYA:
		if not frappe.db.exists("Expense Category", nama):
			frappe.get_doc({"doctype": "Expense Category", "category_name": nama}).insert(
				ignore_permissions=True
			)


def _group_shift() -> None:
	"""The Shift Calendar's groups (`jadwal_shift.GROUP`) when missing; their names are Admin's."""
	from erp_internal.jadwal_shift import GROUP

	for nama in GROUP:
		if not frappe.db.exists("Shift Group", nama):
			frappe.get_doc({"doctype": "Shift Group", "group_name": nama}).insert(ignore_permissions=True)


def _kantor() -> None:
	"""Attendance and leave: HR Settings, the Kantor shift, holiday lists, leave types."""
	doc = frappe.get_single("HR Settings")
	beda = {k: v for k, v in PENGATURAN_HR.items() if doc.get(k) != v}
	if beda:
		doc.update(beda)
		doc.flags.ignore_mandatory = True
		doc.save(ignore_permissions=True)

	_shift()

	tahun = getdate(today()).year
	for company in perusahaan():
		for tambah in TAHUN_LIBUR:
			pastikan_libur(company, tahun + tambah)
		daftar = nama_libur(company, tahun)
		if frappe.db.get_value("Company", company, "default_holiday_list") != daftar:
			# db.set_value: Company's own save rebuilds its default accounts.
			frappe.db.set_value("Company", company, "default_holiday_list", daftar)

	for nama, nilai in JENIS_CUTI.items():
		if not frappe.db.exists("Leave Type", nama):
			frappe.get_doc({"doctype": "Leave Type", "leave_type_name": nama, **nilai}).insert(
				ignore_permissions=True
			)
			continue
		doc = frappe.get_doc("Leave Type", nama)
		beda = {k: v for k, v in nilai.items() if doc.get(k) != v}
		if beda:
			doc.update(beda)
			doc.save(ignore_permissions=True)


def _shift() -> None:
	nama = SHIFT_KANTOR["name"]
	nilai = {k: v for k, v in SHIFT_KANTOR.items() if k != "name"}
	mulai = frappe.conf.get("erp_mulai_absen")
	if not frappe.db.exists("Shift Type", nama):
		frappe.get_doc(
			{"doctype": "Shift Type", "name": nama, **nilai, "process_attendance_after": mulai or today()}
		).insert(ignore_permissions=True)
		return

	doc = frappe.get_doc("Shift Type", nama)
	beda = {k: v for k, v in nilai.items() if not _sama(doc.get(k), v)}
	if mulai and getdate(doc.process_attendance_after) != getdate(mulai):
		beda["process_attendance_after"] = mulai
	if not beda:
		return
	doc.update(beda)
	try:
		doc.save(ignore_permissions=True)
	except frappe.ValidationError:
		# HRMS refuses a new start time while check-ins wait for attendance; the next migrate retries.
		frappe.log_error(f"Shift {nama} not updated: {sorted(beda)}", "erp_internal setup")


def _sama(kini, nilai) -> bool:
	"""Whether a stored value equals a SHIFT_KANTOR value (times are stored as timedeltas)."""
	if isinstance(nilai, str) and nilai.count(":") == 2:
		return kini is not None and get_time(kini) == get_time(nilai)
	if isinstance(nilai, int):
		return cint(kini) == nilai
	return kini == nilai


def nama_libur(company: str, tahun: int) -> str:
	"""The company's Holiday List for `tahun`: `"Libur <abbr> <tahun>"`."""
	return f"Libur {frappe.get_cached_value('Company', company, 'abbr')} {tahun}"


def pastikan_libur(company: str, tahun: int) -> str:
	"""Get or create the company's Holiday List for `tahun`, with the LIBUR_MINGGUAN weekly offs, and its
	submitted Holiday List Assignment from 1 January. An existing list is left as HR keeps it."""
	nama = nama_libur(company, tahun)
	awal = date(tahun, 1, 1)
	if not frappe.db.exists("Holiday List", nama):
		doc = frappe.get_doc(
			{
				"doctype": "Holiday List",
				"holiday_list_name": nama,
				"from_date": awal,
				"to_date": date(tahun, 12, 31),
			}
		)
		for hari in LIBUR_MINGGUAN:
			doc.weekly_off = hari
			doc.get_weekly_off_dates()
		doc.insert(ignore_permissions=True)

	# One submitted assignment per company and start date (HRMS refuses a second one); HR's own stays.
	if not frappe.db.exists(
		"Holiday List Assignment", {"assigned_to": company, "from_date": awal, "docstatus": 1}
	):
		hla = frappe.get_doc(
			{
				"doctype": "Holiday List Assignment",
				"applicable_for": "Company",
				"assigned_to": company,
				"holiday_list": nama,
				"from_date": awal,
			}
		)
		hla.flags.ignore_permissions = True
		hla.insert()
		hla.submit()
	return nama


def _proyek() -> None:
	"""The Activity Types of a timesheet, without rates, the extra rights of IZIN_TAMBAHAN, and IZIN_DICABUT's
	rows gone."""
	for nama in JENIS_KEGIATAN:
		if not frappe.db.exists("Activity Type", nama):
			frappe.get_doc(
				{"doctype": "Activity Type", "activity_type": nama, "costing_rate": 0, "billing_rate": 0}
			).insert(ignore_permissions=True)
			continue
		tarif = frappe.db.get_value("Activity Type", nama, ["costing_rate", "billing_rate", "disabled"])
		if any(tarif):
			frappe.db.set_value("Activity Type", nama, {"costing_rate": 0, "billing_rate": 0, "disabled": 0})

	from frappe.permissions import add_permission, setup_custom_perms, update_permission_property

	for doctype, peran, level, hak in IZIN_TAMBAHAN:
		syarat = {"parent": doctype, "role": peran, "permlevel": level, "if_owner": 0}
		for h in hak:
			if frappe.db.get_value("Custom DocPerm", syarat, h):
				continue
			setup_custom_perms(doctype)  # first time: copies ERPNext's rules, then ours are added
			if not frappe.db.exists("Custom DocPerm", syarat):
				add_permission(doctype, peran, level)
			update_permission_property(doctype, peran, level, h, 1)

	_cabut_izin()


def _cabut_izin() -> None:
	"""IZIN_DICABUT: clear exactly the listed rights on those Custom DocPerm rows, and delete a row only when no
	right is left on it (a right set by someone else stays). Frappe has no remove_permission helper."""
	from frappe.permissions import rights

	for doctype, peran, level, hak in IZIN_DICABUT:
		for baris in frappe.get_all(
			"Custom DocPerm", {"parent": doctype, "role": peran, "permlevel": level}, ["name", *rights]
		):
			if not any(baris[h] for h in hak):
				continue
			if any(baris[r] for r in rights if r not in hak):
				frappe.db.set_value("Custom DocPerm", baris.name, dict.fromkeys(hak, 0))
			else:
				frappe.db.delete("Custom DocPerm", baris.name)
			frappe.clear_cache(doctype=doctype)
