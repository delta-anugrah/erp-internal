// Browser check of the Admin's prints: delivery note, invoice and the receipt for ticked invoices (Tanda Terima); also one
// invoice for ticked delivery notes, the report per PO, the stock sheet and the three reports' Excel files.
//
//   ERP_SANDI=<password> node tools/cetakan.mjs    # ERP_URL defaults to http://erp.localhost:8002; under a minute
//
// Needs Samuel's data (master.muat) and two confirmed invoices of one sample customer (contoh.buat_contoh). It makes two draft
// delivery notes and two draft invoices and deletes them. Look at tools/hasil/cetakan-*.png.

import { mkdirSync, readFileSync } from "node:fs";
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
let lulus = 0;
const gagal = [];
const cek = (ok, pesan) => (ok ? lulus++ : (gagal.push(pesan), console.log(`FAIL ${pesan}`)));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const masuk = await context.request.post(`${URL}/api/method/login`, { form: { usr: "admin@example.com", pwd: SANDI } });
if (!masuk.ok()) throw new Error(`login failed (${masuk.status()})`);
const page = await context.newPage();
page.setDefaultTimeout(40000);
await page.goto(`${URL}/desk/beranda`, { timeout: 120000 }); // the first page after a build is slow
await page.waitForFunction(() => window.frappe?.csrf_token && frappe.boot);
const token = await page.evaluate(() => frappe.csrf_token);
const panggil = async (metode, params) => {
	const form = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]));
	const r = await context.request.post(`${URL}/api/method/${metode}`, { form, headers: { "X-Frappe-CSRF-Token": token } });
	const j = await r.json().catch(() => ({}));
	if (!r.ok()) throw new Error(`${metode}: ${(j._server_messages || j.exception || r.status()).toString().slice(0, 400)}`);
	return j.message;
};
const perusahaan = await page.evaluate(() => frappe.defaults.get_user_default("Company"));
const abbr = (await panggil("frappe.client.get_value", { doctype: "Company", filters: perusahaan, fieldname: "abbr" })).abbr;
const EPP = "PT. Empat Putra Pangestu";
const TOKO = "Toko Contoh Sejahtera";
const gudang = `Gudang Barang Jadi - ${abbr}`;

const buat = [];
const dok = async (doc) => {
	const d = await panggil("frappe.client.insert", { doc: { company: perusahaan, ...doc } });
	buat.push([d.doctype, d.name]);
	return d.name;
};
// Frappe stretches every image in a table cell to 100%: the logo must keep its own proportions.
async function logoUtuh(format) {
	const melar = await page.evaluate(() => [...document.querySelectorAll(".perusahaan img")].map((i) => i.width / i.height / (i.naturalWidth / i.naturalHeight)));
	cek(melar.every((m) => Math.abs(m - 1) < 0.05), `${format}: the logo is stretched ${melar}`);
}
async function cetak(doctype, nama, format, gambar, kata) {
	await page.goto(`${URL}/printview?doctype=${encodeURIComponent(doctype)}&name=${encodeURIComponent(nama)}&format=${encodeURIComponent(format)}&no_letterhead=1`);
	const teks = await page.locator(".surat").innerText();
	for (const k of kata) cek(teks.includes(k), `${format} ${gambar}: no "${k}" in ${JSON.stringify(teks.slice(0, 600))}`);
	await logoUtuh(format);
	await page.screenshot({ path: join(HASIL, `cetakan-${gambar}.png`), fullPage: true });
}

// Where a text stands on the paper: its left edge, middle or right edge by its alignment, and its middle from the top.
async function kertas(doctype, nama, gambar, letak) {
	const format = doctype === "Sales Invoice" ? "Faktur" : "Surat Jalan";
	await page.goto(`${URL}/printview?doctype=${encodeURIComponent(doctype)}&name=${encodeURIComponent(nama)}&format=${encodeURIComponent(format)}&no_letterhead=1`);
	await page.locator(".kertas").first().waitFor();
	await page.emulateMedia({ media: "print" });
	const ada = await page.evaluate(() => {
		const mm = 25.4 / 96;
		return [...document.querySelectorAll(".kertas div")].map((d) => {
			const r = document.createRange();
			r.selectNodeContents(d);
			const k = r.getBoundingClientRect();
			const x = { left: k.left, center: (k.left + k.right) / 2, right: k.right }[d.style.textAlign];
			return [d.textContent, x * mm, ((k.top + k.bottom) / 2) * mm];
		});
	});
	for (const [teks, [x, y]] of Object.entries(letak)) {
		const t = ada.filter((a) => a[0] === teks);
		cek(t.some((a) => Math.abs(a[1] - x) < 0.5 && Math.abs(a[2] - y) < 0.5), `${gambar}: "${teks}" is at ${JSON.stringify(t)}, not ${x}, ${y} mm`);
	}
	await page.pdf({ path: join(HASIL, `cetakan-${gambar}.pdf`), preferCSSPageSize: true });
	await page.emulateMedia({ media: "screen" });
}

try {
	const pola = [
		{ item_code: "GAYUNG-LUMBA-SPR-CMP", qty: 10, uom: "Ball", rate: 410000 },
		{ item_code: "GANTUNGAN-DINDA-SPR-CMP", qty: 4, uom: "Dus", rate: 262250 },
		{ item_code: "TOPLES-NASTAR-BNG-BNG", qty: 10, uom: "Dus", rate: 360000 },
		{ item_code: "EMBER-VINCENT-3G-SPR-CMP", qty: 6, uom: "Lusin", rate: 100500 },
	];
	const seal = [{ item_code: "SEAL-CAP-GJP-HJU", qty: 300000, uom: "Pcs", rate: 23 }];
	const kirim = (customer, items, lain) => dok({ doctype: "Delivery Note", customer, ...lain, set_warehouse: gudang, items: items.map((i) => ({ ...i, warehouse: gudang })) });
	const suratPola = await kirim(TOKO, pola);
	const suratEpp = await kirim(EPP, seal, { po_no: "062-GJP/EPP/DA/2026-12" });
	const fakturPola = await dok({ doctype: "Sales Invoice", customer: TOKO, items: pola });
	const fakturEpp = await dok({ doctype: "Sales Invoice", customer: EPP, items: seal, po_no: "062-GJP/EPP/DA/2026-12" });
	// On the factory's own paper: each text at the millimetres of the Admin's Excel (kertas.py).
	await kertas("Delivery Note", suratEpp, "surat-epp", { "300.000": [32.7, 64.55], "Seal Cap GJP ( Hijau )": [53.7, 64.55], "PO. NO. 062-GJP/EPP/DA/2026-12": [128.7, 102.65] });
	await kertas("Sales Invoice", fakturEpp, "faktur-epp", { "Seal Cap GJP ( Hijau )": [46.3, 93.05], "Total Harga Jual": [111.6, 192], "Enam Juta Sembilan Ratus Ribu Rupiah": [42.1, 236.45] });
	await kertas("Delivery Note", suratPola, "surat-pola", { "@": [129.95, 70.55], "20": [142.7, 70.55], "200": [167.25, 70.55] });
	await kertas("Sales Invoice", fakturPola, "faktur-pola", { "200": [8.5, 58.3], "4.100.000": [200.1, 57.55] });
	await cetak("Delivery Note", suratPola, "Surat Jalan Kertas Polos", "surat-polos", ["SURAT JALAN", "10 BALL", "@ 20 LUSIN", "200 LUSIN", "@ 3 GROSS", "12 GROSS", "120 LUSIN", "6 LUSIN"]);
	await cetak("Sales Invoice", fakturEpp, "Faktur Kertas Polos", "faktur-polos", ["FAKTUR", "6.900.000", "Enam Juta Sembilan Ratus Ribu Rupiah"]);

	for (const [doctype, format] of [["Sales Order", "PO Samuel"], ["Purchase Order", "PO Samuel Beli"]]) {
		const [d] = await panggil("frappe.client.get_list", { doctype, fields: ["name"], limit_page_length: 1 });
		cek(!!d, `no ${doctype} on this site to print`);
		if (!d) continue;
		await page.goto(`${URL}/printview?doctype=${encodeURIComponent(doctype)}&name=${encodeURIComponent(d.name)}&format=${encodeURIComponent(format)}&no_letterhead=1`);
		await page.locator(".po-samuel").waitFor();
		await logoUtuh(format);
		await page.screenshot({ path: join(HASIL, `cetakan-${format.replaceAll(" ", "-")}.png`) });
	}

	// Two invoices ticked in the list: one receipt, two copies, in a window of its own.
	await page.goto(`${URL}/desk/sales-invoice?customer=${encodeURIComponent(TOKO)}&docstatus=1`);
	await page.locator(".list-row-checkbox").nth(1).waitFor();
	await page.locator(".list-row-checkbox").nth(0).check();
	await page.locator(".list-row-checkbox").nth(1).check();
	await page.locator(".actions-btn-group button").first().click();
	const buka = context.waitForEvent("page");
	await page.getByText(/^(Cetak|Print) Tanda Terima$/).last().click();
	const halamanTerima = await buka;
	await halamanTerima.locator("h1").nth(1).waitFor();
	const teks = await halamanTerima.locator("body").innerText();
	cek((teks.match(/TANDA TERIMA/g) || []).length === 2, "the receipt is not printed twice on the page");
	const kolom = await halamanTerima.locator("thead").first().locator("th").evaluateAll((s) => s.map((e) => (e.getBoundingClientRect().left * 25.4) / 96));
	cek(kolom.every((x, i) => Math.abs(x - [12.7, 20.8, 56.7, 94.5, 130.6][i]) < 0.5), `receipt columns at ${kolom} mm`);
	cek(teks.includes(TOKO) && teks.includes("Grand Total"), `receipt text: ${teks.slice(0, 300)}`);
	await halamanTerima.pdf({ path: join(HASIL, "cetakan-tanda-terima.pdf"), preferCSSPageSize: true });

	// Delivery notes ticked in the list: one draft invoice for all (not saved), then the report per PO.
	const surat = await panggil("frappe.client.get_list", { doctype: "Delivery Note", filters: { docstatus: 1, status: "To Bill", is_return: 0 }, fields: ["name", "customer"], limit_page_length: 0 });
	const pelanggan = surat.map((d) => d.customer).sort((a, b) => surat.filter((d) => d.customer === b).length - surat.filter((d) => d.customer === a).length)[0];
	cek(!!pelanggan, "no confirmed, unbilled delivery note on this site to try One Invoice for All with");
	if (pelanggan) {
		await page.goto(`${URL}/desk/delivery-note?customer=${encodeURIComponent(pelanggan)}&status=To Bill`);
		const kotak = page.locator(".list-row-checkbox");
		await kotak.first().waitFor();
		const n = Math.min(await kotak.count(), 2);
		for (let i = 0; i < n; i++) await kotak.nth(i).check();
		await page.locator(".actions-btn-group button").first().click();
		await page.getByText(/^(Satu Invoice untuk Semua|One Invoice for All)$/).last().click();
		await page.waitForFunction(() => window.cur_frm?.doctype === "Sales Invoice" && cur_frm.doc.items?.length);
		const isi = await page.evaluate(() => [...new Set(cur_frm.doc.items.map((i) => i.delivery_note))].length);
		cek(isi === n, `one invoice holds ${isi} delivery notes, not ${n}`);
		console.log(`one invoice for ${n} delivery note(s)`);
	}
	await page.goto(`${URL}/desk/selling/query-report/Order Progress?dari=2026-01-01`);
	await page.locator(".dt-row .indicator-pill").first().waitFor();
	const kepala = await page.locator(".dt-header").first().innerText();
	for (const k of [/Nomor PO|PO Number/, /Dipesan|Ordered/, /Belum dikirim|Not sent yet/]) cek(k.test(kepala), `report per PO: no column "${k}" in ${kepala}`);
	await page.screenshot({ path: join(HASIL, "cetakan-laporan-per-po.png") });

	// The stock sheet of the sample data's whole time, in the warehouse the goods are made in.
	await page.goto(`${URL}/desk/stock/query-report/Stock Sheet?dari=2026-01-01&gudang=${encodeURIComponent(gudang)}`);
	await page.locator(".dt-row-1 .dt-cell").first().waitFor();
	const buku = await page.locator(".datatable").first().innerText();
	for (const k of [/Stok Awal Gudang Barang Jadi|Opening Stock Gudang Barang Jadi/, /Masuk|Goods In/, /Sisa|Left/]) cek(k.test(buku), `stock sheet: no ${k} in ${buku.slice(0, 400)}`);
	await page.screenshot({ path: join(HASIL, "cetakan-buku-stok.png") });
	// Download Excel: the report's own file, a real workbook, for the filters on screen.
	for (const [shell, laporan] of [["selling", "Order Progress"], ["selling", "Sales List"], ["stock", "Stock Sheet"]]) {
		const saring = laporan === "Stock Sheet" ? `&gudang=${encodeURIComponent(gudang)}` : "";
		await page.goto(`${URL}/desk/${shell}/query-report/${laporan}?dari=2026-01-01${saring}`);
		await page.locator(".dt-row-1 .dt-cell").first().waitFor();
		const tunggu = page.waitForEvent("download", { timeout: 20000 });
		await page.getByRole("button", { name: /^(Unduh Excel|Download Excel)$/ }).click();
		const berkas = await tunggu;
		const ke = join(HASIL, `cetakan-${laporan.toLowerCase().replace(" ", "-")}.xlsx`);
		await berkas.saveAs(ke);
		const isi = readFileSync(ke);
		cek(berkas.suggestedFilename().includes("2026-01-01") && isi.subarray(0, 2).toString() === "PK", `${laporan}: ${berkas.suggestedFilename()} is no workbook`);
	}
	// A name that holds HTML stays text in a cell, in the three reports that show names.
	const html = await page.evaluate(async () => {
		const jahat = "<img src=x onerror=window.kena=1>";
		const asli = frappe.query_report;
		asli.data[1].keterangan = jahat;
		asli.render_datatable();
		await new Promise((r) => setTimeout(r, 1500));
		const tabel = document.querySelectorAll(".datatable img").length;
		const sel = [];
		for (const n of ["Sales List", "Order Progress"]) {
			await new Promise((r) => frappe.model.with_doc("Report", n, r));
			await new Promise((r) => frappe.call({ method: "frappe.desk.query_report.get_script", args: { report_name: n }, callback: ({ message }) => (frappe.dom.eval(message.script), r()) }));
			sel.push(frappe.query_reports[n].formatter(jahat, [], { fieldtype: "Data", fieldname: "item_name" }, {}, (v) => v));
		}
		return { tabel, kena: !!window.kena, teks: document.querySelector(".datatable").textContent.includes(jahat), sel };
	});
	cek(html.tabel === 0 && !html.kena && html.teks && html.sel.every((t) => !t.includes("<img")), `a name with HTML is not shown as text: ${JSON.stringify(html)}`);
} finally {
	for (const [doctype, name] of buat.reverse()) await panggil("frappe.client.delete", { doctype, name }).catch((e) => cek(false, `left behind ${doctype} ${name}: ${e.message}`));
	await browser.close();
}
console.log(`cetakan: ${lulus} OK, ${gagal.length} FAIL`);
process.exit(gagal.length ? 1 : 0);
