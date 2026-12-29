// Browser check of the pages that make the Admin's work easier (Abel 2026-12-29), on the sample data: Prices per Region,
// Import from Excel (all five kinds, from the page's own template), "Send to Gudang Pluit" on the Stock Entry list, the
// Sales List report, a customer's price list and the price it gives a Sales Order. Then every page in both languages,
// both themes, 1440 and 390 px. Shift Calendar: tools/jadwal_shift.mjs.
//
//   ERP_SANDI=<password> node tools/admin_mudah.mjs    # ERP_URL defaults to http://erp.localhost:8002
//
// The pages open as Super Admin, or as ERP_USER (admin@example.com), in ERP_BROWSER (chromium, webkit, firefox); Super
// Admin makes and deletes the records. Plus one refusal as Produksi. Everything it makes has a name from `UJI` and is deleted at the end,
// and before the start when an earlier run broke off. Needs openpyxl of the bench's Python (ERP_PYTHON to use another).
// Screenshots go to tools/hasil/mudah-*.png (ERP_HASIL for another folder).

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as playwright from "playwright";

const URL = (process.env.ERP_URL || "http://erp.localhost:8002").replace(/\/$/, "");
const SANDI = process.env.ERP_SANDI;
if (!SANDI) {
	console.error("Set ERP_SANDI to the sample users' password (SAMPLE_PASSWORD in the bench's .env).");
	process.exit(2);
}
const TOOLS = dirname(fileURLToPath(import.meta.url));
const HASIL = process.env.ERP_HASIL || join(TOOLS, "hasil");
const PYTHON = process.env.ERP_PYTHON || join(TOOLS, "../../erp-internal-bench/env/bin/python");
mkdirSync(HASIL, { recursive: true });

// The only records this script makes, and so the only ones it deletes.
const UJI = {
	daftar: "_Uji Harga Mudah",
	pelanggan: ["_Uji Toko Mudah", "_Uji Toko Normal", "_Uji Toko Impor"],
	pemasok: "_Uji Pemasok Impor",
	barang: "_Uji-MUDAH-1",
	berkas: "_uji_mudah_",
};
const [TOKO, TOKO_NORMAL, TOKO_IMPOR] = UJI.pelanggan;

const gagal = [];
let lulus = 0;
const cek = (ok, pesan) => (ok ? lulus++ : (gagal.push(pesan), console.log(`FAIL ${pesan}`)), ok);

const browser = await playwright[process.env.ERP_BROWSER || "chromium"].launch();
// One login for all windows: Frappe ends the oldest session when a user has too many.
async function masuk(usr) {
	const context = await browser.newContext();
	const r = await context.request.post(`${URL}/api/method/login`, { form: { usr, pwd: SANDI } });
	if (!r.ok()) throw new Error(`login as ${usr} failed (${r.status()})`);
	const page = await context.newPage();
	await page.goto(`${URL}/desk/selling`);
	await page.waitForFunction(() => window.frappe?.boot?.lang && frappe.csrf_token);
	const [token, bahasa] = await page.evaluate(() => [frappe.csrf_token, frappe.boot.lang]);
	const status = await context.storageState();
	// Calls outside the pages, so a refusal asked for on purpose is no console error.
	const panggil = async (metode, params = {}, tulis = false) => {
		const alamat = `${URL}/api/method/${metode}`;
		const isi = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]));
		const r = tulis ? await context.request.post(alamat, { form: isi, headers: { "X-Frappe-CSRF-Token": token } }) : await context.request.get(alamat, { params: isi });
		const j = await r.json().catch(() => ({}));
		return { status: r.status(), message: j.message, pesan: j._server_messages || "" };
	};
	return { context, status, bahasa, panggil };
}

const sa = await masuk("superadmin@example.com");
const pelaku = process.env.ERP_USER ? await masuk(process.env.ERP_USER) : sa; // whose pages are checked
const daftar = async (doctype, filters, fields = ["name"]) => (await sa.panggil("frappe.client.get_list", { doctype, filters, fields, limit_page_length: 500 })).message || [];
const nilai = async (doctype, filters, fieldname) => (await sa.panggil("frappe.client.get_value", { doctype, filters, fieldname })).message || {};
const bahasa_ke = (lang) => pelaku.panggil("erp_internal.bahasa.ganti", { lang }, true);
async function buat(doc) {
	const r = await sa.panggil("frappe.client.insert", { doc }, true);
	if (!r.message) throw new Error(`could not make ${doc.doctype}: ${r.pesan.slice(0, 300)}`);
	return r.message;
}

// Delete what UJI names, whoever left it: this run or one that broke off.
async function bersih() {
	const sisa = [];
	const hapus = async (doctype, filters) => {
		for (const { name } of await daftar(doctype, filters)) {
			const r = await sa.panggil("frappe.client.delete", { doctype, name }, true);
			if (r.status !== 200) sisa.push(`${doctype} ${name}: ${r.pesan.slice(0, 200)}`);
		}
	};
	await hapus("Stock Reconciliation", [["Stock Reconciliation Item", "item_code", "=", UJI.barang], ["Stock Reconciliation", "docstatus", "=", 0]]);
	await hapus("Item Price", { price_list: UJI.daftar });
	await hapus("Item Price", { item_code: UJI.barang });
	await hapus("Customer", { name: ["in", UJI.pelanggan] });
	await hapus("Supplier", { name: UJI.pemasok });
	await hapus("Item", { name: UJI.barang });
	await hapus("Price List", { name: UJI.daftar });
	for (const nama of [...UJI.pelanggan, UJI.pemasok]) {
		await hapus("Contact", { first_name: nama });
		await hapus("Address", { address_title: nama });
	}
	for (const f of await daftar("File", { file_name: ["like", `${UJI.berkas}%`] }, ["name", "file_name"])) if (f.file_name.startsWith(UJI.berkas)) await hapus("File", { name: f.name });
	return sisa;
}

// A window of its own, with the console errors it saw. `sengaja` is true while the script causes one on purpose.
async function jendela(nama, status = pelaku.status) {
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, storageState: status, acceptDownloads: true });
	const page = await context.newPage();
	page.setDefaultTimeout(15000);
	const j = { nama, context, page, galat: [], sengaja: false };
	// "minimal-ui": WebKit's remark on Frappe's own viewport tag.
	page.on("console", (m) => m.type() === "error" && !j.sengaja && !m.text().includes("minimal-ui") && j.galat.push(`${m.text()} ${m.location().url || ""}`));
	page.on("pageerror", (e) => j.galat.push(String(e)));
	j.foto = (n) => page.screenshot({ path: join(HASIL, `mudah-${n}.png`), fullPage: true });
	j.cek = (ok, pesan) => cek(ok, `${nama}: ${pesan}`);
	return j;
}
const dialog = (page) => page.locator(".modal.show");
async function dialogSiap(page) {
	await dialog(page).waitFor();
	await page.waitForTimeout(600); // the opening animation: Esc is ignored until it ends
}
const dialogTutup = (page) => dialog(page).waitFor({ state: "detached" });

// Any page of the desk, then wait until its requests are over.
async function ke(page, jalur, siap) {
	await page.goto(`${URL}/desk/${jalur}`);
	await page.locator(siap).first().waitFor();
	await page.waitForLoadState("networkidle");
}

// ---- 1. Prices per Region -------------------------------------------------------------------------------------------
async function hargaDaerah(j) {
	const { page } = j;
	const hd = page.locator(".erp-hd");
	const tombol = (nama) => hd.getByRole("button", { name: nama, exact: true });
	const pesan = page.locator(".erp-hd-pesan");
	await ke(page, "selling/region-prices", ".erp-hd-kosong");

	// A new list: Esc makes nothing, a name that exists is refused in the dialog, then the real one.
	const nama = page.locator('.modal.show input[data-fieldname="nama"]');
	const simpan = dialog(page).getByRole("button", { name: "Save", exact: true });
	await tombol("New price list").click();
	await dialogSiap(page);
	await page.keyboard.press("Escape");
	await dialogTutup(page);
	await tombol("New price list").click();
	await dialogSiap(page);
	j.sengaja = true;
	await nama.fill("Harga Pola 2026");
	await simpan.click();
	await page.locator(".modal.show .erp-hd-galat").filter({ hasText: "already a price list" }).waitFor();
	j.sengaja = false;
	j.cek((await nama.inputValue()) === "Harga Pola 2026", "a refused name lost the typed text");
	await j.foto("harga-nama-ditolak");
	await nama.fill(`  ${UJI.daftar} `);
	await simpan.click();
	await dialogTutup(page);
	await hd.getByText("No customer has these prices yet.").waitFor();
	const pilih = page.locator('.erp-hd-pilih input[data-fieldname="daftar"]');
	j.cek((await pilih.inputValue()) === UJI.daftar, `the picker shows "${await pilih.inputValue()}", not the new list`);

	// Pages, sort, filter and search work on all rows.
	const baris = page.locator(".erp-hd-tabel tbody tr");
	j.cek((await baris.count()) === 25, `the first page has ${await baris.count()} rows, not 25`);
	const kaki = page.locator(".erp-hd-kaki span");
	const awal = await kaki.innerText();
	await tombol("Next").click();
	j.cek((await kaki.innerText()) !== awal && (await kaki.innerText()).startsWith("26 "), `page 2 says "${await kaki.innerText()}"`);
	const kolomNormal = async () => (await baris.locator("td:nth-child(3)").allInnerTexts()).map((t) => Number(t.replace(/\./g, "").replace(",", ".")));
	const urutNormal = page.locator('.erp-hd-urut[data-urut="normal"]');
	await urutNormal.click();
	const naik = await kolomNormal();
	j.cek(naik.every((n, i) => !i || naik[i - 1] <= n), `sorted by normal price: ${naik.slice(0, 5)}`);
	await urutNormal.click();
	j.cek((await kolomNormal())[0] > naik[0], "sorting down did not turn the order");
	const cari = page.locator(".erp-hd-cari");
	await cari.fill("zzzz");
	await hd.getByText("Nothing matches. Try another word.").waitFor();
	await cari.fill("baskom 20");
	j.cek((await baris.count()) > 0 && (await baris.locator(".erp-hd-nama").allInnerTexts()).every((t) => /baskom 20/i.test(t)), "the search shows other items");

	// One price typed: saved by itself, kept after a reload; wrong ones are refused beside the box.
	const kotak = baris.first().locator("input");
	const galat = baris.first().locator(".erp-hd-galat");
	const isi = async (teks) => {
		await kotak.fill(teks);
		await kotak.press("Enter");
	};
	await isi("abc");
	await galat.filter({ hasText: "Type a number," }).waitFor();
	j.sengaja = true;
	await isi("0");
	await galat.filter({ hasText: "above 0" }).waitFor();
	j.sengaja = false;
	await j.foto("harga-ditolak");
	await kotak.fill("777");
	await kotak.press("Escape");
	j.cek((await kotak.inputValue()) === "", "Esc did not put the old price back");
	await isi("1.234,5");
	await pesan.filter({ hasText: "Saved: " }).waitFor();
	j.cek(/^1\.234,50?$/.test(await kotak.inputValue()), `1.234,5 became ${await kotak.inputValue()}`);
	const tersimpan = await daftar("Item Price", { price_list: UJI.daftar }, ["item_code", "uom", "price_list_rate", "valid_from"]);
	j.cek(tersimpan.length > 0 && tersimpan.every((h) => h.price_list_rate === 1234.5 && !h.valid_from), `stored: ${JSON.stringify(tersimpan).slice(0, 200)}`);
	// "24.5" cannot be a thousand: 24,5 or a refusal are right, 245 is ten times the price.
	await isi("24.5");
	await page.waitForTimeout(1200);
	const titik = (await daftar("Item Price", { price_list: UJI.daftar }, ["price_list_rate"]))[0]?.price_list_rate;
	j.cek(titik !== 245, "a price typed as 24.5 is saved as 245");
	await isi("");
	await pesan.filter({ hasText: "Normal price" }).waitFor();
	j.cek(!(await daftar("Item Price", { price_list: UJI.daftar })).length, "an emptied price is still stored");
	await isi("9.999");
	await pesan.filter({ hasText: "9.999" }).waitFor();
	await tombol("Own price").click();
	j.cek((await baris.count()) === 1, `"Own price" shows ${await baris.count()} rows, not 1`);
	await tombol("All").click();

	// Customers of the list, picked from the search box.
	const pilihOrang = async () => {
		await tombol("Pick customers").click();
		await dialogSiap(page);
	};
	await pilihOrang();
	const orang = page.locator('.modal.show .table-multiselect input');
	await orang.click();
	await orang.pressSequentially(TOKO, { delay: 15 });
	await page.locator(".modal.show .awesomplete li").filter({ hasText: TOKO }).first().click();
	await page.locator(".modal.show .tb-selected-value").filter({ hasText: TOKO }).waitFor();
	await page.waitForTimeout(400);
	await j.foto("harga-pelanggan");
	const tertutup = await simpan.evaluate((t) => {
		const { x, y, width, height } = t.getBoundingClientRect();
		return !t.contains(document.elementFromPoint(x + width / 2, y + height / 2));
	});
	j.cek(!tertutup, "the open list of customers covers Save after a pick");
	if (tertutup) await dialog(page).locator(".modal-title").click(); // as a person would, to close the list
	await simpan.click();
	await dialogTutup(page);
	await hd.getByText(`Customers with these prices: ${TOKO}`).waitFor();
	j.cek((await nilai("Customer", TOKO, "default_price_list")).default_price_list === UJI.daftar, "the customer has not got the list");
	await pilihOrang();
	j.cek((await page.locator(".modal.show .tb-selected-value").count()) === 1, "the dialog does not show the customer it has");
	// The box has the focus and its list may be open: the first Esc closes the list, the next one the dialog.
	await page.keyboard.press("Escape");
	await page.waitForTimeout(500);
	if (await dialog(page).count()) await page.keyboard.press("Escape");
	await dialogTutup(page);

	// Reloaded, picked again from the drop-down.
	await ke(page, "selling/region-prices", ".erp-hd-kosong");
	await pilih.click();
	await pilih.fill("_Uji");
	await page.locator('.erp-hd-pilih [role="option"]').filter({ hasText: UJI.daftar }).first().click();
	await hd.getByText(`Customers with these prices: ${TOKO}`).waitFor();
	await page.locator(".erp-hd-cari").fill("baskom 20");
	const isian = await baris.locator("input").evaluateAll((e) => e.map((x) => x.value).filter(Boolean));
	j.cek(isian.join() === "9.999", `after a reload the prices are "${isian}"`);
	await j.foto("harga-isi");
	return (await daftar("Item Price", { price_list: UJI.daftar }, ["item_code", "uom", "price_list_rate"]))[0];
}

// ---- 2. Import from Excel -------------------------------------------------------------------------------------------
// Fill a downloaded template: argv = template, result, rows as {header: value}. Rows of the template itself go first.
const ISI = `
import json, sys
from openpyxl import load_workbook
buku = load_workbook(sys.argv[1])
ws = buku.active
kepala = [c.value for c in ws[1]]
ada = ws.max_row - 1
ws.delete_rows(2, ws.max_row)
for b in json.loads(sys.argv[3]):
    for k in b:
        if k not in kepala:
            kepala.append(k)
            ws.cell(1, len(kepala), k)
    ws.append([b.get(k) for k in kepala])
buku.save(sys.argv[2])
print(json.dumps({"kepala": kepala, "ada": ada}))
`;

async function impor(j) {
	const { page } = j;
	const ie = page.locator(".erp-ie");
	await ke(page, "stock/import-excel", ".erp-ie-kartu");
	j.cek((await ie.locator(".erp-ie-kartu").count()) === 5, "not five kinds");

	const pilih = (jenis) => page.locator(`.erp-ie-kartu[data-jenis="${jenis}"]`).click();
	const unggah = async (berkas) => {
		await ie.getByRole("button", { name: /^Choose (file|another file)$/ }).click();
		await dialogSiap(page);
		await page.locator('.modal.show input[type="file"]').first().setInputFiles(berkas);
		await dialog(page).getByRole("button", { name: "Upload", exact: true }).click();
	};
	const template = async (jenis) => {
		const tunggu = page.waitForEvent("download");
		await ie.getByRole("button", { name: "Download template" }).click();
		const jalur = join(HASIL, `mudah-template-${jenis}.xlsx`);
		await (await tunggu).saveAs(jalur);
		return jalur;
	};
	const hasil = async () => {
		await ie.locator(".erp-hd-tabel tbody tr").first().waitFor();
		return ie.locator(".erp-hd-tabel tbody tr").evaluateAll((r) => r.map((x) => [...x.cells].slice(1, 3).map((c) => c.innerText.trim())));
	};
	// Template → rows → preview as expected → save → the same file is Unchanged.
	const satu = async (jenis, baris, harap) => {
		await pilih(jenis);
		const berkas = join(HASIL, `${UJI.berkas}${jenis}.xlsx`);
		const info = JSON.parse(execFileSync(PYTHON, ["-c", ISI, await template(jenis), berkas, JSON.stringify(baris)], { encoding: "utf8" }));
		if (jenis === "price" || jenis === "stock") j.cek(info.ada > 5, `the ${jenis} template lists only ${info.ada} items`);
		await unggah(berkas);
		const lihat = await hasil();
		const cocok = (h) => harap.every(([k, alasan], i) => h[i]?.[0] === k && (!alasan || h[i][1].includes(alasan))) && h.length === harap.length;
		j.cek(cocok(lihat), `${jenis} preview: ${JSON.stringify(lihat)}`);
		await j.foto(`impor-${jenis}`);
		const n = harap.filter(([k]) => k === "New" || k === "Changed").length;
		await ie.getByRole("button", { name: `Save ${n} rows`, exact: true }).dblclick();
		await ie.locator(".erp-ie-selesai").filter({ hasText: `Saved: ${n} rows.` }).waitFor();
		j.cek(cocok(await hasil()), `${jenis} saved: ${JSON.stringify(await hasil())}`);
	};

	await satu(
		"item",
		[
			{ "Kode Barang": UJI.barang, "Nama Barang": "_Uji Barang Mudah", Grup: "kemasan", Satuan: "Pcs" },
			{ "Kode Barang": "CTH-DUS", "Nama Barang": "Dus", Grup: "Kemasan", Satuan: "Buah" },
			{ "Kode Barang": "_Uji-MUDAH-2", "Nama Barang": "x", Grup: "Salah", Satuan: "Pcs" },
			{ "Kode Barang": "_Uji-MUDAH-2", "Nama Barang": "x", Grup: "Kemasan", Satuan: "Karton Besar" },
		],
		[["New"], ["Unchanged"], ["Refused", "The group must be one of"], ["Refused", "No unit Karton Besar."]]
	);
	j.cek((await nilai("Item", UJI.barang, "item_group")).item_group === "Kemasan", "the item is not stored");

	await satu(
		"customer",
		[
			{ "Nama Pelanggan": TOKO_IMPOR, Telepon: "081234567890", Alamat: "Jl. Uji 1", Kota: "Bandung", "Daftar Harga": UJI.daftar, Catatan: "x" },
			{ "Nama Pelanggan": "Toko Contoh Sejahtera" },
			{ "Nama Pelanggan": "_Uji Tanpa Kota", Alamat: "Jl. Uji 2" },
			{ "Nama Pelanggan": "_Uji Salah Daftar", "Daftar Harga": "Tidak Ada" },
			{ "Nama Pelanggan": TOKO_IMPOR },
			{ Telepon: "0812" },
		],
		[["New"], ["Unchanged"], ["Refused", "needs a city"], ["Refused", "No price list Tidak Ada."], ["Refused"], ["Refused", "Name is empty."]]
	);
	j.cek(await ie.getByText("Columns ignored: Catatan").count(), "does not name the ignored column");
	const toko = await nilai("Customer", TOKO_IMPOR, ["default_price_list", "mobile_no", "customer_primary_address"]);
	j.cek(toko.default_price_list === UJI.daftar && toko.mobile_no === "081234567890" && toko.customer_primary_address, `the customer: ${JSON.stringify(toko)}`);

	await satu("supplier", [{ "Nama Supplier": UJI.pemasok, Telepon: "0811222333", Alamat: "Jl. Uji 3", Kota: "Jakarta" }], [["New"]]);
	j.cek((await nilai("Supplier", UJI.pemasok, "name")).name, "the supplier is not stored");

	const harga = (kode, n, lain = {}) => ({ "Kode Barang": kode, Satuan: "Pcs", "Harga Baru": n, ...lain });
	await satu(
		"price",
		[
			harga(UJI.barang, 1500),
			harga(UJI.barang, "1.400,50", { "Daftar Harga": UJI.daftar }),
			harga(UJI.barang, "1.250", { "Daftar Harga": UJI.daftar }),
			harga(UJI.barang, "mahal"),
			harga(UJI.barang, null),
			harga("TIDAK-ADA", 5),
			harga(UJI.barang, 1600),
		],
		[["New"], ["New"], ["Refused", "ambiguous"], ["Refused", "not a number"], ["Skipped"], ["Refused", "No item TIDAK-ADA."], ["Refused", "The same as row 2."]]
	);
	const harga2 = await daftar("Item Price", { item_code: UJI.barang }, ["price_list", "price_list_rate"]);
	j.cek(harga2.map((h) => h.price_list_rate).sort().join() === "1400.5,1500", `stored prices ${JSON.stringify(harga2)}`);

	const hitung = (n, lain = {}) => ({ "Kode Barang": UJI.barang, Gudang: "Gudang Pluit", "Jumlah Hitungan": n, ...lain });
	await satu(
		"stock",
		[hitung(12, { "Harga Modal per Satuan": 1000 }), hitung(3, { Gudang: "Gudang Barang Jadi" }), hitung(null), hitung(3, { Gudang: "Gudang Bulan" }), hitung(-4)],
		[["Changed", "was 0"], ["Refused", "No cost known"], ["Skipped"], ["Refused", "No warehouse Gudang Bulan."], ["Refused", "below 0"]]
	);
	const dok = ie.locator('a[href*="/stock-reconciliation/"]');
	j.cek((await nilai("Stock Reconciliation", await dok.innerText(), "docstatus")).docstatus === 0, "the stock count is not a draft");
	await dok.click();
	await page.waitForFunction(() => window.cur_frm?.doctype === "Stock Reconciliation" && cur_frm.doc.items?.length === 1);
	await page.waitForLoadState("networkidle");
	await j.foto("impor-stock-draf");

	// Wrong files: the reason in words, nothing to save.
	await ke(page, "stock/import-excel", ".erp-ie-kartu");
	await pilih("customer");
	const palsu = join(HASIL, `${UJI.berkas}palsu.xlsx`);
	writeFileSync(palsu, `not an Excel file ${Date.now()}`);
	const kosong = join(HASIL, `${UJI.berkas}kepala.csv`);
	writeFileSync(kosong, "satu,dua\n1,2\n");
	j.sengaja = true;
	for (const [berkas, kata] of [[palsu, "not a valid Excel file"], [kosong, "No header row found"]]) {
		await unggah(berkas);
		const alert = ie.getByRole("alert").filter({ hasText: kata });
		await alert.waitFor().catch(() => {});
		const ada = (await ie.innerText()) + (await page.locator(".modal.show").allInnerTexts()).join(" ");
		j.cek(await alert.count(), `a wrong file (${kata}) shows: ${ada.slice(-250)}`);
		await j.foto(`impor-salah-${berkas === palsu ? "isi" : "kepala"}`);
		await page.keyboard.press("Escape");
		if (await dialog(page).count()) await ke(page, "stock/import-excel", ".erp-ie-kartu").then(() => pilih("customer"));
	}
	const txt = join(HASIL, `${UJI.berkas}salah.txt`);
	writeFileSync(txt, "x");
	await ie.getByRole("button", { name: /^Choose (file|another file)$/ }).click();
	await dialogSiap(page);
	await page.locator('.modal.show input[type="file"]').first().setInputFiles(txt);
	await page.waitForTimeout(700);
	j.cek(/invalid file type/i.test(await page.locator("body").innerText()), "a .txt file is dropped without a word");
	await j.foto("impor-salah-txt");
	j.sengaja = false;
}

// ---- 3. Stock Entry list and 4. Sales List --------------------------------------------------------------------------
async function kirimPluit(j) {
	const { page } = j;
	await ke(page, "stock/stock-entry", ".frappe-list");
	// On a phone Frappe moves the button into the "..." menu.
	await page.setViewportSize({ width: 390, height: 844 });
	await page.locator(".menu-btn-group button:visible").first().click();
	const diMenu = page.getByText("Send to Gudang Pluit", { exact: true }).locator("visible=true");
	await diMenu.first().waitFor({ timeout: 3000 }).catch(() => {});
	j.cek(await diMenu.count(), "the button cannot be reached on a phone");
	await j.foto("pluit-hp");
	await page.keyboard.press("Escape");
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.getByRole("button", { name: "Send to Gudang Pluit", exact: true }).click();
	await page.waitForFunction(() => window.cur_frm?.doctype === "Stock Entry" && cur_frm.doc.stock_entry_type);
	await page.waitForLoadState("networkidle");
	const d = await page.evaluate(() => (({ stock_entry_type, purpose, from_warehouse, to_warehouse, company }) => ({ stock_entry_type, purpose, from_warehouse, to_warehouse, company }))(cur_frm.doc));
	j.cek(d.stock_entry_type === "Material Transfer" && d.purpose === "Material Transfer", `type ${JSON.stringify(d)}`);
	j.cek(/^Gudang Barang Jadi - /.test(d.from_warehouse) && /^Gudang Pluit - /.test(d.to_warehouse), `both warehouses are not filled: ${JSON.stringify(d)}`);
	// A line takes both warehouses, also when it is typed after the form opened. Nobody types within its first second,
	// while its own requests still run (in WebKit a line set then stays without them).
	await page.waitForTimeout(1500);
	const baris = await page.evaluate(async () => {
		const r = cur_frm.doc.items?.[0] || cur_frm.add_child("items");
		await frappe.model.set_value(r.doctype, r.name, "item_code", "CTH-EMBER-10L");
		await new Promise((s) => setTimeout(s, 1500));
		cur_frm.refresh_field("items");
		return { s: r.s_warehouse, t: r.t_warehouse, uom: r.uom };
	});
	j.cek(baris.s === d.from_warehouse && baris.t === d.to_warehouse, `the line's warehouses ${JSON.stringify(baris)}`);
	await j.foto("pluit-formulir");
}

const angka = (t) => Number(t.replace(/[^\d,-]/g, "").replace(",", "."));
async function daftarPenjualan(j) {
	const { page } = j;
	const faktur = (await daftar("Sales Invoice", { docstatus: 1 }, ["name", "posting_date", "customer", "net_total", "outstanding_amount"])).filter((f) => f.posting_date.startsWith("2026-10"));
	await ke(page, "selling/query-report/Sales List", ".page-form");
	await page.waitForFunction(() => frappe.query_report?.get_filter_value("company"));
	const saring = (isi) =>
		page.evaluate(async (isi) => {
			await frappe.query_report.set_filter_value(isi);
			// Setting a filter starts a refresh of its own; the last one to end holds the new filters.
			await new Promise((s) => setTimeout(s, 700));
			// A refused refresh never ends its promise.
			await Promise.race([frappe.query_report.refresh(), new Promise((s) => setTimeout(s, 6000))]);
			return (frappe.query_report.data || []).filter((r) => r.customer_name || r.invoice).map((r) => ({ ...r }));
		}, isi);
	const baris = await saring({ dari: "2026-10-01", sampai: "2026-10-31" });
	const isi = baris.filter((r) => r.invoice);
	const total = baris.find((r) => !r.invoice);
	j.cek(new Set(isi.map((r) => r.invoice)).size === faktur.length && faktur.length > 0, `${isi.length} rows for ${faktur.length} invoices`);
	const jumlah = (k) => faktur.reduce((n, f) => n + f[k], 0);
	j.cek(Math.abs(total?.amount - jumlah("net_total")) < 1, `total ${total?.amount}, invoices ${jumlah("net_total")}`);
	j.cek(Math.abs(total?.sisa - jumlah("outstanding_amount")) < 1, `not paid yet ${total?.sisa}, invoices ${jumlah("outstanding_amount")}`);
	await page.locator(".dt-row .dt-cell").first().waitFor();
	const tampak = await page.locator(".datatable").innerText();
	j.cek(tampak.includes("Total") && tampak.includes(faktur[0].name), "the table does not show the invoices");
	// The total row has no quantity and no price: a zero there reads as one.
	const nol = (await page.locator(".dt-scrollable .dt-row").last().locator(".dt-cell").allInnerTexts()).map((t) => t.trim());
	const [, , , , , , qty, , rate] = nol;
	j.cek(!qty && !rate, `the total row shows quantity "${qty}" and price "${rate}"`);
	await j.foto("penjualan-isi");
	const lain = await saring({ customer: "UD Contoh Sinar" });
	j.cek(!lain.length, `another customer still shows ${lain.length} rows`);
	j.sengaja = true;
	const sampai = page.locator('.page-form input[data-fieldname="sampai"]');
	await sampai.click();
	await sampai.fill("01-09-2026");
	await sampai.press("Tab");
	const tolak = page.locator(".modal.show").filter({ hasText: "on or before the To date" });
	await tolak.waitFor().catch(() => {});
	await j.foto("penjualan-tanggal-salah");
	j.cek(await tolak.count(), "a From date after the To date is not refused in words");
	j.sengaja = false;
}

// ---- 5. Customer form and the price in a Sales Order ----------------------------------------------------------------
async function hargaPelanggan(j, { item_code, uom, price_list_rate }) {
	const { page } = j;
	await ke(page, `selling/customer/${encodeURIComponent(TOKO)}`, ".form-tabs");
	const kotak = page.locator('.frappe-control[data-fieldname="default_price_list"]').first();
	await page.waitForFunction(() => window.cur_frm?.doctype === "Customer");
	const tab = await page.evaluate(() => {
		const f = cur_frm.fields_dict.default_price_list;
		cur_frm.scroll_to_field("default_price_list");
		return { sembunyi: !!f.df.hidden, status: f.disp_status, label: f.df.label };
	});
	await kotak.waitFor().catch(() => {});
	j.cek(await kotak.isVisible(), `the price list field is not shown (${JSON.stringify(tab)})`);
	const input = kotak.locator("input").first();
	j.cek((await input.inputValue()) === UJI.daftar, `the price list field holds "${await input.inputValue()}"`);
	await input.click();
	await input.fill("Harga");
	await page.waitForTimeout(1200);
	const saran = (await kotak.locator('[role="option"]').allInnerTexts()).join(" | ");
	j.cek(saran.includes("Harga Pola 2026") && !saran.includes("Harga Bahan Baku"), `the price lists offered: ${saran}`);
	await j.foto("pelanggan");

	const normal = (await nilai("Selling Settings", "Selling Settings", "selling_price_list")).selling_price_list || "Harga Pola 2026";
	const biasa = (await daftar("Item Price", { price_list: normal, item_code, uom }, ["price_list_rate"]))[0].price_list_rate;
	// An item the region's list has no price for: always the normal price.
	const lain = (await daftar("Item Price", { price_list: normal, uom, item_code: ["like", "BASKOM-303-%"] }, ["item_code", "price_list_rate"]))[0];
	await ke(page, "selling/sales-order/new", ".form-layout");
	await page.waitForFunction(() => window.cur_frm?.doctype === "Sales Order" && cur_frm.doc.__islocal);
	const pembeli = async (nama) => {
		await page.evaluate((n) => cur_frm.set_value("customer", n), nama);
		await page.waitForTimeout(2500);
		await page.waitForLoadState("networkidle");
	};
	await pembeli(TOKO);
	for (const [i, kode] of [item_code, lain.item_code].entries())
		await page.evaluate(
			async ([i, kode, uom]) => {
				const r = cur_frm.doc.items[i] || cur_frm.add_child("items");
				await frappe.model.set_value(r.doctype, r.name, "item_code", kode);
				await new Promise((s) => setTimeout(s, 2000));
				if (r.uom !== uom) await frappe.model.set_value(r.doctype, r.name, "uom", uom);
				await new Promise((s) => setTimeout(s, 1200));
			},
			[i, kode, uom]
		);
	const harga = () => page.evaluate(() => cur_frm.doc.items.map((r) => r.rate).join());
	const daerah = `${price_list_rate},${lain.price_list_rate}`;
	j.cek((await harga()) === daerah, `${TOKO}: prices ${await harga()}, not ${daerah}`);
	await j.foto("pesanan");
	await pembeli(TOKO_NORMAL);
	j.cek((await harga()) === `${biasa},${lain.price_list_rate}`, `${TOKO_NORMAL}: prices ${await harga()}, not ${biasa},${lain.price_list_rate}`);
	await pembeli(TOKO);
	j.cek((await harga()) === daerah, `back to ${TOKO}: prices ${await harga()}, not ${daerah}`);
}

// ---- 6. Produksi ----------------------------------------------------------------------------------------------------
async function produksi() {
	const op = await masuk("operator@example.com");
	for (const [metode, params, tulis] of [
		["harga_daerah.get_data", {}, false],
		["harga_daerah.create_list", { nama: UJI.daftar }, true],
		["impor_excel.template", { jenis: "price" }, false],
		["impor_excel.terapkan", { jenis: "customer", file_url: "/private/files/x.xlsx" }, true],
	]) {
		const { status } = await op.panggil(`erp_internal.${metode}`, params, tulis);
		cek(status === 403, `Produksi: ${metode} answered ${status}, not 403`);
	}
	await op.context.close();
}

// ---- 7. Every page in both languages and themes, at two widths ------------------------------------------------------
const HALAMAN = {
	harga: ["selling/region-prices", ".erp-hd-kosong", async (p) => {
		await p.locator(".erp-hd-alat button").filter({ hasText: UJI.daftar }).click();
		await p.locator(".erp-hd-tabel tbody tr").first().waitFor();
	}],
	impor: ["stock/import-excel", ".erp-ie-kartu", async (p) => {
		await p.locator('.erp-ie-kartu[data-jenis="customer"]').click();
		await p.locator(".erp-ie-langkah button").filter({ hasText: /Choose file|Pilih/ }).first().click();
		await dialogSiap(p);
		await p.locator('.modal.show input[type="file"]').first().setInputFiles(join(HASIL, `${UJI.berkas}customer.xlsx`));
		await p.locator(".modal.show .btn-modal-primary").click();
		await p.locator(".erp-hd-tabel tbody tr").first().waitFor();
	}],
	stok: ["stock/stock-entry", ".frappe-list", async () => {}],
	penjualan: ["selling/query-report/Sales List", ".page-form", async (p) => {
		await p.waitForFunction(() => frappe.query_report?.get_filter_value("company"));
		await p.evaluate(async () => {
			await frappe.query_report.set_filter_value({ dari: "2026-10-01", sampai: "2026-10-31" });
			await frappe.query_report.refresh();
		});
		await p.locator(".dt-row .dt-cell").first().waitFor();
	}],
	pelanggan: [`selling/customer/${encodeURIComponent(TOKO)}`, ".form-tabs", async (p) => {
		await p.waitForFunction(() => window.cur_frm?.doctype === "Customer");
		await p.evaluate(() => cur_frm.scroll_to_field("default_price_list"));
		await p.locator('.frappe-control[data-fieldname="default_price_list"]').first().waitFor();
	}],
};
// Words on the page (texts, hints, names for the screen reader) that are the same in English and Indonesian are not
// translated, unless they are data or on this list.
const SAMA = /^(Item|Qty|Total|Status|ID|Menu|Filter|Home|Email|Excel|Data|Admin|Super Admin|Customer|Delivery Note|Draft|Tag|Format|Import|Normal|Sales Order|Invoice|Region|My Device|.{1,2})$/i;
const kataHalaman = (page, akar) =>
	page.evaluate((akar) => {
		const kata = new Set();
		const wadah = [...document.querySelectorAll(akar)].filter((e) => e.offsetParent);
		for (const w of wadah) {
			for (const e of [w, ...w.querySelectorAll("*")]) {
				if (!e.checkVisibility?.({ visibilityProperty: true }) || e.closest("tbody, .dt-row:not(.dt-row-header), .tb-selected-value, .tooltip-content")) continue;
				if (e.closest(".erp-ie .erp-hd-tabel th:nth-child(n + 4)")) continue; // the file's own headers
				for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) kata.add(n.data.trim().replace(/\s+/g, " "));
				for (const a of ["placeholder", "aria-label"]) if (e.getAttribute(a)?.trim()) kata.add(e.getAttribute(a).trim());
			}
		}
		return [...kata].filter((k) => /[A-Za-z]{3}/.test(k));
	}, akar);
const AKAR = { harga: ".erp-hd", impor: ".erp-hd", stok: ".inner-group-button, .custom-actions", penjualan: ".page-form, .dt-header", pelanggan: '.frappe-control[data-fieldname="default_price_list"]' };

const kamus = { en: {}, id: {} };
async function tampilan(j, bahasa, daftarHalaman) {
	const { page } = j;
	for (const nama of daftarHalaman) {
		const [jalur, siap, buka] = HALAMAN[nama];
		await page.setViewportSize({ width: 1440, height: 900 });
		await ke(page, jalur, siap);
		cek((await page.evaluate(() => frappe.boot.lang)) === bahasa, `${nama}: the page is not in ${bahasa}`);
		await buka(page);
		await page.waitForTimeout(500);
		kamus[bahasa][nama] = await kataHalaman(page, AKAR[nama]);
		for (const tema of ["light", "dark"]) {
			await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), tema);
			for (const lebar of [1440, 390]) {
				await page.setViewportSize({ width: lebar, height: 900 });
				await page.waitForTimeout(400);
				const u = await page.evaluate(() => {
					// Buttons whose own words do not fit in them.
					const potong = [...document.querySelectorAll(".erp-hd button")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.innerText);
					// The price table fits its box; the import's table has the file's columns and may scroll in it.
					const harga = document.querySelector(".erp-hd:not(.erp-ie) .erp-hd-kotak");
					return { geser: document.documentElement.scrollWidth - innerWidth, potong, tabel: harga ? harga.scrollWidth - harga.clientWidth : 0, pil: [...document.querySelectorAll(".erp-ie .indicator-pill")].filter((e) => e.scrollHeight > 32).length };
				});
				const di = `${nama} ${bahasa} ${tema} ${lebar} px`;
				cek(u.geser <= 0, `${di}: scrolls sideways by ${u.geser} px`);
				cek(!u.potong.length, `${di}: cut buttons ${u.potong.join(", ")}`);
				cek(!u.pil, `${di}: ${u.pil} results are broken over several lines`);
				cek(u.tabel <= 0, `${di}: the price boxes are cut by ${u.tabel} px`);
				await j.foto(`${nama}-${bahasa}-${tema}-${lebar}`);
				if (AKAR[nama] === ".erp-hd" && lebar === 390 && tema === "light") {
					await page.locator(".erp-hd > :last-child > :last-child, .erp-hd section:last-child .btn-primary").last().scrollIntoViewIfNeeded();
					await j.foto(`${nama}-${bahasa}-bawah-390`);
				}
			}
		}
	}
}

// Up to three windows side by side; one that breaks does not stop the others.
async function serentak(...kerja) {
	await Promise.all(
		kerja.map(async ([nama, fn]) => {
			const j = await jendela(nama);
			try {
				let jam;
				const batas = new Promise((_, tolak) => (jam = setTimeout(tolak, 120000, new Error("not done after 120 s"))));
				await Promise.race([fn(j), batas]).finally(() => clearTimeout(jam));
			} catch (e) {
				cek(false, `${nama}: ${String(e).split("\n").slice(0, 4).join(" ").slice(0, 500)}`);
				await j.foto(`gagal-${nama}`).catch(() => {});
			}
			j.cek(!j.galat.length, `console errors: ${[...new Set(j.galat)].join(" | ").slice(0, 700)}`);
			await j.context.close();
		})
	);
}

const mulai = Date.now();
try {
	const awal = await bersih();
	if (awal.length) throw new Error(`leftovers of an earlier run stay: ${awal.join("; ")}`);
	await bahasa_ke("en");
	for (const customer_name of [TOKO, TOKO_NORMAL]) await buat({ doctype: "Customer", customer_name, customer_type: "Company" });
	await produksi();
	let harga;
	await serentak(["region prices", async (j) => (harga = await hargaDaerah(j))], ["sales list", daftarPenjualan], ["send to Pluit", kirimPluit]);
	if (harga) await serentak(["import", impor], ["customer price", (j) => hargaPelanggan(j, harga)]);
	else cek(false, "import and customer price not run: no region price was made");
	for (const bahasa of ["en", "id"]) {
		await bahasa_ke(bahasa);
		await serentak(
			[`look ${bahasa} 1`, (j) => tampilan(j, bahasa, ["harga", "stok"])],
			[`look ${bahasa} 2`, (j) => tampilan(j, bahasa, ["impor"])],
			[`look ${bahasa} 3`, (j) => tampilan(j, bahasa, ["penjualan", "pelanggan"])]
		);
	}
	for (const nama of Object.keys(HALAMAN)) {
		const inggris = (kamus.id[nama] || []).filter((k) => kamus.en[nama]?.includes(k) && !SAMA.test(k) && !k.includes("_Uji") && !k.includes("_uji"));
		cek(!inggris.length, `${nama}: the same words in Indonesian as in English: ${inggris.join(" | ")}`);
	}
} catch (e) {
	cek(false, String(e).slice(0, 600));
} finally {
	await bahasa_ke(pelaku.bahasa);
	const sisa = await bersih().catch((e) => [String(e)]);
	cek(!sisa.length, `not deleted: ${sisa.join("; ")}`);
	await browser.close();
}
console.log(`${lulus} checks passed in ${Math.round((Date.now() - mulai) / 1000)} s`);
console.log(gagal.length ? `FAILED (${gagal.length}):\n- ${gagal.join("\n- ")}` : "Admin pages OK");
process.exit(gagal.length ? 1 : 0);
