// Does the training book docs/manual/latihan-lengkap.md the way a person would: real clicks and typing in the Indonesian
// screens, the Admin and the Operator each in a window of their own. After each step the numbers of its "Hasilnya" are
// checked; the first difference stops the run with exit code 1. Takes the book's pictures on the way.
//
//   ERP_URL=http://<copy>.localhost:8003 ERP_SANDI=<password> node tools/latihan_lengkap.mjs [--nomor 2] [--dari 2.5] [--sampai 3.4]
//
// For the training site (tools/situs_latihan.sh; `ulang` empties it after) or a copy of the sample site: it leaves its
// records there, so erp.localhost is refused without --paksa.
// --nomor N puts "-N" behind every LAT- code (Part 6 of the book): a new number for each full run.
// --dari / --sampai continue a run of the same number (its document names are kept in tools/hasil/).
// --tanpa-gambar leaves the pictures alone, --gambar 2-10-rencana,4-1-biaya takes only those. Excel files are filled with openpyxl of the bench's Python (ERP_PYTHON).
// Not done: asking the assistant (4.13 costs money, it is only opened) and the browser's own print dialog.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const arg = (nama) => {
	const i = process.argv.indexOf(nama);
	return i < 0 ? null : process.argv[i + 1];
};
const ada = (nama) => process.argv.includes(nama);
const stop = (teks) => {
	console.error(teks);
	process.exit(2);
};

const URL_ERP = (process.env.ERP_URL || "").replace(/\/$/, "");
const SANDI = process.env.ERP_SANDI;
if (!URL_ERP) stop("Set ERP_URL to the training copy of the site.");
if (!SANDI) stop("Set ERP_SANDI to the sample users' password.");
if (new URL(URL_ERP).hostname === "erp.localhost" && !ada("--paksa")) stop("erp.localhost is not a copy: this script leaves records behind. Use a copy, or --paksa.");

const NOMOR = arg("--nomor") || "";
if (NOMOR && !/^\d+$/.test(NOMOR)) stop("--nomor takes a whole number.");
const TOOLS = dirname(fileURLToPath(import.meta.url));
const HASIL = join(TOOLS, "hasil");
const GAMBAR = join(TOOLS, "..", "docs", "manual", "latihan-lengkap");
const PYTHON = process.env.ERP_PYTHON || join(TOOLS, "../../erp-internal-bench/env/bin/python");
const BERKAS_STATUS = join(HASIL, `latihan-lengkap-${NOMOR || "1"}.json`);
mkdirSync(HASIL, { recursive: true });
mkdirSync(GAMBAR, { recursive: true });

// ---- names and values of the book ----
const kode = (k) => (NOMOR ? `${k}-${NOMOR}` : k);
const nama = (n) => (NOMOR ? `${n} ${NOMOR}` : n);
const PP = kode("LAT-PP");
const PLASTIK = kode("LAT-PLASTIK");
const EMBER = kode("LAT-EMBER");
const TALI = kode("LAT-TALI");
const TOKO = nama("Toko Latihan");
const BANDUNG = nama("Toko Latihan Bandung");
const PEMASOK = nama("Pemasok Latihan");
const DAFTAR = nama("Harga Latihan");
const BAHAN_BAKU = "Gudang Bahan Baku - CPL";
const BARANG_JADI = "Gudang Barang Jadi - CPL";
const PLUIT = "Gudang Pluit - CPL";
const REJECT = "Gudang Reject - CPL";
const PENGGUNA = `latihan.operator${NOMOR}@example.com`;

const lokal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const HARI = new Date();
const INI = lokal(HARI);
const BESOK = lokal(new Date(HARI.getFullYear(), HARI.getMonth(), HARI.getDate() + 1));
const AWAL_BULAN = lokal(new Date(HARI.getFullYear(), HARI.getMonth(), 1));
const AKHIR_BULAN = lokal(new Date(HARI.getFullYear(), HARI.getMonth() + 1, 0));
const tampil = (iso) => iso.split("-").reverse().join("-"); // the site's dd-mm-yyyy

const S = (ada("--dari") && existsSync(BERKAS_STATUS) && JSON.parse(readFileSync(BERKAS_STATUS, "utf8"))) || {};
const simpanStatus = () => writeFileSync(BERKAS_STATUS, JSON.stringify(S, null, "\t"));

class Beda extends Error {}
const sama = (apa, kini, harus) => {
	const cocok = typeof harus === "number" ? Math.abs(Number(kini) - harus) < 0.0005 : kini === harus;
	if (!cocok) throw new Beda(`${apa}: ${JSON.stringify(kini)}, the book says ${JSON.stringify(harus)}`);
	console.log(`     ${apa} = ${harus}`);
};
const persis = (teks) => new RegExp(`(^|[\\n\\s(])${teks.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[\\n\\s),])`, "i");

// ---- one person's window ----
const browser = await chromium.launch();

async function orang(email, sandi = SANDI) {
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, locale: "id-ID", acceptDownloads: true });
	const page = await context.newPage();
	page.setDefaultTimeout(45000);
	page.setDefaultNavigationTimeout(120000);
	const galat = [];
	const gagal = [];
	page.on("requestfailed", (r) => gagal.push(`${r.url().split("/").slice(3).join("/").slice(0, 90)} ${r.failure()?.errorText}`));
	page.on("pageerror", (e) => galat.push(String(e.stack || e).split("\n").slice(0, 4).join(" ").slice(0, 400)));
	page.on("dialog", (d) => (d.type() === "beforeunload" ? d.accept() : d.dismiss()).catch(() => {}));
	const r = await context.request.post(`${URL_ERP}/api/method/login`, { form: { usr: email, pwd: sandi } });
	if (!r.ok()) throw new Error(`login as ${email} failed (${r.status()})`);

	const tidur = (ms) => page.waitForTimeout(ms);
	const tenang = async (ms = 500) => {
		await page.waitForLoadState("networkidle", { timeout: 40000 }).catch(() => {});
		await page.waitForFunction(() => !document.querySelector("#freeze.in, .freeze-message-container"), null, { timeout: 30000 }).catch(() => {});
		await tidur(ms);
	};
	const ke = async (jalur) => {
		for (let kali = 1; ; kali++) {
			gagal.length = 0;
			try {
				await page.goto(`${URL_ERP}/desk/${jalur}`, { waitUntil: "domcontentloaded" });
				await page.waitForFunction(() => Boolean(window.frappe?.boot?.lang && window.frappe.get_route), null, { timeout: 45000 });
				break;
			} catch (e) {
				console.error(`     ${jalur} did not start (try ${kali}). Failed requests: ${gagal.join(", ") || "none"}. Errors: ${galat.slice(-2).join(" | ") || "none"}`);
				if (kali === 4) throw e;
				await tidur(5000); // a development server restarts when its code changes
			}
		}
		await tenang(900);
	};
	const panggil = (metode, args = {}) => page.evaluate(([m, a]) => frappe.xcall(m, a), [metode, args]);
	const nilai = (doctype, name, fieldname) => panggil("frappe.client.get_value", { doctype, filters: typeof name === "string" ? { name } : name, fieldname: [fieldname].flat() }).then((m) => (Array.isArray(fieldname) ? m : m?.[fieldname]));
	const daftar = (doctype, filters, fields = ["name"], extra = {}) => panggil("frappe.client.get_list", { doctype, filters, fields, limit_page_length: 50, order_by: "creation desc", ...extra });
	const tombol = (label, wadah = page) => wadah.getByRole("button", { name: label, exact: typeof label === "string" }).locator("visible=true").first();
	const dialog = () => page.locator(".modal.show").last();

	// From the Admin's search box on Home, or a Produksi card: what a person clicks. Leaves the page of that name open.
	const tepat = (label) => page.locator(".erp-b-nama").getByText(label, { exact: true });
	const menu = async (label) => {
		await ke("beranda");
		await page.locator("a.erp-b-kartu").first().waitFor();
		const cari = page.getByPlaceholder("Cari menu");
		if (await cari.count()) {
			await cari.fill(label);
			await page.locator(".erp-b-hasil a").filter({ has: tepat(label) }).first().click();
		} else await page.locator("a.erp-b-kartu").filter({ has: tepat(label) }).first().click();
		await page.waitForFunction(() => !location.pathname.endsWith("/beranda"));
		await tenang(1000);
	};
	const tambah = async () => {
		await page.locator(".page-actions .primary-action:visible, .page-head .primary-action:visible").first().click();
		await tidur(1200);
		await tenang();
	};
	const wadah = async () => ((await page.locator(".modal.show").count()) ? dialog() : page.locator(".page-container:visible").last());

	// Choose `teks` in an open or closed dropdown: a searchable one, the old suggestion list, or a plain <select>.
	const pilihDi = async (kontrol, teks, cari = teks) => {
		const asli = kontrol.locator("select:visible:not(.erp-pilih-asli)");
		if (await asli.count()) return asli.first().selectOption({ label: teks });
		const pemicu = kontrol.locator(".es-combobox:visible, input:visible").first();
		await pemicu.scrollIntoViewIfNeeded();
		await pemicu.click();
		await tidur(400);
		const panel = page.locator(".es-combobox__panel:visible").last();
		if (await panel.count()) {
			const kotak = panel.locator("input").first();
			if (await kotak.count()) await kotak.fill(cari);
			else await page.keyboard.type(cari);
		} else {
			const kotak = kontrol.locator("input:visible").first();
			await kotak.fill("");
			await kotak.pressSequentially(cari, { delay: 25 });
		}
		const semua = page.locator('.es-combobox__panel:visible [role="option"], .awesomplete ul:not([hidden]) [role="option"], .awesomplete ul:not([hidden]) li');
		const tepat = semua.filter({ has: page.locator(`:text-is(${JSON.stringify(teks)})`) }); // before "Toko Latihan 14"
		const longgar = semua.filter({ hasText: persis(teks) });
		try {
			await tepat.or(longgar).first().waitFor({ timeout: 40000 });
		} catch {
			throw new Beda(`the dropdown does not offer "${teks}"`);
		}
		await tidur(600); // rows are redrawn when the search answers
		await ((await tepat.count()) ? tepat : longgar).first().click();
		await tenang(500);
		// the list of a multiple choice stays open, over the fields below it: a click outside closes it
		if (await page.locator(".es-combobox__panel:visible").count()) {
			const judul = page.locator(".modal.show .modal-title:visible");
			if (await judul.count()) await judul.last().click();
			else await page.mouse.click(700, 24); // an empty spot of the page's header
			await tidur(500);
		}
	};
	const kontrol = async (field) => {
		const k = (await wadah()).locator(`.frappe-control[data-fieldname="${field}"]:visible`).first();
		await k.waitFor();
		return k;
	};
	const pilih = async (field, teks, cari) => pilihDi(await kontrol(field), teks, cari);
	const isi = async (field, teks) => {
		const k = (await kontrol(field)).locator("input:visible, textarea:visible").first();
		await k.scrollIntoViewIfNeeded();
		await k.click();
		await k.fill(teks);
		await k.press("Tab");
		await page.locator(".datepicker.active").first().waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
		await tidur(500);
	};
	// One cell of a table on the form or dialog. `cara`: "pilih" for a dropdown.
	const sel = async (tabel, n, field, teks, cara) => {
		const baris = (await wadah()).locator(`.frappe-control[data-fieldname="${tabel}"] .grid-body .grid-row[data-idx="${n}"]`).first();
		const kotak = baris.locator(`.data-row [data-fieldname="${field}"]`).first();
		await kotak.scrollIntoViewIfNeeded();
		await kotak.click();
		await tidur(500);
		if (cara === "pilih") return pilihDi(kotak, teks);
		const inp = kotak.locator("input:visible").first();
		await inp.fill(teks);
		await inp.evaluate((e) => e.blur()); // Tab in the last cell would add an empty row
		await tidur(700);
		await tenang(300);
	};
	const barisBaru = async (tabel) => {
		// some tables open with an empty first row: use that one, a second empty row stops the save
		if (await (await wadah()).locator(`.frappe-control[data-fieldname="${tabel}"] .grid-body .grid-row`).count()) return console.log(`     ${tabel}: first row is already there`);
		await tombol("Tambah Baris", (await wadah()).locator(`.frappe-control[data-fieldname="${tabel}"]`)).click();
		await tidur(600);
	};
	const pesan = async () => (await page.locator(".modal.show .msgprint:visible").allInnerTexts()).join(" | ").trim();
	const tutupPesan = async () => {
		for (let i = 0; i < 4 && (await page.locator(".modal.show:has(.msgprint)").count()); i++) {
			await page.locator(".modal.show:has(.msgprint)").last().locator(".btn-modal-close, .modal-header button").last().click();
			await tidur(600);
		}
	};
	const simpan = async () => {
		const kecil = await page.locator(".modal.show").count(); // the short dialog goes back to the list
		await tombol("Simpan", await wadah()).click();
		if (kecil) {
			await page.waitForFunction(() => !document.querySelector(".modal.show"), null, { timeout: 60000 }).catch(async () => {
				throw new Beda(`Simpan did not save: ${(await pesan()) || "no message"}`);
			});
			await tenang(700);
			if (await page.evaluate(() => frappe.get_route()[0] !== "Form")) return null;
		}
		await page.waitForFunction(() => window.cur_frm && !cur_frm.is_new() && !cur_frm.is_dirty() && !document.querySelector(".modal.show:not(:has(.msgprint))"), null, { timeout: 60000 }).catch(async () => {
			throw new Beda(`Simpan did not save: ${(await pesan()) || "no message"}`);
		});
		await tenang(700);
		return page.evaluate(() => cur_frm.docname);
	};
	// Simpan of a page's own dialog (not a form).
	const simpanDialog = async (label = "Simpan") => {
		await tombol(label, dialog()).click();
		await page.locator(".modal.show").waitFor({ state: "detached" });
		await tenang(600);
	};
	const ya = async (label, docstatus) => {
		const lama = await page.evaluate(() => cur_frm.docname);
		await tombol(label).click();
		const tanya = page.locator(".modal.show").filter({ has: page.getByRole("button", { name: "Ya", exact: true }) }).last();
		await tanya.waitFor();
		await tidur(600);
		await tombol("Ya", tanya).click();
		await page.waitForFunction(([n, d]) => cur_frm.docname === n && cur_frm.doc.docstatus === d && !cur_frm.is_dirty(), [lama, docstatus], { timeout: 30000 }).catch(async () => {
			throw new Beda(`${label} was refused: ${(await pesan()) || "no message"}`);
		});
		await tenang(900);
		return lama;
	};
	const konfirmasi = () => ya("Konfirmasi", 1);
	const batalkan = () => ya("Batalkan", 2);
	const foto = async () => {
		await page.locator(".add-attachment-btn:visible").first().click();
		await dialog().waitFor();
		await tidur(700);
		await page.locator('.modal.show input[type="file"]').first().setInputFiles({ name: "foto-latihan.png", mimeType: "image/png", buffer: FOTO });
		await tidur(500);
		await dialog().getByRole("button", { name: /^Unggah/ }).last().click();
		await page.waitForFunction(() => (cur_frm.get_docinfo().attachments || []).length > 0 && !document.querySelector(".modal.show"), null, { timeout: 60000 });
		await tenang(700);
	};
	const buat = async (label, grup = "Buat") => {
		await page.locator(`.inner-group-button[data-label="${encodeURIComponent(grup)}"]:visible button`).first().click();
		await tidur(500);
		await page.locator('.dropdown-item:visible, [role="menuitem"]:visible').filter({ hasText: persis(label) }).first().click();
		await tidur(1000);
		await tenang(800);
	};
	const buatDokumen = async (label, doctype) => {
		await buat(label);
		await page.waitForFunction((d) => window.cur_frm?.doctype === d && cur_frm.is_new(), doctype);
		await tenang(1200);
	};
	const form = async (doctype, name) => {
		await ke(`${doctype.toLowerCase().replace(/ /g, "-")}/${encodeURIComponent(name)}`);
		await page.waitForFunction((n) => window.cur_frm?.docname === n, name, { timeout: 30000 });
		await tenang(700);
	};
	const doc = (field) => page.evaluate((f) => cur_frm.doc[f], field);
	const status = () => page.locator(".page-indicator-pill:visible").first().innerText().then((t) => t.trim());
	// A report's rows as the screen has them, after its filters were set by hand.
	const laporan = async () => {
		await page.waitForFunction(() => window.frappe?.query_report?.data !== undefined && !document.querySelector(".report-wrapper .freeze"), null, { timeout: 40000 });
		await tenang(1200);
		return page.evaluate(() => (frappe.query_report.data || []).map((r) => (r && !Array.isArray(r) ? { ...r } : r)));
	};
	const saring = async (field, teks, cara) => {
		const k = page.locator(`.page-form:visible .frappe-control[data-fieldname="${field}"]`).first();
		await k.waitFor();
		const banyak = k.locator('.multiselect-list [data-toggle="dropdown"]'); // the stock reports' list with ticks
		if (cara === "pilih" && (await banyak.count())) {
			await banyak.click();
			await k.locator(".selectable-item").first().waitFor(); // its first answer would replace the searched one
			await k.locator(".dropdown-menu input").fill(teks);
			await k.locator(`.selectable-item[data-value="${encodeURIComponent(teks)}"]`).click();
			await page.locator(".page-head .title-text:visible, .page-title:visible").first().click();
		} else if (cara === "pilih") await pilihDi(k, teks);
		else {
			const inp = k.locator("input:visible").first();
			await inp.click();
			await inp.fill(teks);
			await inp.press("Enter");
			await inp.press("Tab");
		}
		await tidur(1200);
		await tenang(1000);
	};
	const stok = async (barang, gudang, harus) => sama(`stock of ${barang} in ${gudang.replace(" - CPL", "")}`, Number((await admin.nilai("Bin", { item_code: barang, warehouse: gudang }, "actual_qty")) || 0), harus);
	const potret = async (id, { pada, penuh } = {}) => {
		if (ada("--tanpa-gambar") || (arg("--gambar") && !arg("--gambar").split(",").includes(id))) return;
		await page.evaluate(() => document.activeElement?.blur?.());
		await page.locator(".es-toast:visible, #alert-container .desk-alert:visible").first().waitFor({ state: "hidden", timeout: 9000 }).catch(() => {});
		if (pada) await page.locator(pada).locator("visible=true").first().evaluate((e) => e.scrollIntoView({ block: "center" })).catch(() => {});
		await tidur(500);
		await page.screenshot({ path: join(GAMBAR, `${id}.png`), fullPage: Boolean(penuh) });
	};
	const atas = () => page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll(".main-section, .layout-main-section-wrapper, .page-container").forEach((e) => (e.scrollTop = 0)); });
	await ke("beranda");
	const bahasa = await page.evaluate(() => frappe.boot.lang);
	return { email, context, page, galat, bahasa, tidur, tenang, ke, panggil, nilai, daftar, tombol, dialog, menu, tambah, pilihDi, pilih, isi, sel, barisBaru, pesan, tutupPesan, simpan, simpanDialog, konfirmasi, batalkan, foto, buat, buatDokumen, form, doc, status, laporan, saring, stok, potret, atas };
}

// The photo of a paper document: a picture of our own, made here.
const FOTO = await (async () => {
	const p = await browser.newPage({ viewport: { width: 420, height: 560 } });
	await p.setContent('<body style="margin:0;font:22px sans-serif;padding:36px;background:#fdfcf7"><h2>Contoh dokumen</h2><p>Foto untuk latihan</p><hr><p>Barang: ember</p><p>Tanda tangan: ________</p></body>');
	const b = await p.screenshot();
	await p.close();
	return b;
})();

const admin = await orang("admin@example.com");
const operator = await orang("operator@example.com");
// The language as a person changes it: Home, the name at the top right.
async function bahasaIndonesia(o) {
	if ((await o.page.evaluate(() => frappe.boot.lang)) === "id") return;
	await o.page.locator(".erp-b-akun").click();
	await o.tidur(500);
	await o.page.getByText("Bahasa Indonesia", { exact: true }).locator("visible=true").first().click();
	await o.page.waitForFunction(() => window.frappe?.boot?.lang === "id", null, { timeout: 30000 });
	await o.tenang(1000);
}
await bahasaIndonesia(admin);
await bahasaIndonesia(operator);

const A = admin;
const O = operator;

// ---- pieces the steps share ----
async function barangBaru(kodeBarang, namaBarang, grup, satuan) {
	await A.menu("Barang");
	await A.tambah();
	await A.isi("item_code", kodeBarang);
	await A.isi("item_name", namaBarang);
	await A.pilih("item_group", grup);
	await A.pilih("stock_uom", satuan);
}
async function pesanan(pelanggan, barang, qty, { mesin } = {}) {
	await A.menu("Pesanan Penjualan (SO)");
	await A.tambah();
	await A.pilih("customer", pelanggan);
	await A.isi("delivery_date", tampil(BESOK));
	await A.sel("items", 1, "item_code", barang, "pilih");
	await A.tenang(900);
	if (mesin) {
		await A.sel("items", 1, "erp_mesin", mesin, "pilih");
		await A.tidur(1500);
	}
	await A.sel("items", 1, "qty", String(qty));
	return A.simpan();
}
async function perintah(so) {
	await A.form("Sales Order", so);
	await A.buat("Perintah Produksi (WO)");
	await A.dialog().waitFor();
	await A.tidur(700);
	await A.page.locator(".modal.show .grid-body .grid-row-check").first().click();
	await A.tombol("Buat", A.dialog()).click();
	const tautan = A.page.locator('.modal.show .msgprint a[href*="work-order"]').first();
	await tautan.click();
	await A.page.waitForFunction(() => window.cur_frm?.doctype === "Work Order");
	await A.tenang(1000);
	await A.tutupPesan();
	await A.pilih("erp_mesin", "Mesin 05");
	const wo = await A.simpan();
	await A.tutupPesan();
	await A.konfirmasi();
	await A.tutupPesan();
	return wo;
}
const blok = (wo) => `section[data-wo="${wo}"]`;
async function total(wo, harus) {
	await O.page.waitForFunction(([b, n]) => document.querySelector(`${b} .erp-ih-semua`)?.innerText.trim() === n, [blok(wo), String(harus)], { timeout: 60000 }).catch(async () => {
		throw new Beda(`TOTAL of ${wo} is ${await O.page.locator(`${blok(wo)} .erp-ih-semua`).innerText()}, the book says ${harus}. ${(await O.page.locator(`${blok(wo)} .erp-ih-galat`).allInnerTexts()).join(" ")}`);
	});
	console.log(`     TOTAL = ${harus}`);
}
async function ketik(wo, shift, angka) {
	const kotak = O.page.locator(`${blok(wo)} input[data-key="${INI}|${shift}"]`);
	await kotak.click();
	await kotak.fill(String(angka));
	await kotak.press("Enter");
}
const inputHarian = async () => {
	await O.menu("Input Harian");
	await O.page.waitForSelector("section[data-wo]");
};
const python = (kodePy, ...args) => execFileSync(PYTHON, ["-I", "-c", kodePy, ...args.map(String)], { stdio: ["ignore", "pipe", "inherit"] }).toString();
// Write cells of a template as Excel would: `baris` 0 adds one row, else the row whose first cells hold `cocok`.
const ISI = `
import json, sys, openpyxl
asal, tujuan, cocok, isi = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]), json.loads(sys.argv[4])
buku = openpyxl.load_workbook(asal) if asal else openpyxl.Workbook()
ws = buku.active
if not asal: ws.append(list(isi))
kepala = [c.value for c in ws[1]]
if cocok:
    n = [r[0].row for r in ws.iter_rows(min_row=2) if all(str(r[kepala.index(k)].value) == v for k, v in cocok.items())]
    assert len(n) == 1, f"{len(n)} rows match {cocok}"
    n = n[0]
else: n = max((r[0].row for r in ws.iter_rows() if any(c.value is not None for c in r)), default=1) + 1
for k, v in isi.items(): ws.cell(n, kepala.index(k) + 1, v)
buku.save(tujuan)
`;
async function impor(jenis, cocok, isi, ringkas) {
	const { page } = A;
	await A.menu("Impor dari Excel");
	const ie = page.locator(".erp-ie");
	await page.locator(`.erp-ie-kartu[data-jenis="${jenis}"]`).click();
	const unduh = page.waitForEvent("download");
	await ie.getByRole("button", { name: "Unduh template" }).click();
	const asal = join(HASIL, `latihan-template-${jenis}.xlsx`);
	await (await unduh).saveAs(asal);
	const berkas = join(HASIL, `latihan-isi-${jenis}.xlsx`);
	python(ISI, asal, berkas, JSON.stringify(cocok), JSON.stringify(isi));
	await ie.getByRole("button", { name: "Pilih file" }).click();
	await A.dialog().waitFor();
	await A.tidur(700);
	await page.locator('.modal.show input[type="file"]').first().setInputFiles(berkas);
	await A.tidur(500);
	await A.dialog().getByRole("button", { name: /^Unggah/ }).last().click();
	await ie.locator(".erp-hd-tabel tbody tr").first().waitFor();
	const saring = (await ie.locator(".erp-hd-saring button").allInnerTexts()).join(", ");
	if (!saring.includes(ringkas)) throw new Beda(`import ${jenis}: "${saring}", the book says ${ringkas}. ${(await ie.locator(".erp-hd-tabel tbody tr").first().innerText()).slice(0, 200)}`);
	if (jenis === "customer") await A.potret("4-2-impor");
	await ie.getByRole("button", { name: "Simpan 1 baris" }).click();
	await ie.getByText("Tersimpan: 1 baris.").waitFor();
	console.log(`     ${jenis}: ${ringkas}, Tersimpan: 1 baris`);
}
const totalBiaya = async () => {
	await A.menu("Biaya Bulanan");
	const r = await A.laporan();
	return Number(r.at(-1).jumlah ?? r.at(-1).amount);
};
const siapOrder = async () => {
	await A.menu("Siap Order");
	const b = (await A.laporan()).find((r) => r.item_code === EMBER);
	if (!b) throw new Beda(`${EMBER} is not in Siap Order`);
	await A.page.locator(".dt-filter:enabled").first().click();
	await A.page.keyboard.type(`${EMBER}:`); // the cell reads "code: name"; the colon leaves out LAT-EMBER-2
	await A.tidur(1500);
	await A.page.locator(".dt-scrollable").first().evaluate((e) => (e.scrollLeft = e.scrollWidth));
	await A.tidur(500);
	return b;
};
const statusSiap = async (teks) => {
	const lihat = await A.page.locator(".dt-row .indicator-pill:visible").first().innerText();
	sama("status in Siap Order", lihat.trim(), teks);
};
const cekSaldo = async (barang, qty, value) => {
	await A.menu("Saldo Stok");
	await A.saring("item_code", barang, "pilih");
	const r = (await A.laporan()).filter((x) => x.item_code === barang);
	sama(`Saldo Stok of ${barang}`, r.reduce((n, x) => n + x.bal_qty, 0), qty);
	if (value != null) sama("its value", r.reduce((n, x) => n + x.bal_val, 0), value);
};
const daftarPenjualan = async (pelanggan) => {
	await A.menu("Daftar Penjualan");
	await A.saring("customer", pelanggan, "pilih");
	return A.laporan();
};

// ---- the steps ----
const LANGKAH = {
	"1.1": async () => {
		await barangBaru(PP, nama("Biji PP Latihan"), "Bahan Baku", "Kg");
		await A.potret("1-1-bahan");
		await A.simpan();
		sama("unit", await A.nilai("Item", PP, "stock_uom"), "Kg");
	},
	"1.2": async () => {
		await barangBaru(PLASTIK, nama("Plastik Kemas Latihan"), "Kemasan", "Buah");
		await A.potret("1-2-kemasan");
		await A.simpan();
		await A.form("Item", "PIGMEN-PTH");
		sama("Rasio Pigmen of PIGMEN-PTH", await A.doc("erp_rasio_pigmen"), 1);
	},
	"1.3": async () => {
		await A.menu("Barang");
		await A.tambah();
		await A.tombol("Buka Isian Lengkap", A.dialog()).click();
		await A.page.waitForFunction(() => window.cur_frm?.doctype === "Item" && cur_frm.is_new() && !document.querySelector(".modal.show"));
		await A.tenang(1000);
		await A.isi("item_code", EMBER);
		await A.isi("item_name", nama("Ember Latihan"));
		await A.pilih("item_group", "Barang Jadi");
		await A.pilih("stock_uom", "Pcs");
		await A.barisBaru("erp_kemasan");
		await A.sel("erp_kemasan", 1, "packing_item", PLASTIK, "pilih");
		await A.sel("erp_kemasan", 1, "pieces", "10");
		await A.simpan();
		await A.atas();
		await A.potret("1-3-produk");
		sama("rows of Kemasan", await A.page.evaluate(() => cur_frm.doc.erp_kemasan.map((k) => `${k.packing_item} ${k.pieces}`).join()), `${PLASTIK} 10`);
	},
	"1.4": async () => {
		await A.menu("Harga Barang");
		await A.tambah();
		await A.pilih("item_code", EMBER);
		await A.tidur(900);
		await A.pilih("price_list", "Harga Pola 2026");
		await A.isi("price_list_rate", "25000");
		await A.potret("1-4-harga");
		await A.simpan();
		const h = await A.nilai("Item Price", { item_code: EMBER, price_list: "Harga Pola 2026" }, ["price_list_rate", "uom"]);
		sama("price", h.price_list_rate, 25000);
		sama("unit", h.uom, "Pcs");
	},
	"1.5": async () => {
		const { page } = A;
		await A.menu("Harga per Daerah");
		await A.tombol("Daftar harga baru").click();
		await A.dialog().waitFor();
		await A.tidur(700);
		await A.isi("nama", DAFTAR);
		await A.simpanDialog();
		await page.locator(".erp-hd-cari").fill(nama("Ember Latihan"));
		await A.tidur(600);
		const kotak = page.locator(".erp-hd-tabel tbody tr").filter({ has: page.locator(`:text-is("${nama("Ember Latihan")}")`) }).locator("input");
		await kotak.fill("24000");
		await kotak.press("Enter");
		await page.locator(".erp-hd-tersimpan").filter({ hasText: "Tersimpan" }).waitFor();
		await A.potret("1-5-harga-daerah");
		sama("price here", await A.nilai("Item Price", { item_code: EMBER, price_list: DAFTAR }, "price_list_rate"), 24000);
	},
	"1.6": async () => {
		await A.menu("Pemasok");
		await A.tambah();
		await A.isi("supplier_name", PEMASOK);
		await A.simpan();
		sama("supplier", await A.nilai("Supplier", { supplier_name: PEMASOK }, "supplier_name"), PEMASOK);
	},
	"1.7": async () => {
		const { page } = A;
		for (const n of [TOKO, BANDUNG]) {
			await A.menu("Pelanggan");
			await A.tambah();
			await A.isi("customer_name", n);
			await A.simpan();
		}
		await A.menu("Harga per Daerah");
		await A.pilihDi(page.locator('.erp-hd-pilih .frappe-control[data-fieldname="daftar"]'), DAFTAR);
		await A.tidur(1200);
		await A.tombol("Pilih pelanggan").click();
		await A.dialog().waitFor();
		await A.tidur(700);
		await A.pilih("pelanggan", BANDUNG);
		await A.simpanDialog();
		await page.getByText(new RegExp(`Pelanggan dengan harga ini: ${BANDUNG}`)).first().waitFor();
		await A.potret("1-7-pelanggan");
		sama("price list of the customer", await A.nilai("Customer", { customer_name: BANDUNG }, "default_price_list"), DAFTAR);
	},
	"1.8": async () => {
		for (const mesin of ["Mesin 05", "Mesin 08"]) {
			await A.menu("Kapasitas Mesin");
			await A.tambah();
			await A.pilih("item", EMBER);
			await A.pilih("workstation", mesin);
			await A.isi("cycle_time", "30");
			await A.isi("cavities", "1");
			await A.isi("part_weight", "300");
			await A.pilih("material", PP);
			await A.simpan();
			sama("Pcs per Jam", await A.doc("pcs_per_hour"), 120);
			sama("Bahan per Pcs (g)", await A.doc("material_per_pcs"), 300);
			await A.tombol("Buat Resep Produk").click();
			await A.page.getByText(/Resep dibuat: 1,/).first().waitFor();
			await A.tenang(500);
			await A.tutupPesan();
			if (mesin === "Mesin 05") {
				await A.atas();
				await A.potret("1-8-kapasitas");
			}
			const bom = await A.nilai("BOM", { item: EMBER, erp_mesin: mesin, is_active: 1 }, "name");
			const b = await A.panggil("frappe.client.get", { doctype: "BOM", name: bom });
			sama(`recipe on ${mesin}`, b.items.map((i) => `${i.item_code} ${i.qty}`).sort().join(", "), [`${PLASTIK} 0.1`, `${PP} 0.3`].sort().join(", "));
		}
	},
	"1.9": async () => {
		if (!(await A.nilai("Bin", { item_code: PLASTIK }, "name"))) {
			await A.menu("Stok Opname");
			await A.tambah();
			await A.pilih("purpose", "Stok Awal");
			await A.sel("items", 1, "item_code", PLASTIK, "pilih");
			await A.sel("items", 1, "warehouse", BAHAN_BAKU, "pilih");
			await A.sel("items", 1, "qty", "50");
			await A.sel("items", 1, "valuation_rate", "500");
			await A.simpan();
			await A.konfirmasi();
			await A.atas();
			await A.potret("1-9-stok-awal");
		}
		await cekSaldo(PLASTIK, 50, 25000);
	},
	"2.1": async () => {
		S.so1 = await pesanan(TOKO, EMBER, 20);
		await A.foto();
		await A.konfirmasi();
		sama("Total Akhir", await A.doc("grand_total"), 500000);
		sama("status", await A.status(), "Belum Dikirim dan Belum Ditagih");
		await A.atas();
		await A.potret("2-1-pesanan");
	},
	"2.2": async () => {
		const b = await siapOrder();
		sama("Stok", b.stok, 0);
		sama("Order Belum Dikirim", b.terbuka, 20);
		sama("Kurang", b.kurang, 20);
		await statusSiap("Isi lama produksi");
		await A.potret("2-2-siap-order");
	},
	"2.3": async () => {
		await A.menu("Pesanan Pembelian (PO)");
		await A.tambah();
		await A.pilih("supplier", PEMASOK);
		await A.isi("schedule_date", tampil(INI));
		await A.sel("items", 1, "item_code", PP, "pilih");
		await A.tenang(900);
		await A.sel("items", 1, "qty", "25");
		await A.sel("items", 1, "rate", "15000");
		S.po = await A.simpan();
		await A.foto();
		await A.konfirmasi();
		sama("Total Akhir", await A.doc("grand_total"), 375000);
		await A.atas();
		await A.potret("2-3-pembelian");
	},
	"2.4": async () => {
		await A.form("Purchase Order", S.po);
		await A.buatDokumen("Penerimaan Barang", "Purchase Receipt");
		sama("Jumlah Diterima", await A.page.evaluate(() => cur_frm.doc.items[0].qty), 25);
		await A.simpan();
		await A.foto();
		await A.konfirmasi();
		await A.atas();
		await A.potret("2-4-penerimaan");
		await A.stok(PP, BAHAN_BAKU, 25);
		await cekSaldo(PP, 25);
	},
	"2.5": async () => {
		S.wo1 = await perintah(S.so1);
		sama("Jumlah yang Dibuat", await A.doc("qty"), 20);
		sama("status", await A.status(), "Belum Mulai");
		await A.atas();
		await A.potret("2-5-perintah");
		const b = await siapOrder();
		sama("Kurang", b.kurang, 0);
		await statusSiap("Aman");
	},
	"2.6": async () => {
		const { page } = O;
		await O.menu("Lantai Produksi");
		await page.waitForFunction(() => {
			const r = document.querySelector(".lantai-host")?.shadowRoot;
			return r?.querySelector("canvas") && !r.querySelector(".memuat") && r.querySelector("tr[data-mesin]");
		}, null, { timeout: 120000 });
		await O.tidur(3000);
		if (!(await page.locator('.lantai-host tr[data-mesin="Mesin 05"]').isVisible())) await page.getByRole("button", { name: "Tampilkan daftar mesin" }).click();
		await page.locator('.lantai-host tr[data-mesin="Mesin 05"]').click();
		await O.tidur(2500);
		for (const [s, label] of [["Problem", "Masalah"], ["Production", "Produksi"]]) {
			const t = page.locator(`.lantai-host button[data-status="${s}"]`);
			sama("button", (await t.innerText()).trim(), label);
			await t.click();
			await page.waitForFunction((x) => document.querySelector(".lantai-host").shadowRoot.querySelector(`button[data-status="${x}"]`).getAttribute("aria-pressed") === "true", s);
			await O.tidur(2000);
			sama("status of Mesin 05", await A.nilai("Workstation", "Mesin 05", "status"), s);
			if (s === "Problem") await O.potret("2-6-status-mesin");
		}
	},
	"2.7": async () => {
		await inputHarian();
		const t = O.page.locator(".erp-ih-teknisi");
		await t.nth(0).fill("Budi");
		await t.nth(1).fill("Andi");
		await ketik(S.wo1, "Shift 1", 12);
		await total(S.wo1, 12);
		await O.potret("2-7-shift-1", { pada: blok(S.wo1) });
		sama("technician", (await O.daftar("Production Entry", { work_order: S.wo1, docstatus: 1 }, ["technician"]))[0].technician, "Budi");
		await A.stok(EMBER, BARANG_JADI, 12);
		await A.stok(PP, BAHAN_BAKU, 21.4);
		await A.stok(PLASTIK, BAHAN_BAKU, 48.8);
	},
	"2.8": async () => {
		await O.ke("production-entry");
		await O.tambah();
		await O.pilih("work_order", S.wo1);
		await O.tidur(1200);
		sama("machine", await O.doc("workstation"), "Mesin 05");
		await O.pilih("shift", "Shift 1");
		await O.isi("good_qty", "0");
		await O.barisBaru("rejects");
		await O.sel("rejects", 1, "reason", "Pecah / Retak", "pilih");
		await O.sel("rejects", 1, "qty", "2");
		await O.simpan();
		await O.konfirmasi();
		sama("Jumlah Reject", await O.doc("reject_qty"), 2);
		await O.potret("2-8-reject", { pada: '.frappe-control[data-fieldname="rejects"]' });
		await A.stok(PP, BAHAN_BAKU, 20.8);
		await A.stok(PLASTIK, BAHAN_BAKU, 48.8);
		await A.stok(EMBER, REJECT, 2);
	},
	"2.9": async () => {
		await inputHarian();
		sama("underlined number of Shift 1", (await O.page.locator(`${blok(S.wo1)} a.erp-ih-tautan`).first().innerText()).trim(), "12");
		await ketik(S.wo1, "Shift 2", 8);
		await total(S.wo1, 20);
		await O.page.locator(`${blok(S.wo1)} .erp-ih-selesai`).filter({ hasText: "CLOSE/DONE" }).waitFor();
		await O.potret("2-9-selesai", { pada: blok(S.wo1) });
		await A.stok(EMBER, BARANG_JADI, 20);
		await A.stok(EMBER, REJECT, 2);
		await A.stok(PP, BAHAN_BAKU, 18.4);
		await A.stok(PLASTIK, BAHAN_BAKU, 48);
	},
	"2.10": async () => {
		await O.menu("Rencana vs Aktual");
		await O.laporan();
		await O.saring("to_date", tampil(INI));
		await O.saring("from_date", tampil(INI));
		await O.saring("item", EMBER, "pilih");
		sama("message to the operator", await O.pesan(), ""); // Frappe's own check used to warn about reading Barang
		const r = (await O.laporan()).filter((x) => x.workstation || x.mesin || x.good);
		sama("Bagus", r[0]?.good, 20);
		sama("Reject", r[0]?.reject, 2);
		sama("Reject %", Math.round(r[0]?.persen_reject * 10) / 10, 9.1);
		await O.potret("2-10-rencana");
	},
	"2.11": async () => {
		await A.form("Sales Order", S.so1);
		await A.buatDokumen("Surat Jalan (DO)", "Delivery Note");
		sama("Gudang Asal", await A.doc("set_warehouse"), BARANG_JADI);
		S.dn1 = await A.simpan();
		await A.konfirmasi();
		sama("status", await A.status(), "Belum Ditagih");
		await A.atas();
		await A.potret("2-11-surat-jalan");
		await A.foto();
		await A.stok(EMBER, BARANG_JADI, 0);
	},
	"2.12": async () => {
		await A.form("Delivery Note", S.dn1);
		await A.buatDokumen("Invoice Penjualan", "Sales Invoice");
		S.si1 = await A.simpan();
		await A.konfirmasi();
		sama("Total Akhir", await A.doc("grand_total"), 500000);
		sama("status", await A.status(), "Belum Dibayar");
		sama("number", S.si1.replace("INV-", ""), S.dn1.replace("MAT-DN-", ""));
		await A.atas();
		await A.potret("2-12-invoice");
	},
	"2.13": async () => {
		await A.form("Sales Invoice", S.si1);
		await A.buatDokumen("Pembayaran", "Payment Entry");
		sama("Jumlah Dibayar", await A.doc("paid_amount"), 500000);
		sama("Akun Dibayar Ke", await A.doc("paid_to"), "Cash - CPL");
		await A.simpan();
		await A.foto();
		await A.konfirmasi();
		await A.potret("2-13-pembayaran", { pada: '.frappe-control[data-fieldname="paid_amount"]' });
		sama("invoice status", await A.nilai("Sales Invoice", S.si1, "status"), "Paid");
	},
	"2.14": async () => {
		const r = (await daftarPenjualan(TOKO)).filter((x) => x.invoice || x.sales_invoice);
		sama("rows", r.length, 1);
		sama("Qty", r[0].qty, 20);
		sama("Jumlah", r[0].jumlah ?? r[0].amount, 500000);
		sama("Belum dibayar", r[0].sisa ?? r[0].outstanding, 0);
		await A.page.locator(".dt-scrollable").first().evaluate((e) => (e.scrollLeft = e.scrollWidth));
		await A.potret("2-14-daftar-penjualan");
	},
	"3.1": async () => {
		S.so2 = await pesanan(BANDUNG, EMBER, 10);
		sama("price", await A.page.evaluate(() => cur_frm.doc.items[0].rate), 24000);
		await A.foto();
		await A.konfirmasi();
		sama("total", await A.doc("grand_total"), 240000);
		await A.tombol("Ubah Barang").click();
		await A.dialog().waitFor();
		await A.tidur(900);
		await A.sel("trans_items", 1, "qty", "15");
		await A.potret("3-1-ubah-barang");
		await A.tombol("Perbarui", A.dialog()).click();
		await A.page.waitForFunction(() => cur_frm.doc.total_qty === 15 && !document.querySelector(".modal.show"), null, { timeout: 60000 }).catch(() => {});
		sama("Total Akhir", await A.nilai("Sales Order", S.so2, "grand_total"), 360000);
	},
	"3.2": async () => {
		S.wo2 = await perintah(S.so2);
		sama("Jumlah yang Dibuat", await A.doc("qty"), 15);
		sama("status", await A.status(), "Belum Mulai");
	},
	"3.3": async () => {
		await inputHarian();
		await ketik(S.wo2, "Shift 1", 9);
		await total(S.wo2, 9);
		await ketik(S.wo2, "Shift 1", 6);
		await total(S.wo2, 6);
		await O.potret("3-3-betulkan-angka", { pada: blok(S.wo2) });
		await A.stok(EMBER, BARANG_JADI, 6);
		await A.stok(PP, BAHAN_BAKU, 16.6);
		await A.stok(PLASTIK, BAHAN_BAKU, 47.4);
	},
	"3.4": async () => {
		await A.form("Work Order", S.wo2);
		await A.pilih("erp_mesin", "Mesin 08");
		await A.tombol("Perbarui").click();
		await A.page.waitForFunction(() => !cur_frm.is_dirty(), null, { timeout: 60000 });
		await A.tenang(900);
		await A.tutupPesan();
		sama("machine", await A.nilai("Work Order", S.wo2, "erp_mesin"), "Mesin 08");
		sama("machine of the 6 pieces", (await A.daftar("Production Entry", { work_order: S.wo2, docstatus: 1 }, ["workstation"]))[0].workstation, "Mesin 05");
		await A.atas();
		await A.potret("3-4-pindah-mesin");
	},
	"3.5": async () => {
		await A.form("Work Order", S.wo2);
		if ((await A.doc("status")) !== "Stopped") await A.buat("Hentikan", "Status");
		await A.page.waitForFunction(() => cur_frm.doc.status === "Stopped");
		await A.tenang(900);
		await A.tutupPesan();
		sama("status", await A.status(), "Dihentikan");
		await A.atas();
		await A.potret("3-5-hentikan");
		await inputHarian();
		sama("boxes to type in", await O.page.locator(`${blok(S.wo2)} input[data-key]`).count(), 0);
		await A.buat("Buka Lagi", "Status");
		await A.page.waitForFunction(() => cur_frm.doc.status === "In Process");
		await A.tenang(900);
		await A.tutupPesan();
		sama("status", await A.status(), "Sedang Jalan");
	},
	"3.6": async () => {
		await inputHarian();
		await ketik(S.wo2, "Shift 2", 9);
		await total(S.wo2, 15);
		await O.page.locator(`${blok(S.wo2)} .erp-ih-selesai`).filter({ hasText: "CLOSE/DONE" }).waitFor();
		await A.stok(EMBER, BARANG_JADI, 15);
		await A.stok(PP, BAHAN_BAKU, 13.9);
		await A.stok(PLASTIK, BAHAN_BAKU, 46.5);
	},
	"3.7": async () => {
		await A.form("Sales Order", S.so2);
		await A.buatDokumen("Surat Jalan (DO)", "Delivery Note");
		await A.sel("items", 1, "qty", "10");
		S.dn2 = await A.simpan();
		await A.konfirmasi();
		await A.atas();
		await A.potret("3-7-kirim-sebagian");
		await A.stok(EMBER, BARANG_JADI, 5);
	},
	"3.8": async () => {
		await A.form("Delivery Note", S.dn2);
		await A.buatDokumen("Invoice Penjualan", "Sales Invoice");
		S.si2 = await A.simpan();
		await A.konfirmasi();
		sama("total", await A.doc("grand_total"), 240000);
		await A.buatDokumen("Pembayaran", "Payment Entry");
		await A.isi("paid_amount", "100000");
		await A.simpan();
		await A.foto();
		await A.konfirmasi();
		await A.form("Sales Invoice", S.si2);
		sama("status", await A.status(), "Dibayar Sebagian");
		sama("left", await A.doc("outstanding_amount"), 140000);
		await A.atas();
		await A.potret("3-8-bayar-sebagian");
		await A.buatDokumen("Pembayaran", "Payment Entry");
		sama("Jumlah Dibayar", await A.doc("paid_amount"), 140000);
		await A.simpan();
		await A.foto();
		await A.konfirmasi();
		await A.form("Sales Invoice", S.si2);
		sama("status", await A.status(), "Dibayar");
	},
	"3.9": async () => {
		await A.menu("Mutasi Stok");
		await A.tombol("Kirim ke Gudang Pluit").click();
		await A.page.waitForFunction(() => window.cur_frm?.doctype === "Stock Entry" && cur_frm.is_new());
		await A.tenang(1200);
		sama("from", await A.doc("from_warehouse"), BARANG_JADI);
		sama("to", await A.doc("to_warehouse"), PLUIT);
		await A.sel("items", 1, "item_code", EMBER, "pilih");
		await A.tenang(900);
		await A.sel("items", 1, "qty", "5");
		await A.simpan();
		await A.konfirmasi();
		await A.atas();
		await A.potret("3-9-pluit");
		await A.stok(EMBER, BARANG_JADI, 0);
		await A.stok(EMBER, PLUIT, 5);
	},
	"3.10": async () => {
		await A.form("Sales Order", S.so2);
		await A.buatDokumen("Surat Jalan (DO)", "Delivery Note");
		sama("Qty", await A.page.evaluate(() => cur_frm.doc.items[0].qty), 5);
		await A.pilih("set_warehouse", PLUIT);
		S.dn3 = await A.simpan();
		await A.konfirmasi();
		await A.stok(EMBER, PLUIT, 0);
		await A.buatDokumen("Invoice Penjualan", "Sales Invoice");
		S.si3 = await A.simpan();
		await A.konfirmasi();
		sama("total", await A.doc("grand_total"), 120000);
		const r = (await daftarPenjualan(BANDUNG)).filter((x) => x.invoice || x.sales_invoice);
		const jumlah = (f, g) => r.reduce((n, x) => n + Number(x[f] ?? x[g]), 0);
		sama("rows", r.length, 2);
		sama("Jumlah", jumlah("jumlah", "amount"), 360000);
		sama("Belum dibayar", jumlah("sisa", "outstanding"), 120000);
		await A.page.locator(".dt-scrollable").first().evaluate((e) => (e.scrollLeft = e.scrollWidth));
		await A.potret("3-10-belum-dibayar");
	},
	"3.11": async () => {
		S.so3 = await pesanan(TOKO, EMBER, 4);
		await A.foto();
		await A.konfirmasi();
		sama("total", await A.doc("grand_total"), 100000);
		await A.batalkan();
		await A.atas();
		await A.potret("3-11-perbaiki");
		await A.tombol("Perbaiki").click();
		await A.page.waitForFunction(() => cur_frm.is_new() && cur_frm.doc.amended_from);
		await A.tenang(1000);
		await A.sel("items", 1, "qty", "6");
		const baru = await A.simpan();
		sama("new number", baru, `${S.so3}-1`);
		if (!(await A.page.evaluate(() => (cur_frm.get_docinfo().attachments || []).length))) await A.foto();
		await A.konfirmasi();
		sama("total", await A.doc("grand_total"), 150000);
		await A.batalkan();
		sama("status", await A.status(), "Dibatalkan");
	},
	"3.12": async () => {
		await A.menu("Mutasi Stok");
		await A.tambah();
		await A.pilih("stock_entry_type", "Barang Masuk");
		await A.pilih("to_warehouse", BAHAN_BAKU);
		await A.sel("items", 1, "item_code", PP, "pilih");
		await A.tenang(900);
		await A.sel("items", 1, "qty", "5");
		await A.sel("items", 1, "basic_rate", "15000");
		await A.simpan();
		await A.foto();
		await A.konfirmasi();
		await A.atas();
		await A.potret("3-12-barang-masuk");
		await A.stok(PP, BAHAN_BAKU, 18.9);
	},
	"3.13": async () => {
		await A.menu("Stok Opname");
		await A.tambah();
		await A.pilih("purpose", "Stok Opname");
		await A.sel("items", 1, "item_code", PLASTIK, "pilih");
		await A.sel("items", 1, "warehouse", BAHAN_BAKU, "pilih");
		await A.sel("items", 1, "qty", "45");
		await A.sel("items", 1, "valuation_rate", "500");
		await A.simpan();
		await A.konfirmasi();
		await A.atas();
		await A.potret("3-13-opname");
		await A.stok(PLASTIK, BAHAN_BAKU, 45);
	},
	"3.14": async () => {
		await pesanan("PT. Empat Putra Pangestu", "SEAL-CAP-SKI-BRU", 1000, { mesin: "Mesin 04" });
		sama("total on Mesin 04", await A.doc("grand_total"), 24000);
		await A.sel("items", 1, "erp_mesin", "Mesin 14", "pilih");
		await A.page.waitForFunction(() => cur_frm.doc.items[0].rate === 23, null, { timeout: 40000 });
		await A.simpan();
		sama("total on Mesin 14", await A.doc("grand_total"), 23000);
		await A.potret("3-14-seal-cap", { pada: '.frappe-control[data-fieldname="items"]' });
	},
	"4.1": async () => {
		const awal = await totalBiaya();
		const catat = async (jumlah, ulangi, catatan) => {
			await A.menu("Catatan Biaya");
			await A.tambah();
			await A.pilih("category", "Lainnya");
			await A.isi("amount", String(jumlah));
			await A.pilih("repeat", ulangi);
			if (ulangi !== "Sekali") await A.isi("until", tampil(AKHIR_BULAN));
			await A.isi("notes", nama(catatan));
			await A.simpan();
			if (ulangi === "Sekali") await A.foto();
			await A.konfirmasi();
		};
		await catat(50000, "Sekali", "LAT biaya sekali");
		await catat(100000, "Tiap bulan", "LAT biaya bulanan");
		sama("Total went up by", (await totalBiaya()) - awal, 150000);
		await A.potret("4-1-biaya");
	},
	"4.2": async () => {
		await impor("customer", {}, { "Nama Pelanggan": nama("Toko Latihan Impor"), Telepon: "081200000001", Alamat: "Jl. Latihan 1", Kota: "Bandung", "Daftar Harga": DAFTAR }, "Baru: 1");
		await impor("supplier", {}, { "Nama Supplier": nama("Pemasok Latihan Impor"), Telepon: "081200000002", Alamat: "Jl. Latihan 2", Kota: "Jakarta" }, "Baru: 1");
		await impor("item", {}, { "Kode Barang": TALI, "Nama Barang": nama("Tali Latihan"), Grup: "Kemasan", Satuan: "Buah" }, "Baru: 1");
		sama("group of the new item", await A.nilai("Item", TALI, "item_group"), "Kemasan");
	},
	"4.3": async () => {
		const { page } = A;
		await impor("price", { "Kode Barang": EMBER }, { "Harga Baru": 26000 }, "Berubah: 1");
		sama("normal price", await A.nilai("Item Price", { item_code: EMBER, price_list: "Harga Pola 2026" }, "price_list_rate"), 26000);
		await impor("stock", { "Kode Barang": PP, Gudang: "Gudang Bahan Baku", "Stok di Aplikasi": "18.9" }, { "Jumlah Hitungan": 18 }, "Berubah: 1");
		await A.potret("4-3-impor-stok");
		await page.locator('.erp-ie a[href*="stock-reconciliation"]').click();
		await page.waitForFunction(() => window.cur_frm?.doctype === "Stock Reconciliation");
		await A.tenang(1000);
		await A.konfirmasi();
		await A.stok(PP, BAHAN_BAKU, 18);
		const berkas = join(HASIL, "latihan-kapasitas.xlsx");
		python(ISI, "", berkas, "{}", JSON.stringify({ "Kode Barang": EMBER, Mesin: "Mesin 03", "Waktu Siklus": 30, Kavitas: 1, Berat: 300, Bahan: PP }));
		await A.menu("Kapasitas Mesin");
		await A.tombol("Impor dari Excel").click();
		await A.dialog().waitFor();
		await A.tidur(700);
		await A.tombol("Lampirkan", A.dialog()).click();
		await A.tidur(900);
		await page.locator('.modal.show input[type="file"]').last().setInputFiles(berkas);
		await A.tidur(500);
		await A.dialog().getByRole("button", { name: /^Unggah/ }).last().click();
		await A.tidur(1500);
		await A.tombol("Pratinjau").click();
		await page.getByText("Baru: 1").locator("visible=true").first().waitFor();
		await A.tombol("Terapkan").click();
		await page.getByText(/Resep dibuat: 1,/).first().waitFor();
	},
	"4.4": async () => {
		const { page } = A;
		if (!(await A.nilai("Item Lead Time", { item_code: EMBER }, "name"))) {
			await A.menu("Lama Produksi Barang");
			await A.tambah();
			await A.pilih("item_code", EMBER);
			await A.isi("capacity_per_day", "1440");
			await page.getByRole("tab", { name: "Waktu Pembelian" }).or(page.locator(".form-tabs .nav-link:visible").filter({ hasText: "Waktu Pembelian" })).first().click();
			await A.isi("buffer_time", "1");
			await A.simpan();
		}
		for (const [i, qty] of [300, 330, 360].entries()) {
			if (await A.nilai("Sales History", { item_code: EMBER, qty }, "name")) continue; // a continued run
			await A.ke("sales-history");
			await A.tambah();
			await A.pilih("item_code", EMBER);
			await A.isi("bulan", tampil(lokal(new Date(HARI.getFullYear(), HARI.getMonth() - 3 + i, 1))));
			await A.isi("qty", String(qty));
			await A.simpan();
		}
		await A.menu("Perkiraan Penjualan");
		await A.tambah();
		await A.isi("from_date", tampil(AWAL_BULAN));
		await A.pilih("frequency", "Bulanan");
		await A.isi("demand_number", "1");
		await A.pilih("selected_items", EMBER);
		await A.simpan();
		await A.tombol("Isi dari Riwayat").click();
		await page.locator(".modal.show .msgprint").first().waitFor();
		await A.tidur(700);
		await A.tutupPesan();
		await page.waitForFunction(() => cur_frm.doc.items?.length === 1);
		sama("forecast", await page.evaluate(() => cur_frm.doc.items[0].demand_qty), 330);
		await A.konfirmasi();
		const b = await siapOrder();
		sama("Perkiraan Bulan Ini", b.perkiraan, 330);
		sama("Sudah Dipesan Bulan Ini", b.dipesan, 35);
		sama("Kurang", b.kurang, 295);
		sama("Lama Produksi", Math.round(b.lama * 10) / 10, 1.2);
		await statusSiap("Telat");
		await A.potret("4-4-perkiraan");
	},
	"4.5": async () => {
		const hari = (o) => o.page.locator(".erp-js-kalender tbody td").filter({ has: o.page.locator("button") }).nth(9);
		const buka = async () => {
			await hari(A).locator("button").first().click();
			await A.dialog().waitFor();
			await A.tidur(700);
		};
		await A.menu("Kalender Shift");
		await A.page.locator(".erp-js-kalender").waitFor();
		const tanda = A.page.locator(".erp-js-diubah");
		const awal = await tanda.count();
		await buka();
		await A.dialog().locator('input[name="erp-js-A"]:not(:checked)').first().check();
		await A.isi("note", "LAT Budi diganti Andi");
		await A.potret("4-5-kalender");
		await A.simpanDialog();
		sama("marked dates", await tanda.count(), awal + 1);
		await O.menu("Kalender Shift");
		await O.page.locator(".erp-js-kalender").waitFor();
		sama("marked dates for the operator", await O.page.locator(".erp-js-diubah").count(), awal + 1);
		sama("dates the operator can click", await O.page.locator(".erp-js-kalender button").count(), 0);
		await buka();
		await A.tombol("Pakai jadwal default", A.dialog()).click();
		await A.tidur(400);
		await A.simpanDialog();
		sama("marked dates", await tanda.count(), awal);
	},
	"4.6": async () => {
		const sandi = `Ember-${Math.random().toString(36).slice(2, 10)}-${Date.now() % 1000}`;
		await A.menu("Pengguna");
		await A.tambah();
		await A.isi("email", PENGGUNA);
		await A.isi("first_name", nama("Latihan Operator"));
		await A.pilih("role_profiles", "Produksi");
		await A.isi("new_password", sandi);
		await A.potret("4-6-pengguna");
		await A.tombol("Simpan", A.dialog()).click();
		await A.page.locator(".modal.show").waitFor({ state: "detached" });
		await A.tenang(1500);
		const baru = await orang(PENGGUNA, sandi);
		await bahasaIndonesia(baru);
		const teks = await baru.page.locator("body").innerText();
		sama("Input Harian in the new account's menu", teks.includes("Input Harian"), true);
		sama("Pesanan Penjualan in it", teks.includes("Pesanan Penjualan"), false);
		await baru.context.close();
	},
	"4.7": async () => {
		await A.ke("reject-reason");
		await A.tambah();
		await A.isi("reason_name", nama("LAT Goresan"));
		await A.simpan();
		await A.potret("4-7-alasan");
		await O.ke("production-entry");
		await O.tambah();
		await O.barisBaru("rejects");
		await O.sel("rejects", 1, "reason", nama("LAT Goresan"), "pilih");
		console.log("     the operator can pick it");
	},
	"4.8": async () => {
		await A.menu("Data Belum Lengkap");
		await A.saring("item", TALI, "pilih");
		await A.laporan();
		await A.page.locator(".dt-row").filter({ hasText: "Stok kosong" }).first().waitFor();
		const tanpa = async () => {
			await A.menu("Dokumen Tanpa Lampiran");
			return (await A.laporan()).map((r) => r.name).filter((n) => [S.dn1, S.dn2, S.dn3].includes(n)).sort().join();
		};
		sama("without a photo", await tanpa(), [S.dn2, S.dn3].sort().join());
		await A.potret("4-8-tanpa-lampiran");
		await A.page.locator(".dt-cell a").filter({ hasText: S.dn3 }).first().click();
		// a side panel, without attachments: its arrow opens the whole page
		await A.tidur(2500);
		await A.page.locator('button:visible, a:visible').filter({ has: A.page.locator('use[href*="arrow-up-right"]') }).first().click();
		await A.page.waitForFunction((n) => window.cur_frm?.docname === n, S.dn3);
		await A.tenang(1000);
		await A.foto();
		sama("without a photo", await tanpa(), S.dn2);
	},
	"4.9": async () => {
		await A.menu("Kartu Stok");
		await A.saring("item_code", PP, "pilih");
		const r = (await A.laporan()).filter((x) => x.item_code === PP);
		sama("last balance", [...r].at(-1).qty_after_transaction, 18);
		await A.potret("4-9-kartu-stok");
		await A.menu("Resep Produk (BOM)");
		const b = await A.daftar("BOM", { item: EMBER, is_active: 1, docstatus: 1 }, ["erp_mesin"]);
		sama("recipes", b.map((x) => x.erp_mesin).sort().join(", "), "Mesin 03, Mesin 05, Mesin 08");
	},
	"4.10": async () => {
		const { page } = A;
		await A.menu("Pesanan Penjualan (SO)");
		const centang = page.locator(".list-row-container .list-row-checkbox:visible");
		await centang.nth(0).click();
		await centang.nth(1).click();
		await A.tidur(500);
		await A.tombol("Tindakan").click();
		await A.tidur(500);
		await page.locator('.dropdown-item:visible, [role="menuitem"]:visible').filter({ hasText: "Ekspor" }).first().click();
		await A.dialog().waitFor();
		await A.tidur(1500);
		await A.pilih("file_type", "Excel");
		const unduhan = async (label) => {
			const u = page.waitForEvent("download");
			await A.tombol(label, A.dialog()).click();
			const n = (await u).suggestedFilename();
			if (!n.endsWith(".xlsx")) throw new Beda(`downloaded ${n}, not an Excel file`);
			console.log(`     downloaded ${n}`);
		};
		await unduhan("Ekspor 2 catatan");
		await A.menu("Daftar Penjualan");
		await A.laporan();
		await page.locator(".page-head button:visible").last().click();
		await A.tidur(600);
		await page.locator('.dropdown-item:visible, [role="menuitem"]:visible').filter({ hasText: "Ekspor" }).first().click();
		await A.dialog().waitFor();
		await A.tidur(700);
		await unduhan("Unduh");
		await A.form("Sales Order", S.so1);
		await page.locator('button:visible, a:visible').filter({ has: page.locator('use[href*="printer"]') }).first().click();
		await page.waitForFunction(() => frappe.get_route()[0] === "print");
		await A.tenang(2500);
		const lewati = A.dialog().getByRole("button", { name: "Lewati" });
		if (await lewati.isVisible().catch(() => false)) {
			await lewati.click();
			await A.tenang(1000);
		}
		await A.pilihDi(page.locator('.frappe-control[data-fieldname="print_format"]:visible').first(), "PO Samuel");
		await A.tidur(2500);
		const cetakan = (await Promise.all(page.frames().map((f) => f.locator("body").innerText({ timeout: 5000 }).catch(() => "")))).join(" ");
		sama("the print shows the number and the total", cetakan.includes(S.so1) && cetakan.includes("500.000,00"), true);
		await A.potret("4-10-cetak");
	},
	"4.11": async () => {
		const { page } = O;
		await inputHarian();
		await O.tombol("‹", page).or(page.getByRole("button", { name: "Minggu sebelumnya" })).first().click();
		await O.tenang(900);
		await O.tombol("Minggu ini").click();
		await page.waitForSelector(blok(S.wo2));
		const saringMesin = page.locator(".erp-ih-alat");
		await O.pilihDi(saringMesin, "Mesin 08");
		sama("the Mesin 08 block is shown", await page.locator(blok(S.wo2)).isVisible(), true);
		sama("the Mesin 05 block is shown", await page.locator(blok(S.wo1)).isVisible(), false);
		await O.pilihDi(saringMesin, "Semua mesin");
		const unduh = page.waitForEvent("download");
		await O.tombol("Excel").click();
		console.log(`     downloaded ${(await unduh).suggestedFilename()}`);
	},
	"4.12": async () => {
		const { page } = A;
		await A.ke("beranda");
		await page.locator(".erp-b-akun").click();
		await A.tidur(500);
		await page.getByText("English", { exact: true }).locator("visible=true").first().click();
		await page.waitForFunction(() => window.frappe?.boot?.lang === "en", null, { timeout: 30000 });
		await A.tenang(1000);
		await bahasaIndonesia(A);
		await page.locator(".erp-b-akun").click();
		await A.tidur(500);
		await page.getByText("Pengaturan", { exact: true }).locator("visible=true").last().click();
		await page.locator(".modal.show .change-password-btn").waitFor();
		sama("password button", (await page.locator(".modal.show .change-password-btn").innerText()).trim(), "Ganti Password");
		await page.keyboard.press("Escape");
	},
	"4.13": async () => {
		// Opened only: a question is a paid call to the AI. A copy without the AI key has no bubble: it is switched on
		// for this browser page alone, for the picture.
		if (!(await A.page.evaluate(() => frappe.boot.erp_asisten))) {
			console.log("     no AI key on this site: the panel is only shown for the picture");
			await A.page.addInitScript(() => {
				const t = setInterval(() => {
					if (!window.frappe?.boot) return;
					window.frappe.boot.erp_asisten ??= { aktif: true, maks: 1000 };
					clearInterval(t);
				}, 1);
			});
		}
		await A.ke("beranda");
		await A.page.locator(".erp-as-gelembung").waitFor();
		await A.page.locator(".erp-as-gelembung").click();
		await A.tidur(800);
		await A.potret("4-13-asisten");
		await A.page.keyboard.press("Escape");
	},
};

// ---- run ----
const urut = Object.keys(LANGKAH);
const batas = (x, bawaan) => {
	if (!x) return bawaan;
	if (!urut.includes(x)) stop(`No step ${x}. Steps: ${urut.join(" ")}`);
	return urut.indexOf(x);
};
let kode_keluar = 0;
let kini = "";
try {
	for (const id of urut.slice(batas(arg("--dari"), 0), batas(arg("--sampai"), urut.length - 1) + 1)) {
		kini = id;
		console.log(`${id}`);
		await LANGKAH[id]();
		simpanStatus();
	}
	console.log("Every step gave the book's result.");
} catch (e) {
	kode_keluar = 1;
	simpanStatus();
	console.error(`STOPPED at step ${kini}: ${e instanceof Beda ? e.message : String(e.stack || e).split("\n").slice(0, 6).join("\n")}`);
	for (const o of [A, O]) {
		const teks = await o.pesan().catch(() => "");
		if (teks) console.error(`message on ${o.email}: ${teks.slice(0, 500)}`);
		await o.page.screenshot({ path: join(HASIL, `latihan-gagal-${o === A ? "admin" : "operator"}.png`) }).catch(() => {});
	}
	console.error(`Screens: ${HASIL}/latihan-gagal-*.png. Continue with --dari ${kini} after the cause is fixed.`);
} finally {
	for (const o of [A, O]) {
		if (o.galat.length) console.error(`script errors in the pages of ${o.email}: ${[...new Set(o.galat)].slice(0, 5).join(" | ")}`);
		if (o.bahasa !== "id") await o.panggil("erp_internal.bahasa.ganti", { lang: o.bahasa }).catch(() => console.error(`language of ${o.email} not put back (${o.bahasa})`));
	}
	await browser.close();
}
process.exit(kode_keluar);
