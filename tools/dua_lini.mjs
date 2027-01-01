// Browser check of the two lines, EPP and Pola Plastik (spec 2027-01-02-dua-lini-design.md): the two cards, the pick, and
// what it narrows: menu, lists, dropdowns, reports, a new Sales Order; Produksi sees none of it. About a minute.
//
//   ERP_SANDI=<password> node tools/dua_lini.mjs      # ERP_URL defaults to http://erp.localhost:8002
//
// Saves nothing but the sample Admin's pick, and leaves it at "Show everything".
// Screenshots: tools/hasil/dua-lini-*.png.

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

const gagal = [];
let lulus = 0;
const cek = (ok, teks) => (ok ? lulus++ : (gagal.push(teks), console.log(`FAIL ${teks}`)));
const browser = await chromium.launch();

async function masuk(surel) {
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const r = await context.request.post(`${URL}/api/method/login`, { form: { usr: surel, pwd: SANDI } });
	if (!r.ok()) throw new Error(`login ${surel}: ${r.status()}`);
	const page = await context.newPage();
	page.setDefaultTimeout(30000);
	page.galat = [];
	page.on("pageerror", (e) => page.galat.push(String(e).slice(0, 200)));
	return page;
}
const buka = async (page, jalan) => {
	await page.goto(URL + jalan, { waitUntil: "domcontentloaded" });
	await page.waitForFunction(() => window.frappe?.boot && window.cur_page);
};
const foto = (page, nama) => page.screenshot({ path: join(HASIL, `dua-lini-${nama}.png`) });
const panggil = (page, metode, args) => page.evaluate(([m, a]) => frappe.xcall(m, a), [metode, args]);
const pilih_semua = (page) =>
	page.evaluate(async () => {
		await frappe.xcall("erp_internal.lini.pilih", { lini: "semua" });
	});

const a = await masuk("admin@example.com");
await buka(a, "/desk/beranda/lini");
await a.waitForSelector(".erp-b h1");

// ---- the cards, at three widths and in the dark ----
cek((await a.locator("button[data-lini]").count()) === 3, "two cards and Show everything");
for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) {
	for (const tema of ["light", "dark"]) {
		await a.setViewportSize({ width: w, height: h });
		await a.evaluate((t) => document.documentElement.setAttribute("data-theme", t), tema);
		await foto(a, `kartu-${w}-${tema}`);
	}
	const u = await a.evaluate(() => ({
		lebar: document.scrollingElement.scrollWidth <= innerWidth + 1,
		tombol: [...document.querySelectorAll("button[data-lini]")].every(
			(b) => b.getBoundingClientRect().height >= 44 && b.scrollWidth <= b.clientWidth + 1
		),
	}));
	cek(u.lebar && u.tombol, `cards at ${w} px: ${JSON.stringify(u)}`);
}
await a.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
await a.setViewportSize({ width: 1440, height: 900 });

// A filter somebody left on a list would hide rows here.
const tanpa_saring = (page, doctype) =>
	page.evaluate((dt) => frappe.model.user_settings.save(dt, "List", { filters: [] }), doctype);
const isi_daftar = (page, doctype) =>
	page.evaluate((dt) => (window.cur_list?.doctype === dt && cur_list.data.map((d) => d.name)) || [], doctype);
async function daftar(page, doctype) {
	await page.evaluate((dt) => new Promise((ok) => frappe.model.with_doctype(dt, ok)), doctype);
	await tanpa_saring(page, doctype);
	await page.evaluate((dt) => void frappe.set_route("List", dt), doctype);
	await page
		.waitForFunction((dt) => window.cur_list?.doctype === dt && cur_list.data?.length, doctype, { timeout: 12000 })
		.catch(async () => {
			await foto(page, "gagal");
			console.log(`no rows in the ${doctype} list: ${await page.evaluate(() => JSON.stringify(window.cur_list?.get_filters_for_args?.()))}`);
		});
	await page.waitForTimeout(700);
	return isi_daftar(page, doctype);
}
// The line of each name, read straight from the server.
const lini = async (page, doctype, nama) =>
	new Set(
		(
			await page.evaluate(
				([dt, n]) => frappe.db.get_list(dt, { filters: { name: ["in", n] }, fields: ["erp_lini"], limit: 500 }),
				[doctype, nama]
			)
		).map((r) => r.erp_lini || "")
	);

for (const [ini, lain, ada, tidak] of [
	["EPP", "Pola Plastik", "shift-calendar", "region-prices"],
	["Pola Plastik", "EPP", "region-prices", "shift-calendar"],
]) {
	await buka(a, "/desk/beranda/lini");
	await a.locator(`button[data-lini="${ini}"]`).click();
	await a.waitForURL(/\/desk\/beranda$/);
	await a.waitForFunction((l) => window.frappe?.boot?.erp_lini?.aktif === l, ini);
	await a.waitForSelector("a.erp-b-lini");
	cek((await a.locator("a.erp-b-lini").innerText()).includes(ini), `${ini}: the button beside the logo`);
	await a.waitForTimeout(1500);
	await foto(a, `beranda-${ini === "EPP" ? "epp" : "pola"}`);
	const menu = await a.evaluate(() => frappe.boot.erp_menu.flatMap((m) => m.items.map((i) => i.link_to)));
	cek(menu.includes(ada) && !menu.includes(tidak), `${ini}: menu`);

	for (const dt of ["Item", "Sales Order", "Work Order", "Customer"]) {
		const nama = await daftar(a, dt);
		const l = await lini(a, dt, nama);
		cek(nama.length && !l.has(lain), `${ini}: ${dt} list holds ${[...l]}`);
		cek((await a.locator(".erp-lini-tanda:visible").count()) === 1, `${ini}: ${dt} list has one chip`);
		cek(!a.url().includes("erp_lini"), `${ini}: ${dt} address keeps no line`);
	}
	await foto(a, `daftar-${ini === "EPP" ? "epp" : "pola"}`);

	// dropdowns of a new Sales Order
	await a.evaluate(() => void frappe.new_doc("Sales Order"));
	await a.waitForFunction(() => window.cur_frm?.doctype === "Sales Order" && cur_frm.is_new());
	await a.waitForTimeout(1500);
	const pelanggan = await a.evaluate(() => cur_frm.doc.customer || "");
	cek(ini === "EPP" ? /Empat Putra/.test(pelanggan) : !pelanggan, `${ini}: new order's customer "${pelanggan}"`);
	const cari = await a.evaluate(async () => {
		const hasil = {};
		const kolom = cur_frm.fields_dict.items.grid.grid_rows[0];
		kolom?.toggle_view?.(true);
		for (const [nama, f] of [
			["Customer", cur_frm.fields_dict.customer],
			["Item", kolom?.grid_form?.fields_dict.item_code],
		]) {
			const args = f.get_search_args("");
			const r = await frappe.call({ method: "frappe.desk.search.search_link", args: { ...args, page_length: 50 } });
			hasil[nama] = r.message.map((x) => x.value);
		}
		return hasil;
	});
	for (const [dt, nama] of Object.entries(cari)) {
		const l = await lini(a, dt, nama);
		cek(nama.length && !l.has(lain), `${ini}: ${dt} dropdown holds ${[...l]} (${nama.length})`);
	}

	// reports
	for (const nama of ["Stock Balance", "Order Readiness", "Sales List"]) {
		await a.evaluate((n) => void frappe.set_route("query-report", n), nama);
		await a.waitForFunction((n) => window.frappe.query_report?.report_name === n && frappe.query_report.get_filter("lini"), nama);
		await a.waitForFunction(() => frappe.query_report.data !== undefined || frappe.query_report.$message?.is(":visible"));
		await a.waitForTimeout(1500);
		const r = await a.evaluate(() => ({
			lini: frappe.query_report.get_filter_value("lini"),
			kode: [...new Set((frappe.query_report.data || []).map((d) => d.item_code).filter(Boolean))],
		}));
		const l = r.kode.length ? await lini(a, "Item", r.kode) : new Set();
		cek(r.lini === ini && !l.has(lain), `${ini}: ${nama} filter "${r.lini}", rows ${[...l]} (${r.kode.length})`);
		if (nama === "Stock Balance") {
			cek(r.kode.length > 0, `${ini}: Stock Balance has rows`);
			cek(await a.evaluate(() => frappe.query_report.get_filter("lini").$wrapper.is(":visible")), `${ini}: Stock Balance shows its Line filter`);
			await foto(a, `stok-${ini === "EPP" ? "epp" : "pola"}`);
		}
	}
	// A document of the other line still opens by its address and offers its own line's items.
	const so = await panggil(a, "frappe.client.get_value", { doctype: "Sales Order", filters: { erp_lini: lain }, fieldname: "name" });
	if (so?.name) {
		await a.evaluate((n) => void frappe.set_route("Form", "Sales Order", n), so.name);
		await a.waitForFunction((n) => window.cur_frm?.docname === n, so.name);
		const f = await a.evaluate(() => cur_frm.fields_dict.customer.get_search_args("").filters.erp_lini);
		cek(f?.[1]?.[0] === lain, `${ini}: an order of ${lain} offers ${JSON.stringify(f)}`);
	}
}

// ---- the phone: list and chip ----
await a.setViewportSize({ width: 390, height: 844 });
await daftar(a, "Item");
await foto(a, "daftar-390");
cek(await a.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), "the Item list fits 390 px");

// ---- everything ----
await pilih_semua(a);
await buka(a, "/desk/beranda");
await a.waitForSelector("a.erp-b-lini");
const l = await lini(a, "Customer", await daftar(a, "Customer"));
cek(l.has("EPP") && l.has("Pola Plastik"), `everything: customers of ${[...l]}`);
cek((await a.locator(".erp-lini-tanda").count()) === 0, "everything: no chip");
cek(!a.galat.length, `page errors (Admin): ${a.galat.join(" | ")}`);

// ---- Produksi ----
const p = await masuk("operator@example.com");
await buka(p, "/desk/beranda");
await p.waitForSelector("a.erp-b-kartu");
cek((await p.locator("button[data-lini], a.erp-b-lini").count()) === 0, "Produksi sees no line");
cek(!p.galat.length, `page errors (Produksi): ${p.galat.join(" | ")}`);

await browser.close();
console.log(gagal.length ? `\n${gagal.length} failed, ${lulus} OK` : `\nAll ${lulus} checks OK`);
process.exit(gagal.length ? 1 : 0);
