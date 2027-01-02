// Browser check of the chat assistant (public/js/asisten.js) on erp.localhost, with the server's answer faked in the
// browser: no key and no money needed. Needs `bench start` and the sample users.
//
//   ERP_SANDI=<password> node tools/asisten.mjs
//
// Super Admin at 1440 px light and 390 px dark, in the user's own language: bubble, examples, answer with links, steps
// and hostile text, a table, the Excel and PDF buttons, the panel's size, contrast, failure, new chat, Esc, no sideways scroll; Produksi gets a bubble only with a key. Screenshots: tools/hasil/asisten-*.png. Exit code 1 on failure.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const URL = (process.env.ERP_URL || "http://erp.localhost:8002").replace(/\/$/, "");
const SANDI = process.env.ERP_SANDI;
const HASIL = join(dirname(fileURLToPath(import.meta.url)), "hasil");
if (!SANDI) {
	console.error("Set ERP_SANDI to the sample users' password.");
	process.exit(2);
}
mkdirSync(HASIL, { recursive: true });
let gagal = 0;
const cek = (nama, ok, catatan = "") => {
	if (!ok) gagal++;
	console.log(`${ok ? "PASS" : "FAIL"} ${nama}${ok || !catatan ? "" : `: ${catatan}`}`);
};
const JAWAB = [
	"Buat **Surat Jalan** dari pesanannya.",
	"1. Buka [[Sales Order]], klik **Buat**.",
	"2. Pilih **Surat Jalan**, isi **Gudang Asal**.",
	"- Stok kurang? Lihat [[Stock Balance]].",
	"| Barang | Stok | Catatan |",
	"|---|---:|---|",
	"| **Ember** 10 L | 1.250.000 | <img src=x onerror=window.kena=1> |",
	"| Gayung | 75 | [[Bin]] |",
	"[[Bukan Halaman]] <img src=x onerror=window.kena=1> [x](javascript:alert(1))",
].join("\n");

const browser = await chromium.launch();

// One login and first page at a time: two of the same user at once can end in a database deadlock (HTTP 500, Frappe's
// `update_user_metadata`; a reload cures it).
let antre = Promise.resolve();
const masuk = (page, email) =>
	(antre = antre.then(async () => {
		const r = await page.request.post(`${URL}/api/method/login`, { form: { usr: email, pwd: SANDI } });
		if (!r.ok()) throw new Error(`login as ${email} failed (${r.status()})`);
		await page.request.get(`${URL}/desk`);
	}));

async function jalan(email, { lebar, tema }) {
	const nama = `${email.split("@")[0]}-${lebar}-${tema}`;
	const context = await browser.newContext({ viewport: { width: lebar, height: lebar < 768 ? 844 : 900 } });
	const page = await context.newPage();
	const galat = [];
	// Not ours: a server without the socket.io process, and the PDF this check lets fail.
	const biasa = (m) => /socket\.io|asisten\.unduh/.test(m.text() + m.location().url);
	page.on("console", (m) => m.type() === "error" && !biasa(m) && galat.push(m.text()));
	page.on("pageerror", (e) => galat.push(String(e)));
	await masuk(page, email);
	let diminta = [];
	let balas = { jawab: JAWAB, dokumen: [{ judul: "Stok <b>barang jadi</b>", token: "x".repeat(40) }] };
	let unduhan = [];
	await page.route("**/api/method/erp_internal.asisten.unduh**", async (route) => {
		const q = new URLSearchParams(route.request().url().split("?")[1]);
		unduhan.push(q);
		if (q.get("jenis") === "pdf") return route.fulfill({ status: 417, json: {} });
		await route.fulfill({ body: "isi", contentType: "application/octet-stream" });
	});
	await page.route("**/api/method/erp_internal.asisten.tanya", async (route) => {
		diminta.push(new URLSearchParams(route.request().postData()));
		await new Promise((ok) => setTimeout(ok, 300));
		await route.fulfill({ json: { message: balas } });
	});
	const daftar = email === "operator@example.com" ? "Work Order" : "Sales Order";
	await page.goto(`${URL}/desk/${daftar.toLowerCase().replace(" ", "-")}`);
	await page.waitForFunction((d) => window.cur_list?.doctype === d, daftar);
	await page.waitForLoadState("networkidle");
	if (email !== "superadmin@example.com") {
		// Without a key on this site nobody but a Super Admin gets the bubble; with one everybody does.
		const aktif = await page.evaluate(() => !!frappe.boot.erp_asisten);
		cek(`${nama}: bubble only with a key`, (await page.locator(".erp-as-gelembung").count()) === (aktif ? 1 : 0));
		return context.close();
	}
	await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), tema);
	const gelembung = page.locator(".erp-as-gelembung");
	await page.evaluate(() => (frappe.boot.erp_asisten.aktif = false)); // as on a site without a key, whatever this one has
	await gelembung.click();
	const mati = await page.locator(".erp-as-log").innerText();
	cek(`${nama}: says it is not switched on`, /erp_claude_kunci/.test(mati), mati);
	await page.screenshot({ path: join(HASIL, `asisten-${nama}-mati.png`) });
	await page.keyboard.press("Escape");
	await page.evaluate(() => (frappe.boot.erp_asisten.aktif = true));
	await gelembung.click();
	await page.locator(".erp-as-kepala button").first().click(); // New chat: draws it again, now switched on
	cek(`${nama}: 3 examples`, (await page.locator(".erp-as-contoh button").count()) === 3);
	await page.screenshot({ path: join(HASIL, `asisten-${nama}-awal.png`) });

	await page.locator(".erp-as-contoh button").nth(1).click();
	await page.waitForSelector(".erp-as-pikir");
	await page.waitForSelector(".erp-as-pikir", { state: "detached" });
	const q = diminta[0];
	cek(`${nama}: sends the kind of page`, q.get("halaman") === "List/Sales Order", q.get("halaman"));
	cek(`${nama}: links only to the user's pages`, (await page.locator(".erp-as-pesan a").count()) === 2);
	cek(`${nama}: steps`, (await page.locator(".erp-as-butir").count()) === 3);
	const aman = await page.evaluate(() => !window.kena && !document.querySelector(".erp-as-log img"));
	cek(`${nama}: text stays text`, aman);
	const t = await page.evaluate(() => ({
		baris: document.querySelectorAll(".erp-as-tabel tr").length,
		kepala: [...document.querySelectorAll(".erp-as-tabel th")].map((e) => e.className).join(),
		angka: document.querySelectorAll(".erp-as-tabel td.erp-as-angka").length,
	}));
	cek(`${nama}: table`, t.baris === 3 && t.kepala === ",erp-as-angka," && t.angka === 2, JSON.stringify(t));
	const [berkas] = await Promise.all([page.waitForEvent("download"), page.locator(".erp-as-dokumen button").first().click()]);
	cek(`${nama}: Excel button`, /\.xlsx$/.test(berkas.suggestedFilename()), berkas.suggestedFilename());
	await page.screenshot({ path: join(HASIL, `asisten-${nama}-jawab.png`) });
	await page.locator(".erp-as-dokumen button").nth(1).click();
	await page.waitForFunction(() => document.querySelector(".erp-as-unduh-galat").textContent);
	cek(`${nama}: PDF button asks for a PDF and says when it fails`, unduhan[1].get("jenis") === "pdf");
	const catatan = await page.locator(".erp-as-catatan").innerText();
	cek(`${nama}: notice`, ["Dijawab oleh AI.", "Answered by AI."].includes(catatan), catatan);
	// WCAG contrast of the text on its background: both bubbles, the notice and the placeholder.
	const kontras = await page.evaluate(() => {
		const rgb = (c) => c.match(/[\d.]+/g).map(Number);
		const terang = (c) => {
			const [r, g, b] = c.slice(0, 3).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		};
		const latar = (e) => {
			for (; e; e = e.parentElement) {
				const c = rgb(getComputedStyle(e).backgroundColor);
				if (c.length < 4 || c[3] === 1) return c;
			}
			return [255, 255, 255];
		};
		const banding = (e, semu) => {
			const [a, b] = [terang(rgb(getComputedStyle(e, semu).color)), terang(latar(e))].sort((x, y) => y - x);
			return +((a + 0.05) / (b + 0.05)).toFixed(2);
		};
		const q = (s) => document.querySelector(`.erp-as ${s}`);
		return [q(".erp-as-assistant p"), q(".erp-as-user"), q(".erp-as-assistant a"), q(".erp-as-catatan")]
			.map((e) => banding(e))
			.concat(banding(q("textarea"), "::placeholder"));
	});
	cek(`${nama}: contrast 4.5 or more`, kontras.every((k) => k >= 4.5), kontras.join(", "));

	const isian = page.locator(".erp-as textarea");
	await isian.fill("lalu?");
	await isian.press("Enter");
	await page.waitForFunction(() => document.querySelectorAll(".erp-as-user").length === 2);
	await page.waitForSelector(".erp-as-pikir", { state: "detached" });
	cek(`${nama}: sends the chat so far`, JSON.parse(diminta[1].get("riwayat")).length === 3);
	balas = { galat: "Sibuk." };
	await isian.fill("sekali lagi");
	await isian.press("Enter");
	await page.waitForSelector(".erp-as-galat");
	cek(`${nama}: a failed question is kept`, (await isian.inputValue()) === "sekali lagi");
	const ukuran = await page.evaluate(() => {
		const p = document.querySelector(".erp-as").getBoundingClientRect();
		return {
			samping: document.documentElement.scrollWidth > innerWidth || document.querySelector(".erp-as-log").scrollWidth > document.querySelector(".erp-as-log").clientWidth,
			ukuran: innerWidth < 768 ? p.width === innerWidth && p.height === innerHeight : p.width === 560 && p.height === Math.min(860, innerHeight - 40),
			dalam: p.left >= 0 && p.right <= innerWidth && p.top >= 0 && p.bottom <= innerHeight,
		};
	});
	cek(`${nama}: fits the screen`, !ukuran.samping && ukuran.dalam && ukuran.ukuran, JSON.stringify(ukuran));

	await page.locator(".erp-as-pesan a").first().click();
	await page.waitForTimeout(500);
	cek(`${nama}: chat ${lebar < 768 ? "closes" : "stays"} after a link`, (await page.locator(".erp-as").isVisible()) === lebar >= 768);
	if (lebar >= 768) await page.locator(".erp-as textarea").press("Escape");
	cek(`${nama}: closed, bubble back`, (await gelembung.isVisible()) && !(await page.locator(".erp-as").isVisible()));
	await page.evaluate(() => frappe.set_route("production-floor"));
	await page.waitForFunction(() => document.body.dataset.route === "production-floor");
	cek(`${nama}: no bubble on the Production Floor`, !(await gelembung.isVisible()));
	cek(`${nama}: no console error`, !galat.length, galat.slice(0, 2).join(" | "));
	await context.close();
}

const kasus = [
	["superadmin@example.com", { lebar: 1440, tema: "light" }],
	["superadmin@example.com", { lebar: 390, tema: "dark" }],
	["operator@example.com", { lebar: 1440, tema: "light" }],
];
try {
	await Promise.all(kasus.map((k) => jalan(...k)));
} catch (e) {
	cek("run", false, e.message);
}
await browser.close();
console.log(gagal ? `${gagal} failed` : "all passed");
process.exit(gagal ? 1 : 0);
