// Browser check of the short Purchase Order and of the windows that fill in missing data on the page itself (Abel 2026-12-31),
// as the Admin.
//
//   ERP_SANDI=<password> node tools/beli.mjs    # ERP_URL defaults to http://erp.localhost:8002; about a minute
//
// It makes a supplier, its address, two orders and an Item Price, all named "Uji Beli", and deletes them at the end (and
// before the start when an earlier run broke off). Screenshots: tools/hasil/beli-*.png.

import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const URL = (process.env.ERP_URL || "http://erp.localhost:8002").replace(/\/$/, "");
const SANDI = process.env.ERP_SANDI;
if (!SANDI) {
	console.error("Set ERP_SANDI to the sample users' password (SAMPLE_PASSWORD in the bench's .env).");
	process.exit(2);
}
const HASIL = join(dirname(fileURLToPath(import.meta.url)), "hasil");
mkdirSync(HASIL, { recursive: true });
const PEMASOK = "Uji Beli Pemasok";
const BARANG = "UJI-BELI-BAHAN";
const JADI = "UJI-BELI-JADI";

const gagal = [];
let lulus = 0;
const cek = (ok, pesan) => (ok ? lulus++ : (gagal.push(pesan), console.log(`FAIL ${pesan}`)));

const browser = await chromium.launch();
async function masuk(usr) {
	const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
	const r = await context.request.post(`${URL}/api/method/login`, { form: { usr, pwd: SANDI } });
	if (!r.ok()) throw new Error(`login as ${usr} failed (${r.status()})`);
	const page = await context.newPage();
	page.setDefaultTimeout(20000);
	page.galat = [];
	page.on("pageerror", (e) => page.galat.push(String(e.stack || e).slice(0, 700)));
	await page.goto(`${URL}/desk/buying`);
	await page.waitForFunction(() => window.frappe?.csrf_token && frappe.boot);
	const token = await page.evaluate(() => frappe.csrf_token);
	const panggil = async (metode, params = {}) => {
		const form = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]));
		const r = await context.request.post(`${URL}/api/method/${metode}`, { form, headers: { "X-Frappe-CSRF-Token": token } });
		const j = await r.json().catch(() => ({}));
		return { ok: r.ok(), message: j.message, pesan: j._server_messages || j.exception || "" };
	};
	return { page, panggil };
}
const sa = await masuk("superadmin@example.com");
const { page, panggil } = await masuk("admin@example.com");
const daftar = async (doctype, filters, fields = ["name"]) => (await sa.panggil("frappe.client.get_list", { doctype, filters, fields, limit_page_length: 50 })).message || [];
async function bersih() {
	const sisa = [];
	const hapus = async (doctype, filters) => {
		for (const { name, docstatus } of await daftar(doctype, filters, ["name", "docstatus"])) {
			if (docstatus === 1) await sa.panggil("frappe.client.cancel", { doctype, name });
			const r = await sa.panggil("frappe.client.delete", { doctype, name });
			if (!r.ok) sisa.push(`${doctype} ${name}: ${r.pesan.slice(0, 200)}`);
		}
	};
	await hapus("Purchase Order", { supplier: PEMASOK });
	await hapus("Sales Order", { customer: PEMASOK });
	await hapus("Address", { address_title: PEMASOK });
	for (const d of ["Supplier", "Customer"]) await hapus(d, { name: PEMASOK });
	await hapus("BOM", { item: JADI });
	await hapus("Machine Capacity", { item: JADI });
	await hapus("Item Price", { item_code: ["in", [BARANG, JADI]] });
	await hapus("Item", { name: ["in", [BARANG, JADI]] });
	return sisa;
}
const foto = (n) => page.screenshot({ path: join(HASIL, `beli-${n}.png`), fullPage: true });
const tampak = (f) => page.locator(`.form-page .frappe-control[data-fieldname="${f}"]:visible`).count();
const isi = (f, v) => page.evaluate(async ([f, v]) => void (await cur_frm.set_value(f, v)), [f, v]);
const nilai = (f) => page.evaluate((f) => cur_frm.doc[f], f);
const tunggu = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 12000 }).then(() => true, () => false);
const barang = (kode) =>
	page.evaluate(async (kode) => {
		const d = cur_frm.doc.items.find((d) => !d.item_code) || cur_frm.add_child("items");
		await frappe.model.set_value(d.doctype, d.name, "item_code", kode);
	}, kode);
const tombol = (teks) => page.locator("a.erp-perbaiki:visible", { hasText: teks });
const jendela = page.locator(".modal.show");
const isian = (f) => jendela.locator(`.frappe-control[data-fieldname="${f}"] :is(input, textarea)`).first();
const simpan = () => jendela.locator(".btn-primary:visible, .btn-modal-primary:visible").first().click();
async function baru(doctype) {
	const lama = await page.evaluate(() => window.cur_frm?.doc?.name);
	await page.evaluate((d) => void frappe.new_doc(d), doctype);
	await page.waitForFunction(([d, lama]) => window.cur_frm?.doctype === d && cur_frm.is_new() && cur_frm.doc.name !== lama, [doctype, lama]);
	await page.waitForTimeout(1500);
	await page.keyboard.press("Escape");
}

const awal = await bersih();
if (awal.length) throw new Error(`leftovers: ${awal}`);
let galat;
try {
	const kata = await page.evaluate(() => Object.fromEntries(["Fill in the address", "Add a selling price", "Fill the Packing table of the item"].map((k) => [k, __(k)])));
	const bulan = await page.evaluate(() => frappe.datetime.get_today().slice(0, 7));
	const siap = async (doc) => {
		const r = await panggil("frappe.client.insert", { doc });
		if (!r.ok) throw new Error(`${doc.doctype}: ${r.pesan.slice(0, 300)}`);
		return r.message;
	};
	await siap({ doctype: "Supplier", supplier_name: PEMASOK });
	await siap({ doctype: "Customer", customer_name: PEMASOK, customer_type: "Company" });
	await siap({ doctype: "Item", item_code: BARANG, item_group: "Bahan Baku", stock_uom: "Kg" });
	const jadi = await siap({ doctype: "Item", item_code: JADI, item_group: "Barang Jadi", stock_uom: "Pcs" });
	cek(!jadi.is_purchase_item, "a new finished good is not bought");

	// ---- the new order ----
	await baru("Purchase Order");
	cek(await tunggu((b) => (cur_frm.doc.erp_nomor || "").endsWith(b) || /\d/.test(cur_frm.doc.erp_nomor || ""), bulan), `a number is proposed: ${await nilai("erp_nomor")}`);
	cek((await tampak("erp_nomor")) === 1, "PO Number shows");
	const usul = await nilai("erp_nomor");
	cek((await nilai("schedule_date")) === (await nilai("transaction_date")), "the date needed is filled");
	for (const f of ["taxes", "taxes_and_charges", "total_taxes_and_charges", "supplier_address"]) cek(!(await tampak(f)), `${f} hidden`);
	cek((await page.locator(".form-tabs .nav-link:visible").count()) <= 1, "no Address & Contact tab");
	const kolom = await page.locator('.frappe-control[data-fieldname="items"] .grid-heading-row .grid-static-col:visible').evaluateAll((e) => e.map((x) => x.dataset.fieldname));
	cek(kolom.includes("item_code") && kolom.includes("rate") && !kolom.includes("warehouse") && !kolom.includes("schedule_date"), `columns: ${kolom}`);
	await foto("baru");

	const cari = async (txt) => (await panggil("erpnext.controllers.queries.item_query", { doctype: "Item", txt, searchfield: "name", start: 0, page_len: 20, filters: { is_purchase_item: 1, has_variants: 0 } })).message.map((r) => r[0] ?? r.value);
	cek((await cari("SEAL-CAP")).filter((n) => /^SEAL-CAP/.test(n)).length === 0, "no Seal Cap in the item list");
	cek((await cari(BARANG)).includes(BARANG), "the material is in the item list");

	// ---- the address, in a window on the same page ----
	await isi("supplier", PEMASOK);
	const t = tombol(kata["Fill in the address"]);
	cek(await t.waitFor({ timeout: 8000 }).then(() => true, () => false), "the button for a missing address");
	await foto("tanpa-alamat");
	const nama = await nilai("name");
	await t.click();
	await jendela.waitFor();
	await page.waitForTimeout(500);
	await foto("jendela-alamat");
	await simpan();
	await page.waitForTimeout(800);
	cek((await daftar("Address", { address_title: PEMASOK })).length === 0, "an empty address is not saved");
	await page.keyboard.press("Escape").catch(() => {});
	if (!(await isian("city").isVisible().catch(() => false))) await t.click();
	await isian("address_line1").fill("Jl. Uji No. 1\nKawasan Industri");
	await isian("city").fill("Tangerang");
	await isian("phone").fill("021-5551234");
	await simpan();
	cek(await tunggu(() => !!cur_frm.doc.supplier_address), "the address is used at once");
	cek((await nilai("name")) === nama, "still the same order on the same page");
	cek(await tunggu(() => /Tangerang/.test(cur_frm.doc.address_display || "")), `address text: ${await nilai("address_display")}`);
	await page.waitForTimeout(700);
	cek((await t.count()) === 0, "the button is gone");
	cek((await daftar("Address", { address_title: PEMASOK })).length === 1, "one address");

	// ---- price, PPN ----
	await barang(BARANG);
	await page.waitForTimeout(1500);
	// Typed like a person: quantity, Tab, Tab, price, Tab.
	await page.locator('.frappe-control[data-fieldname="items"] .grid-body .grid-row [data-fieldname="qty"]').first().click();
	await page.keyboard.press("ControlOrMeta+a");
	await page.keyboard.type("10", { delay: 60 });
	await page.keyboard.press("Tab");
	await page.waitForTimeout(250);
	await page.keyboard.press("Tab");
	await page.waitForTimeout(250);
	await page.keyboard.type("12000", { delay: 60 });
	await page.keyboard.press("Tab");
	cek(await tunggu(() => cur_frm.doc.grand_total === 120000), `total: ${await nilai("grand_total")}`);
	cek(!!(await page.evaluate(() => cur_frm.doc.items[0].warehouse)), "the warehouse is filled out of sight");
	await isi("erp_ppn", 11);
	cek(await tunggu(() => cur_frm.doc.grand_total === 133200), `with PPN 11: ${await nilai("grand_total")}`);
	cek(!(await tampak("taxes")), "the tax table stays hidden");
	cek((await tampak("total")) === 1, "the subtotal shows beside a PPN");
	await foto("isi");
	await isi("erp_ppn", 0);
	cek(await tunggu(() => cur_frm.doc.grand_total === 120000 && !cur_frm.doc.taxes.length), `PPN off again: ${await nilai("grand_total")}`);
	await isi("erp_ppn", 11);
	await tunggu(() => cur_frm.doc.grand_total === 133200);
	// The quantity changed after the price was typed: ERPNext asks for prices again.
	const ubah = async (f, v) => {
		await page.evaluate(([f, v]) => void frappe.model.set_value(cur_frm.doc.items[0].doctype, cur_frm.doc.items[0].name, f, v), [f, v]);
		await page.waitForTimeout(2500);
	};
	await ubah("qty", 11);
	cek((await page.evaluate(() => cur_frm.doc.items[0].rate)) === 12000, `never bought: the typed price stays after a new quantity: ${await page.evaluate(() => cur_frm.doc.items[0].rate)}`);
	await ubah("qty", 10);
	// The order's date changed: a typed price and number stay, the date needed is filled again.
	await isi("erp_nomor", "UJI-BELI-7");
	await isi("transaction_date", await page.evaluate(() => frappe.datetime.add_days(frappe.datetime.get_today(), -1)));
	await page.waitForTimeout(2500);
	cek((await page.evaluate(() => cur_frm.doc.items[0].rate)) === 12000, `the typed price stays: ${await page.evaluate(() => cur_frm.doc.items[0].rate)}`);
	cek((await nilai("erp_nomor")) === "UJI-BELI-7", `the typed number stays: ${await nilai("erp_nomor")}`);
	cek(!!(await nilai("schedule_date")), "the date needed is filled again");
	const [hari, kemarin, nanti] = await page.evaluate(() => [0, -1, 20].map((n) => frappe.datetime.add_days(frappe.datetime.get_today(), n)));
	await isi("schedule_date", nanti);
	await isi("transaction_date", hari);
	await page.waitForTimeout(1500);
	cek((await nilai("schedule_date")) === nanti && (await page.evaluate(() => cur_frm.doc.items[0].schedule_date)) === nanti, `a picked date needed stays: ${await nilai("schedule_date")}`);
	await isi("transaction_date", kemarin);
	await page.waitForTimeout(1500);
	// A quantity without an item is refused, never dropped.
	await page.evaluate(() => {
		const d = cur_frm.add_child("items");
		d.qty = 500;
		cur_frm.refresh_field("items");
		void Promise.resolve(cur_frm.save()).catch(() => {});
	});
	await page.waitForTimeout(3000);
	cek(await page.evaluate(() => cur_frm.is_new() && cur_frm.doc.items.some((d) => !d.item_code && d.qty === 500)), "a row with a quantity but no item is not dropped");
	await foto("baris-tanpa-barang");
	await page.evaluate(() => {
		window.cur_dialog?.hide();
		cur_frm.doc.items.filter((d) => !d.item_code).forEach((d) => frappe.model.clear_doc(d.doctype, d.name));
		cur_frm.refresh_field("items");
	});
	await page.waitForTimeout(600);
	await page.evaluate(() => void cur_frm.save());
	const tersimpan_po = await tunggu(() => !cur_frm.is_new() && !cur_frm.is_dirty());
	if (!tersimpan_po) await foto("gagal-simpan");
	cek(tersimpan_po, `saved: ${await page.evaluate(() => `${window.cur_dialog?.$wrapper?.text().trim().replace(/\s+/g, " ").slice(0, 300)} rows ${JSON.stringify(cur_frm.doc.items.map((d) => [d.item_code, d.qty, d.rate, d.schedule_date]))}`)}`);
	cek((await nilai("grand_total")) === 133200 && (await page.evaluate(() => cur_frm.doc.taxes.length)) === 1, `saved with one tax row: ${await nilai("grand_total")}`);
	const po = await nilai("name");
	await panggil("frappe.client.attach_file", { filename: "uji-beli.txt", filedata: "uji", doctype: "Purchase Order", docname: po, is_private: 1 });
	const kirim = await panggil("frappe.client.submit", { doc: (await panggil("frappe.client.get", { doctype: "Purchase Order", name: po })).message });
	cek(kirim.ok, `submitted ${kirim.pesan.slice(0, 200)}`);

	// ---- the next order: number, address and last price come by themselves ----
	await baru("Purchase Order");
	cek(await tunggu(() => cur_frm.doc.erp_nomor === "UJI-BELI-8"), `the next number: ${await nilai("erp_nomor")}`);
	await isi("supplier", PEMASOK);
	cek(await tunggu(() => !!cur_frm.doc.supplier_address), "the address by itself");
	await barang(BARANG);
	cek(await tunggu(() => cur_frm.doc.items[0].rate === 12000), `the last price: ${await page.evaluate(() => cur_frm.doc.items[0].rate)}`);
	await page.waitForTimeout(700);
	cek((await tombol(kata["Fill in the address"]).count()) === 0, "no address button");
	await page.evaluate(() => void frappe.model.set_value(cur_frm.doc.items[0].doctype, cur_frm.doc.items[0].name, "rate", 12500));
	await ubah("qty", 7);
	cek((await page.evaluate(() => cur_frm.doc.items[0].rate)) === 12500, `bought before: the typed price stays after a new quantity: ${await page.evaluate(() => cur_frm.doc.items[0].rate)}`);
	await isi("transaction_date", await page.evaluate(() => frappe.datetime.add_days(frappe.datetime.get_today(), -1)));
	await page.waitForTimeout(2000);
	cek((await page.evaluate(() => cur_frm.doc.items[0].rate)) === 12500, `a price typed over the last one stays: ${await page.evaluate(() => cur_frm.doc.items[0].rate)}`);
	await page.setViewportSize({ width: 390, height: 844 });
	await foto("390");
	await page.setViewportSize({ width: 1440, height: 1000 });

	// ---- a selling price, in a window on the order ----
	await baru("Sales Order");
	await isi("customer", PEMASOK);
	await page.waitForTimeout(1000);
	await barang(JADI);
	const h = tombol(kata["Add a selling price"]);
	cek(await h.waitFor({ timeout: 8000 }).then(() => true, () => false), "the button for a missing price");
	await h.click();
	await jendela.waitFor();
	await page.waitForTimeout(1200);
	await isian("price_list_rate").fill("5500");
	await isian("price_list_rate").blur();
	await foto("jendela-harga");
	await simpan();
	cek(await tunggu(() => cur_frm.doctype === "Sales Order" && cur_frm.doc.items[0].rate === 5500), `the line takes the new price: ${await page.evaluate(() => cur_frm.doc.items?.[0]?.rate)}`);

	// ---- packing, in a window on the report ----
	await page.goto(`${URL}/desk/query-report/Missing Data?item=${JADI}`);
	const k = tombol(kata["Fill the Packing table of the item"]).first();
	await k.waitFor();
	await k.click();
	await jendela.waitFor();
	await page.waitForTimeout(600);
	await foto("jendela-kemasan");
	const kemasan = (await daftar("Item", { item_group: "Kemasan", disabled: 0 }))[0].name;
	await page.evaluate((kode) => {
		const { grid } = cur_dialog.fields_dict.kemasan;
		grid.df.data = [{ idx: 1, name: "row 1", packing_item: kode, pieces: 50 }];
		grid.refresh();
	}, kemasan);
	await simpan();
	await jendela.waitFor({ state: "hidden" }).catch(() => {});
	const tersimpan = (await sa.panggil("frappe.client.get", { doctype: "Item", name: JADI })).message;
	cek(tersimpan.erp_kemasan?.length === 1 && tersimpan.erp_kemasan[0].pieces === 50, `packing saved: ${JSON.stringify(tersimpan.erp_kemasan)?.slice(0, 200)}`);
	cek(page.url().includes("query-report"), "still on the report");
	await page.waitForTimeout(1500);
	cek((await k.count()) === 0, "the report no longer lists it");
	await tombol(await page.evaluate(() => __("Add a Machine Capacity row"))).first().click();
	await jendela.waitFor();
	await page.waitForTimeout(800);
	cek((await isian("cycle_time").count()) === 1 && page.url().includes("query-report"), "machine capacity opens in a window");
	const mesin = (await daftar("Workstation", { name: ["like", "Mesin %"], disabled: 0 }))[0].name;
	await page.evaluate((v) => cur_dialog.set_values(v), { workstation: mesin, cycle_time: 20, cavities: 2, part_weight: 10, material: BARANG });
	await page.waitForTimeout(1000);
	await foto("jendela-kapasitas");
	await simpan();
	await jendela.waitFor({ state: "hidden" }).catch(() => {});
	await page.waitForTimeout(4000);
	const resep = await daftar("BOM", { item: JADI, docstatus: 1 }, ["name", "erp_mesin"]);
	cek(resep.length === 1 && resep[0].erp_mesin === mesin, `the window makes the machine's BOM: ${JSON.stringify(resep)}`);
	await page.keyboard.press("Escape");

	await page.goto(`${URL}/desk/supplier/${encodeURIComponent(PEMASOK)}`);
	await page.waitForFunction(() => window.cur_frm?.doctype === "Supplier");
	await page.waitForTimeout(1500);
	const tab = await page.locator(".form-tabs .nav-link:visible").allInnerTexts();
	cek(tab.length === 3, `supplier tabs: ${tab}`);
	await page.locator(".form-tabs .nav-link:visible").nth(1).click();
	cek(await tampak("disabled"), "Disabled in Details");
	await foto("pemasok");
	cek(!page.galat.length, `page errors: ${page.galat}`);
	cek(usul !== "UJI-BELI-7", "the first proposal was our own");
} catch (e) {
	galat = e;
	await foto("galat").catch(() => {});
}
const sisa = await bersih();
cek(!sisa.length, `not deleted: ${sisa}`);
await browser.close();
if (galat) console.error(galat);
console.log(`${lulus} OK, ${gagal.length} FAIL`);
process.exit(gagal.length || galat ? 1 : 0);
