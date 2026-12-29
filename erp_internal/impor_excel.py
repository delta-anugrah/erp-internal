"""Import from Excel (Abel 2026-12-29): customers, suppliers, items, prices and a stock count from one .xlsx or .csv.

Four steps on the page `import-excel`: download the template, fill it, look at what each row would do, save. `JENIS` is
the one table: a kind's DocType, its columns (the first header is the template's, the others are read too) and its
function. That function checks one row and returns (result, reason, write); `pratinjau` never calls `write`. The file
itself is read by `planning/impor_kapasitas.py` (size, rows, headers by meaning, numbers)."""

import io

import frappe
from frappe import _
from frappe.utils import flt, today

from erp_internal import setup
from erp_internal.harga_daerah import _harga, harga_normal, tulis_harga
from erp_internal.planning.impor_kapasitas import Tolak, _baca, _berkas, _pesan, _teks, angka, normal
from erp_internal.seal_cap import HARGA_MESIN

# About 35 ms a row with its contact and address: 2000 would pass the server's 120 s limit and save nothing.
MAKS_MITRA = 500
SAMA, BARU, UBAH, TOLAK, LEWAT = "Unchanged", "New", "Changed", "Refused", "Skipped"


def _angka(b: dict, kunci: str) -> float:
	try:
		nilai = angka(b.get(kunci))
	except ValueError as e:
		if str(e) == "ambiguous":
			raise Tolak(
				_("{0} is ambiguous: write it with a comma for decimals, e.g. 1,25 or 1250.").format(
					_teks(b[kunci])
				)
			) from e
		raise Tolak(_("{0} is not a number.").format(_teks(b[kunci]))) from e
	if nilai < 0:
		raise Tolak(_("{0} is below 0.").format(_teks(b[kunci])))
	return nilai


def _wajib(b: dict, kunci: str, judul: str) -> str:
	teks = " ".join(_teks(b.get(kunci)).split())
	if not teks:
		raise Tolak(_("{0} is empty.").format(judul))
	return teks


def _barang(b: dict):
	"""The one enabled item of the row, by its code or else its exact name."""
	teks = _teks(b.get("kode")) or _wajib(b, "nama", _("Item"))
	bidang = ["name", "item_name", "has_variants", "disabled", "stock_uom", "variant_of", "is_stock_item"]
	ada = frappe.db.get_value("Item", teks, bidang, as_dict=True)
	if not ada and not _teks(b.get("kode")):
		calon = frappe.get_all("Item", {"item_name": teks, "disabled": 0, "has_variants": 0}, bidang, limit=2)
		if len(calon) > 1:
			raise Tolak(_("More than one item is named {0}: use its code.").format(teks))
		ada = calon[0] if calon else None
	if not ada:
		raise Tolak(_("No item {0}.").format(teks))
	if ada.disabled:
		raise Tolak(_("Item {0} is disabled.").format(teks))
	if ada.has_variants:
		raise Tolak(_("{0} has several colours or types: use the code of one.").format(teks))
	return ada


def _satuan(teks: str) -> str:
	nama = frappe.db.get_value("UOM", {"name": teks, "enabled": 1}, "name")
	if not nama:
		raise Tolak(_("No unit {0}.").format(teks))
	return nama


def _mitra(b: dict, doctype: str) -> tuple:
	"""One customer or supplier. A name that exists stays as it is, but for the customer's price list."""
	bidang = f"{doctype.lower()}_name"
	nama = _wajib(b, "nama", _("Name"))
	daftar = _teks(b.get("daftar"))
	if daftar and not frappe.db.exists("Price List", {"name": daftar, "selling": 1, "enabled": 1}):
		raise Tolak(_("No price list {0}.").format(daftar))
	ada = frappe.db.get_value(doctype, {bidang: nama}, "name")
	if ada:
		if not daftar or frappe.db.get_value(doctype, ada, "default_price_list") == daftar:
			return SAMA, _("Already in the app."), None

		def ganti():
			doc = frappe.get_doc(doctype, ada)
			doc.default_price_list = daftar
			doc.save()

		return UBAH, _("Price list"), ganti

	alamat = _teks(b.get("alamat"))
	kota = _teks(b.get("kota"))
	if alamat and not kota:
		raise Tolak(_("An address needs a city."))
	doc = frappe.new_doc(doctype)
	doc.update({bidang: nama, f"{doctype.lower()}_type": "Company", "mobile_no": _teks(b.get("telepon"))})
	if daftar:
		doc.default_price_list = daftar
	if alamat:
		doc.update({"address_line1": alamat, "city": kota, "country": "Indonesia"})
	return BARU, "", doc.insert


def _barang_baru(b: dict) -> tuple:
	kode = _wajib(b, "kode", _("Item Code"))
	nama = _wajib(b, "nama", _("Item Name"))
	if frappe.db.exists("Item", kode):
		return SAMA, _("Already in the app."), None
	grup = _wajib(b, "grup", _("Item Group"))
	if grup.casefold() not in {g.casefold() for g in setup.GRUP_BARANG}:
		raise Tolak(_("The group must be one of: {0}.").format(", ".join(setup.GRUP_BARANG)))
	grup = next(g for g in setup.GRUP_BARANG if g.casefold() == grup.casefold())
	doc = frappe.get_doc(
		{
			"doctype": "Item",
			"item_code": kode,
			"item_name": nama,
			"item_group": grup,
			"stock_uom": _satuan(_wajib(b, "satuan", _("Unit"))),
			"is_stock_item": 1,
		}
	)
	return BARU, "", doc.insert


def _baris_harga(b: dict) -> tuple:
	item = _barang(b)
	if (item.variant_of or item.name) in HARGA_MESIN:
		raise Tolak(_("The price of {0} follows the machine.").format(item.item_name))
	satuan = _satuan(_teks(b.get("satuan")) or item.stock_uom)
	daftar = _teks(b.get("daftar")) or harga_normal()
	if not frappe.db.exists("Price List", {"name": daftar, "selling": 1, "enabled": 1}):
		raise Tolak(_("No price list {0}.").format(daftar))
	if not _teks(b.get("harga")):
		return LEWAT, _("No new price."), None
	nilai = _angka(b, "harga")
	if not nilai:
		raise Tolak(_("The price must be above 0."))
	if not frappe.db.exists(
		"UOM Conversion Detail", {"parenttype": "Item", "parent": item.name, "uom": satuan}
	):
		raise Tolak(_("{0} is not sold per {1}.").format(item.item_name, satuan))
	ada = _lokal(f"harga:{daftar}", lambda: _harga(daftar))
	lama = ada.get((item.name, satuan))
	b["_kunci"] = (item.name, satuan, daftar)
	if lama and flt(lama.price_list_rate) == nilai:
		return SAMA, "", None
	return (
		UBAH if lama else BARU,
		_("was {0}").format(frappe.format(lama.price_list_rate, "Currency")) if lama else "",
		lambda: tulis_harga(daftar, [item.name], satuan, nilai, ada),
	)


def _hitungan(b: dict) -> tuple:
	"""One counted item: collected by `b["_stok"]`, `terapkan` makes one draft Stock Reconciliation of them."""
	item = _barang(b)
	if not item.is_stock_item:
		raise Tolak(_("{0} has no stock.").format(item.item_name))
	teks = _wajib(b, "gudang", _("Warehouse"))
	company = setup.perusahaan()[0]
	gudang = frappe.db.get_value(
		"Warehouse",
		{"name": ("in", [teks, setup.gudang(company, teks)]), "is_group": 0, "disabled": 0},
		"name",
	)
	if not gudang:
		raise Tolak(_("No warehouse {0}.").format(teks))
	b["_kunci"] = (item.name, gudang)
	if not _teks(b.get("jumlah")):
		return LEWAT, _("Not counted."), None
	jumlah = _angka(b, "jumlah")
	kini, nilai = frappe.db.get_value(
		"Bin", {"item_code": item.name, "warehouse": gudang}, ["actual_qty", "valuation_rate"]
	) or (0, 0)
	if flt(kini, 3) == flt(jumlah, 3):
		return SAMA, "", None
	harga = _angka(b, "nilai") or flt(nilai) or flt(frappe.db.get_value("Item", item.name, "valuation_rate"))
	if jumlah and not harga:
		raise Tolak(_("No cost known for {0}: fill Cost per Unit.").format(item.item_name))
	b["_stok"] = {"item_code": item.name, "warehouse": gudang, "qty": jumlah, "valuation_rate": harga}
	return UBAH, _("was {0}").format(f"{flt(kini):g}"), lambda: None


def _lokal(kunci: str, buat):
	"""A lookup kept for this request only (one query per file, not per row)."""
	simpan = frappe.flags.setdefault("erp_impor", {})
	if kunci not in simpan:
		simpan[kunci] = buat()
	return simpan[kunci]


NAMA_BARANG = ("Nama Barang", "Barang", "Item", "Item Name", "Produk")
KODE_BARANG = ("Kode Barang", "Kode", "Item Code", "SKU")
SATUAN = ("Satuan", "Unit", "UOM")
DAFTAR = ("Daftar Harga", "Price List", "Daerah")
_KOLOM_MITRA = {
	"telepon": ("Telepon", "HP", "No HP", "No Telp", "Phone", "Mobile"),
	"alamat": ("Alamat", "Address"),
	"kota": ("Kota", "City"),
}
JENIS = {
	"customer": {
		"doctype": "Customer",
		"kolom": {
			"nama": ("Nama Pelanggan", "Nama", "Pelanggan", "Customer", "Customer Name", "Name"),
			**_KOLOM_MITRA,
			"daftar": DAFTAR,
		},
		"periksa": lambda b: _mitra(b, "Customer"),
		"maks": MAKS_MITRA,
	},
	"supplier": {
		"doctype": "Supplier",
		"kolom": {
			"nama": ("Nama Supplier", "Nama", "Supplier", "Pemasok", "Supplier Name", "Name"),
			**_KOLOM_MITRA,
		},
		"periksa": lambda b: _mitra(b, "Supplier"),
		"maks": MAKS_MITRA,
	},
	"item": {
		"doctype": "Item",
		"kolom": {
			"kode": KODE_BARANG,
			"nama": NAMA_BARANG,
			"grup": ("Grup", "Grup Barang", "Kelompok", "Item Group"),
			"satuan": SATUAN,
		},
		"periksa": _barang_baru,
	},
	"price": {
		"doctype": "Item Price",
		"kolom": {
			"kode": KODE_BARANG,
			"nama": NAMA_BARANG,
			"satuan": SATUAN,
			"kini": ("Harga Sekarang",),
			"harga": ("Harga Baru", "Harga", "Price", "Harga Jual"),
			"daftar": DAFTAR,
		},
		"periksa": _baris_harga,
	},
	"stock": {
		"doctype": "Stock Reconciliation",
		"kolom": {
			"kode": KODE_BARANG,
			"nama": NAMA_BARANG,
			"satuan": SATUAN,
			"gudang": ("Gudang", "Warehouse"),
			"kini": ("Stok di Aplikasi",),
			"jumlah": ("Jumlah Hitungan", "Jumlah", "Qty", "Stok", "Hitungan"),
			"nilai": ("Harga Modal per Satuan", "Harga Modal", "Cost per Unit", "Nilai"),
		},
		"periksa": _hitungan,
	},
}


def _jenis(jenis: str) -> dict:
	if jenis not in JENIS:
		frappe.throw(_("Pick what to import."))
	j = JENIS[jenis]
	for ptype in ("create", "write"):
		frappe.has_permission(j["doctype"], ptype, throw=True)
	return j


def _isi_template(jenis: str) -> list[list]:
	"""The rows a template starts with: the items with their price or stock today. Empty for the other kinds."""
	if jenis == "price":
		normal = _harga(harga_normal())
		barang = _nama_barang({k for k, _uom in normal})
		return [
			[kode, barang[kode].item_name, uom, d.price_list_rate, None, None]
			for (kode, uom), d in sorted(normal.items())
			if kode in barang and (barang[kode].variant_of or kode) not in HARGA_MESIN
		]
	if jenis == "stock":
		company = setup.perusahaan()[0]
		gudang = [setup.gudang(company, g) for g in setup.GUDANG_PABRIK]
		stok = frappe.get_all(
			"Bin",
			{"warehouse": ("in", gudang), "actual_qty": ("!=", 0)},
			["item_code", "warehouse", "actual_qty"],
		)
		barang = _nama_barang({b.item_code for b in stok})
		akhir = f" - {frappe.get_cached_value('Company', company, 'abbr')}"
		return [
			[
				b.item_code,
				barang[b.item_code].item_name,
				barang[b.item_code].stock_uom,
				b.warehouse.removesuffix(akhir),
				b.actual_qty,
				None,
				None,
			]
			for b in sorted(stok, key=lambda b: (b.warehouse, b.item_code))
			if b.item_code in barang
		]
	return []


def _nama_barang(kode: set[str]) -> dict:
	if not kode:
		return {}
	return {
		i.name: i
		for i in frappe.get_all(
			"Item",
			{"name": ("in", list(kode)), "disabled": 0},
			["name", "item_name", "variant_of", "stock_uom"],
		)
	}


@frappe.whitelist(methods=["GET"])
def template(jenis: str) -> None:
	"""Download the kind's empty .xlsx; prices and stock counts already list the items, only the new number is left."""
	from openpyxl import Workbook
	from openpyxl.styles import Font, PatternFill

	j = _jenis(jenis)
	buku = Workbook()
	ws = buku.active
	ws.title = "Isi di sini"
	ws.append([judul[0] for judul in j["kolom"].values()])
	for baris in _isi_template(jenis):
		ws.append(baris)
		for sel in ws[ws.max_row]:
			if isinstance(sel.value, str):
				sel.data_type = "s"  # a name such as "=1+1" stays text, never a formula
	for sel in ws[1]:
		sel.font = Font(bold=True)
		sel.fill = PatternFill("solid", fgColor="DDEBF7")
		ws.column_dimensions[sel.column_letter].width = max(16, len(sel.value) + 6)
	ws.freeze_panes = "A2"
	arsip = io.BytesIO()
	buku.save(arsip)
	frappe.response["filename"] = f"template-{jenis}.xlsx"
	frappe.response["filecontent"] = arsip.getvalue()
	frappe.response["type"] = "binary"


def _periksa(jenis: str, file_url: str, tulis: bool) -> dict:
	j = _jenis(jenis)
	peta = {normal(a): kunci for kunci, alias in j["kolom"].items() for a in alias}
	asing: list[str] = []
	hasil, lihat, stok = [], {}, []
	frappe.flags.pop("erp_impor", None)
	isi = _baca(_berkas(file_url, j["doctype"]), asing, peta)
	if len(isi) > j.get("maks", len(isi)):
		frappe.throw(_("The file has more than {0} rows.").format(j["maks"]))
	for i, b in enumerate(isi):
		baris = {"no": b["no"], "sel": [_teks(b.get(k)) for k in j["kolom"]], "alasan": ""}
		hasil.append(baris)
		titik = f"impor_excel_{i}"
		frappe.db.savepoint(titik)
		try:
			baris["hasil"], baris["alasan"], kerja = j["periksa"](b)
			kunci = b.get("_kunci") or (_teks(b.get("kode")) or _teks(b.get("nama"))).casefold()
			if baris["hasil"] != LEWAT:
				if kunci in lihat:
					raise Tolak(_("The same as row {0}.").format(lihat[kunci]))
				lihat[kunci] = b["no"]
			if tulis and kerja:
				kerja()
			if "_stok" in b:
				stok.append(b["_stok"])
		except Exception as e:
			frappe.db.rollback(save_point=titik)
			frappe.clear_messages()
			baris["hasil"] = TOLAK
			if isinstance(e, Tolak | frappe.ValidationError | frappe.PermissionError):
				baris["alasan"] = _pesan(e) or _("Refused")
			else:
				frappe.log_error(f"Excel import {jenis} row {b['no']}")
				baris["alasan"] = _("Unexpected error, see the Error Log.")
	return {
		"kolom": [judul[0] for judul in j["kolom"].values()],
		"baris": hasil,
		"kolom_asing": asing,
		"_stok": stok,
	}


@frappe.whitelist(methods=["GET"])
def pratinjau(jenis: str, file_url: str) -> dict:
	"""What each row of the file would do. Writes nothing."""
	h = _periksa(jenis, file_url, tulis=False)
	h.pop("_stok")
	return h


@frappe.whitelist(methods=["POST"])
def terapkan(jenis: str, file_url: str) -> dict:
	"""Write the New and Changed rows; a refused row is left out and says why. A stock count becomes one draft Stock
	Reconciliation (`dokumen`): stock moves only when somebody submits it."""
	h = _periksa(jenis, file_url, tulis=True)
	stok = h.pop("_stok")
	if stok:
		doc = frappe.new_doc("Stock Reconciliation")
		doc.update(
			{"company": setup.perusahaan()[0], "purpose": "Stock Reconciliation", "posting_date": today()}
		)
		for baris in stok:
			doc.append("items", baris)
		doc.insert()
		h["dokumen"] = doc.name
	return h
