"""Site setup on every migrate: locale, the company marker, item groups, UOMs, warehouses and the office."""

import os

import frappe
from frappe.core.doctype.navbar_settings.navbar_settings import get_app_logo
from frappe.tests import IntegrationTestCase
from frappe.utils import getdate, today

from erp_internal.setup import (
	GRUP_BARANG,
	GUDANG_PABRIK,
	LOGO,
	MEREK,
	PENGATURAN_SISTEM,
	SATUAN,
	TATA_FORM,
	daftar_grup_barang,
	gudang,
	nama_libur,
	pastikan_setup,
	perusahaan,
)
from erp_internal.tests.utils import buat_barang, buat_pengguna, buat_perusahaan


class TestSetup(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")

	def test_pengaturan_indonesia(self):
		for field, nilai in PENGATURAN_SISTEM.items():
			self.assertEqual(frappe.db.get_single_value("System Settings", field), nilai, field)
		self.assertEqual(frappe.db.get_single_value("Website Settings", "disable_signup"), 1)
		self.assertEqual(
			frappe.db.get_single_value("OAuth Settings", "enable_dynamic_client_registration"), 0
		)

	def test_merek(self):
		# The Delta Anugrah mark on login, Apps screen, splash and favicon; each file is in public/.
		self.assertEqual(frappe.db.get_single_value("System Settings", "app_name"), "Delta Anugrah")
		for doctype, nilai in MEREK.items():
			for field, isi in nilai.items():
				self.assertEqual(frappe.db.get_single_value(doctype, field), isi, f"{doctype}.{field}")
				if isi.startswith("/assets/erp_internal/"):
					berkas = frappe.get_app_path(
						"erp_internal", "public", isi.removeprefix("/assets/erp_internal/")
					)
					self.assertTrue(os.path.isfile(berkas), berkas)
		self.assertEqual(get_app_logo(), LOGO)

		# A rerun saves nothing: the singles keep their modified stamp.
		sebelum = {dt: frappe.db.get_single_value(dt, "modified") for dt in MEREK}
		pastikan_setup()
		self.assertEqual({dt: frappe.db.get_single_value(dt, "modified") for dt in MEREK}, sebelum)

	def test_gudang_pabrik(self):
		aktif = frappe.get_all(
			"Warehouse", {"company": self.pabrik, "is_group": 0, "disabled": 0}, pluck="warehouse_name"
		)
		self.assertEqual(set(aktif), set(GUDANG_PABRIK))
		self.assertEqual(gudang(self.pabrik, "Gudang Barang Jadi"), "Gudang Barang Jadi - _UP")

	def test_gudang_pluit(self):
		wh = gudang(self.pabrik, "Gudang Pluit")
		self.assertEqual(frappe.db.get_value("Warehouse", wh, ["disabled", "is_group"]), (0, 0))

	def test_gudang_pensiun(self):
		# Disabled and off the company's defaults; one that still holds stock stays as it is.
		from erp_internal.setup import _gudang_pabrik

		wh = gudang(self.pabrik, "Gudang Produksi")
		if not frappe.db.exists("Warehouse", wh):
			frappe.get_doc(
				{"doctype": "Warehouse", "warehouse_name": "Gudang Produksi", "company": self.pabrik}
			).insert()
		barang = buat_barang("_UJI-PENSIUN", "Bahan Baku")
		isi = frappe.get_doc({"doctype": "Bin", "item_code": barang, "warehouse": wh}).insert()
		for qty, disabled, bawaan in ((5, 0, wh), (0, 1, None)):
			frappe.db.set_value("Warehouse", wh, "disabled", 0)
			frappe.db.set_value("Company", self.pabrik, "default_wip_warehouse", wh)
			isi.db_set("actual_qty", qty)
			_gudang_pabrik(self.pabrik)
			self.assertEqual(frappe.db.get_value("Warehouse", wh, "disabled"), disabled, qty)
			self.assertEqual(
				frappe.db.get_value("Company", self.pabrik, "default_wip_warehouse"), bawaan, qty
			)

	def test_satu_perusahaan_dapat_semua(self):
		# One company gets the factory and the office (Samuel, 2026-10-28): warehouses and production
		# defaults, and this year's holiday list.
		self.assertEqual(
			frappe.db.get_value("Company", self.pabrik, "default_fg_warehouse"),
			gudang(self.pabrik, "Gudang Barang Jadi"),
		)
		self.assertEqual(
			frappe.db.get_value("Company", self.pabrik, "default_holiday_list"),
			nama_libur(self.pabrik, getdate(today()).year),
		)

	def test_grup_satuan_dan_penanda(self):
		self.assertTrue(all(frappe.db.exists("Item Group", g) for g in GRUP_BARANG))
		self.assertTrue(all(frappe.db.exists("UOM", s) for s in SATUAN))
		self.assertIn(self.pabrik, perusahaan())

	def test_dropdown_dan_filter_ringkas(self):
		"""Abel 2026-12-30: dropdowns that search, a few quick filters, and a stock report that opens at once."""
		self.assertEqual(frappe.db.get_default("enable_combobox_link_field"), "1")
		for doctype, tata in TATA_FORM.items():
			if "saring" in tata:
				ada = {f.fieldname for f in frappe.get_meta(doctype).fields if f.in_standard_filter}
				self.assertEqual(ada, set(tata["saring"]), doctype)
		self.assertEqual(frappe.db.get_value("Report", "Stock Balance", "prepared_report"), 0)

	def test_satuan_erpnext_disembunyikan(self):
		"""The unit list holds the factory's units; one in use, or switched on again by hand, stays."""
		for nama in SATUAN:
			self.assertEqual(frappe.db.get_value("UOM", nama, "enabled"), 1, nama)
		# A disabled default stops every BOM and Work Order ("Unit of Measure Nos is disabled").
		self.assertEqual(frappe.db.get_value("UOM", frappe.db.get_default("stock_uom"), "enabled"), 1)
		if not frappe.db.exists("UOM", "Acre"):
			self.skipTest("this site has no ERPNext units")
		self.assertEqual(frappe.db.get_value("UOM", "Acre", "enabled"), 0)
		acre = frappe.get_doc("UOM", "Acre")
		acre.enabled = 1
		acre.save()
		pastikan_setup()
		self.assertEqual(frappe.db.get_value("UOM", "Acre", "enabled"), 1)

	def test_grup_erpnext_disembunyikan(self):
		"""ERPNext's own item groups leave the dropdown while no item uses them; the factory's stay."""
		terlihat = set(
			frappe.db.sql(f"select name from `tabItem Group` where {daftar_grup_barang()}", pluck=True)
		)
		self.assertLessEqual(set(GRUP_BARANG), terlihat)
		kosong = frappe.db.sql(
			"""select g.name from `tabItem Group` g where g.name in ('Products', 'Raw Material', 'Services')
			and not exists (select 1 from `tabItem` i where i.item_group = g.name)""",
			pluck=True,
		)
		self.assertFalse(set(kosong) & terlihat)

	def test_perusahaan_lain_dibiarkan(self):
		# A company without erp_aktif (ERPNext's own test companies) gets nothing from setup.
		if not frappe.db.exists("Company", "_Uji Lain"):
			frappe.get_doc(
				{
					"doctype": "Company",
					"company_name": "_Uji Lain",
					"abbr": "_UL",
					"country": "Indonesia",
					"default_currency": "IDR",
					"create_chart_of_accounts_based_on": "Standard Template",
					"chart_of_accounts": "Standard",
				}
			).insert(ignore_permissions=True)
		pastikan_setup()
		self.assertNotIn("_Uji Lain", perusahaan())
		self.assertFalse(frappe.db.exists("Warehouse", gudang("_Uji Lain", "Gudang Barang Jadi")))
		self.assertFalse(frappe.db.get_value("Company", "_Uji Lain", "default_holiday_list"))

	def test_idempoten(self):
		def hitung():
			return {
				dt: frappe.db.count(dt)
				for dt in (
					"Warehouse",
					"Item Group",
					"UOM",
					"Custom Field",
					"Shift Type",
					"Holiday List",
					"Holiday List Assignment",
					"Leave Type",
					"Reject Reason",
					"Shift Group",
					"Property Setter",
				)
			}

		sebelum = hitung()
		pastikan_setup()
		pastikan_setup()
		self.assertEqual(hitung(), sebelum)

	def test_gudang_bawaan(self):
		# Documents of a factory default to its finished-goods warehouse.
		self.assertEqual(
			frappe.db.get_value("Company", self.pabrik, "default_warehouse"),
			gudang(self.pabrik, "Gudang Barang Jadi"),
		)

	def test_izin_perusahaan_jadi_bawaan(self):
		# A user's only Company permission becomes their default, so nobody picks the company twice.
		u = buat_pengguna("_uji.bawaan@example.com", None, None, None)
		frappe.db.delete("User Permission", {"user": u})
		izin = frappe.get_doc(
			{
				"doctype": "User Permission",
				"user": u,
				"allow": "Company",
				"for_value": self.pabrik,
				"is_default": 0,
			}
		).insert(ignore_permissions=True)
		pastikan_setup()
		self.assertEqual(frappe.db.get_value("User Permission", izin.name, "is_default"), 1)
