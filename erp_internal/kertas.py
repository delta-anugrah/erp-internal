"""The delivery note and invoice printed on the factory's own paper, text for text where the Admin's Excel puts it.

The sheets "Surat Jalan" and "Faktur" of the Admin's two workbooks (EPP: Tutup Tabung Gas, the rest: Pola Plastik) hold no title, logo or
line: the paper already has them. So only loose texts are printed, at the millimetres measured on the page those sheets
print (2027-01-02). A text is (x, y, points, side, text, room): x is its left edge, middle or right edge by `side`, y its middle,
`room` the millimetres it may take before its letters get smaller. `templates/kertas.html` draws them.
"""

import frappe
from frappe.utils import flt

from erp_internal.cetak import (
	angka_cetak,
	baris_alamat,
	isi_kemasan_cetak,
	nomor_pesanan,
	tanggal_panjang,
	terbilang,
)
from erp_internal.lini import EPP

KIRI, TENGAH, KANAN = "left", "center", "right"
MM_PER_PT = 25.4 / 72
# The sheet's letter, its weight, and the width of an average letter against its height (to see whether a text fits).
ARIAL_NARROW = ("'Arial Narrow', 'Liberation Sans Narrow', Arial, sans-serif", 700, 0.5)
COURIER = ("'Courier New', 'Liberation Mono', monospace", 700, 0.6)
SEGOE = ("'Segoe UI Black', 'Segoe UI', Arial, sans-serif", 900, 0.64)
SATUAN_EPP = {"Pcs": "PC"}


def halaman_kertas(doc) -> dict:
	"""The pages of a Delivery Note or Sales Invoice: {huruf, tebal, ukuran, tinggi, lembar: [[text, ...], ...]}."""
	epp = doc.get("erp_lini") == EPP
	if doc.doctype == "Sales Invoice":
		buat, huruf, ukuran, tinggi, muat = (
			(_faktur_epp, ARIAL_NARROW, "A4", 285, 16) if epp else (_faktur_pola, SEGOE, "A4", 285, 12)
		)
		baris = _baris_faktur(doc, epp)
	else:  # the sheets name no paper: the printer's own setting holds
		buat, huruf, ukuran, tinggi, muat = (
			(_surat_epp, ARIAL_NARROW, "", 110, 7) if epp else (_surat_pola, COURIER, "", 146, 15)
		)
		baris = list(doc.items)
	potong = [baris[i : i + muat] for i in range(0, len(baris), muat)] or [[]]
	lembar = [buat(doc, isi, i * muat, i == len(potong) - 1) for i, isi in enumerate(potong)]
	return {
		"huruf": huruf[0],
		"tebal": huruf[1],
		"ukuran": ukuran,
		"tinggi": tinggi,
		"lembar": [[_teks(t, huruf[2]) for t in isi if t[4]] for isi in lembar],
	}


def _teks(t: tuple, lebar_huruf: float) -> dict:
	x, y, pt, rata, teks, *ruang = t
	teks = str(teks)
	lebar = len(teks) * pt * MM_PER_PT * lebar_huruf
	if ruang and lebar > ruang[0]:
		pt = round(max(pt * ruang[0] / lebar, pt * 0.55), 2)
	# The box only carries the alignment: wide enough for any text, its anchor at x.
	kotak = {KIRI: x, TENGAH: x - 100, KANAN: x - 200}[rata]
	return {"x": round(kotak, 2), "y": round(y - 5, 2), "pt": pt, "rata": rata, "teks": teks}


def _pelanggan(doc) -> str:
	return (doc.customer_name or doc.customer or "").upper()


def _alamat(doc) -> tuple[str | None, str | None]:
	"""The address printed: where the goods go for a delivery note, where the bill goes for an invoice."""
	if doc.doctype == "Delivery Note" and doc.shipping_address_name:
		return doc.shipping_address_name, doc.shipping_address
	return doc.customer_address, doc.address_display


def _kota(doc) -> str:
	nama, teks = _alamat(doc)
	return (nama and frappe.db.get_value("Address", nama, "city")) or ", ".join(baris_alamat(teks)[-1:])


def _alamat_epp(doc) -> list[str]:
	"""Three lines on the paper: street, district, and the city with its province."""
	a = _alamat(doc)
	d = a[0] and frappe.db.get_value(
		"Address", a[0], ["address_line1", "address_line2", "city", "state"], as_dict=True
	)
	if not d:
		baris = baris_alamat(a[1])
		return [*baris[:2], ", ".join(baris[2:])]
	return [d.address_line1, d.address_line2, ", ".join(filter(None, (d.city, d.state)))]


def _nama_epp(row) -> str:
	"""`Seal Cap GJP ( Hijau )`, as the Admin writes a seal cap; any other item by its name."""
	atribut = dict(
		frappe.get_all(
			"Item Variant Attribute",
			{"parent": row.item_code},
			["attribute", "attribute_value"],
			as_list=True,
		)
	)
	merk, warna = atribut.get("Merk"), atribut.get("Warna")
	return f"Seal Cap {merk} ( {warna} )" if merk and warna else row.item_name or row.item_code


def _potongan_pajak(doc) -> list[tuple[str, float]]:
	"""What stands between the lines and the grand total, so the figures on the paper add up."""
	lain = [(str(t.description or t.account_head), flt(t.tax_amount)) for t in doc.taxes if flt(t.tax_amount)]
	if flt(doc.discount_amount):
		lain.insert(0, ("Potongan", -abs(flt(doc.discount_amount)) * (-1 if doc.is_return else 1)))
	if flt(doc.rounding_adjustment) and doc.rounded_total:
		lain.append(("Pembulatan", flt(doc.rounding_adjustment)))
	return [(frappe.utils.strip_html(n), j) for n, j in lain]


def _baris_faktur(doc, epp: bool) -> list[dict]:
	if epp:
		return [
			frappe._dict(
				qty=r.qty,
				satuan=SATUAN_EPP.get(r.uom, r.uom),
				nama=_nama_epp(r),
				harga=r.rate,
				jumlah=r.amount,
			)
			for r in doc.items
		]
	baris = [frappe._dict(nama="Retur")] if doc.is_return else []
	for r in doc.items:
		qty, satuan, harga = r.qty, r.uom, flt(r.rate)
		# The Admin bills the dozens inside a ball, at the price of a dozen; only when that price is a whole one.
		isi = isi_kemasan_cetak(r)
		if isi and harga / isi["isi"] == round(harga / isi["isi"]):
			qty, satuan, harga = isi["total"], isi["satuan"], harga / isi["isi"]
		baris.append(
			frappe._dict(
				qty=abs(qty), satuan=satuan, nama=r.item_name or r.item_code, harga=harga, jumlah=r.amount
			)
		)
	return baris + [frappe._dict(nama=n, jumlah=j) for n, j in _potongan_pajak(doc)]


def _surat_epp(doc, baris: list, mulai: int, akhir: bool) -> list[tuple]:
	teks = [
		(128.7, 12.85, 12, KIRI, tanggal_panjang(doc.posting_date)),
		(128.7, 17.3, 11.2, KIRI, _pelanggan(doc), 78),
		*((128.7, y, 11.2, KIRI, a, 78) for y, a in zip((25, 32.1, 38.7), _alamat_epp(doc), strict=False)),
		(128.7, 102.65, 12, KIRI, f"PO. NO. {nomor_pesanan(doc)}" if nomor_pesanan(doc) else "", 78),
	]
	for i, r in enumerate(baris):
		y = 64.55 + 5.5 * i
		teks += [
			(16.5, y, 10.4, KANAN, f"{mulai + i + 1}."),
			(32.7, y, 10.4, KANAN, angka_cetak(r.qty)),
			(45.4, y, 10.4, KANAN, SATUAN_EPP.get(r.uom, r.uom)),
			(53.7, y, 10.4, KIRI, _nama_epp(r), 72),
		]
	return teks


def _surat_pola(doc, baris: list, mulai: int, akhir: bool) -> list[tuple]:
	teks = [
		(160.45, 7.4, 9.94, TENGAH, tanggal_panjang(doc.posting_date)),
		(160.45, 16.9, 11.36, TENGAH, _pelanggan(doc), 76),
		(160.45, 29, 11.36, TENGAH, _kota(doc).upper(), 76),
	]
	for i, r in enumerate(baris):
		y = 70.55 + 4.89 * i
		teks += [
			(17.95, y, 9.94, TENGAH, mulai + i + 1),
			(31.4, y, 9.94, TENGAH, angka_cetak(r.qty)),
			(45.2, y, 9.94, TENGAH, (r.uom or "").upper(), 15),
			(61.6, y, 9.94, KIRI, (r.item_name or r.item_code).upper(), 65),
		]
		if isi := isi_kemasan_cetak(r):
			satuan = isi["satuan"].upper()
			teks += [
				(129.95, y, 9.94, TENGAH, "@"),
				(142.7, y, 9.94, KANAN, angka_cetak(isi["isi"])),
				(143.2, y, 9.94, KIRI, satuan, 13),
				(157.1, y, 9.94, KIRI, "="),
				(167.25, y, 9.94, TENGAH, angka_cetak(isi["total"])),
				(184.55, y, 9.94, TENGAH, satuan, 18),
			]
	return teks


def _faktur_epp(doc, baris: list, mulai: int, akhir: bool) -> list[tuple]:
	teks = [
		(126.8, 19.45, 10.8, KIRI, tanggal_panjang(doc.posting_date)),
		(126.8, 26.05, 10.8, KIRI, _pelanggan(doc), 78),
		*(
			(126.8, y, 10.8, KIRI, a, 78)
			for y, a in zip((35.05, 42.95, 52.4), _alamat_epp(doc), strict=False)
		),
		(83.1, 65.65, 27.4, TENGAH, doc.name, 88),
	]
	for i, r in enumerate(baris):
		y = 93.05 + 5.71 * i
		teks += [
			(8.4, y, 10.8, KIRI, f"{mulai + i + 1}."),
			(22.35, y, 10.8, TENGAH, angka_cetak(r.qty)),
			(35.4, y, 10.8, TENGAH, r.satuan),
			(46.3, y, 10.8, KIRI, r.nama, 78),
			(145.2, y, 10.8, KANAN, angka_cetak(r.harga)),
			(187.2, y, 10.8, KANAN, angka_cetak(r.jumlah)),
		]
	if not akhir:
		return teks
	jumlah, po = doc.rounded_total or doc.grand_total, nomor_pesanan(doc)
	teks += [
		(78.85, 183.85, 13.3, TENGAH, f"PO. NO. {po}" if po else "", 70),
		(111.6, 192, 12.45, KANAN, "Total Harga Jual"),
		(187.2, 192.1, 10.8, KANAN, angka_cetak(doc.total)),
		(42.1, 236.45, 9.96, KIRI, terbilang(jumlah), 115),
		(187.2, 236.3, 13.3, KANAN, angka_cetak(jumlah)),
	]
	for i, (nama, nilai) in enumerate(_potongan_pajak(doc)):
		y = 200 + 5.7 * i
		teks += [(111.6, y, 10.8, KANAN, nama, 70), (187.2, y, 10.8, KANAN, angka_cetak(nilai))]
	bayar = frappe.db.get_value("Company", doc.company, "erp_pembayaran")
	if bayar and not doc.is_return:
		for i, t in enumerate(["Pembayaran :", *bayar.strip().splitlines()]):
			teks.append((63.6, 251.65 + 5.71 * i, 10.8, KIRI, t.strip(), 100))
	return teks


BARIS_FAKTUR_POLA = (
	58.3,
	65.5,
	73.15,
	80.55,
	87.5,
	95.1,
	102.7,
	109.65,
	116.6,
	123.7,
	131.1,
	138.45,
)  # rows 10 to 21


def _faktur_pola(doc, baris: list, mulai: int, akhir: bool) -> list[tuple]:
	kota = _kota(doc)
	teks = [
		(163.1, 11.9, 13.44, TENGAH, tanggal_panjang(doc.posting_date)),
		(163.1, 27.4, 17.28, TENGAH, _pelanggan(doc), 88),
		(163.1, 33.75, 13.44, TENGAH, f"- {kota} -" if kota else "", 88),
		(59.25, 30.2, 21.12, TENGAH, doc.name, 52),
	]
	for y, r in zip(BARIS_FAKTUR_POLA, baris, strict=False):
		teks += [(8.5, y, 11.52, TENGAH, angka_cetak(r.qty), 12)] if r.qty else []
		teks += [(19.65, y, 11.52, TENGAH, r.satuan or "", 12), (33.4, y, 11.52, KIRI, r.nama, 85)]
		if r.harga is not None:
			teks += [
				(121.1, y - 0.75, 11.52, KIRI, "Rp"),
				(149.1, y - 0.75, 11.52, KANAN, angka_cetak(r.harga), 21),
			]
		if r.jumlah is not None:
			rp = "-Rp" if flt(r.jumlah) < 0 else "Rp"
			teks += [
				(160.3, y - 0.75, 11.52, KIRI, rp),
				(200.1, y - 0.75, 11.52, KANAN, angka_cetak(abs(r.jumlah)), 32),
			]
	if akhir:
		jumlah = doc.rounded_total or doc.grand_total
		teks += [
			(61.5, 147.6, 11.52, TENGAH, terbilang(jumlah).lower(), 108),
			(160.7, 147.6, 15.36, KIRI, "-Rp" if flt(jumlah) < 0 else "Rp"),
			(200.1, 147.6, 15.36, KANAN, angka_cetak(abs(jumlah)), 30),
		]
	return teks
