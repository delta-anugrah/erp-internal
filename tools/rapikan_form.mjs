// Browser check of the short forms (spec 2026-12-30-rapikan-form) as the Admin: what a new Sales Order, a customer and a
// machine show, the proposed PO number, an order without a delivery date in the list and in Update Items.
//
//   ERP_SANDI=<password> node tools/rapikan_form.mjs    # ERP_URL defaults to http://erp.localhost:8002; about a minute
//
// It makes two orders numbered PO-90…/EPP/DA/… and deletes them at the end, and before the start when an earlier run broke
// off. Screenshots: tools/hasil/rapi-*.png.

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
const UJI = "PO-90%/EPP/DA/%";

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
	await page.goto(`${URL}/desk/selling`);
	await page.waitForFunction(() => window.frappe?.csrf_token && frappe.boot);
	const token = await page.evaluate(() => frappe.csrf_token);
	const panggil = async (metode, params = {}) => {
		const form = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]));
		const r = await context.request.post(`${URL}/api/method/${metode}`, { form, headers: { "X-Frappe-CSRF-Token": token } });
		const j = await r.json().catch(() => ({}));
		return { ok: r.ok(), message: j.message, pesan: j._server_messages || "" };
	};
	return { page, panggil };
}
const sa = await masuk("superadmin@example.com");
const { page, panggil } = await masuk("admin@example.com");
const daftar = async (doctype, filters, fields = ["name"]) => (await sa.panggil("frappe.client.get_list", { doctype, filters, fields, limit_page_length: 50 })).message || [];
async function bersih() {
	const sisa = [];
	for (const { name, docstatus } of await daftar("Sales Order", { po_no: ["like", UJI] }, ["name", "docstatus"])) {
		if (docstatus === 1) await sa.panggil("frappe.client.cancel", { doctype: "Sales Order", name });
		const r = await sa.panggil("frappe.client.delete", { doctype: "Sales Order", name });
		if (!r.ok) sisa.push(`${name}: ${r.pesan.slice(0, 200)}`);
	}
	return sisa;
}
const label = (p = page) => p.evaluate(() => [...document.querySelectorAll(".form-page .control-label, .form-page .section-head, .form-tabs .nav-link")].filter((e) => e.offsetParent && e.innerText.trim()).map((e) => e.innerText.trim()));
const foto = (n) => page.screenshot({ path: join(HASIL, `rapi-${n}.png`), fullPage: true });
async function buka(jalur, doctype) {
	await page.goto(`${URL}/desk/${jalur}`);
	await page.waitForFunction((dt) => window.cur_frm?.doctype === dt && cur_frm.fields_dict && !cur_frm.is_loading, doctype);
	await page.waitForTimeout(1500);
}
const baru = async () => {
	const lama = await page.evaluate(() => window.cur_frm?.doc?.name);
	await page.evaluate(() => void frappe.new_doc("Sales Order"));
	await page.waitForFunction((lama) => window.cur_frm?.doctype === "Sales Order" && cur_frm.is_new() && cur_frm.doc.name !== lama, lama);
	await page.waitForTimeout(1500);
};
const tampak = (f) => page.locator(`.form-page .frappe-control[data-fieldname="${f}"]:visible`).count();
async function satu_total(nama) {
	for (const f of ["base_total", "base_net_total", "base_grand_total", "base_rounded_total", "total", "net_total", "rounded_total", "disable_rounded_total", "naming_series", "scan_barcode", "currency"])
		cek(!(await tampak(f)), `${nama}: ${f} hidden`);
	cek(await tampak("grand_total"), `${nama}: the grand total shows`);
}
async function tab_form(nama) {
	const t = await page.locator(".form-tabs .nav-link:visible").allInnerTexts();
	const buang = await page.evaluate(() => ["Terms", "More Info", "Payments"].map((k) => __(k)));
	cek(!t.some((x) => buang.includes(x.trim())), `${nama} tabs: ${t}`);
}
const po = () => page.evaluate(() => cur_frm.doc.po_no || "");
const barang = (kode, baris = 0) =>
	page.evaluate(async ([kode, baris]) => {
		const d = cur_frm.doc.items[baris] || cur_frm.add_child("items");
		await frappe.model.set_value(d.doctype, d.name, "item_code", kode);
	}, [kode, baris]);
const tunggu = (v) => page.waitForFunction((v) => (cur_frm.doc.po_no || "") === v, v, { timeout: 10000 }).then(() => true, () => false);

const awal = await bersih();
if (awal.length) throw new Error(`leftovers: ${awal}`);
let galat;
try {
	const bulan = await page.evaluate(() => frappe.datetime.get_today().slice(0, 7));
	const seal = await daftar("Item", { variant_of: "SEAL-CAP", disabled: 0 });
	const merk = async (m) => (await daftar("Item", [["Item", "variant_of", "=", "SEAL-CAP"], ["Item Variant Attribute", "attribute_value", "=", m]]))[0].name;
	const [pas, nkp] = [await merk("PAS"), await merk("NKP")];
	const lain = (await daftar("Item", { variant_of: ["is", "not set"], has_variants: 0, item_group: "Barang Jadi", disabled: 0 }))[0].name;
	cek(seal.length > 0, "Seal Cap items on the site");

	// An order without a delivery date, made as the Admin, submitted.
	const isi = { doctype: "Sales Order", customer: "PT. Empat Putra Pangestu", po_no: `PO-900-PAS/EPP/DA/${bulan}`, items: [{ item_code: pas, qty: 1000, erp_mesin: "Mesin 04" }] };
	const so = (await panggil("frappe.client.insert", { doc: isi })).message;
	if (!so) throw new Error("the order without a date was refused");
	await panggil("frappe.client.attach_file", { filename: "uji-rapi.txt", filedata: "uji", doctype: "Sales Order", docname: so.name, is_private: 1 });
	const kirim = await panggil("frappe.client.submit", { doc: (await panggil("frappe.client.get", { doctype: "Sales Order", name: so.name })).message });
	cek(kirim.ok, `order without a date submitted ${kirim.pesan.slice(0, 200)}`);

	// The new form: only what is needed; the number proposed, changed with the item, never over a typed one.
	// Frappe keeps a user's list filter: one left on an order since deleted shows an empty list.
	await page.evaluate(() => frappe.model.user_settings.save("Sales Order", "List", { filters: [] }));
	await page.goto(`${URL}/desk/sales-order`);
	await page.locator(".list-row-head").waitFor();
	await baru();
	const ada = await label();
	const kata = await page.evaluate(() => Object.fromEntries(["PO Number", "Scan Barcode", "Currency and Price List", "Taxes", "Incoterm", "Tax Breakup", "Customer Group", "Job Capacity", "Series", "Overdue"].map((k) => [k, __(k)])));
	cek(ada.includes(kata["PO Number"]), `PO Number at the top: ${ada.slice(0, 12)}`);
	for (const k of ["Series", "Scan Barcode", "Currency and Price List", "Taxes", "Incoterm", "Tax Breakup"]) cek(!ada.includes(kata[k]), `Sales Order hides ${k}`);
	cek(!(await page.evaluate(() => cur_frm.fields_dict.items.grid.get_docfield("delivery_date").reqd)), "no required date on the lines");
	await foto("pesanan-baru");
	await satu_total("Sales Order");
	await page.keyboard.press("Escape"); // the customer list opens by itself, over the button
	// An empty row: no further one by the button or by Tab; filled in, both work again.
	const tambah = page.locator('.frappe-control[data-fieldname="items"] .grid-add-row');
	const jumlah_baris = () => page.evaluate(() => cur_frm.doc.items.length);
	cek(await tambah.isDisabled(), "Add row is off beside an empty row");
	await page.evaluate(() => void cur_frm.fields_dict.items.grid.add_new_row(null, null, true));
	cek((await jumlah_baris()) === 1, `still one row: ${await jumlah_baris()}`);
	await barang(lain);
	await page.waitForFunction(() => !document.querySelector('.frappe-control[data-fieldname="items"] .grid-add-row').disabled, null, { timeout: 5000 }).catch(() => {});
	cek(await tambah.isEnabled(), "Add row is on again");
	await tambah.click();
	cek((await jumlah_baris()) === 2 && (await tambah.isDisabled()), `a second row, then off again: ${await jumlah_baris()}`);
	await page.waitForTimeout(300); // Frappe focuses the new row after 100 ms
	await page.evaluate(() => void cur_frm.fields_dict.items.grid.grid_rows[1].remove());
	await page.waitForTimeout(500);
	cek((await jumlah_baris()) === 1 && (await tambah.isEnabled()), "the empty row removed: on again");
	// Rounding shows only when there is one.
	await page.evaluate(async () => {
		const d = cur_frm.doc.items[0];
		await frappe.model.set_value(d.doctype, d.name, "rate", 24.4);
	});
	await page.waitForTimeout(1500);
	cek(await tampak("rounded_total"), "the rounded total shows beside a rounding");
	await baru();
	await satu_total("Sales Order (second form)");
	await page.evaluate(() => void cur_frm.set_value("customer", "PT. Empat Putra Pangestu"));
	await page.waitForTimeout(1500);
	await barang(lain);
	await page.waitForTimeout(1500);
	cek((await po()) === "", `no proposal for ${lain}: ${await po()}`);
	await barang(pas);
	cek(await tunggu(`PO-901-PAS/EPP/DA/${bulan}`), `proposal for PAS: ${await po()}`);
	await barang(nkp);
	cek(await tunggu(`PO-901-NKP/EPP/DA/${bulan}`), `proposal follows the item: ${await po()}`);
	await page.evaluate(() => void cur_frm.set_value("po_no", "PO-905-NKP/EPP/DA/2026-12"));
	await barang(pas);
	await page.waitForTimeout(2500);
	cek((await po()) === "PO-905-NKP/EPP/DA/2026-12", `a typed number stays: ${await po()}`);
	await foto("pesanan-isi");
	await tab_form("Sales Order");
	await baru();
	cek((await po()) === "", `the next new order starts empty: ${await po()}`);

	// A date set and cleared again clears the lines.
	await barang(pas);
	const tanggal = await page.evaluate(async () => {
		await cur_frm.set_value("delivery_date", frappe.datetime.add_days(frappe.datetime.get_today(), 3));
		const isi = cur_frm.doc.items[0].delivery_date;
		await cur_frm.set_value("delivery_date", "");
		return [isi, cur_frm.doc.items[0].delivery_date];
	});
	cek(tanggal[0] && !tanggal[1], `cleared date clears the lines: ${tanggal}`);

	// Update Items on the submitted order, without a date.
	await buka(`sales-order/${so.name}`, "Sales Order");
	await page.locator("button:visible", { hasText: await page.evaluate(() => __("Update Items")) }).first().click();
	await page.locator(".modal.show .grid-row").first().waitFor();
	await page.waitForTimeout(800);
	cek(!(await page.evaluate(() => cur_dialog.fields_dict.trans_items.grid.docfields.find((f) => f.fieldname === "delivery_date").reqd)), "Update Items: date not required");
	await foto("ubah-barang");
	await page.evaluate(() => (cur_dialog.fields_dict.trans_items.df.data[0].qty = 1200));
	await page.locator(".modal.show button:visible", { hasText: await page.evaluate(() => __("Update")) }).last().click();
	const jumlah = await page.waitForFunction(() => cur_frm.doc.items[0].qty === 1200, null, { timeout: 15000 }).then(() => true, () => false);
	cek(jumlah, "Update Items without a date");

	// The list: the PO number is a column, the order is not Overdue.
	for (const lebar of [1440, 390]) {
		await page.setViewportSize({ width: lebar, height: 900 });
		await page.goto(`${URL}/desk/sales-order?name=${so.name}`);
		const baris = page.locator(".list-row-container:visible", { hasText: lebar > 400 ? "PO-900" : so.customer_name });
		await baris.first().waitFor();
		const teks = await baris.first().innerText();
		cek(!teks.includes(kata.Overdue), `${lebar}: not Overdue: ${teks}`);
		await foto(`daftar-${lebar}`);
	}
	await buka(`sales-order/${so.name}`, "Sales Order");
	await foto("pesanan-390");
	await tab_form("Sales Order, submitted");
	const terkait = await page.evaluate(() => __("Connections"));
	cek((await page.locator(".form-tabs .nav-link:visible").allInnerTexts()).includes(terkait), "Connections stays: the order's delivery notes and invoices");
	await page.setViewportSize({ width: 1440, height: 1000 });

	for (const [jalur, doctype] of [["delivery-note/new", "Delivery Note"], ["sales-invoice/new", "Sales Invoice"], ["purchase-order/new", "Purchase Order"], ["purchase-receipt/new", "Purchase Receipt"]]) {
		await buka(jalur, doctype);
		const l = await label();
		cek(l.length > 5 && !["Scan Barcode", "Currency and Price List", ...(doctype.startsWith("Sales") || doctype === "Delivery Note" ? ["Taxes and Charges"] : []), "Incoterm", "Tax Breakup"].some((k) => l.includes(kata[k] || k)), `${doctype}: ${l}`);
		await foto(doctype.toLowerCase().replace(" ", "-"));
		await satu_total(doctype);
		await tab_form(doctype);
		if (doctype === "Purchase Receipt") {
			cek(!(await tampak("rejected_warehouse")), "no Rejected Warehouse without a rejected quantity");
			await page.evaluate(async () => {
				const d = cur_frm.doc.items[0];
				await frappe.model.set_value(d.doctype, d.name, "rejected_qty", 2);
			});
			await page.waitForTimeout(1000);
			cek(await tampak("rejected_warehouse"), "Rejected Warehouse shows with a rejected quantity");
		}
	}
	await buka(`customer/${encodeURIComponent("PT. Empat Putra Pangestu")}`, "Customer");
	const tab = await page.locator(".form-tabs .nav-link:visible").allInnerTexts();
	cek(tab.length === 3, `customer tabs: ${tab}`);
	await page.locator(".form-tabs .nav-link:visible").nth(1).click();
	const pel = await label();
	cek(!pel.includes(kata["Customer Group"]), "no Customer Group");
	cek(await page.locator('.frappe-control[data-fieldname="disabled"]:visible').count(), "Disabled in Details");
	await foto("pelanggan");
	await buka("workstation/Mesin 04", "Workstation");
	cek(!(await label()).includes(kata["Job Capacity"]), "no Job Capacity");
	cek(!page.galat.length, `page errors: ${page.galat}`);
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
