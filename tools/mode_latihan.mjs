// Training Mode through one address, the way a person does it (erp_internal/latihan.py): a Super Admin ticks it on an
// account, the account signs in and lands on the training site, signs out, and after the tick is gone sees the real data.
//
//   docker run -d --rm --name erp-uji-nginx -p 127.0.0.1:8004:8080 -v <conf>:/etc/nginx/conf.d/default.conf:ro nginx:1.24.0-alpine
//   ERP_URL=http://localhost:8004 node tools/mode_latihan.mjs
//
// Needs both local sites (tools/situs_latihan.sh), `erp_situs_latihan` = latihan.localhost in erp.localhost's config
// while it runs, and a web server with the `erp_situs` map of deploy/server/docker-compose.yml in front of port 8002
// that sets X-Frappe-Site-Name. Makes the account _uji.latihan@example.com on both sites and deletes it on the real one.
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const U = process.env.ERP_URL || "http://localhost:8004";
const SANDI = JSON.parse(readFileSync(new URL("../../erp-internal-bench/sites/erp.localhost/site_config.json", import.meta.url))).erp_sandi_contoh;
const EMAIL = "_uji.latihan@example.com";
const SEMENTARA = `Uji-${randomBytes(9).toString("hex")}`;
let gagal = 0;
const cek = (apa, benar, isi = "") => {
	if (!benar) gagal++;
	console.log(benar ? "ok   " : "GAGAL", apa, isi);
};
const b = await chromium.launch();
const orang = async () => {
	const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
	const p = await c.newPage();
	p.setDefaultTimeout(30000);
	return { c, p };
};
const masuk = async (p, email, sandi, ke = "/login") => {
	await p.goto(U + ke);
	await p.fill("#login_email", email);
	await p.fill("#login_password", sandi);
	const jawab = p.waitForResponse((r) => r.request().method() === "POST" && /\/login$/.test(new URL(r.url()).pathname));
	await p.click("button[type=submit]:visible");
	const r = await jawab;
	if (!r.ok()) throw new Error(`${email} was not let in: ${r.status()} ${await p.locator(".field-error:visible, .alert:visible").allInnerTexts()}`);
};
// The desk may reload itself once after a change of site (its cache in the browser belongs to the other one)
const meja = async (p) => {
	for (let i = 0; i < 2; i++) {
		await p.waitForFunction(() => window.frappe?.boot?.user?.name && frappe.xcall && frappe.app && !location.pathname.startsWith("/login"));
		await p.waitForTimeout(2500);
	}
};
const siapa = (p) => p.evaluate(async () => ({ user: frappe.boot.user.name, latihan: frappe.boot.erp_latihan, so: (await frappe.xcall("frappe.client.get_count", { doctype: "Sales Order" })) }));
const kuki = async (c) => (await c.cookies()).some((k) => k.name === "erp_latihan" && k.value);

const dev = await orang();
const uji = await orang();
try {
	await masuk(dev.p, "superadmin@example.com", SANDI);
	await meja(dev.p);
	const asli = await siapa(dev.p);
	cek("the Super Admin works on the real site", !asli.latihan && !(await kuki(dev.c)), JSON.stringify(asli));
	await dev.p.evaluate(async ([email, sandi]) => {
		if (await frappe.db.exists("User", email)) await frappe.xcall("frappe.client.delete", { doctype: "User", name: email });
		await frappe.xcall("frappe.client.insert", { doc: { doctype: "User", email, first_name: "Uji Latihan", new_password: sandi, send_welcome_email: 0, role_profiles: [{ role_profile: "Admin" }] } });
	}, [EMAIL, SEMENTARA]);

	await masuk(uji.p, EMAIL, SEMENTARA);
	await meja(uji.p);
	cek("without the tick: real data", (await siapa(uji.p)).latihan === false);

	const centang = async () => {
		await dev.p.goto(`${U}/desk/user/${EMAIL}`);
		await dev.p.waitForFunction((e) => window.cur_frm?.docname === e, EMAIL);
		await dev.p.locator('input.input-with-feedback[data-fieldname="erp_latihan"]').click();
		await dev.p.evaluate(() => cur_frm.save());
		await dev.p.waitForFunction(() => !cur_frm.is_dirty());
		return dev.p.evaluate(() => cur_frm.doc.erp_latihan);
	};
	cek("the tick is saved", (await centang()) === 1);
	await dev.p.screenshot({ path: "tools/hasil/mode-latihan-centang.png" });
	const status = await uji.p.request.get(`${U}/api/method/frappe.auth.get_logged_user`);
	cek("the open session ended", status.status() !== 200, status.status());

	await uji.c.clearCookies();
	await masuk(uji.p, EMAIL, SEMENTARA);
	await meja(uji.p);
	const l = await siapa(uji.p);
	cek("same address, same password: the training site", l.latihan && l.user === EMAIL, JSON.stringify(l));
	await uji.p.locator("div.erp-latihan").waitFor();
	await uji.p.screenshot({ path: "tools/hasil/mode-latihan.png" });
	await uji.p.goto(`${U}/desk/item`);
	await meja(uji.p);
	cek("still there on the next page", (await siapa(uji.p)).latihan);

	// The ticket is spent: a copy of the cookie signs nobody in
	const pencuri = await orang();
	await pencuri.c.addCookies((await uji.c.cookies()).filter((k) => k.name === "erp_latihan"));
	const r = await pencuri.p.request.get(`${U}/api/method/frappe.auth.get_logged_user`);
	cek("a copied cookie signs nobody in", r.status() !== 200, r.status());
	// The training session's id is worth nothing on the real site
	const sid = (await uji.c.cookies()).filter((k) => k.name === "sid");
	const nakal = await orang();
	await nakal.c.addCookies(sid);
	const s = await nakal.p.request.get(`${U}/api/method/frappe.auth.get_logged_user`);
	cek("no way from training to the real data", s.status() !== 200, s.status());

	await uji.p.evaluate(() => void frappe.app.logout());
	await uji.p.locator(".modal.show .btn-primary, .modal.show .es-button[data-variant=solid]").last().click();
	await uji.p.waitForURL(/\/login/);
	await uji.p.waitForTimeout(1500);
	cek("signed out: the real login page", !(await kuki(uji.c)) && (await uji.p.locator(".erp-latihan").count()) === 0);

	cek("the tick is gone", (await centang()) === 0);
	await masuk(uji.p, EMAIL, SEMENTARA, "/login?redirect-to=%2Fdesk%2Fitem");
	await meja(uji.p);
	cek("real data again", (await siapa(uji.p)).latihan === false && !(await kuki(uji.c)));

	// A session that ends on the training site (browser closed for days) leads back to the real login page
	await centang();
	await uji.c.clearCookies();
	await masuk(uji.p, EMAIL, SEMENTARA, "/login?redirect-to=%2Fdesk%2Fitem");
	await meja(uji.p);
	cek("training also with a page to go back to", (await siapa(uji.p)).latihan && uji.p.url().includes("/item"), uji.p.url());
	await uji.c.clearCookies({ name: "sid" });
	await uji.p.goto(`${U}/login`);
	await uji.p.waitForTimeout(2000);
	cek("session over: the real login page", !(await kuki(uji.c)) && (await uji.p.locator(".erp-latihan").count()) === 0);
	cek("the real site's orders are unchanged", (await siapa(dev.p)).so === asli.so);
} catch (e) {
	gagal++;
	console.log("GAGAL", String(e).slice(0, 400), uji.p.url());
	await uji.p.screenshot({ path: "tools/hasil/mode-latihan-gagal.png" });
} finally {
	await dev.p.evaluate((name) => frappe.xcall("frappe.client.delete", { doctype: "User", name }), EMAIL).catch((e) => console.error("not deleted:", EMAIL, String(e).slice(0, 200)));
	await b.close();
}
process.exit(gagal ? 1 : 0);
