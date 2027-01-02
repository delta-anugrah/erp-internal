app_name = "erp_internal"
app_title = "ERP Internal"
app_publisher = "Abel"
app_description = "ERP for the plastic factory and the office"
app_email = "marcoabel25@gmail.com"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "erp_internal",
# 		"logo": "/assets/erp_internal/logo.png",
# 		"title": "ERP Internal",
# 		"route": "/erp_internal",
# 		"has_permission": "erp_internal.api.permission.has_app_permission",
# 	}
# ]

# The Production Floor page gets its own Apps screen tile (Abel, 2026-10-29: "production floor di desk"). It has no
# dock, so it opens its route; `tampilan.saring_aplikasi` keeps it, and `boleh_buka` shows it only to who may open
# the page. erpnext's tile is 1, hrms's 2.
add_to_apps_screen = [
	{
		"name": "erp_internal",
		"logo": "/assets/erp_internal/images/aplikasi-lantai.svg",
		"title": "Production Floor",
		# The shell in the URL: from the Apps screen no sidebar is on screen, and Frappe kept the user's home
		# shell (/desk/accounts/production-floor). Every profile has Manufacturing.
		"route": "/desk/manufacturing/production-floor",
		"has_permission": "erp_internal.production_floor.boleh_buka",
		"sequence_id": 3,
	}
]

# The dock, the rail down the left of the desk, is a document rather than a hook. Author it in
# Manage Dock on a developer-mode site and press Export to App, and it is written to
# `erp_internal/dock/erp_internal/erp_internal.json` for git to carry. An app that ships none has no
# rail: its sidebar gets a switcher in the header instead.
#
# A companion app, one that extends a host app rather than standing on its own, says so with
# `mount_on` on that same record, and its entries are appended to the host's rail. Mounting keeps
# the companion off the apps screen, so it takes precedence over any add_to_apps_screen above.

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# A bundle, not a plain /assets path: its built name carries a hash, so a browser never pairs an old copy with new JS.
app_include_css = "erp_internal.bundle.css"  # public/css: avatar cursor, sidebar fold arrow, our pages
app_include_js = "erp_internal.bundle.js"  # public/js: language, menu, version, no-email (surel.js)

# The app version under the login card (erp_internal/versi.py; Desk shows it in the Settings dialog, public/js/versi.js),
# and without email no "Forgot password?" (erp_internal/surel.py).
# The training site's notice, or the way back to the real login page (erp_internal/latihan.py).
update_website_context = [
	"erp_internal.versi.di_login",
	"erp_internal.surel.di_login",
	"erp_internal.latihan.di_login",
]

# include js, css files in header of web template
# web_include_css = "/assets/erp_internal/css/erp_internal.css"
# web_include_js = "/assets/erp_internal/js/erp_internal.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "erp_internal/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# Frappe's Download Backups page (Super Admin): no emailed files backup, plus the PC backup installer (cadangan_pc.py).
page_js = {"backups": "public/js/backups.js"}

# include js in doctype views
# The "Fill from History" button (planning/forecast.py); "Record Output" on a Work Order (Production Entry).
doctype_js = {
	"Sales Forecast": "public/js/sales_forecast.js",
	"Work Order": "public/js/work_order.js",
	"Sales Order": "public/js/sales_order.js",  # price by machine, proposed PO number
	"Purchase Order": "public/js/purchase_order.js",  # proposed PO number, PPN % (beli.py)
	"Purchase Receipt": "public/js/purchase_receipt.js",  # Rejected Warehouse beside a rejected quantity
	"Customer": "public/js/customer.js",  # only selling price lists to pick from
	"User": "public/js/user.js",  # no email: no Reset Password, Create User Email, Send Welcome Email (surel.py)
}

# Training mode (latihan.py): a ticked account's ticket at sign-in, its use on the training site, the way out.
on_login = "erp_internal.latihan.masuk"
on_logout = "erp_internal.latihan.keluar"
auth_hooks = ["erp_internal.latihan.tiket"]

doctype_list_js = {
	"Delivery Note": "public/js/delivery_note_list.js",  # one invoice for the ticked notes
	"Stock Entry": "public/js/stock_entry_list.js",  # "Send to Gudang Pluit"
	"Sales Invoice": "public/js/sales_invoice_list.js",  # "Tanda Terima" for the ticked invoices
}

# proyek.py: an employee submits only their own timesheet (IZIN_TAMBAHAN gives the Employee role submit).
# pengguna.py: an Admin hands out only Admin and Produksi roles and leaves Super Admin accounts alone.
doc_events = {
	# lini.py: the line (EPP or Pola Plastik) of a record; runs after the DocType's own handlers, returns at once on others.
	"*": {
		"before_validate": "erp_internal.lini.isi",
		"before_update_after_submit": "erp_internal.lini.isi",
	},
	"Timesheet": {"before_submit": "erp_internal.proyek.cek_pemilik_timesheet"},
	# forecast.py: the hidden Parent Warehouse is always the company's top group.
	"Sales Forecast": {"before_validate": "erp_internal.planning.forecast.isi_gudang"},
	# pengiriman.py: every Delivery Note line ships from the note's warehouse.
	"Delivery Note": {"validate": "erp_internal.pengiriman.ikut_gudang"},
	# pengiriman.py: an invoice made from one Delivery Note has its number.
	"Sales Invoice": {"autoname": "erp_internal.pengiriman.nomor_invoice"},
	# production_floor.py: the Production Floor page refreshes the machine that changed. Work Order uses on_change:
	# ERPNext sets produced_qty and status with db_set, which runs only before_change/on_change, and on_change also
	# runs after save, submit, cancel and update-after-submit. Workstation keeps on_update: Job Card writes its status
	# with db.set_value (no event at all), which the page's poll catches.
	"Workstation": {"on_update": "erp_internal.production_floor.siarkan"},
	# kapasitas.py: a pigment's ratio and a Packing row's pieces are above 0; a pigment, a packing item's state or
	# a product's Packing rows changed rebuilds the capacity BOMs.
	"Item": {
		"before_insert": "erp_internal.beli.barang_jadi",  # made, not bought
		"validate": [
			"erp_internal.planning.kapasitas.cek_pigmen",
			"erp_internal.planning.kapasitas.cek_kemasan",
		],
		"on_update": ["erp_internal.planning.kapasitas.item_berubah", "erp_internal.lini.barang_berubah"],
	},
	"Work Order": {
		"on_change": "erp_internal.production_floor.siarkan",
		# before_validate, not validate: ERPNext builds the required items in validate, from the BOM then set.
		"before_validate": [
			"erp_internal.seal_cap.mesin_dari_so",
			"erp_internal.planning.kapasitas.pilih_bom",
			"erp_internal.planning.kapasitas.satuan_barang",
		],
		"validate": [
			"erp_internal.planning.kapasitas.mesin_aktif",
			"erp_internal.planning.kapasitas.mesin_terdaftar",
		],
		"before_update_after_submit": [
			"erp_internal.planning.kapasitas.kunci_mesin",
			"erp_internal.planning.kapasitas.mesin_aktif",
			"erp_internal.planning.kapasitas.mesin_terdaftar",
		],
	},
	"User": {
		"before_insert": "erp_internal.surel.user_baru",  # no welcome mail while there is no email
		"before_validate": ["erp_internal.pengguna.cek_user_awal", "erp_internal.pengguna.profil_modul"],
		"validate": ["erp_internal.pengguna.cek_user", "erp_internal.latihan.cek_user"],
		"on_update": "erp_internal.latihan.user_berubah",
	},
	"Has Role": {
		"before_insert": "erp_internal.pengguna.cek_peran",
		"validate": "erp_internal.pengguna.cek_peran",
	},
	# Output only through a Production Entry (no Finish from the Work Order but for System Manager), and its
	# own stock entries cancelled only through it.
	"Stock Entry": {
		"validate": "erp_internal.planning.doctype.production_entry.production_entry.cek_stock_entry",
		"before_cancel": "erp_internal.planning.doctype.production_entry.production_entry.cek_stock_entry",
		# lampiran.py: only a Material Receipt needs its real document attached.
		"before_submit": "erp_internal.lampiran.cek_lampiran",
	},
	# lampiran.py: the photo or scan of a paper document is attached before submit. One entry per DocType of
	# `lampiran.WAJIB_LAMPIRAN` (`test_lampiran.test_hook_per_tabel` keeps the two in step).
	# seal_cap.py: a Seal Cap line's price follows its machine.
	"Sales Order": {
		"before_validate": "erp_internal.seal_cap.harga_mesin",
		"before_update_after_submit": "erp_internal.seal_cap.harga_terkunci",
		"before_submit": "erp_internal.lampiran.cek_lampiran",
	},
	# beli.py: the number, the PPN row and the date the short form leaves out.
	"Purchase Order": {
		"before_validate": "erp_internal.beli.siapkan",
		"before_submit": "erp_internal.lampiran.cek_lampiran",
	},
	"Purchase Receipt": {"before_submit": "erp_internal.lampiran.cek_lampiran"},
	"Purchase Invoice": {"before_submit": "erp_internal.lampiran.cek_lampiran"},
	"Payment Entry": {"before_submit": "erp_internal.lampiran.cek_lampiran"},
	"Expense Entry": {"before_submit": "erp_internal.lampiran.cek_lampiran"},
}
has_permission = {"User": "erp_internal.pengguna.boleh_ubah"}
permission_query_conditions = {
	"User": "erp_internal.pengguna.daftar_user",
	"Role Profile": "erp_internal.pengguna.daftar_profil_peran",
	"Module Profile": "erp_internal.pengguna.daftar_profil_modul",
	"Item Group": "erp_internal.setup.daftar_grup_barang",
}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_kanban_js = {"doctype" : "public/js/doctype_kanban.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "erp_internal/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# Login opens Beranda (page `beranda`); a bare /desk goes there too (public/js/menu_samping.js).
role_home_page = {"ERP Admin": "desk/beranda", "ERP User": "desk/beranda"}

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# cetak.py: the long Indonesian date of the PO print formats (templates/po_samuel.html).
jinja = {
	"methods": [
		f"erp_internal.cetak.{f}"
		for f in (
			"tanggal_panjang",
			"angka_cetak",
			"terbilang",
			"baris_alamat",
			"nomor_pesanan",
			"isi_kemasan_cetak",
		)
	]
	+ ["erp_internal.kertas.halaman_kertas"],
}

# Sidebar header menu (Navbar Settings rows)
# ------------------------------------------
# The language switch: one row shows, naming the other language. `frappe.boot.lang` is the user's own.
# Frappe v16.53 lists these Navbar Settings rows in the sidebar header's menu (the module name, top left).
standard_navbar_items = [
	{
		"item_label": "Bahasa Indonesia",
		"item_type": "Action",
		"action": "erp_internal.ganti_bahasa('id')",
		"is_standard": 1,
		"condition": "eval: frappe.boot.lang !== 'id'",
		"icon": "languages",
	},
	{
		"item_label": "English",
		"item_type": "Action",
		"action": "erp_internal.ganti_bahasa('en')",
		"is_standard": 1,
		"condition": "eval: frappe.boot.lang === 'id'",
		"icon": "languages",
	},
]

# Installation
# ------------

# before_install = "erp_internal.install.before_install"
# Site setup, re-applied on every install and migrate (erp_internal/setup.py).
# Hide an Apps screen tile whose app has nothing on this user's rail (tampilan.saring_aplikasi), then put our
# mark and names on the tiles and the rail's top slot (tampilan.merek_aplikasi).
extend_bootinfo = [
	"erp_internal.tampilan.saring_aplikasi",
	"erp_internal.tampilan.merek_aplikasi",
	"erp_internal.tampilan.menu_samping",
	"erp_internal.beranda.boot",
	"erp_internal.lini.boot",  # erp_lini: the line worked in, and its menu (public/js/lini.js)
	"erp_internal.tampilan.saring_modul_mati",
	"erp_internal.lampiran.boot",
	"erp_internal.asisten.boot",  # erp_asisten: the chat bubble (public/js/asisten.js)
	"erp_internal.surel.boot",  # erp_tanpa_email: public/js/surel.js hides what needs email
	"erp_internal.latihan.boot",  # erp_latihan: the training site's sign (public/js/latihan.js)
]

# Frappe's workspace writes answer with a fresh `app_data` that skips extend_bootinfo; ours run Frappe's and then
# the same two layers on the reply (erp_internal/ruang_kerja.py).
override_whitelisted_methods = {
	f"frappe.desk.doctype.workspace.workspace.{m}": f"erp_internal.ruang_kerja.{m}"
	for m in ("new_page", "update_workspace_settings", "delete_page", "set_workspace_module")
} | {
	"frappe.desk.page.workspace_restore.workspace_restore.restore_workspace_edits": (
		"erp_internal.ruang_kerja.restore_workspace_edits"
	),
	# harga_daerah.py: a line keeps no old price when the customer or the unit changes.
	# beli.py: a purchase line without a listed price starts at the last one paid.
	"erpnext.stock.get_item_details.get_item_details": "erp_internal.beli.get_item_details",
	"erpnext.stock.get_item_details.apply_price_list": "erp_internal.harga_daerah.apply_price_list",
	# The Employee form asks for Salary Structure, which the Payroll lock refuses.
	# lini.py: the Line filter of ERPNext's stock reports.
	"frappe.desk.query_report.run": "erp_internal.lini.run",
	"frappe.desk.query_report.export_query": "erp_internal.lini.export_query",
	"hrms.overrides.employee_master.get_assignable_masters": "erp_internal.tampilan.master_karyawan",
}

after_install = "erp_internal.setup.pastikan_setup"
after_migrate = "erp_internal.setup.pastikan_setup"
# The wizard, filled by make or in the browser: our company, the wizard's account as Super Admin, Samuel's data once.
setup_wizard_complete = "erp_internal.wizard.selesai"

# Frappe runs only the tested app's before_tests: complete the test site's wizard (HRMS's own hook,
# which also runs ERPNext's setup), then our setup.
before_tests = "erp_internal.tests.utils.sebelum_tes"

# Uninstallation
# ------------

# before_uninstall = "erp_internal.uninstall.before_uninstall"
# after_uninstall = "erp_internal.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "erp_internal.utils.before_app_install"
# after_app_install = "erp_internal.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "erp_internal.utils.before_app_uninstall"
# after_app_uninstall = "erp_internal.utils.after_app_uninstall"

# Build
# ------------------
# To hook into the build process

# after_build = "erp_internal.build.after_build"

# To hook into the build process of other apps
# The list of apps being built is passed as an argument

# after_app_build = "erp_internal.build.after_app_build"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "erp_internal.notifications.get_notification_config"

# Awesome Bar
# -----------
# Extra search results: list of dicts with label, description, route, index.
# route: ["List", "ToDo"], "/desk/docs/some/page", or "https://example.com"
# awesomebar_search = ["erp_internal.search.awesomebar_results"]

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"erp_internal.tasks.all"
# 	],
# 	"daily": [
# 		"erp_internal.tasks.daily"
# 	],
# 	"hourly": [
# 		"erp_internal.tasks.hourly"
# 	],
# 	"weekly": [
# 		"erp_internal.tasks.weekly"
# 	],
# 	"monthly": [
# 		"erp_internal.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "erp_internal.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
extend_doctype_class = {
	"Sales Order": "erp_internal.pesanan.SalesOrder",  # an order may have no delivery date
	"Purchase Order": "erp_internal.beli.PurchaseOrder",  # a line without a listed price starts at the last one paid
}

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "erp_internal.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "erp_internal.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["erp_internal.utils.before_request"]
# after_request = ["erp_internal.utils.after_request"]

# Job Events
# ----------
# before_job = ["erp_internal.utils.before_job"]
# after_job = ["erp_internal.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"erp_internal.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []
