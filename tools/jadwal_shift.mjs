// Browser check of the Shift Calendar (page shift-calendar) on the sample data: Samuel's January 2027 cell by cell,
// month buttons, names and dates edited by Admin and refused to Produksi, load and save errors, both languages, both
// themes, 1440/768/390 px. Leaves the names as they were, and the dates: they are changed in a month nobody changed.
//
//   ERP_SANDI=<password> node tools/jadwal_shift.mjs       # ERP_URL defaults to http://erp.localhost:8002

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
// His picture, one letter per date 1..31: D day, N night, - off (tests/test_jadwal_shift.py).
const JANUARI = { A: "NN--DDDD--NNNN--DDDD--NNNN--DDD", B: "DDDD--NNNN--DDDD--NNNN--DDDD--N", C: "--NNNN--DDDD--NNNN--DDDD--NNNN-" };
const KELAS = { D: "day", N: "night", "-": "off" };

const gagal = [];
const browser = await chromium.launch();

async function periksa(profil, surel) {
	let bulan_uji = null; // the month whose dates this run changes: back to the rotation at the end
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const page = await context.newPage();
	page.setDefaultTimeout(15000);
	const galat = [];
	let sengaja = false; // errors this script causes on purpose
	page.on("console", (m) => m.type() === "error" && !sengaja && galat.push(m.text()));
	page.on("pageerror", (e) => galat.push(String(e)));
	const cek = (ok, pesan) => ok || gagal.push(`${profil}: ${pesan}`);
	const masuk = await page.request.post(`${URL}/api/method/login`, { form: { usr: surel, pwd: SANDI } });
	if (!masuk.ok()) return gagal.push(`${profil}: login failed (${masuk.status()})`);

	const bahasa_ke = (lang) =>
		page.evaluate(
			(b) => fetch("/api/method/erp_internal.bahasa.ganti", { method: "POST", headers: { "X-Frappe-CSRF-Token": frappe.csrf_token, "Content-Type": "application/x-www-form-urlencoded" }, body: `lang=${b}` }),
			lang
		);
	// The HTTP status of a write to the shift calendar.
	const tulis = (metode, isi) =>
		page.evaluate(
			async ([m, body]) =>
				(await fetch(`/api/method/erp_internal.jadwal_shift.${m}`, { method: "POST", headers: { "X-Frappe-CSRF-Token": frappe.csrf_token, "Content-Type": "application/x-www-form-urlencoded" }, body })).status,
			[metode, isi]
		);
	await page.goto(`${URL}/desk/manufacturing`);
	await page.waitForFunction(() => window.frappe?.boot?.lang);
	const bahasa_awal = await page.evaluate(() => frappe.boot.lang);
	// Runs when this block ends, after an error too: the user's own language comes back.
	await using _pulih = {
		[Symbol.asyncDispose]: async () => {
			await page.goto(`${URL}/desk`);
			await page.waitForFunction(() => window.frappe?.boot?.lang);
			await bahasa_ke(bahasa_awal);
			if (bulan_uji) cek((await tulis("reset_month", `bulan=${bulan_uji}`)) === 200, `the changed dates of ${bulan_uji} stay`);
			await context.close();
		},
	};
	await bahasa_ke("en");

	const judul = page.locator(".erp-js-judul");
	const tunggu = (teks) => judul.filter({ hasText: teks }).waitFor();
	// The month the page opens on: this one, never before January 2027.
	const awal_bulan = new Date(Math.max(Date.now(), Date.UTC(2027, 0, 15)));
	const kini = (lang) => awal_bulan.toLocaleDateString(lang, { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
	const keJanuari = async () => {
		for (let n = 0; n < 60 && !(await judul.innerText()).includes("January 2027"); n++) {
			const dulu = await judul.innerText();
			await tombol("Previous month").click();
			await judul.filter({ hasNotText: dulu }).waitFor();
		}
	};
	const tombol = (nama) => page.locator(".erp-js").getByRole("button", { name: nama, exact: true });

	// Dates changed by hand (Abel 2026-12-29), on two dates of a month nobody changed.
	async function ubahTanggal() {
		for (let n = 1; n < 60 && !bulan_uji; n++) {
			const b = new Date(Date.UTC(2027, n, 1)).toISOString().slice(0, 7);
			const d = (await (await page.request.get(`${URL}/api/method/erp_internal.jadwal_shift.get_data?bulan=${b}`)).json()).message;
			// "_Uji" is this script's own, left by a run that was stopped.
			if (d.hari.every((h) => !h.diubah || h.note.startsWith("_Uji"))) bulan_uji = b;
		}
		await tulis("reset_month", `bulan=${bulan_uji}`);
		const nama_bulan = new Date(`${bulan_uji}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
		const keBulan = async () => {
			await page.goto(`${URL}/desk/manufacturing/shift-calendar`);
			await tunggu(kini("en-GB"));
			for (let n = 0; n < 60 && !(await judul.innerText()).includes(nama_bulan); n++) {
				const dulu = await judul.innerText();
				await tombol("Next month").click();
				await judul.filter({ hasNotText: dulu }).filter({ hasText: /\d{4}/ }).waitFor();
			}
		};
		await keBulan();

		const modal = page.locator(".modal.show");
		const catatan = modal.locator('input[data-fieldname="note"]');
		const tombolModal = (nama) => modal.getByRole("button", { name: nama, exact: true });
		const sel = (tgl) => page.locator(".erp-js-kalender td", { has: page.locator(`time[datetime="${bulan_uji}-${tgl}"]`) });
		const giliran = async (tgl) => (await sel(tgl).locator(".erp-js-giliran").allInnerTexts()).join();
		const terpilih = () => modal.locator("input[type=radio]:checked").evaluateAll((e) => e.map((x) => x.value).join());
		const siap = async () => {
			await catatan.waitFor();
			await page.waitForTimeout(600); // the opening animation: Esc is ignored until it ends
		};
		const tutup = () => modal.waitFor({ state: "detached" });
		const pilih = (group, jenis) => modal.locator(`label:has([name="erp-js-${group}"][value="${jenis}"])`).click();
		const ditandai = page.locator(".erp-js-diubah");

		cek(await tombol("Back to default").isDisabled(), "Back to default is open in a month without changes");
		const asli = await giliran("10");
		const pola = asli.replace(/[ABC] /g, "");
		const total = await page.locator(".erp-js-ringkasan tbody").innerText();

		// The whole cell opens the dialog, with the date's own shifts; Esc changes nothing.
		const kotak = await sel("10").boundingBox();
		await page.mouse.click(kotak.x + kotak.width - 6, kotak.y + kotak.height - 6);
		await siap();
		cek((await modal.locator(".modal-title").innerText()).includes(`10 ${nama_bulan}`), `the dialog is called ${await modal.locator(".modal-title").innerText()}`);
		cek((await terpilih()) === pola, `the dialog holds ${await terpilih()}, the cell ${asli}`);
		cek((await modal.locator('[role="status"]').innerText()) === "", "warns about the standard rotation");
		cek(!(await tombolModal("Use the default").count()), "an unchanged date offers Use the default");
		await pilih("A", "off");
		await catatan.fill("_Uji tidak jadi");
		await page.keyboard.press("Escape");
		await tutup();
		cek((await giliran("10")) === asli && !(await ditandai.count()), "Esc changed the date");

		// By keyboard, everybody on days: pointed out, allowed. No connection: the reason in the dialog, nothing lost.
		await sel("10").locator(".erp-js-ubah").focus();
		await page.keyboard.press("Enter");
		await siap();
		for (const g of "ABC") await pilih(g, "day");
		cek((await modal.locator('[role="status"]').innerText()) === "Day: 3 groups. Night: no group.", `the warning reads "${await modal.locator('[role="status"]').innerText()}"`);
		await catatan.fill("_Uji <i>Budi</i> diganti Andi");
		sengaja = true;
		await page.route("**/erp_internal.jadwal_shift.save_day", (r) => r.abort());
		await tombolModal("Save").click();
		await modal.locator(".erp-js-galat").filter({ hasText: "No connection" }).waitFor();
		await page.unroute("**/erp_internal.jadwal_shift.save_day");
		sengaja = false;
		cek((await terpilih()) === "day,day,day" && (await catatan.inputValue()).startsWith("_Uji"), "a failed save lost what was picked");
		await page.screenshot({ path: join(HASIL, "jadwal-tanggal.png") });
		let kiriman = 0;
		page.on("request", (r) => r.url().includes("save_day") && kiriman++);
		await tombolModal("Save").dblclick();
		await tutup();
		await ditandai.first().waitFor();
		cek(kiriman === 1, `a double click saved ${kiriman} times`);
		cek((await giliran("10")) === "A day,B day,C day", `the changed date shows ${await giliran("10")}`);
		cek((await sel("10").locator(".erp-js-tanda").innerText()).includes("Budi") && !(await sel("10").locator(".erp-js-tanda i").count()), "the note is not shown as plain text");
		cek((await page.locator(".erp-js-ringkasan tbody").innerText()) !== total, "the totals did not follow the change");

		// Kept after a reload, then "Use the default" and Save take the mark away.
		await keBulan();
		cek((await ditandai.count()) === 1 && (await giliran("10")) === "A day,B day,C day", "the change is gone after a reload");
		await page.screenshot({ path: join(HASIL, "jadwal-diubah.png") });
		await sel("10").locator(".erp-js-ubah").click();
		await siap();
		await tombolModal("Use the default").click();
		cek((await terpilih()) === pola && (await catatan.inputValue()) === "", `Use the default gives ${await terpilih()}`);
		await tombolModal("Save").click();
		await tutup();
		await page.waitForFunction(() => !document.querySelector(".erp-js-diubah"));
		cek((await giliran("10")) === asli, "Use the default did not bring the rotation back");

		// Two dates on a phone, then the whole month back, asked first.
		await page.setViewportSize({ width: 390, height: 844 });
		for (const [n, tgl] of ["10", "11"].entries()) {
			await sel(tgl).locator(".erp-js-ubah").click();
			await siap();
			await catatan.fill("_Uji catatan yang agak panjang untuk satu tanggal");
			if (!n) await page.screenshot({ path: join(HASIL, "jadwal-tanggal-hp.png") });
			await tombolModal("Save").click();
			await tutup();
			await sel(tgl).locator(".erp-js-tanda").waitFor();
		}
		await page.screenshot({ path: join(HASIL, "jadwal-diubah-hp.png"), fullPage: true });
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.screenshot({ path: join(HASIL, "jadwal-diubah-panjang.png"), fullPage: true });
		await tombol("Back to default").click();
		const tanya = modal.filter({ hasText: `2 changed dates in ${nama_bulan} go back to the standard rotation.` });
		await tanya.waitFor();
		await page.waitForTimeout(600);
		await page.screenshot({ path: join(HASIL, "jadwal-kembali.png") });
		await page.keyboard.press("Escape");
		await tutup();
		cek((await ditandai.count()) === 2, "Esc on Back to default changed the month");
		await tombol("Back to default").click();
		await page.waitForTimeout(600);
		await tombolModal("Back to default").click();
		await tutup();
		await page.waitForFunction(() => !document.querySelector(".erp-js-diubah"));
		cek((await page.locator(".erp-js-ringkasan tbody").innerText()) === total, "the totals are not the standard ones again");
		cek(await tombol("Back to default").isDisabled(), "Back to default stays open after it");
	}

	// Opened from the menu, as a person would.
	await page.goto(`${URL}/desk/manufacturing`);
	await page.locator('.body-sidebar a[href*="shift-calendar"]').first().click();
	await tunggu(kini("en-GB"));
	await keJanuari();
	const sel = await page.evaluate(() =>
		[...document.querySelectorAll(".erp-js-kalender tbody td:not(.erp-js-kosong)")].map((td) => ({
			kolom: td.cellIndex,
			tanggal: td.querySelector("time").dateTime,
			teks: [...td.querySelectorAll(".erp-js-giliran")].map((e) => [e.innerText, e.className]),
		}))
	);
	cek(sel.length === 31 && sel[0].kolom === 4, `January: ${sel.length} dates, the 1st in column ${sel[0]?.kolom}`);
	sel.forEach((h, i) =>
		Object.entries(JANUARI).forEach(([g, pola], n) => {
			const j = KELAS[pola[i]];
			cek(h.teks[n][0] === `${g} ${j}` && h.teks[n][1].endsWith(`erp-js-${j}`), `${h.tanggal} ${g}: "${h.teks[n]}", not ${j}`);
		})
	);
	const hari = await page.locator(".erp-js-kalender thead th").allInnerTexts();
	cek(hari.join() === "Mon,Tue,Wed,Thu,Fri,Sat,Sun", `weekdays ${hari}`);
	cek((await page.locator(".erp-js").innerText()).includes("Only for the Seal Cap machines: Mesin 04, Mesin 14."), "does not name the Seal Cap machines");
	const total = await page.locator(".erp-js-ringkasan tbody tr").evaluateAll((r) => r.map((x) => [...x.querySelectorAll("td")].map((c) => c.innerText).join("/")));
	cek(total.join() === "11/10/10,12/9/10,8/12/11", `totals ${total}`);

	// Months: none before January 2027; the keyboard works.
	cek(await tombol("Previous month").isDisabled(), "Previous month is open in the first month");
	await tombol("Next month").click();
	await tunggu("February 2027");
	cek((await page.locator(".erp-js-kalender time").count()) === 28, "February 2027 has not 28 dates");
	cek((await page.locator(".erp-js-kalender tr").count()) === 5, "February 2027 (Monday to Sunday, 4 weeks) has a wrong number of rows");
	await tombol("Next month").focus();
	await page.keyboard.press("Enter");
	await tunggu("March 2027");
	await tombol("Previous month").click();
	await tunggu("February 2027");
	await tombol("This month").click();
	await tunggu(kini("en-GB"));
	await keJanuari();

	// A failed load says so, and Try again recovers.
	sengaja = true;
	await page.route("**/erp_internal.jadwal_shift.get_data*", (r) => r.abort());
	await tombol("Next month").click();
	await page.getByRole("alert").filter({ hasText: "could not be loaded" }).waitFor();
	await page.unroute("**/erp_internal.jadwal_shift.get_data*");
	await tombol("Try again").click();
	await tunggu("February 2027");
	await tombol("This month").click();
	await tunggu(kini("en-GB"));
	sengaja = false;

	const ubah = page.getByRole("button", { name: "Edit the names of group A" });
	if (profil === "Produksi") {
		cek((await ubah.count()) === 0, "sees Edit names");
		cek((await page.locator(".erp-js-ubah").count()) === 0, "can click a date");
		cek(!(await tombol("Back to default").count()), "sees Back to default");
		for (const [metode, isi] of [["save_members", "group=A&members=X"], ["save_day", "tanggal=2027-02-10&a=day&b=off&c=night&note=x"], ["reset_month", "bulan=2027-02"]]) {
			const status = await tulis(metode, isi);
			cek(status === 403, `${metode} answered ${status}, not 403`);
		}
		galat.splice(0, galat.length, ...galat.filter((g) => !g.includes("403")));
	} else {
		const nama = page.locator(".erp-js-nama").first();
		const isian = page.locator('.modal.show textarea[data-fieldname="members"]');
		const simpan = page.locator(".modal.show").getByRole("button", { name: "Save", exact: true });
		const buka = async () => {
			await ubah.click();
			await isian.waitFor();
			await page.waitForTimeout(600); // the opening animation: Esc is ignored until it ends
		};
		await buka();
		const awal = await isian.inputValue();
		const nama_b = (await page.locator(".erp-js-nama").nth(1).innerText()).split(", ")[0];
		// A name of group B is refused in the dialog, the typed text stays.
		sengaja = true;
		await isian.fill(`Budi\n${nama_b}`);
		await simpan.click();
		await page.locator(".modal.show .erp-js-galat").filter({ hasText: `${nama_b} is already in group B.` }).waitFor();
		cek((await isian.inputValue()) === `Budi\n${nama_b}`, "a refused save lost the typed names");
		cek((await page.locator(".modal.show").count()) === 1, "a refused save opened a second dialog");
		await page.screenshot({ path: join(HASIL, "jadwal-tolak.png") });
		sengaja = false;
		// HTML in a name is shown as text. A double click saves once.
		let simpanan = 0;
		page.on("request", (r) => r.url().includes("save_members") && simpanan++);
		const aneh = '<img src=x onerror="window.kena=1">';
		await isian.fill(`Budi\n  ${aneh}  \n\n`);
		await simpan.dblclick();
		await nama.filter({ hasText: "Budi, <img" }).waitFor(); // Frappe drops the onerror on save; the rest is plain text
		cek(!(await page.evaluate(() => window.kena)), "a name ran as HTML");
		cek(simpanan === 1, `a double click saved ${simpanan} times`);
		await page.locator(".modal.show").waitFor({ state: "detached" });
		// Cancel (Esc) changes nothing, then the names go back.
		await buka();
		await isian.fill("Tidak jadi");
		await page.keyboard.press("Escape");
		await page.locator(".modal.show").waitFor({ state: "detached" });
		cek((await nama.innerText()).startsWith("Budi, "), "Esc changed the names");
		// The last edit on a phone, where Frappe shows the dialog as a bottom sheet: refused, then the first names back.
		await page.setViewportSize({ width: 390, height: 844 });
		await buka();
		cek((await isian.inputValue()).startsWith("Budi\n"), "the dialog opened with the abandoned text");
		sengaja = true;
		await isian.fill(nama_b);
		await simpan.click();
		await page.locator(".erp-js-galat").filter({ hasText: "already in group B" }).waitFor();
		await page.screenshot({ path: join(HASIL, "jadwal-tolak-hp.png") });
		sengaja = false;
		await isian.fill(awal);
		await simpan.click();
		await nama.filter({ hasText: awal.split("\n").join(", ") || "No names yet" }).waitFor();
		await page.setViewportSize({ width: 1440, height: 900 });
		await ubahTanggal();
	}

	// Both themes and languages at three widths: nothing cut, no sideways scroll, readable colours.
	for (const [bahasa, bulan] of [["en", kini("en-GB")], ["id", kini("id")]]) {
		await bahasa_ke(bahasa);
		await page.goto(`${URL}/desk/manufacturing/shift-calendar`);
		await tunggu(bulan);
		if (bahasa === "id" && profil === "Admin") {
			// The dialog of a date in Indonesian: no English word left.
			await page.locator(".erp-js-ubah").nth(9).click();
			await page.locator('.modal.show input[data-fieldname="note"]').waitFor();
			await page.waitForTimeout(600);
			const teks = await page.locator(".modal.show").innerText();
			cek(!/\b(Day|Night|Off|Note|Save|Use)\b/.test(teks), `Indonesian dialog: ${teks.replace(/\s+/g, " ")}`);
			await page.screenshot({ path: join(HASIL, "jadwal-tanggal-id.png") });
			await page.keyboard.press("Escape");
			await page.locator(".modal.show").waitFor({ state: "detached" });
		}
		if (bahasa === "id") cek((await page.locator(".erp-js-kalender td:not(.erp-js-kosong)").first().innerText()).match(/[ABC] pagi/), "Indonesian cells are not translated");
		for (const tema of ["light", "dark"]) {
			await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), tema);
			for (const lebar of [1440, 768, 390]) {
				await page.setViewportSize({ width: lebar, height: 900 });
				await page.waitForTimeout(300);
				const u = await page.evaluate(() => {
					const angka = (c) => c.match(/[\d.]+/g).map(Number);
					const terang = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
					const latar = (e) => {
						const lapis = [];
						for (; e; e = e.parentElement) lapis.push(angka(getComputedStyle(e).backgroundColor));
						return lapis.reverse().reduce((d, [r, g, b, a = 1]) => [r, g, b].map((v, i) => v * a + d[i] * (1 - a)), [255, 255, 255]);
					};
					const chip = [...document.querySelectorAll(".erp-js-kalender .erp-js-giliran")];
					return {
						geser: document.documentElement.scrollWidth - innerWidth,
						potong: chip.filter((e) => e.scrollWidth > e.clientWidth).length,
						kontras: Math.min(...chip.map((e) => {
							const [x, y] = [terang(angka(getComputedStyle(e).color)), terang(latar(e))].sort((p, q) => q - p);
							return (x + 0.05) / (y + 0.05);
						})),
					};
				});
				const di = `${bahasa} ${tema} ${lebar} px`;
				cek(u.geser <= 0, `${di}: scrolls sideways by ${u.geser} px`);
				cek(!u.potong, `${di}: ${u.potong} cells are cut`);
				cek(u.kontras >= 4.5, `${di}: contrast ${u.kontras.toFixed(2)}`);
				await page.screenshot({ path: join(HASIL, `jadwal-${profil}-${bahasa}-${tema}-${lebar}.png`), fullPage: true });
			}
		}
		await page.setViewportSize({ width: 1440, height: 900 });
	}
	cek(!galat.length, `console errors: ${galat.join(" | ").slice(0, 600)}`);
}

// Separate logins, side by side.
const hasil = await Promise.allSettled([periksa("Admin", "admin@example.com"), periksa("Produksi", "operator@example.com")]);
for (const h of hasil) if (h.status === "rejected") gagal.push(String(h.reason).slice(0, 600));
await browser.close();
console.log(gagal.length ? `FAILED (${gagal.length}):\n- ${gagal.join("\n- ")}` : "Shift Calendar OK");
process.exit(gagal.length ? 1 : 0);
