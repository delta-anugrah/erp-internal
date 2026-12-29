// Browser check of the chat assistant (public/js/asisten.js) on erp.localhost, with the server's answer faked in the
// browser: no key and no money needed. Needs `bench start` and the sample users.
//
//   ERP_SANDI=<password> node tools/asisten.mjs
//
// Super Admin at 1440 px light and 390 px dark, in the user's own language: bubble, examples, answer with links, steps
// and hostile text, failure, new chat, Esc, no sideways scroll; Produksi gets no bubble without a key. Screenshots: tools/hasil/asisten-*.png. Exit code 1 on failure.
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
	page.on("console", (m) => m.type() === "error" && galat.push(m.text()));
	page.on("pageerror", (e) => galat.push(String(e)));
	await masuk(page, email);
	let diminta = [];
	let balas = { jawab: JAWAB };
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
		// No key on this site: nobody but a Super Admin gets the bubble.
		cek(`${nama}: no bubble without a key`, (await page.locator(".erp-as-gelembung").count()) === 0);
		return context.close();
	}
	await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), tema);
	const gelembung = page.locator(".erp-as-gelembung");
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
	await page.screenshot({ path: join(HASIL, `asisten-${nama}-jawab.png`) });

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
			dalam: p.left >= 0 && p.right <= innerWidth && p.top >= 0 && p.bottom <= innerHeight,
		};
	});
	cek(`${nama}: fits the screen`, !ukuran.samping && ukuran.dalam, JSON.stringify(ukuran));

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
