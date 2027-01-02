// Browser check of Beranda, its Data & Settings view, the left menu and our other pages (spec 2026-12-29): where login
// and a bare /desk land, the layout switch, every link, the plain list when the bundle fails, and at six widths no
// sideways scroll, nothing cut, readable sizes and contrast. Then the list and form of the daily links at 390 and
// 768 px (Frappe's own faults there are printed as notes, not failures).
//
//   ERP_SANDI=<password> node tools/beranda.mjs [part ...]   # ERP_URL defaults to http://erp.localhost:8002
//
// Parts: superadmin, admin, produksi (landing, links), lebar (widths, sizes), harian (daily lists and forms). All of
// them without an argument.
//
// Leaves the sample users' language and layout as they were. Screenshots: tools/hasil/beranda-*.png.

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
const LEBAR = [360, 390, 768, 1024, 1280, 1440];
const SUREL = { superadmin: "superadmin@example.com", admin: "admin@example.com", produksi: "operator@example.com" };
// Links per profile: Beranda's own, Data & Settings, Super Admin (tampilan.MENU).
const JUMLAH = { superadmin: [23, 12, 5], admin: [23, 12, 0], produksi: [6, 0, 0] };

const gagal = [], catatan = [];
let lulus = 0;
const cek = (ok, teks) => (ok ? lulus++ : (gagal.push(teks), console.log(`FAIL ${teks}`)));
const browser = await chromium.launch();

// One login per profile (several at once lock the User row), a context of its own per caller.
const sesi = {};
function login(profil) {
	return (sesi[profil] ||= (async () => {
		const c = await browser.newContext();
		const r = await c.request.post(`${URL}/api/method/login`, { form: { usr: SUREL[profil], pwd: SANDI } });
		if (!r.ok()) throw new Error(`login ${profil}: ${r.status()}`);
		// Frappe makes the session's token on the first desk page; two first pages at once end in a 500 (tabSessions, 1020).
		await c.request.get(`${URL}/desk`);
		// The checks below are of Beranda itself, both lines together; the two cards are tools/dua_lini.mjs's.
		if (profil !== "produksi") {
			const halaman = await c.newPage();
			await halaman.goto(`${URL}/desk/beranda`, { waitUntil: "domcontentloaded" });
			await halaman.waitForFunction(() => window.frappe?.boot && window.cur_page);
			await halaman.evaluate(() => frappe.xcall("erp_internal.lini.pilih", { lini: "semua" }));
			await halaman.close();
		}
		return { rumah: (await r.json()).home_page, state: await c.storageState() };
	})());
}
async function masuk(profil, viewport = { width: 1280, height: 900 }) {
	const { rumah, state } = await login(profil);
	const context = await browser.newContext({ viewport, storageState: state });
	const page = await context.newPage();
	page.setDefaultTimeout(30000);
	page.galat = [];
	// "Filter missing": Frappe's report page, left while it still loads.
	page.on("pageerror", (e) => /Filter missing/.test(e) || page.galat.push(String(e).slice(0, 200)));
	page.rumah = rumah;
	page.jalan = new Set();
	page.on("request", (r) => page.jalan.add(r));
	for (const e of ["requestfinished", "requestfailed"]) page.on(e, (r) => page.jalan.delete(r));
	return page;
}
const kirim = (page, metode, isi) =>
	page.evaluate(
		([m, i]) =>
			fetch(`/api/method/${m}`, {
				method: "POST",
				headers: { "X-Frappe-CSRF-Token": frappe.csrf_token, "Content-Type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams(i),
			}).then((r) => r.status),
		[metode, isi]
	);
// No request for half a second. `networkidle` only covers a page load, not a move inside the desk: a report left while
// it loads shows its message on the next page.
const tenang = async (page, batas = 15000) => {
	const habis = Date.now() + batas;
	for (let sepi = 0; sepi < 5 && Date.now() < habis; sepi = page.jalan.size ? 0 : sepi + 1) await page.waitForTimeout(100);
};
const beranda = (page) => page.waitForSelector(".erp-b h1");
const buka = async (page, jalan) => {
	await page.goto(URL + jalan, { waitUntil: "domcontentloaded" });
	await page.waitForFunction(() => window.frappe?.boot && window.cur_page);
};
// Inside the desk, without loading it again. The promise of set_route is not returned: the browser may collect it, and
// Playwright then reports a navigation that never was ("Execution context was destroyed").
const ke = (page, jalan) => page.evaluate((j) => void frappe.set_route(j), jalan);

// What is wrong with the visible part of `akar`: runs in the page. `ukuran` also checks text and button sizes.
function ukur([akar, ukuran]) {
	const salah = [];
	const lebar = innerWidth;
	const d = document.scrollingElement;
	if (d.scrollWidth > lebar + 1) salah.push(`page scrolls sideways (${d.scrollWidth} > ${lebar})`);
	const nama = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(" ").slice(0, 2).join(".")} "${(e.innerText || e.placeholder || "").trim().slice(0, 30)}"`;
	const kotakGulir = (e) => {
		for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p !== document.body && p !== d) return true;
		return false;
	};
	const warna = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { c: m.slice(0, 3), a: m[3] ?? 1 }; };
	const terang = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
	for (const r of document.querySelectorAll(akar)) for (const e of [r, ...r.querySelectorAll("*")]) {
		if (!e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) || e.closest(".sr-only, svg")) continue;
		const b = e.getBoundingClientRect(), g = getComputedStyle(e);
		if (!b.width || !b.height) continue;
		const teks = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
		if (b.right > lebar + 1 && !kotakGulir(e)) salah.push(`beyond the right edge: ${nama(e)}`);
		if (teks && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && g.overflowX !== "visible" && !/auto|scroll/.test(g.overflowX)) salah.push(`cut text: ${nama(e)}`);
		if (!ukuran) continue;
		if (teks && parseFloat(g.fontSize) < (e.matches(".erp-b-ket") ? 15 : 16)) salah.push(`small text ${g.fontSize}: ${nama(e)}`);
		const tinggi = (e.matches(".erp-js-ubah") ? e.closest("td").getBoundingClientRect() : b).height; // its ::after makes the whole date the button
		if (e.matches("a, button, input, select") && tinggi < (e.matches(".erp-ih-sel, .erp-ih-tautan") ? 36 : 44)) salah.push(`low button ${tinggi}: ${nama(e)}`);
		if (teks) {
			let p = e, latar;
			for (; p; p = p.parentElement) { const w = warna(getComputedStyle(p).backgroundColor); if (w.a > 0.99) { latar = w.c; break; } }
			const [x, y] = [terang(warna(g.color).c), terang(latar || [255, 255, 255])];
			const k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
			if (k < 4.5) salah.push(`contrast ${k.toFixed(1)}: ${nama(e)}`);
		}
	}
	return [...new Set(salah)].slice(0, 8);
}

async function alur(profil) {
	const p = await masuk(profil);
	cek(p.rumah === "desk/beranda", `${profil}: login goes to ${p.rumah}`);
	await p.goto(`${URL}/desk`);
	await beranda(p);
	cek(p.url() === `${URL}/desk/beranda`, `${profil}: a bare /desk opens ${p.url()}`);
	const awal = await p.evaluate(() => ({ lang: frappe.boot.lang, t: frappe.boot.erp_beranda.tampilan }));
	try {
		await kirim(p, "erp_internal.bahasa.ganti", { lang: "id" });
		await p.reload();
		await beranda(p);
		cek((await p.title()).includes("Beranda"), `${profil}: tab title ${await p.title()}`);
		cek(!(await p.evaluate(() => document.querySelector(".body-sidebar-container")?.checkVisibility())), `${profil}: the left menu shows on Beranda`);
		// Links: the page's own, then the two views.
		const [utama, data, sup] = JUMLAH[profil];
		const tautan = () => p.$$eval(".erp-b a[data-link]", (a) => a.map((x) => x.getAttribute("href")));
		const semua = await tautan();
		cek(semua.length === utama, `${profil}: ${semua.length} links on Beranda, not ${utama}`);
		for (const [jalan, n] of [["pengaturan", data], ["super-admin", sup]]) {
			const kartu = p.locator(`.erp-b a[href="/desk/beranda/${jalan}"]`);
			cek((await kartu.count()) === (n ? 1 : 0), `${profil}: card to ${jalan}`);
			if (!n) continue;
			await kartu.click();
			await p.waitForSelector(".erp-b-balik");
			const isi = await tautan();
			cek(isi.length === n, `${profil}: ${isi.length} links on ${jalan}, not ${n}`);
			semua.push(...isi);
			await p.goBack();
			await p.waitForSelector(".erp-b-balik", { state: "detached" });
		}
		await p.waitForSelector(".erp-b-angka:not(:empty)");
		// The switch, on another device too.
		const pindah = p.locator(".erp-b-pindah button");
		cek((await pindah.count()) === (profil === "produksi" ? 0 : 2), `${profil}: layout switch`);
		if (profil === "admin") {
			for (const [label, t] of [["Kelompok", "kelompok"], ["Alur Kerja", "alur"]]) {
				await Promise.all([
					p.waitForResponse((r) => r.url().includes("simpan_tampilan")).catch(() => {}),
					(await pindah.filter({ hasText: label }).getAttribute("aria-pressed")) === "true" ? kirim(p, "erp_internal.beranda.simpan_tampilan", { tampilan: t }) : pindah.filter({ hasText: label }).click(),
				]);
				cek((await tautan()).length === utama, `admin: ${label} holds ${(await tautan()).length} links`);
				const lain = await masuk(profil);
				await lain.goto(`${URL}/desk`);
				await beranda(lain);
				cek((await lain.evaluate(() => frappe.boot.erp_beranda.tampilan)) === t, `admin: ${label} is kept on another device`);
				await lain.context().close();
			}
			// Search, and Back after a bare /desk leaves instead of looping.
			await p.fill(".erp-b-cari input", "surat jalan");
			cek((await p.locator(".erp-b-hasil a").count()) >= 1, "admin: menu search finds Surat Jalan");
			await p.keyboard.press("Enter");
			await p.waitForURL(/delivery-note/);
			await p.waitForFunction(() => document.querySelector("#page-List\\/Delivery\\ Note\\/List")?.checkVisibility());
			await p.goBack();
			await beranda(p);
			await p.locator(".erp-b-akun").click();
			cek(await p.getByText("English", { exact: true }).first().isVisible(), "admin: language switch in the account menu");
			await p.keyboard.press("Escape");
			const mundur = await p.context().newPage();
			await mundur.goto(`${URL}/login`).catch(() => {});
			await mundur.goto("about:blank");
			await mundur.goto(`${URL}/desk`);
			await beranda(mundur);
			await mundur.evaluate(() => void setTimeout(() => history.back(), 50));
			await mundur.waitForURL("about:blank", { timeout: 15000 }).then(() => cek(true), () => cek(false, `admin: Back after /desk stays on ${mundur.url()}`));
			await mundur.close();
		}
		// Every link opens a page of its own, without a refusal.
		p.galat.length = 0;
		for (const h of semua) {
			await ke(p, h);
			const ok = await p
				.waitForFunction((h) => decodeURIComponent(location.pathname).startsWith(decodeURIComponent(h).split("?")[0]) && !document.querySelector("#page-beranda")?.checkVisibility(), h, { timeout: 20000 })
				.then(() => true, () => false);
			await tenang(p);
			const tolak = await p.evaluate(() => [...document.querySelectorAll(".message-page, .msgprint-dialog.show, .modal.show .msgprint")].filter((e) => e.checkVisibility()).map((e) => e.innerText.trim().slice(0, 100)));
			cek(ok && !tolak.length, `${profil}: ${h} -> ${p.url()} ${tolak}`);
		}
		cek(!p.galat.length, `${profil}: page errors ${[...new Set(p.galat)]}`);
		// The bundle does not load: a plain list, no empty page.
		await p.route("**/beranda.bundle*", (r) => r.abort());
		await p.goto(`${URL}/desk/beranda`);
		await p.waitForSelector(".erp-b-polos li a");
		cek((await p.locator(".erp-b-polos li a").count()) === utama + data + sup, `${profil}: plain list`);
		await p.unroute("**/beranda.bundle*");
		if (profil === "superadmin") {
			await p.goto(`${URL}/desk/desktop`);
			await p.waitForSelector(".icons, .desktop-container");
			cek(p.url().endsWith("/desk/desktop"), `superadmin: All apps opens ${p.url()}`);
		}
	} finally {
		await kirim(p, "erp_internal.bahasa.ganti", { lang: awal.lang });
		if (profil !== "produksi") await kirim(p, "erp_internal.beranda.simpan_tampilan", { tampilan: awal.t });
	}
	await p.context().close();
}

// Six widths, light and dark, both layouts, on each page of ours, in Indonesian (the longer words).
async function lebar(profil) {
	const p = await masuk(profil);
	await buka(p, "/desk/beranda");
	const awal = await p.evaluate(() => ({ lang: frappe.boot.lang, t: frappe.boot.erp_beranda.tampilan }));
	await kirim(p, "erp_internal.bahasa.ganti", { lang: "id" });
	try {
		await ukuran(p, profil);
	} finally {
		await kirim(p, "erp_internal.bahasa.ganti", { lang: awal.lang });
		if (profil !== "produksi") await kirim(p, "erp_internal.beranda.simpan_tampilan", { tampilan: awal.t });
	}
	await p.context().close();
}
async function ukuran(p, profil) {
	const cekUkur = async (nama, akar, ukuran) => {
		const s = await p.evaluate(ukur, [akar, ukuran]);
		cek(!s.length, `${profil} ${nama}: ${s.join("; ")}`);
	};
	const jalan = profil === "produksi" ? ["beranda"] : profil === "admin" ? ["beranda", "beranda/pengaturan"] : ["beranda/super-admin"];
	for (const j of jalan) {
		await buka(p, `/desk/${j}`);
		await beranda(p);
		for (const t of j === "beranda" && profil === "admin" ? ["Kelompok", "Alur Kerja"] : [""]) {
			if (t) await p.locator(".erp-b-pindah button", { hasText: t }).click();
			await p.waitForTimeout(1500);
			for (const tema of ["light", "dark"]) {
				await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), tema);
				for (const w of LEBAR) {
					await p.setViewportSize({ width: w, height: 900 });
					await p.waitForTimeout(250);
					await cekUkur(`${j} ${t} ${tema} ${w}px`, ".erp-b", true);
					if (tema === "light" || w === 1280) await p.screenshot({ path: join(HASIL, `beranda-${profil}-${j.split("/")[1] || t || "utama"}-${tema}-${w}.png`) });
				}
			}
			await p.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
		}
	}
	if (profil === "superadmin") return;
	for (const [j, akar] of [["daily-input", ".erp-ih"], ["shift-calendar", ".erp-js"], ["production-floor", "#page-production-floor"]]) {
		await p.setViewportSize({ width: 1280, height: 900 });
		await buka(p, `/desk/manufacturing/${j}`);
		await p.waitForSelector(akar, { state: "attached" });
		await p.waitForTimeout(2500);
		for (const w of LEBAR) {
			await p.setViewportSize({ width: w, height: 900 });
			await p.waitForTimeout(400);
			// The floor's own page has its sizes checked by lantai.mjs.
			await cekUkur(`${j} ${w}px`, akar, j !== "production-floor");
			await p.screenshot({ path: join(HASIL, `beranda-${profil}-${j}-${w}.png`) });
		}
	}
	// The left menu, open on a desktop.
	await p.setViewportSize({ width: 1280, height: 900 });
	await buka(p, "/desk/work-order");
	await p.waitForSelector(".sidebar-items .item-anchor");
	await cekUkur("left menu", ".sidebar-items", false);
	const kecil = await p.$$eval(".sidebar-items .sidebar-item-label", (l) => l.filter((x) => x.checkVisibility() && parseFloat(getComputedStyle(x).fontSize) < 16).length);
	cek(!kecil, `${profil}: ${kecil} menu labels under 16 px`);
	const inggris = await p.$$eval(".sidebar-items .sidebar-item-label", (l) => l.map((x) => x.textContent.trim()).filter((t) => /Order|Stock|Customer|Floor|Home/.test(t)));
	cek(!inggris.length || (profil !== "superadmin" && inggris.every((t) => t === "Siap Order")), `${profil}: English in the menu: ${inggris}`);
	const pertama = await p.locator(".sidebar-items .item-anchor[href]").first().getAttribute("href");
	cek(pertama === "/desk/beranda", `${profil}: the menu starts with ${pertama}`);
	await p.screenshot({ path: join(HASIL, `beranda-${profil}-menu.png`) });
}

// List and main form of the daily links on a phone and a tablet: what is wrong there is Frappe's, so a note.
async function harian(lebar) {
	const p = await masuk("admin", { width: lebar, height: 844 });
	await buka(p, "/desk/beranda");
	for (const dt of ["sales-order", "delivery-note", "customer", "purchase-order", "purchase-receipt", "supplier", "work-order", "item", "stock-entry", "expense-entry"])
		for (const j of [`/desk/${dt}`, `/desk/${dt}/new`]) {
			await ke(p, j);
			await p.waitForFunction((b) => [...document.querySelectorAll(b)].some((e) => e.checkVisibility()), j.endsWith("new") ? ".form-layout" : ".frappe-list .result", { timeout: 20000 }).catch(() => {});
			await p.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
			await p.waitForTimeout(300);
			const s = await p.evaluate(ukur, [".page-container", false]);
			if (s.length) catatan.push(`${j} ${lebar}px: ${s.slice(0, 3).join("; ")}`);
			await p.screenshot({ path: join(HASIL, `beranda-harian-${dt}${j.endsWith("new") ? "-form" : ""}-${lebar}.png`) });
		}
	await p.context().close();
}

// A link opened before login still wins.
async function tautan_dalam() {
	const p = await (await browser.newContext()).newPage();
	await p.goto(`${URL}/desk/item`);
	await p.waitForSelector("#login_email");
	await p.fill("#login_email", SUREL.admin);
	await p.fill("#login_password", SANDI);
	await p.press("#login_password", "Enter");
	await p.waitForURL(/\/desk\/.*item/, { timeout: 30000 }).then(() => cek(true), () => cek(false, `deep link lands on ${p.url()}`));
	await p.context().close();
}

const BAGIAN = {
	superadmin: () => [alur("superadmin")],
	admin: () => [alur("admin").then(tautan_dalam)],
	produksi: () => [alur("produksi")],
	lebar: () => Object.keys(SUREL).map(lebar),
	harian: () => [harian(390), harian(768)],
};
const pilih = process.argv.slice(2);
// One part after the other: they set the same users' language and layout.
const hasil = [];
for (const k of pilih.length ? pilih : Object.keys(BAGIAN)) hasil.push(...(await Promise.allSettled(BAGIAN[k]())));
for (const h of hasil) if (h.status === "rejected") cek(false, `stopped: ${String(h.reason).slice(0, 1200)}`);
await browser.close();
for (const c of catatan) console.log(`NOTE ${c}`);
console.log(gagal.length ? `FAIL: ${gagal.length} of ${gagal.length + lulus}` : `PASS: ${lulus} checks`);
process.exit(gagal.length ? 1 : 0);
