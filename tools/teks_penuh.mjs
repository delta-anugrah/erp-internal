// Every cut-off text shows whole on hover (public/js/judul_penuh.js), no Email after Submit without email
// (surel.js), and no training sign on the real site (latihan.js). Reads only, writes nothing.
//   node tools/teks_penuh.mjs     exit 1 when a cut text stays cut, or a page error happened
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const BENCH = new URL("../../erp-internal-bench/", import.meta.url);
const setelan = JSON.parse(readFileSync(new URL("sites/erp.localhost/site_config.json", BENCH)));
const U = "http://erp.localhost:8002";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const galat = [];
p.on("pageerror", (e) => galat.push(String(e)));
p.setDefaultTimeout(30000);
let gagal = 0;
const cek = (apa, benar, isi = "") => {
	if (!benar) gagal++;
	console.log(benar ? "ok   " : "GAGAL", apa, isi);
};

await p.goto(`${U}/login`);
await p.waitForTimeout(800);
cek("no training notice on the login page", (await p.locator(".erp-latihan").count()) === 0);

await p.request.post(`${U}/api/method/login`, { form: { usr: "superadmin@example.com", pwd: setelan.erp_sandi_contoh } });
await p.goto(`${U}/desk/sales-order`);
await p.waitForFunction(() => window.frappe?.boot?.success_action && frappe.ui?.form?.SuccessAction);
cek("no training sign on this site", (await p.locator(".erp-latihan").count()) === 0);
const pesan = await p.evaluate(() =>
	frappe.boot.success_action.map((s) => {
		const x = Object.create(frappe.ui.form.SuccessAction.prototype);
		x.setting = s;
		return [s.ref_doctype, x.get_actions().map((a) => a.label)];
	}),
);
const surel = await p.evaluate(() => [frappe.boot.erp_tanpa_email, __("Email")]);
cek("no Email after Submit", surel[0] && pesan.length && pesan.every(([, a]) => a.length && !a.includes(surel[1])), JSON.stringify(pesan[0]));

// The middle of each visible cut text under the real mouse: the box must hold the whole text
for (const j of ["query-report/Order Readiness", "query-report/Stock Balance", "item", "sales-order", "sales-order/SAL-ORD-2026-00058", "purchase-order/PUR-ORD-2026-00007"]) {
	await p.goto(`${U}/desk/${j}`);
	await p.waitForTimeout(5000);
	const semua = await p.evaluate(() => {
		const hasil = [];
		const ada = new Set();
		for (const e of document.querySelectorAll("body *")) {
			if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
			const isian = e.matches("input:not([type=checkbox], [type=radio])");
			if (e.matches("input") && !isian) continue;
			const teks = (isian ? e.value || e.placeholder : e.innerText || "").trim();
			if (!teks || teks.length > 300 || e.scrollWidth <= e.clientWidth + 1 || e.clientHeight > 60 || e.clientHeight < 8) continue;
			if (!isian && getComputedStyle(e).overflowX === "visible") continue;
			const r = e.getBoundingClientRect();
			const [x, y] = [r.left + 6, r.top + r.height / 2];
			const kelas = String(e.className).slice(0, 45);
			const kena = document.elementFromPoint(x, y);
			if (ada.has(kelas) || !kena || !e.contains(kena)) continue; // covered, or scrolled out of sight
			ada.add(kelas);
			hasil.push(e);
		}
		window.__potong = hasil;
		return hasil.map((e) => ({ kelas: e.className, teks: (e.value || e.innerText || e.placeholder).trim() }));
	});
	const rapat = (t) => t.replace(/\s+/g, " ");
	let ok = 0;
	for (const [i, s] of semua.entries()) {
		await p.mouse.move(640, 5);
		await p.waitForTimeout(60);
		// where it is now: a page may still move while it loads
		const di = await p.evaluate((n) => { const r = __potong[n].getBoundingClientRect(); return [r.left + 6, r.top + r.height / 2]; }, i);
		await p.mouse.move(...di);
		await p.waitForTimeout(300);
		const t = await p.locator(".erp-teks-penuh").allInnerTexts();
		if (t.length === 1 && rapat(t[0]).includes(rapat(s.teks))) ok++;
		else console.log("     still cut:", JSON.stringify(s), JSON.stringify(t));
	}
	cek(j, semua.length > 0 && ok === semua.length, `${ok}/${semua.length}`);
	await p.screenshot({ path: `tools/hasil/hover-${j.replace(/\W/g, "_")}.png` });
}
await p.mouse.move(640, 5);
await p.waitForTimeout(100);
cek("the box goes away", (await p.locator(".erp-teks-penuh").count()) === 0);
cek("no page errors", !galat.length, galat.join(" | "));
await b.close();
process.exit(gagal ? 1 : 0);
