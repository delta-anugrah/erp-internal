// Browser check of the screens each role gets (plan Task 4b). Needs `bench start`, the sample users of
// `erp_internal.contoh.buat_contoh` (one per Role Profile: superadmin@, admin@, operator@example.com) and their
// shared password.
//
//   cd tools && npm install && npx playwright install chromium
//   ERP_SANDI=<password> node tools/cek_layar.mjs          # ERP_URL defaults to http://erp.localhost:8002
//
// The labels are checked in English: each user is switched to it for the run and put back after.
// For each user it opens the apps screen, the module home and one new form, and asserts: the page is full
// width, the menu shows that profile's groups, the ERPNext and HRMS rails only its modules, Frappe's own tile (Build) shows for
// Super Admin only, the app version shows on the login page and in Settings, the unused modules (MODUL_MATI) and HR DocTypes (DOCTYPE_MATI) are offered nowhere and refused by URL, and there is no console error and no dialog. Screenshots go to tools/hasil/ (gitignored). Exit code 1 on any failure.

import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const URL = (process.env.ERP_URL || "http://erp.localhost:8002").replace(/\/$/, "");
const SANDI = process.env.ERP_SANDI;
// Keep in step with tampilan.NAMA_APLIKASI / IKON_APLIKASI, and hooks.add_to_apps_screen (Production Floor).
const IKON_TILE = {
	ERP: "/images/aplikasi-erp.svg",
	HR: "/images/aplikasi-hr.svg",
	System: "/images/aplikasi-sistem.svg",
	"Production Floor": "/images/aplikasi-lantai.svg",
};
const HASIL = join(dirname(fileURLToPath(import.meta.url)), "hasil");

// Keep in step with erp_internal/tampilan.py: IKON (profile → rail modules) and the module each opens on. Produksi
// has Manufacturing only (Samuel, 2026-11-23).
const KERJA = ["Stock", "Selling", "Buying", "Manufacturing", "Projects", "Shift & Attendance"];
// Rail module → its home Workspace (tampilan.PINTASAN keys). Every home is shortcuts only, at most PINTASAN_MAKS.
const RUMAH = { Setup: "Home", "Shift & Attendance": "HR" };
const PINTASAN_MAKS = 13; // was 10: Plan vs Actual added 3 shortcuts to Manufacturing (12) and 1 to Setup (11); Missing Data (2026-11-24) made Setup 12; Download Backups (2026-11-27, Super Admin only) 13, at the cap
const PROFIL = {
	"Super Admin": { modul: [...KERJA, "Setup"], build: true, rumah: "Manufacturing", form: "Work Order" },
	Admin: { modul: [...KERJA, "Setup"], build: false, rumah: "Home", form: "User" },
	Produksi: { modul: ["Manufacturing"], build: false, rumah: "Manufacturing", form: "Production Entry" },
};
// The groups of the left menu (tampilan.MENU, by label); Produksi's menu is a plain list.
const GRUP = ["Every Day", "Selling", "Buying", "Manufacturing", "Stock", "Costs", "Data & Settings"];
const GRUP_PROFIL = { "Super Admin": [...GRUP, "Super Admin"], Admin: GRUP, Produksi: [] };
const APLIKASI = ["erpnext", "hrms"]; // the apps whose rails tampilan.py arranges
// The sample logins keep their old names (contoh.SUREL).
const SUREL = { "Super Admin": "superadmin@example.com", Admin: "admin@example.com", Produksi: "operator@example.com" };
const surel = (profil) => SUREL[profil];
// frappe.router.shell_slug: lower case, "&" spelled out, spaces to dashes
const slug = (shell) => shell.toLowerCase().replace(/&/g, " and ").trim().replace(/\s+/g, "-");

if (!SANDI) {
	console.error("Set ERP_SANDI to the sample users' password (SAMPLE_PASSWORD in the bench's .env).");
	process.exit(2);
}
mkdirSync(HASIL, { recursive: true });

const gagal = [];
const browser = await chromium.launch();

// The app version under the login card (erp_internal/versi.py), read as a guest.
{
	const tamu = await browser.newPage();
	await tamu.goto(`${URL}/login`);
	const versi = await tamu.locator(".for-login .erp-versi").innerText().catch(() => "");
	if (!/^v\d+\.\d+\.\d+$/.test(versi)) gagal.push(`login page: version "${versi}"`);
	// Without outgoing email (surel.di_login) "Forgot password?" is a plain line saying to ask an Admin.
	const lupa = await tamu.locator('a[href="#forgot"]').count();
	const ganti = await tamu.locator(".erp-tanpa-email").count();
	if (lupa + ganti !== 1) gagal.push(`login page: forgot link ${lupa}, ask-an-Admin line ${ganti}`);
	if (ganti && (await tamu.locator('a[href="#login-with-email-link"]').count()))
		gagal.push("login page: Login with Email Link without email");
	await tamu.screenshot({ path: join(HASIL, "login.png") });
	await tamu.close();
}

for (const [profil, harap] of Object.entries(PROFIL)) {
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const page = await context.newPage();
	const galat = [];
	page.on("console", (m) => m.type() === "error" && galat.push(m.text()));
	page.on("pageerror", (e) => galat.push(String(e)));
	const cek = (syarat, pesan) => syarat || gagal.push(`${profil}: ${pesan}`);

	const masuk = await page.request.post(`${URL}/api/method/login`, {
		form: { usr: surel(profil), pwd: SANDI },
	});
	if (!masuk.ok()) {
		gagal.push(`${profil}: login failed (${masuk.status()})`);
		await context.close();
		continue;
	}

	await page.goto(`${URL}/desk`);
	await page.waitForFunction(() => window.frappe?.boot?.lang);
	const bahasa = (lang) => page.evaluate((lang) => frappe.xcall("erp_internal.bahasa.ganti", { lang }), lang);
	const bahasa_awal = await page.evaluate(() => frappe.boot.lang);
	// Runs when this block ends, after an error too: the user's own language comes back.
	await using _pulih = {
		[Symbol.asyncDispose]: async () => {
			await page.goto(`${URL}/desk`);
			await page.waitForFunction(() => window.frappe?.boot?.lang);
			await bahasa(bahasa_awal);
			await context.close();
		},
	};
	await bahasa("en");
	const langkah = [
		["desk", () => page.goto(`${URL}/desk/desktop`)],
		// The module home as the rail opens it: its Workspace (a URL spells "Shift & Attendance" with
		// the "&", which only the router's workspace table knows).
		["rumah", () => page.evaluate((ws) => frappe.set_route("Workspaces", ws), harap.rumah)],
		["form", () => page.evaluate((dt) => frappe.new_doc(dt), harap.form)],
	];
	for (const [nama, buka] of langkah) {
		await buka();
		await page.waitForLoadState("networkidle");
		await page.waitForTimeout(800);
		await page.screenshot({ path: join(HASIL, `${slug(profil)}-${nama}.png`), fullPage: true });

		cek(
			await page.evaluate(() => document.body.classList.contains("full-width")),
			`${nama}: not full width`
		);
		// An error or message dialog (frappe.msgprint); a Quick Entry dialog of a new form is fine.
		const pesan = page.locator(".modal.show.msgprint-dialog, .modal.show .msgprint");
		cek(
			(await pesan.count()) === 0,
			`${nama}: a message dialog is open: ${(await pesan.allInnerTexts()).join(" ").slice(0, 200)}`
		);

		if (nama === "desk") {
			// The rail of each app tile on this user's Apps screen: the resolved entries that are shown
			// and lead to a sidebar. A tile with none would open a blocked module.
			const { rail, kosong, tile } = await page.evaluate((APLIKASI) => {
				const sidebars = frappe.boot.module_sidebars || {};
				const tile = (frappe.boot.app_data || []).filter((a) => a.on_apps_screen);
				const per_app = tile.map((a) => [
					a.app_name,
					(frappe.boot.dock?.[a.app_name] || a.dock || [])
						.filter((e) => !e.hidden && e.link_type === "Sidebar" && sidebars[e.link_to])
						.map((e) => e.link_to),
				]);
				return {
					rail: per_app.filter(([app]) => APLIKASI.includes(app)).flatMap(([, m]) => m),
					// The Production Floor tile opens its page, not a rail.
					kosong: per_app.filter(([app, m]) => !m.length && app !== "erp_internal").map(([app]) => app),
					tile: tile.map((a) => a.app_name),
				};
			}, APLIKASI);
			cek(!kosong.length, `Apps screen tiles with nothing behind them: [${kosong}]`);
			const lebih = rail.filter((m) => !harap.modul.includes(m));
			const kurang = harap.modul.filter((m) => !rail.includes(m));
			cek(!lebih.length && !kurang.length, `rail extra [${lebih}] missing [${kurang}]`);
			cek(tile.includes("frappe") === harap.build, `System (Build) tile ${harap.build ? "missing" : "shown"}`);
			cek(tile.includes("erp_internal"), "Production Floor tile missing");
			const lantai = await page.locator(".icons > *", { hasText: "Production Floor" }).locator("a.icon-title").getAttribute("href");
			cek(lantai === "/desk/manufacturing/production-floor", `Production Floor tile leads to ${lantai}`);
			// Our names and icons on every tile (tampilan.merek_aplikasi), never an app's own.
			const ubin = await page.locator(".icons > *").evaluateAll((l) =>
				l.map((t) => [
					t.querySelector(".icon-title")?.innerText.trim(),
					t.querySelector("img.app-icon")?.getAttribute("src"),
				])
			);
			cek(
				ubin.length && ubin.every(([t, src]) => IKON_TILE[t] && src?.endsWith(IKON_TILE[t])),
				`tiles: ${JSON.stringify(ubin)}`
			);
		}
		if (nama === "desk") {
			// The avatar at the top right opens the user menu, so it shows a pointer (public/css/erp_internal.bundle.css).
			const kursor = await page.locator(".desktop-avatar .avatar").first().evaluate((e) => getComputedStyle(e).cursor);
			cek(kursor === "pointer", `avatar cursor: ${kursor}`);
		}
		if (nama === "rumah") {
			// The sidebar folds and opens with its edge arrow (visible: public/css/erp_internal.bundle.css), and the
			// choice survives a reload the way Frappe keeps it.
			const lebar = () => page.evaluate(() => Math.round(document.querySelector(".body-sidebar").getBoundingClientRect().width));
			const panah = page.locator(".sidebar-collapse-arrow");
			cek(await panah.isVisible(), "sidebar arrow not visible");
			const buka = await lebar();
			await panah.click();
			await page.waitForTimeout(700);
			const tutup = await lebar();
			// Folded, the menu is a rail of module icons only (public/css/erp_internal.bundle.css), and the arrow is a
			// 32 px button nothing covers (Abel, 2026-10-29).
			const ikon_lipat = await page.evaluate(() => ({
				kepala: [...document.querySelectorAll(".section-item .section-break .sidebar-item-icon")].filter((e) => e.offsetParent).length,
				tautan: [...document.querySelectorAll(".section-item .nested-container .item-anchor")].filter((e) => e.offsetParent).length,
			}));
			cek(ikon_lipat.kepala === GRUP_PROFIL[profil].length && ikon_lipat.tautan === 0, `folded menu: ${JSON.stringify(ikon_lipat)}`);
			const lipat = await panah.evaluate((e) => {
				const r = e.getBoundingClientRect();
				return { w: r.width, h: r.height, atas: e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) };
			});
			cek(lipat.w >= 32 && lipat.h >= 32 && lipat.atas, `folded sidebar arrow: ${JSON.stringify(lipat)}`);
			await page.reload();
			await page.waitForLoadState("networkidle");
			await page.waitForTimeout(1000);
			const setelah_muat = await lebar();
			await page.locator(".sidebar-collapse-arrow").click();
			await page.waitForTimeout(700);
			const buka_lagi = await lebar();
			cek(
				buka > 100 && tutup < buka && setelah_muat === tutup && buka_lagi === buka,
				`sidebar fold: open ${buka}, folded ${tutup}, after reload ${setelah_muat}, reopened ${buka_lagi}`
			);
			await page.screenshot({ path: join(HASIL, `${slug(profil)}-sidebar.png`) });
			// The sidebar header shows the icon of the app the module belongs to (Frappe's dock-less header).
			const atas = await page.locator(".sidebar-header .header-logo img").first().getAttribute("src");
			cek(Object.values(IKON_TILE).some((i) => atas?.endsWith(i)), `sidebar header logo: ${atas}`);
		}
		if (nama === "form") {
			// One labelled menu instead of the rail (public/js/menu_samping.js): no dock, Beranda first, then the
			// profile's groups, each with an icon, the lit link's group open.
			await page.goto(`${URL}/desk/work-order`);
			await page.waitForLoadState("networkidle");
			await page.waitForTimeout(800);
			const baca_menu = () =>
				page.evaluate(() => ({
					dok: !!document.querySelector("#desk-dock:not(.hidden)"),
					kelas: document.body.classList.contains("erp-menu"),
					kepala: [...document.querySelectorAll(".section-item")]
						.filter((e) => e.querySelector(":scope > .standard-sidebar-item .section-break"))
						.map((e) => ({ label: e.dataset.id, ikon: !!e.querySelector(".section-break .sidebar-item-icon svg") })),
					pertama: document.querySelector(".sidebar-items .item-anchor[href]")?.getAttribute("href"),
					nyala: [...document.querySelectorAll(".active-sidebar")].map((e) => [
						e.innerText.trim(),
						!e.closest(".nested-container.hidden"),
						e.closest(".section-item")?.dataset.id || "",
					]),
				}));
			const menu = await baca_menu();
			cek(!menu.dok && menu.kelas, `menu page still shows the dock (${menu.dok}) or lacks erp-menu (${menu.kelas})`);
			cek(JSON.stringify(menu.kepala.map((k) => k.label)) === JSON.stringify(GRUP_PROFIL[profil]), `menu groups: ${menu.kepala.map((k) => k.label)}`);
			cek(menu.kepala.every((k) => k.ikon), "a menu group has no icon");
			cek(menu.pertama === "/desk/beranda", `the menu starts with ${menu.pertama}`);
			const nyala = (m, teks, grup) =>
				cek(m.nyala.length === 1 && m.nyala[0][0] === teks && m.nyala[0][1] && (!GRUP_PROFIL[profil].length || m.nyala[0][2] === grup), `lit, not ${teks} in ${grup}: ${JSON.stringify(m.nyala)}`);
			nyala(menu, "Work Order (WO)", "Manufacturing");
			await page.screenshot({ path: join(HASIL, `${slug(profil)}-menu.png`) });
			// A link of another group lights only itself.
			const terbuka = () =>
				page.evaluate(() =>
					[...document.querySelectorAll(".section-item")]
						.filter((e) => e.querySelector(":scope .section-break") && e.querySelector(":scope > .nested-container:not(.hidden)"))
						.map((e) => e.dataset.id)
						.join()
				);
			if (profil !== "Produksi") {
				// Only the lit link's group is open (Abel 2026-12-29); another one opens by hand.
				cek((await terbuka()) === "Manufacturing", `open menu groups: ${await terbuka()}`);
				await page.locator(".section-item .section-break", { hasText: "Selling" }).first().click();
				await page.locator(".sidebar-items .item-anchor", { hasText: "Delivery Note (DO)" }).first().click();
				await page.waitForURL(/\/delivery-note/);
				await page.waitForLoadState("networkidle");
				await page.waitForTimeout(1000);
				nyala(await baca_menu(), "Delivery Note (DO)", "Selling");
				cek((await terbuka()) === "Selling", `open menu groups after a move: ${await terbuka()}`);
				// A slow server: "Loading..." instead of an empty page, gone once the list is there.
				await page.route("**/api/**", (r) => setTimeout(() => r.continue().catch(() => {}), 1500));
				await page.evaluate(() => void frappe.set_route("List", "Supplier"));
				const muat = page.locator(".erp-memuat");
				await muat.waitFor({ timeout: 5000 }).catch(() => cek(false, "a slow page shows no Loading sign"));
				await muat.waitFor({ state: "detached", timeout: 20000 }).catch(() => cek(false, "the Loading sign stays"));
				await page.unroute("**/api/**");
			}
			if (profil === "Admin") {
				// Accounts has no header; a page Frappe opens there still shows the menu.
				await page.goto(`${URL}/desk/accounts/sales-invoice`);
				await page.waitForLoadState("networkidle");
				await page.waitForTimeout(800);
				const n = await page.locator(".section-item .section-break").count();
				cek(n === GRUP_PROFIL[profil].length, `Accounts page menu groups: ${n}`);
			}
			if (profil === "Super Admin") {
				// Frappe's own System app keeps its rail.
				await page.goto(`${URL}/desk/build`);
				await page.waitForLoadState("networkidle");
				await page.waitForTimeout(800);
				cek(await page.locator("#desk-dock:not(.hidden)").count(), "Build lost its rail");
				cek(!(await page.evaluate(() => document.body.classList.contains("erp-menu"))), "Build shows the ERP menu");
			}
		}
	}
	// Every module home on this user's rail: shortcuts only (no link card, number card, chart or onboarding),
	// each a card with its icon and line (pintasan.js falls back silently, so it is counted here), and short.
	// Screenshots: <profile>-home-<module>.png.
	for (const modul of harap.modul) {
		await page.evaluate((ws) => frappe.set_route("Workspaces", ws), RUMAH[modul] || modul);
		await page.waitForLoadState("networkidle");
		await page.waitForTimeout(800);
		await page.screenshot({ path: join(HASIL, `${slug(profil)}-home-${slug(modul)}.png`), fullPage: true });
		const { pintasan, lain, polos } = await page.evaluate(() => {
			const w = [...document.querySelectorAll(".layout-main-section .widget")].filter((e) => e.offsetParent);
			const p = w.filter((e) => e.classList.contains("shortcut-widget-box"));
			return {
				pintasan: p.length,
				lain: w.length - p.length,
				polos: p
					.filter(
						(e) =>
							!e.classList.contains("erp-kartu") ||
							!e.querySelector(".erp-kartu-ikon") ||
							!e.querySelector(".widget-subtitle")?.textContent.trim()
					)
					.map((e) => e.getAttribute("aria-label")),
			};
		});
		cek(pintasan > 0 && pintasan <= PINTASAN_MAKS && lain === 0, `home ${modul}: ${pintasan} shortcuts, ${lain} other widgets`);
		cek(polos.length === 0, `home ${modul}: shortcuts without their icon or line [${polos}]`);
		const pesan = page.locator(".modal.show.msgprint-dialog, .modal.show .msgprint");
		cek((await pesan.count()) === 0, `home ${modul}: a message dialog is open`);
	}
	// The Production Floor: a shortcut on Manufacturing's home and one link in the menu; it opens the page, and a
	// Work Order form, then back, stays under /manufacturing/.
	await page.evaluate(() => frappe.set_route("Workspaces", "Manufacturing"));
	await page.waitForLoadState("networkidle");
	await page.waitForTimeout(800);
	const atas = await page.locator(".body-sidebar .sidebar-item-label", { hasText: "Production Floor" }).count();
	cek(atas === 1, `menu: ${atas} Production Floor links`);
	await page.locator(".layout-main-section .shortcut-widget-box", { hasText: "Production Floor" }).first().click();
	await page.waitForLoadState("networkidle");
	await page.waitForTimeout(1500);
	cek(page.url().endsWith("/production-floor"), `floor shortcut opened ${page.url()}`);
	await page.evaluate(() => frappe.set_route("List", "Work Order"));
	await page.waitForTimeout(1000);
	await page.evaluate(() => history.back());
	await page.waitForTimeout(1500);
	// The floor page hides the sidebar on purpose (full-bleed); coming back must still name Manufacturing.
	cek(page.url().includes("/manufacturing/production-floor"), `floor after a Work Order list: ${page.url()}`);
	// Its back button (top left) leads to Beranda without the browser's Back.
	await page.locator(".kembali").click();
	await page.waitForURL(/\/desk\/beranda$/, { timeout: 5000 }).catch(() => {});
	cek(/\/desk\/beranda$/.test(page.url()), `floor back button opened ${page.url()}`);
	// Daily Input (page daily-input, Samuel 2026-11-23): one link in the menu; Produksi types a number into an empty
	// Shift 1 cell and sees TOTAL change, then clears it; Admin sees no input. 1440, 768 and 390 px, no sideways scroll.
	await page.goto(`${URL}/desk/manufacturing`);
	await page.waitForLoadState("networkidle");
	const harian = await page.locator(".body-sidebar .sidebar-item-label", { hasText: "Daily Input" }).count();
	cek(harian === 1, `menu: ${harian} Daily Input links`);
	await page.goto(`${URL}/desk/manufacturing/daily-input`);
	await page.waitForLoadState("networkidle");
	await page.locator(".erp-ih-kepala").waitFor({ timeout: 10000 }).catch(() => {});
	const n_blok = await page.locator(".erp-ih-blok").count();
	const n_isi = await page.locator(".erp-ih input[data-key]").count();
	cek(n_blok > 0, "Daily Input: no Work Order block (the sample data has open orders)");
	if (profil === "Admin") cek(n_isi === 0, `Daily Input: Admin sees ${n_isi} inputs`);
	if (profil === "Produksi") {
		// The first block whose empty Shift 1 cell takes a piece (a full order refuses it on the cell: try the next).
		const angka = (t) => Number((t || "").replace(/\./g, "")) || 0;
		let ditulis = false;
		for (const blok of await page.locator(".erp-ih-blok").all()) {
			const sel = blok.locator('input[data-key$="|Shift 1"]').last();
			if (!(await sel.count()) || (await sel.inputValue()) !== "") continue;
			// Room for one more piece, so the order stays open (its block keeps its inputs for the clearing).
			const po = angka((await blok.locator(".erp-ih-ringkas span").first().innerText()).match(/[\d.]+/)?.[0]);
			if (angka(await blok.locator("tfoot .erp-ih-semua").innerText()) + 1 >= po) continue;
			const total = blok.locator("tfoot td.erp-ih-angka").first();
			const awal = angka(await total.innerText());
			await sel.fill("1");
			await sel.press("Enter"); // moves to the next cell, which saves this one
			const naik = await page
				.waitForFunction(([wo, n]) => {
					const s = document.querySelector(`section[data-wo="${CSS.escape(wo)}"]`);
					return Number(s?.querySelector("tfoot td.erp-ih-angka")?.textContent.replace(/\./g, "")) === n;
				}, [await blok.getAttribute("data-wo"), awal + 1], { timeout: 15000 })
				.then(() => true)
				.catch(() => false);
			if (!naik) {
				cek(await blok.locator(".erp-ih-galat").count(), "Daily Input: a cell neither saved nor said why");
				await sel.fill("");
				continue;
			}
			// Clear it again: the entry is cancelled and TOTAL is back.
			await page.screenshot({ path: join(HASIL, `${slug(profil)}-harian-isi.png`) });
			const wo = await blok.getAttribute("data-wo");
			const lagi = page.locator(`section[data-wo="${wo}"] input[data-key$="|Shift 1"]`).last();
			if (!(await lagi.count())) {
				cek(false, `Daily Input: ${wo} lost its inputs after a save; cancel its entry of today by hand`);
				break;
			}
			await lagi.fill("");
			await lagi.press("Tab");
			const turun = await page
				.waitForFunction(([wo, n]) => {
					const s = document.querySelector(`section[data-wo="${CSS.escape(wo)}"]`);
					return Number(s?.querySelector("tfoot td.erp-ih-angka")?.textContent.replace(/\./g, "")) === n;
				}, [wo, awal], { timeout: 15000 })
				.then(() => true)
				.catch(() => false);
			cek(turun, `Daily Input: clearing the cell of ${wo} did not bring TOTAL back to ${awal}`);
			ditulis = true;
			break;
		}
		cek(ditulis, "Daily Input: no block took a number in an empty Shift 1 cell");
		// "Record Output" on a Work Order opens the page at that order's block only.
		const wo = await page.locator(".erp-ih-blok").first().getAttribute("data-wo");
		await page.evaluate(() => frappe.set_route("List", "Work Order"));
		await page.waitForTimeout(1000);
		await page.evaluate((wo) => {
			frappe.route_options = { work_order: wo };
			frappe.set_route("daily-input");
		}, wo);
		await page.waitForFunction(() => document.querySelectorAll(".erp-ih-blok").length === 1, null, { timeout: 10000 }).catch(() => {});
		cek((await page.locator(".erp-ih-blok").count()) === 1, "Daily Input at one Work Order: not one block");
	}
	for (const lebar of [1440, 768, 390]) {
		await page.setViewportSize({ width: lebar, height: 900 });
		await page.waitForTimeout(500);
		const geser = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
		cek(geser <= 0, `Daily Input at ${lebar} px scrolls sideways by ${geser} px`);
		await page.screenshot({ path: join(HASIL, `${slug(profil)}-harian-${lebar}.png`), fullPage: true });
	}
	await page.setViewportSize({ width: 1440, height: 900 });
	// The user's Settings dialog (the name at the sidebar's foot > Settings) ends its left menu with the app version (public/js/versi.js).
	await page.evaluate(() => frappe.require("user_settings_dialog.bundle.js").then(() => frappe.ui.show_user_settings("profile")));
	const versi = page.locator(".settings-dialog-sidebar .erp-versi");
	await versi.waitFor({ timeout: 5000 }).catch(() => {});
	const harap_versi = await page.evaluate(() => `v${frappe.boot.versions.erp_internal}`);
	cek((await versi.count()) === 1 && (await versi.innerText()) === harap_versi, `Settings dialog: no version ${harap_versi}`);
	await page.screenshot({ path: join(HASIL, `${slug(profil)}-settings.png`) });
	await page.keyboard.press("Escape");
	// No outgoing email (erp_internal/surel.py, frappe.boot.erp_tanpa_email; the dev site has none): no Email in the
	// print view or a form's menu and Activity; on a Produksi user's form no Reset Password or Send Welcome Email, but
	// Change Password for Admin and Super Admin. 1440, 768 and 390 px.
	if (await page.evaluate(() => frappe.boot.erp_tanpa_email)) {
		for (const lebar of [1440, 768, 390]) {
			await page.setViewportSize({ width: lebar, height: 900 });
			await page.goto(`${URL}/desk/print/User/${surel(profil)}`);
			await page.waitForLoadState("networkidle");
			await page.waitForTimeout(800);
			const cetak = await page.evaluate(() =>
				[...document.querySelectorAll(".page-head button")].some(
					(b) => b.offsetParent && (b.querySelector('use[href="#icon-mail"]') || b.innerText.trim() === __("Email"))
				)
			);
			cek(!cetak, `print view at ${lebar} px: Email button without email`);
			await page.screenshot({ path: join(HASIL, `${slug(profil)}-cetak-tanpa-email-${lebar}.png`) });
			if (profil === "Produksi") continue;
			await page.goto(`${URL}/desk/user/${surel("Produksi")}`);
			await page.waitForFunction(() => window.cur_frm?.doc?.name && cur_frm.page.inner_toolbar, null, { timeout: 15000 }).catch(() => {});
			await page.waitForTimeout(800);
			const user = await page.evaluate(() => ({
				reset: !!cur_frm.custom_buttons[__("Reset Password")],
				ganti: !!cur_frm.custom_buttons[__("Change Password")],
				sambut: cur_frm.fields_dict.send_welcome_email?.$wrapper?.is(":visible"),
				email: frappe.model.can_email(null, cur_frm),
				baru: [...document.querySelectorAll(".timeline-actions button")].some((b) => b.offsetParent && /Email/.test(b.innerText)),
				geser: document.documentElement.scrollWidth - innerWidth,
			}));
			cek(!user.reset && user.ganti && !user.sambut && !user.email && !user.baru, `User form at ${lebar} px without email: ${JSON.stringify(user)}`);
			cek(user.geser <= 0, `User form at ${lebar} px scrolls sideways by ${user.geser} px`);
			await page.screenshot({ path: join(HASIL, `${slug(profil)}-user-tanpa-email-${lebar}.png`) });
		}
		await page.setViewportSize({ width: 1440, height: 900 });
	}
	cek(!galat.length, `console errors: ${galat.slice(0, 3).join(" | ")}`);
	// Modules nobody uses (tampilan.MODUL_MATI): not in the search bar or a menu, refused by URL. After the console
	// check: the refusal logs a 403.
	const mati = await page.evaluate(() => ({
		cari: ["Lead", "Asset", "Issue", "Quality Goal", "Salary Slip", "Job Applicant", "Appraisal", "Expense Claim"].filter((d) =>
			frappe.boot.user.can_read.includes(d)
		),
		menu: Object.keys(frappe.boot.module_sidebars || {}).filter((s) =>
			/^(CRM|Assets|Quality|Support|Payroll|Recruitment|Performance|Expenses|Tenure)$/.test(s)
		),
	}));
	cek(!mati.cari.length && !mati.menu.length, `unused modules still offered: ${JSON.stringify(mati)}`);
	await page.goto(`${URL}/desk/lead`);
	await page.waitForLoadState("networkidle");
	await page.waitForTimeout(800);
	// Not permitted, or Not found for Super Admin (System Manager reads Page, so the route falls through to a 404).
	cek(/Not permitted|Not found/i.test(await page.locator("body").innerText()), "/desk/lead opened");
	const api = await page.request.get(`${URL}/api/resource/Lead?limit=1`);
	cek(api.status() === 403, `/api/resource/Lead: ${api.status()}`);
	// HR's unused DocTypes (tampilan.DOCTYPE_MATI) are refused too; the attendance the office uses stays open where the
	// profile has HR.
	const klaim = await page.request.get(`${URL}/api/resource/Expense Claim?limit=1`);
	cek(klaim.status() === 403, `/api/resource/Expense Claim: ${klaim.status()}`);
	if (harap.modul.includes("Shift & Attendance")) {
		const absen = await page.request.get(`${URL}/api/resource/Attendance?limit=1`);
		cek(absen.status() === 200, `/api/resource/Attendance: ${absen.status()}`);
	}
	// Phone width: Frappe's menu sheet (v16.61: opened by tapping the page title) shows the same menu and shuts after a link click.
	const hp = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: undefined });
	const ph = await hp.newPage();
	await ph.request.post(`${URL}/api/method/login`, { form: { usr: surel(profil), pwd: SANDI } });
	// A page with no link of its own in the menu still shows it.
	await ph.goto(`${URL}/desk/manufacturing/operation`);
	await ph.waitForLoadState("networkidle");
	await ph.locator(".page-head button.es-breadcrumbs__item").last().click(); // v16.61: the title opens the menu sheet
	await ph.waitForTimeout(600);
	cek(await ph.locator(".item-anchor:visible", { hasText: "Work Order (WO)" }).count(), "phone menu on a page with no menu link: no Work Order");
	await ph.goto(`${URL}/desk/manufacturing/machine-capacity`);
	await ph.waitForLoadState("networkidle");
	await ph.locator(".page-head button.es-breadcrumbs__item").last().click();
	await ph.waitForTimeout(600);
	const n_hp = await ph.locator(".section-item .section-break:visible").count();
	cek(n_hp === GRUP_PROFIL[profil].length, `phone menu groups: ${n_hp}`);
	await ph.screenshot({ path: join(HASIL, `${slug(profil)}-menu-hp.png`) });
	// Only Machine Capacity's own group is open for Admin; Produksi's menu has no groups.
	if (profil !== "Produksi") await ph.locator(".section-item .section-break:visible", { hasText: "Manufacturing" }).first().click();
	await ph.locator(".item-anchor:visible", { hasText: "Work Order (WO)" }).first().click();
	// The router writes the shell into the URL a moment after the click.
	const tujuan = "/desk/manufacturing/work-order";
	await ph.waitForURL((u) => u.pathname.startsWith(tujuan), { timeout: 5000 }).catch(() => {});
	cek(ph.url().includes(tujuan), `phone link opened ${ph.url()}`);
	// The sheet closes on the route change and leaves the page after its exit animation.
	await ph.locator(".es-bottom-sheet-root").waitFor({ state: "detached", timeout: 3000 }).catch(() => {});
	cek(!(await ph.locator(".es-bottom-sheet-root").count()), "phone menu sheet still open after a link");
	// The Production Floor on a phone: its back button and the output card stay on screen, no sideways scroll.
	await ph.goto(`${URL}/desk/manufacturing/production-floor`);
	await ph.waitForLoadState("networkidle");
	await ph.waitForTimeout(3000);
	const lantaiHp = await ph.evaluate(() => {
		const root = [...document.querySelectorAll("*")].find((e) => e.shadowRoot?.querySelector(".kembali"))?.shadowRoot;
		const kotak = (sel) => root?.querySelector(sel)?.getBoundingClientRect();
		const ok = (r) => !!r && r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1;
		return { kembali: ok(kotak(".kembali")), hasil: ok(kotak('.sel[data-kpi="hasil"] .nilai')), lebar: document.documentElement.scrollWidth <= innerWidth };
	});
	cek(lantaiHp.kembali && lantaiHp.hasil && lantaiHp.lebar, `phone floor: ${JSON.stringify(lantaiHp)}`);
	await ph.screenshot({ path: join(HASIL, `${slug(profil)}-lantai-hp.png`) });
	await hp.close();
}

await browser.close();
if (gagal.length) {
	console.error(gagal.join("\n"));
	process.exit(1);
}
console.log(`cek_layar: ${Object.keys(PROFIL).length} users OK, screenshots in ${HASIL}`);
