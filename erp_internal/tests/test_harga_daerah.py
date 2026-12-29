"""Prices per region or customer: the customer's list fills a document, what it lacks takes the normal price, also after
the customer or the unit changes; the page's writes and who may do them."""

import json

import frappe
from erpnext.accounts.party import get_party_details
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, today

from erp_internal.harga_daerah import apply_price_list, create_list, get_data, save_price, set_customers
from erp_internal.seal_cap import TEMPLATE
from erp_internal.setup import gudang
from erp_internal.tampilan import ADMIN, PRODUKSI
from erp_internal.tests.utils import (
	buat_barang,
	buat_pelanggan,
	buat_pengguna,
	buat_perusahaan,
	daftar_harga,
	tahun_fiskal,
)

NORMAL, BANDUNG = "_Uji Harga Normal", "_Uji Harga Bandung"


class TestHargaDaerah(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		tahun_fiskal(frappe.utils.getdate(today()))
		cls.pabrik = buat_perusahaan("_Uji Pabrik", "_UP")
		cls.ember = buat_barang("_UJI-EMBER", "Barang Jadi")
		cls.baskom = buat_barang("_UJI-BASKOM", "Barang Jadi")
		cls.pelanggan = buat_pelanggan("_Uji Pelanggan Bandung")
		cls.biasa = buat_pelanggan("_Uji Pelanggan Biasa")
		daftar_harga(NORMAL, jual=True)
		for item in (cls.ember, cls.baskom):
			doc = frappe.get_doc("Item", item)
			if not any(u.uom == "Lusin" for u in doc.uoms):
				doc.append("uoms", {"uom": "Lusin", "conversion_factor": 12})
				doc.save()

	def setUp(self):
		self.addCleanup(frappe.set_user, "Administrator")
		frappe.db.savepoint("uji_harga")
		self.addCleanup(frappe.db.rollback, save_point="uji_harga")
		frappe.db.set_single_value("Selling Settings", "selling_price_list", NORMAL)
		frappe.db.delete("Item Price", {"price_list": ("in", [NORMAL, BANDUNG])})
		self.satuan = frappe.db.get_value("Item", self.ember, "stock_uom")
		for item, uom, harga in (
			(self.ember, self.satuan, 1000),
			(self.ember, "Lusin", 11000),
			(self.baskom, self.satuan, 2000),
		):
			frappe.get_doc(
				{
					"doctype": "Item Price",
					"price_list": NORMAL,
					"item_code": item,
					"uom": uom,
					"price_list_rate": harga,
				}
			).insert().db_set("valid_from", None)
		if not frappe.db.exists("Price List", BANDUNG):
			create_list(BANDUNG)
		set_customers(BANDUNG, json.dumps([self.pelanggan]))

	def pesanan(self, pelanggan: str, **lain):
		# The form takes the price list from the customer (get_party_details), as here.
		so = frappe.get_doc(
			{
				"doctype": "Sales Order",
				"company": self.pabrik,
				"customer": pelanggan,
				"selling_price_list": get_party_details(
					pelanggan,
					party_type="Customer",
					company=self.pabrik,
					doctype="Sales Order",
					price_list=NORMAL,
				).selling_price_list,
				"transaction_date": add_days(today(), -30),
				"delivery_date": today(),
				"set_warehouse": gudang(self.pabrik, "Gudang Barang Jadi"),
				"items": [{"item_code": i, "qty": 1} for i in (self.ember, self.baskom)],
				**lain,
			}
		).insert()
		return so.selling_price_list, [i.price_list_rate for i in so.items]

	def test_terisi_sendiri(self):
		save_price(BANDUNG, json.dumps([self.ember]), self.satuan, "1500")
		# An order dated before the price was typed gets it too; an item without a price here: the normal one.
		self.assertEqual(self.pesanan(self.pelanggan), (BANDUNG, [1500, 2000]))
		self.assertEqual(self.pesanan(self.biasa), (NORMAL, [1000, 2000]))
		# Emptied: the normal price again, and nothing copied into the list by itself.
		save_price(BANDUNG, json.dumps([self.ember]), self.satuan, "")
		self.assertEqual(self.pesanan(self.pelanggan), (BANDUNG, [1000, 2000]))
		self.assertEqual(frappe.db.count("Item Price", {"price_list": BANDUNG}), 0)

	def test_ganti_pelanggan_atau_satuan(self):
		save_price(BANDUNG, json.dumps([self.ember]), self.satuan, "1500")
		ctx = {
			"doctype": "Sales Order",
			"company": self.pabrik,
			"customer": self.pelanggan,
			"currency": "IDR",
			"conversion_rate": 1,
			"selling_price_list": BANDUNG,
			"price_list": BANDUNG,
			"price_list_currency": "IDR",
			"plc_conversion_rate": 1,
			"transaction_date": today(),
			"items": [
				{
					"doctype": "Sales Order Item",
					"name": n,
					"item_code": i,
					"qty": 1,
					"uom": u,
					"stock_uom": self.satuan,
				}
				for n, i, u in (("a", self.ember, self.satuan), ("b", self.baskom, self.satuan))
			],
		}
		harga = lambda: [c.get("price_list_rate") for c in apply_price_list(json.dumps(ctx))["children"]]  # noqa: E731
		self.assertEqual(harga(), [1500, 2000])
		del ctx["selling_price_list"]  # as the form asks
		self.assertEqual(harga(), [1500, 2000])
		ctx |= {"selling_price_list": NORMAL, "price_list": NORMAL}
		self.assertEqual(harga(), [1000, 2000])
		self.assertEqual(
			frappe.get_hooks("override_whitelisted_methods")[
				"erpnext.stock.get_item_details.apply_price_list"
			],
			["erp_internal.harga_daerah.apply_price_list"],
		)

	def test_halaman(self):
		data = get_data()
		self.assertIn(BANDUNG, data["daftar"])
		self.assertNotIn(NORMAL, data["daftar"])
		self.assertEqual(data["baris"], [])
		save_price(BANDUNG, json.dumps([self.ember]), "Lusin", "12000.5")
		data = get_data(BANDUNG)
		self.assertEqual([p.name for p in data["pelanggan"]], [self.pelanggan])
		baris = {(tuple(r["items"]), r["satuan"]): (r["normal"], r["harga"]) for r in data["baris"]}
		self.assertEqual(baris[(self.ember,), "Lusin"], (11000, 12000.5))
		self.assertEqual(baris[(self.ember,), self.satuan], (1000, None))
		self.assertFalse([r for r in data["baris"] if any(i.startswith(TEMPLATE) for i in r["items"])])
		# Changed, not doubled.
		save_price(BANDUNG, json.dumps([self.ember]), "Lusin", "13000")
		self.assertEqual(frappe.db.count("Item Price", {"price_list": BANDUNG}), 1)

	def test_pelanggan_pindah(self):
		set_customers(BANDUNG, json.dumps([self.biasa]))
		self.assertIsNone(frappe.db.get_value("Customer", self.pelanggan, "default_price_list"))
		self.assertEqual(frappe.db.get_value("Customer", self.biasa, "default_price_list"), BANDUNG)

	def test_ditolak(self):
		ember = json.dumps([self.ember])
		for harga in ("0", "-5", "abc", "nan", "inf"):
			self.assertRaises(frappe.ValidationError, save_price, BANDUNG, ember, self.satuan, harga)
		self.assertRaises(frappe.ValidationError, save_price, NORMAL, ember, self.satuan, "5")
		self.assertRaises(frappe.ValidationError, save_price, BANDUNG, "[]", self.satuan, "5")
		self.assertRaises(frappe.ValidationError, create_list, BANDUNG)
		self.assertRaises(frappe.ValidationError, create_list, "  ")
		self.assertRaises(frappe.ValidationError, get_data, NORMAL)

	def test_hak(self):
		ember = json.dumps([self.ember])
		for profil in (ADMIN, PRODUKSI):
			frappe.set_user("Administrator")
			frappe.set_user(
				buat_pengguna(f"_uji.harga.{profil.lower()}@example.com", profil, profil, self.pabrik)
			)
			if profil == ADMIN:
				save_price(BANDUNG, ember, self.satuan, "1700")
				set_customers(BANDUNG, json.dumps([self.biasa]))
				self.assertTrue(get_data(BANDUNG)["baris"])
				continue
			self.assertRaises(frappe.PermissionError, get_data)
			self.assertRaises(frappe.PermissionError, save_price, BANDUNG, ember, self.satuan, "1")
			self.assertRaises(frappe.PermissionError, create_list, "_Uji Lain")
			self.assertRaises(frappe.PermissionError, set_customers, BANDUNG, "[]")
