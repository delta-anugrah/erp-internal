// Screenshots for the manual books (docs/manual/shotlist.json → docs/manual/gambar/<id>.png). Needs `bench start`
// and the sample data of `erp_internal.contoh.buat_contoh` with its users and their password. Dev sites only.
//
//   ERP_SANDI=<password> node tools/manual_gambar.mjs              # every picture; ERP_URL defaults to erp.localhost:8002
//   ERP_SANDI=<password> node tools/manual_gambar.mjs op-10 adm-26  # only the named ones (a prefix works too: op-)
//
// One fresh browser per picture, 1440x900, logged in as the shot list's user,
// Indonesian UI unless the recipe says English. A recipe (RESEP) prepares the
// screen and may crop to an element (shot at 2x so the crop stays sharp). Drafts a recipe makes are deleted, things
// it submits cancelled, machine statuses and each user's language put back. A picture that fails is reported and
// left out (the PDF prints a grey box); exit code 1 when any failed.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const URL = (process.env.ERP_URL || "http://erp.localhost:8002").replace(/\/$/, "");
const SANDI = process.env.ERP_SANDI;
const AKAR = join(dirname(fileURLToPath(import.meta.url)), "..", "docs", "manual");
const GAMBAR = join(AKAR, "gambar");
const SHOTS = JSON.parse(readFileSync(join(AKAR, "shotlist.json"), "utf8"));

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
// A local date (the site runs on Asia/Jakarta, like this laptop): toISOString would give yesterday before 07:00.
const lokal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const iso = (hari = 0) => lokal(new Date(Date.now() + hari * 864e5));
const senin = (minggu) => {
	const d = new Date();
	d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7) + 7 * (minggu - 1));
	return lokal(d);
};

// --- helpers on one page --------------------------------------------------------------------------------------------
function alat(page, jejak) {
	const api = (method, args = {}) =>
		page.evaluate(
			([m, a]) =>
				frappe
					.xcall(m, a)
					.then((x) => ({ ok: true, x }))
					.catch((e) => ({ ok: false, e: String(e?.message || e) })),
			[method, args]
		);
	const daftar = async (doctype, filters = {}, extra = {}) => {
		const r = await api("frappe.client.get_list", {
			doctype,
			filters,
			fields: ["name"],
			limit_page_length: 1,
			order_by: "creation desc",
			...extra,
		});
		return r.ok ? r.x : [];
	};
	const satu = async (doctype, filters, extra) => (await daftar(doctype, filters, extra))[0]?.name;
	const tenang = async (ms = 900) => {
		await page.waitForLoadState("networkidle").catch(() => {});
		await page.waitForFunction(() => !document.querySelector(".freeze-message-container, #freeze.in"), null, { timeout: 15000 }).catch(() => {});
		await tidur(ms);
	};
	const ke = async (path) => {
		await page.goto(`${URL}${path}`);
		await tenang(1200);
		// Desk may redirect a module path once more after load: wait until the address stays put.
		for (let i = 0, lama = ""; i < 10 && page.url() !== lama; i++) {
			lama = page.url();
			await tidur(700);
		}
		await page.waitForFunction(() => window.frappe?.boot && window.cur_page !== undefined, null, { timeout: 30000 }).catch(() => {});
		await tenang(600);
	};
	const form = async (doctype, nama) => {
		// v16.61 sends a User form opened elsewhere into Frappe's own Users shell by a full reload, which kills the
		// evaluate below; from the Settings list it comes back under Settings, as the manual shows it.
		if (doctype === "User") {
			await ke("/desk/setup/user");
			await page.waitForFunction(() => window.cur_list?.doctype === "User", null, { timeout: 30000 });
		}
		// Not awaited inside the page: a User form still reloads once there, and the wait below survives that.
		await page.evaluate(([d, n]) => void frappe.set_route("Form", d, n), [doctype, nama]).catch(() => {});
		if (!nama) throw new Error(`no ${doctype} found`);
		await page.waitForFunction(([d, n]) => cur_frm?.doctype === d && cur_frm.docname === n, [doctype, nama], { timeout: 30000 });
		await tenang(1500);
	};
	// A field by fieldname, or by its English label when no field has that name.
	const nilai = (kepala) =>
		page.evaluate(async (kepala) => {
			const t = (ms) => new Promise((r) => setTimeout(r, ms));
			for (const [k, v] of Object.entries(kepala)) {
				const f = cur_frm.fields_dict[k] ? k : cur_frm.meta.fields.find((x) => x.label === k)?.fieldname;
				if (!f) throw new Error(`no field ${k} on ${cur_frm.doctype}`);
				await cur_frm.set_value(f, v);
				await t(500);
			}
		}, kepala);
	const baris = (tabel, rows) =>
		page.evaluate(
			async ([tabel, rows]) => {
				const t = (ms) => new Promise((r) => setTimeout(r, ms));
				// The empty first row a new form starts with is used before adding rows.
				const kosong = (cur_frm.doc[tabel] || []).find((r) => !r.item_code && !r.reason);
				for (const [i, isi] of rows.entries()) {
					const row = (i === 0 && kosong) || cur_frm.add_child(tabel);
					for (const [f, v] of Object.entries(isi)) {
						await frappe.model.set_value(row.doctype, row.name, f, v);
						await t(800);
					}
				}
				cur_frm.refresh_field(tabel);
			},
			[tabel, rows]
		);
	// A new, unsaved form: header fields, then rows of `tabel`.
	const baru = async (doctype, kepala = {}, tabel, rows = []) => {
		await page.evaluate((d) => frappe.new_doc(d), doctype);
		await page.waitForFunction((d) => cur_frm?.doctype === d && cur_frm.is_new(), doctype, { timeout: 30000 });
		await tidur(800);
		// A Quick Entry dialog would hide the form: open the full form instead.
		const dialog = page.locator(".modal.show button").filter({ hasText: /Edit Full Form|Buka Isian Lengkap/i }).first();
		await dialog.waitFor({ state: "visible", timeout: 2500 }).catch(() => {});
		if (await dialog.isVisible()) {
			await dialog.click();
			await page.waitForFunction(() => !document.querySelector(".modal.show"), null, { timeout: 10000 }).catch(() => {});
			await tidur(1200);
		}
		await nilai(kepala);
		if (tabel) await baris(tabel, rows);
		await tenang(1200);
		// The form's first field opens its list by itself.
		if (await page.locator("[role=option]:visible").count()) await page.keyboard.press("Escape");
		await tidur(400);
	};
	const simpan = async () => {
		await page.evaluate(() => cur_frm.save());
		await tenang(1500);
		const nama = await page.evaluate(() => (cur_frm.is_new() ? null : [cur_frm.doctype, cur_frm.docname]));
		if (nama) jejak.push(nama);
		return nama;
	};
	// The open list with these filters (cleared after the picture).
	const saring = async (doctype, filters) => {
		await page.evaluate(([d, f]) => frappe.set_route("List", d, f), [doctype, filters]);
		await page.waitForFunction((d) => cur_list?.doctype === d, doctype, { timeout: 30000 });
		await tenang(2500);
	};
	const klikTeks = async (sel, teks) => {
		await page.locator(sel).filter({ hasText: teks }).first().click();
		await tenang(900);
	};
	const laporan = async (nama, filter = {}) => {
		await page.evaluate(([n, f]) => {
			frappe.route_options = f;
			frappe.set_route("query-report", n);
		}, [nama, filter]);
		await page.waitForFunction(() => document.querySelector(".dt-row:not(.dt-row-header), .no-result, .report-wrapper .msg-box"), null, { timeout: 60000 }).catch(() => {});
		await tenang(1800);
		await page.evaluate(() => document.querySelectorAll(".es-toast").forEach((e) => e.remove())); // passing notices
	};
	// The rows of a Script Report as data.
	const dataLaporan = async (nama, filters) => {
		const r = await api("frappe.desk.query_report.run", { report_name: nama, filters });
		return r.ok ? r.x.result || [] : [];
	};
	const tutupPesan = async () => {
		await page.evaluate(() => {
			for (const d of [...(frappe.ui.open_dialogs || [])]) d.hide();
			document.querySelectorAll(".modal.show").forEach((m) => $(m).modal("hide"));
		});
		await tidur(500);
	};
	return { page, api, daftar, satu, tenang, ke, form, nilai, baris, baru, simpan, saring, klikTeks, laporan, dataLaporan, tutupPesan, jejak };
}

const lantai = async (h) => {
	await h.page.waitForFunction(
		() => {
			const r = document.querySelector(".lantai-host")?.shadowRoot;
			return r?.querySelector("canvas") && !r.querySelector(".memuat") && r.querySelector("tr[data-mesin]");
		},
		null,
		{ timeout: 90000 }
	);
	await tidur(3500);
};
const pilihMesin = async (h, mesin) => {
	await h.page.locator(`.lantai-host tr[data-mesin="${mesin}"]`).first().click();
	await tidur(2500);
};
const inputHarian = async (h) => {
	await h.page.waitForSelector("section[data-wo]", { timeout: 60000 });
	await tidur(1500);
};
// Today's Shift 1 cell of the first block that has an input there.
const selHariIni = (h, shift = "Shift 1") => h.page.locator(`section[data-wo] input[data-key="${iso()}|${shift}"]`).first();
const garis = (h, sel) => h.page.locator(sel).first().evaluate((e) => { e.style.outline = "3px solid #e11d48"; e.style.outlineOffset = "3px"; });

// Statuses the floor recipes change, put back after the picture.
async function statusMesin(h, mesin, status, aksi) {
	const lama = await h.page.evaluate((m) => frappe.db.get_value("Workstation", m, "status").then((r) => r.message?.status), mesin);
	const r = await h.api("erp_internal.production_floor.set_status", { machine: mesin, status });
	if (!r.ok) throw new Error(`set_status ${mesin}: ${r.e}`);
	try {
		// Opened again rather than waiting for the push: a site without the socket.io process refreshes once a minute.
		await h.ke("/desk/production-floor");
		await lantai(h);
		await aksi();
	} finally {
		await h.api("erp_internal.production_floor.set_status", { machine: mesin, status: lama || "Idle" });
	}
}

// The Production Entry a recipe made through Daily Input, cancelled after the picture. Only that Work Order's: others may
// be working on the same site.
async function batalkanHasilBaru(h, work_order, sejak) {
	await h.tenang(2000);
	const nama = await h.daftar("Production Entry", { docstatus: 1, work_order, creation: [">=", sejak] }, { limit_page_length: 20 });
	for (const { name } of nama) await h.api("frappe.client.cancel", { doctype: "Production Entry", name });
}

const kartuPengaturan = async (h) => {
	await h.page.locator('[data-fieldname="password"] .section-head, .section-head').filter({ hasText: /Kata Sandi|Password/ }).first().click().catch(() => {});
	await tidur(800);
};

// Settings dialog from the user menu at the sidebar's foot.
async function pengaturan(h) {
	await h.page.locator(".erp-b-akun, .sidebar-user-button").locator("visible=true").first().click();
	await tidur(800);
	await h.page.getByText(/^(Pengaturan|Settings)$/).locator("visible=true").last().click();
	await h.page.locator(".modal.show .change-password-btn").waitFor({ state: "visible", timeout: 30000 });
	await tidur(1200);
}

// The small Change Password dialog, a new password typed in, never submitted.
async function ubahSandi(h) {
	await pengaturan(h);
	await h.page.locator(".modal.show .change-password-btn").first().click();
	const kotak = h.page.locator('.modal.show input[data-fieldname="new_password"]').last();
	await kotak.waitFor({ state: "visible", timeout: 15000 });
	await kotak.fill("rahasia-baru-123");
	await h.page.locator('.modal.show input[data-fieldname="logout_all_sessions"]').last().check().catch(() => {});
	await tidur(800);
}

// Beranda's account button: languages, settings, theme, log out.
async function menuAkun(h) {
	await h.page.locator(".erp-b-akun").click();
	await tidur(900);
}

// Beranda's layout (saved per user).
async function tampilan(h, nama) {
	await h.page.locator(".erp-b-pindah button").filter({ hasText: nama }).click();
	await tidur(2500);
}

// The Shift Calendar on January 2027, its first month.
async function kalender(h) {
	const judul = h.page.locator(".erp-js-judul");
	await judul.waitFor();
	for (let i = 0; i < 3 && !/Januari 2027/.test(await judul.innerText()); i++) {
		await h.page.locator(".erp-js button").filter({ hasText: "›" }).first().click();
		await h.tenang(1000);
	}
	await h.page.locator(".erp-js-kalender time").first().waitFor();
	await tidur(800);
}

// The list's Add button, which opens the small dialog.
async function tambah(h) {
	await h.page.locator(".page-actions .primary-action:visible").first().click();
	await h.page.locator(".modal.show").first().waitFor({ timeout: 15000 });
	await tidur(1500);
}

// Prices per Region with the first own price list open.
async function hargaDaerah(h) {
	await h.page.locator("button:visible", { hasText: "Harga Jual Contoh" }).first().waitFor();
	await h.tenang(3000); // the page still loads its price lists when the buttons appear
	await h.page.locator("button:visible", { hasText: "Harga Jual Contoh" }).first().click();
	await h.page.locator(".erp-hd-tabel tbody tr").first().waitFor();
	await tidur(1200);
}

// "Buat > ..." on the open form.
async function buatDari(h, method, doctype) {
	await h.page.evaluate((m) => frappe.model.open_mapped_doc({ method: m, frm: cur_frm }), method);
	await h.page.waitForFunction((d) => cur_frm?.doctype === d, doctype, { timeout: 30000 });
	await h.tenang(1500);
}

// The chat assistant with a faked answer: no key and no paid question needed. The switch is put in the page's boot data.
async function asisten(h, tanya, jawab, dokumen) {
	await h.page.route(/\/desk(\/|\?|$)/, async (route) => {
		const r = await route.fetch();
		const kunci = 'frappe._messages = frappe.boot["__messages"];';
		await route.fulfill({ response: r, body: (await r.text()).replace(kunci, `${kunci} frappe.boot.erp_asisten = { aktif: true, maks: 500 };`) });
	});
	await h.page.route("**/api/method/erp_internal.asisten.tanya", (r) => r.fulfill({ json: { message: { jawab: jawab.join("\n"), dokumen } } }));
	await h.ke("/desk/beranda");
	await h.page.locator(".erp-as-gelembung").click();
	await h.page.locator(".erp-as textarea").fill(tanya);
	await h.page.keyboard.press("Enter");
	await h.page.locator(".erp-as-assistant").nth(1).waitFor();
	await h.page.waitForSelector(".erp-as-pikir", { state: "detached" });
	await tidur(1000);
}

async function menuJudul(h) {
	await h.page.locator(".body-sidebar .sidebar-header").first().click();
	await tidur(900);
}

// A product the Missing Data report lists under `cek` (a row object with doctype/nama).
async function kurang(h, cek) {
	const company = await h.page.evaluate(() => frappe.defaults.get_default("company"));
	const rows = await h.dataLaporan("Missing Data", { company });
	return rows.find((r) => r.cek === cek && !String(r.nama).startsWith("LAT-")); // LAT-: the training script's own data
}

async function cetak(h, doctype, nama, format) {
	await h.page.route("**/api/method/erpnext.controllers.accounts_controller.get_missing_company_details*", (r) =>
		r.fulfill({ contentType: "application/json", body: '{"message": null}' })
	);
	await h.ke(`/desk/print/${encodeURIComponent(doctype)}/${encodeURIComponent(nama)}?format=${encodeURIComponent(format)}`);
	await h.page.waitForSelector(".print-format, iframe", { timeout: 30000 }).catch(() => {});
	await tidur(2500);
}

// --- recipes --------------------------------------------------------------------------------------------------------
// id → { ke(h), crop: CSS selector, bahasa: "en", lebar: px, tinggi: px, tepi: px around the crop, keluar: true (logged out) }
// Plan vs Actual with green, orange and red rows in the sample data.
const PER_WO = { from_date: iso(-8), to_date: iso(-2), group_by: "Work Order" };
const HASIL_REJECT = { docstatus: 1, reject_qty: [">", 0], item: ["like", "CTH-%"] };
const WO_JALAN = (h) => h.satu("Work Order", { status: "In Process", docstatus: 1, production_item: ["like", "CTH-%"] });
// A submitted, open Sales Order with a Seal Cap line (a child-table filter on the parent's list).
const SO_SEAL = (h) =>
	h.satu("Sales Order", [
		["Sales Order", "docstatus", "=", 1],
		["Sales Order", "status", "not in", ["Closed", "Completed"]],
		["Sales Order Item", "item_code", "like", "SEAL-CAP-%"],
	]);

const RESEP = {
	"op-01-login": { keluar: true, crop: ".page-card, .login-content, form.form-signin" },
	"op-02-login-versi": { keluar: true, crop: ".erp-versi" },
	"op-04-ganti-bahasa": { bahasa: "en", ke: menuAkun, area: { x: 760, y: 0, width: 680, height: 380 } },
	"op-05-pengaturan-profil": { ke: pengaturan, area: { x: 150, y: 28, width: 1140, height: 166 } },
	"op-06-ubah-sandi": { ke: ubahSandi, crop: ".modal.show .modal-content >> nth=-1", tepi: 0 },
	"op-08-beranda-produksi": {},
	"op-07-menu-kiri": { ke: inputHarian, area: { x: 0, y: 0, width: 276, height: 390 } },
	"op-20-input-harian": { ke: inputHarian },
	"op-21-kepala-kotak": { ke: inputHarian, crop: "section[data-wo]" },
	"op-49-pilih-mesin": {
		ke: async (h) => {
			await inputHarian(h);
			await h.page.locator(".erp-ih-alat .es-combobox.erp-ih-mesin, .erp-ih-alat button.erp-ih-mesin").first().click();
			await h.page.locator("[role=option]:visible").first().waitFor();
			await tidur(800);
		},
	},
	"op-22-minggu-filter": { ke: inputHarian, crop: ".erp-ih-alat, .erp-ih-kepala" },
	"op-23-teknisi": { ke: inputHarian, crop: ".erp-ih-info" },
	"op-24-ketik-angka": {
		ke: async (h) => {
			await inputHarian(h);
			const sel = selHariIni(h);
			await sel.click();
			await sel.fill("1.250");
			h.kembalikan = () => sel.evaluate((e) => { e.value = e.dataset.awal; }).catch(() => {});
		},
		crop: "section[data-wo]:has(input:focus)",
	},
	"op-25-total-naik": {
		ke: async (h) => {
			h.sejak = await h.page.evaluate(() => frappe.datetime.now_datetime());
			await inputHarian(h);
			const sel = selHariIni(h);
			await sel.click();
			await sel.fill("1.250");
			const blok = h.page.locator("section[data-wo]:has(input:focus)").first();
			const wo = await blok.getAttribute("data-wo");
			const total = h.page.locator(`section[data-wo="${wo}"] .erp-ih-semua`);
			const lama = await total.innerText();
			h.bersih = () => batalkanHasilBaru(h, wo, h.sejak);
			await h.page.keyboard.press("Tab");
			for (let i = 0; i < 60 && (await total.innerText()) === lama; i++) await tidur(500);
			if ((await total.innerText()) === lama) throw new Error("the total did not change");
			await tidur(800);
		},
		crop: "section[data-wo]:has(input:focus)",
	},
	"op-26-keterangan": {
		ke: async (h) => {
			await inputHarian(h);
			const ket = h.page.locator("section[data-wo] input.erp-ih-teks").first();
			await ket.click();
			await ket.fill("Ganti cetakan jam 10");
			h.kembalikan = () => ket.evaluate((e) => { e.value = e.dataset.awal; }).catch(() => {});
		},
		crop: "section[data-wo]:has(input:focus)",
	},
	"op-27-tambah-tanggal": {
		ke: async (h) => {
			await inputHarian(h);
			await h.page.locator(".erp-ih-tambah button").first().click();
			await tidur(800);
			await h.page.locator(".erp-ih-tambah input").first().click().catch(() => {});
			await tidur(800);
		},
	},
	"op-28-ganti-angka": {
		ke: async (h) => {
			await inputHarian(h);
			const sel = h.page.locator("section[data-wo] input.erp-ih-sel:not(.erp-ih-teks)");
			const n = await sel.count();
			let pakai = null;
			for (let i = 0; i < n && !pakai; i++) if ((await sel.nth(i).inputValue()).trim() && (await sel.nth(i).inputValue()).trim() !== "0") pakai = sel.nth(i);
			if (!pakai) throw new Error("no filled cell");
			await pakai.click();
			await pakai.fill("1.300");
			h.kembalikan = () => pakai.evaluate((e) => { e.value = e.dataset.awal; }).catch(() => {});
		},
		crop: "section[data-wo]:has(input:focus)",
	},
	"op-29-angka-garis-bawah": {
		ke: async (h) => {
			await inputHarian(h);
			let ada = await h.page.locator("a.erp-ih-tautan").count();
			if (!ada) {
				await h.page.getByRole("button", { name: /Minggu lalu|Previous week/ }).click().catch(() => h.page.locator(".erp-ih-alat button").first().click());
				await tidur(3000);
			}
			await h.page.locator("a.erp-ih-tautan").first().scrollIntoViewIfNeeded();
		},
		crop: "section[data-wo]:has(a.erp-ih-tautan)",
	},
	"op-30-pesan-tolak": {
		ke: async (h) => {
			await inputHarian(h);
			const sel = selHariIni(h);
			await sel.click();
			await sel.fill("12,5");
			await h.page.keyboard.press("Tab");
			await h.page.waitForSelector(".erp-ih-galat:not(:empty)", { timeout: 15000 });
			await sel.focus();
			await tidur(800);
			h.kembalikan = () => sel.evaluate((e) => { e.value = e.dataset.awal; }).catch(() => {});
		},
		crop: "section[data-wo]:has(.erp-ih-galat:not(:empty))",
		tinggi: 1000,
	},
	"op-37-cetak-excel": { ke: inputHarian, crop: ".erp-ih-alat" },
	"op-38-halaman-cetak": {
		ke: async (h) => {
			await inputHarian(h);
			const [jendela] = await Promise.all([
				h.page.context().waitForEvent("page", { timeout: 30000 }),
				h.page.locator("button").filter({ hasText: /^\s*(Cetak|Print)\s*$/ }).first().click(),
			]);
			await jendela.evaluate(() => { window.print = () => {}; }).catch(() => {});
			await jendela.waitForLoadState("load").catch(() => {});
			await tidur(2500);
			h.halaman = jendela;
		},
	},
	"op-16-panel-status": { ke: async (h) => { await lantai(h); await pilihMesin(h, "Mesin 02"); }, crop: ".lantai-host .panel" },
	"op-17-status-masalah": {
		ke: async (h) => {
			await lantai(h);
			h.statusLama = ["Mesin 05", "Problem"];
			h.setelahStatus = () => pilihMesin(h, "Mesin 05");
		},
	},
	"op-15-warna-lampu": {
		ke: async (h) => {
			await lantai(h);
			h.statusLama = ["Mesin 05", "Problem"];
			h.setelahStatus = async () => {
				for (let i = 0; i < 3; i++) await h.page.locator(".lantai-host .kamera button").first().click();
				await tidur(2500);
			};
		},
	},
	"op-10-lantai-produksi": { ke: lantai },
	"op-11-bar-atas": { ke: lantai, crop: ".lantai-host .bar" },
	"op-12-kartu-angka": { ke: lantai, crop: ".lantai-host .kpi" },
	"op-13-tabel-mesin": { ke: lantai, crop: ".lantai-host .tabel" },
	"op-14-perlu-perhatian": { ke: lantai, crop: ".lantai-host .perhatian" },
	"op-18-mesin-tidak-aktif": {
		ke: async (h) => {
			await lantai(h);
			await pilihMesin(h, "Mesin 01");
			await h.page.locator('.lantai-host .panel button[data-status="Production"]').click();
			await tidur(2500);
		},
		crop: ".lantai-host .panel",
	},
	"op-19-tombol-kamera": { ke: lantai, crop: ".lantai-host .kamera" },
	"op-31-hasil-produksi-daftar": {
		ke: async (h) => {
			await h.saring("Production Entry", { docstatus: 1, item: "CTH-BASKOM-40" });
		},
	},
	"op-32-form-hasil-atas": {
		ke: async (h) => {
			const wo = await WO_JALAN(h);
			await h.baru("Production Entry", { work_order: wo, shift: "Shift 1" });
			await h.nilai({ hours: 12, technician: "Yudi", good_qty: 0 });
		},
	},
	"op-33-tabel-reject": {
		ke: async (h) => {
			const wo = await WO_JALAN(h);
			await h.baru("Production Entry", { work_order: wo, shift: "Shift 1", good_qty: 0 }, "rejects", [{ reason: "Short Shot", qty: 35 }]);
			await h.page.locator('[data-fieldname="rejects"] .grid-row').first().scrollIntoViewIfNeeded();
			const kotak = h.page.locator('[data-fieldname="rejects"] .grid-body .grid-row').nth(1).locator('[data-fieldname="reason"]');
			await h.page.evaluate(() => cur_frm.add_child("rejects") && cur_frm.refresh_field("rejects"));
			await tidur(600);
			await kotak.click().catch(() => {});
			await tidur(1500);
			if (!(await h.page.locator("[role=option]:visible").count())) await h.page.locator('[data-fieldname="rejects"] .grid-row').nth(2).locator('.es-combobox, input[data-fieldname="reason"]').locator("visible=true").first().click().catch(() => {});
			await tidur(1500);
			// The training script's own reasons are not the factory's.
			await h.page.evaluate(() => document.querySelectorAll("[role=option]").forEach((e) => /^\s*LAT /.test(e.textContent) && (e.style.display = "none")));
		},
		crop: '.form-section:has([data-fieldname="rejects"])',
	},
	"op-34-hasil-terkirim": {
		ke: async (h) => h.form("Production Entry", await h.satu("Production Entry", HASIL_REJECT)),
	},
	"op-35-batalkan": {
		ke: async (h) => {
			await h.form("Production Entry", await h.satu("Production Entry", HASIL_REJECT));
			await garis(h, ".page-actions .primary-action:visible, .page-actions button:visible >> text=/Batalkan|Cancel/");
		},
	},
	"op-36-amendemen": {
		ke: async (h) => {
			const nama = await h.satu("Production Entry", { docstatus: 2 });
			if (!nama) throw new Error("no cancelled Production Entry");
			await h.form("Production Entry", nama);
		},
	},
	"op-41-perintah-produksi": { ke: async (h) => h.form("Work Order", await WO_JALAN(h)) },
	"op-42-catat-hasil": {
		ke: async (h) => {
			await h.form("Work Order", await WO_JALAN(h));
			await garis(h, ".page-actions button:visible >> text=/Catat Hasil|Record Output/");
		},
		crop: ".page-head:visible",
		tepi: 0,
	},
	"op-39-rva-filter": { ke: (h) => h.laporan("Plan vs Actual"), crop: ".page-form" },
	"op-40-rva-warna": { ke: (h) => h.laporan("Plan vs Actual", PER_WO), crop: ".report-wrapper, .datatable" },
	"op-45-kalender-shift": { ke: kalender, tinggi: 1180 },
	"op-09-kapasitas-lihat": { ke: async (h) => h.form("Machine Capacity", await h.satu("Machine Capacity", { item: "SEAL-CAP", workstation: "Mesin 04" })) },
	"op-43-ponsel-input": { lebar: 390, ke: inputHarian },
	"op-48-ponsel-lantai": {
		lebar: 390,
		ke: async (h) => {
			await lantai(h);
			await h.page.locator(".lantai-host .tabel h2, .lantai-host .tabel button, .lantai-host .tabel summary").first().click();
			await tidur(800);
			await pilihMesin(h, "Mesin 02");
		},
	},
	"adm-01-login": { keluar: true, crop: ".page-card, .login-content, form.form-signin" },
	"adm-02-ganti-bahasa": { bahasa: "en", ke: menuJudul, area: { x: 0, y: 0, width: 520, height: 420 } },
	"adm-100-menu-akun": { ke: menuAkun, area: { x: 760, y: 0, width: 680, height: 380 } },
	"adm-03-ubah-sandi": { ke: ubahSandi },
	"adm-91-beranda-alur": {
		ke: async (h) => {
			h.bersih = () => tampilan(h, "Kelompok"); // the layout everybody starts with
			await tampilan(h, "Alur Kerja");
		},
	},
	"adm-92-beranda-kelompok": {
		ke: async (h) => {
			h.bersih = () => tampilan(h, "Kelompok"); // the layout everybody starts with
			await tampilan(h, "Kelompok");
		},
	},
	"adm-93-cari-menu": {
		ke: async (h) => {
			await h.page.locator(".erp-b-cari input").fill("harga");
			await h.page.locator(".erp-b-hasil a").first().waitFor();
			await tidur(600);
		},
	},
	"adm-04-menu-kiri": { crop: ".body-sidebar", tepi: 0, tinggi: 1240 },
	"adm-94-data-pengaturan": { tinggi: 960 },
	"adm-99-asisten": {
		ke: (h) =>
			asisten(h, "Cara membuat harga khusus per daerah?", [
				"1. Buka [[region-prices]] di **Data & Pengaturan**.",
				"2. Klik **Daftar harga baru**, beri nama, misalnya Harga Bandung.",
				"3. Ketik harga yang berbeda di kolom **Harga di sini**, lalu tekan **Enter**.",
				"4. Klik **Pilih pelanggan**, pilih pelanggannya, lalu **Simpan**.",
				"Kotak yang kosong memakai harga normal.",
			]),
	},
	"adm-115-asisten-laporan": {
		ke: (h) =>
			asisten(
				h,
				"Berapa stok barang jadi sekarang?",
				["Stok barang jadi contoh di Gudang Barang Jadi:", "| Barang | Stok |", "|---|---:|", "| Ember 10 L | 1.250 |", "| Gayung | 750 |", "| Baskom 40 | 320 |", "Lengkapnya ada di [[Stock Balance]]."],
				[{ judul: "Stok barang jadi", token: "x".repeat(40) }]
			),
	},
	"adm-96-daftar-filter": {
		ke: async (h) => {
			// Oldest first: the sample orders, not the newest leftovers of other scripts.
			const balik = () => h.page.locator(".sort-selector .btn-order:visible").first().click();
			await balik();
			h.kembalikan = async () => {
				await h.page.keyboard.press("Escape");
				await balik();
				await h.tenang(1000);
			};
			await h.tenang(1500);
			await h.page.locator(".filter-selector .filter-button:visible, .filter-button:visible").first().click();
			await h.page.locator(".filter-popover:visible, .popover:visible").first().waitFor();
			await tidur(1000);
			await h.page.locator("[role=option]:visible").filter({ hasText: /^\s*Status\s*$/ }).first().click();
			await tidur(1200);
		},
	},
	"adm-101-barang-baru": { ke: tambah },
	"adm-95-dropdown-cari": {
		ke: async (h) => {
			await h.page.locator('.frappe-control[data-fieldname="customer"] .es-combobox, .frappe-control[data-fieldname="customer"] input').locator("visible=true").first().click();
			await h.page.locator("[role=option]:visible").first().waitFor();
			await h.page.keyboard.type("contoh");
			await tidur(2500);
		},
	},
	"adm-41-catatan-lampiran": {
		ke: async (h) => {
			const sup = await h.satu("Supplier", { disabled: 0, supplier_name: ["like", "PT Contoh%"] });
			await h.baru("Purchase Order", { supplier: sup, schedule_date: iso(7) }, "items", [{ item_code: "BB-SEAL-CAP", qty: 500, rate: 13500 }]);
			await h.simpan();
			await tidur(1500);
		},
	},
	"adm-42-lampirkan": {
		ke: async (h) => {
			const sup = await h.satu("Supplier", { disabled: 0, supplier_name: ["like", "PT Contoh%"] });
			await h.baru("Purchase Order", { supplier: sup, schedule_date: iso(7) }, "items", [{ item_code: "BB-SEAL-CAP", qty: 500, rate: 13500 }]);
			await h.simpan();
			await h.page.locator(".form-attachments .add-attachment-btn, .attachments-actions .add-attachment-btn, .add-attachment-btn").first().click();
			await h.page.locator(".modal.show").first().waitFor({ timeout: 15000 });
			await tidur(1500);
		},
	},
	"adm-43-cetak-po-beli": { ke: async (h) => cetak(h, "Purchase Order", (await h.satu("Purchase Order", { docstatus: 1, supplier_name: ["like", "PT Contoh%"] })) || (await h.satu("Purchase Order", { docstatus: 1 })), "PO Samuel Beli") },
	"adm-97-ekspor-daftar": {
		ke: async (h) => {
			await h.saring("Sales Order", { docstatus: 1, customer_name: ["like", "%Contoh%"] });
			for (const i of [0, 1]) await h.page.locator(".list-row-checkbox:visible").nth(i).check();
			await tidur(500);
			await h.page.locator(".actions-btn-group button:visible").first().click();
			await tidur(800);
		},
	},
	"adm-98-ekspor-laporan": {
		ke: async (h) => {
			await h.laporan("Sales List");
			await h.page.locator(".menu-btn-group button:visible").first().click();
			await tidur(800);
		},
	},
	"adm-12-daftar-barang": {
		ke: (h) => h.saring("Item", { name: ["in", ["CTH-GAYUNG", "CTH-EMBER-10L", "GAYUNG-LUMBA", "SEAL-CAP", "BB-SEAL-CAP", "Karung", "Plastik 35x50", "PIGMEN"]] }),
	},
	"adm-13-template": { ke: async (h) => { await h.page.locator('[data-fieldname="attributes"]').first().scrollIntoViewIfNeeded().catch(() => {}); await tidur(800); } },
	"adm-14-varian": { ke: (h) => h.saring("Item", { variant_of: "GAYUNG-LUMBA" }) },
	"adm-15-varian-seal-cap": {
		ke: async (h) => {
			await h.page.evaluate(() => erpnext.item.show_single_variant_dialog(cur_frm));
			await h.page.locator(".modal.show").first().waitFor({ timeout: 15000 });
			await tidur(1500);
		},
	},
	"adm-16-tabel-packing": {
		ke: async (h) => {
			const nama = (await h.satu("Item", { name: "SEAL-CAP-MHG-CKM" })) || (await h.satu("Item", { variant_of: "SEAL-CAP" }));
			await h.form("Item", nama);
			await h.page.locator('[data-fieldname="erp_kemasan"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(1000);
		},
	},
	"adm-17-barang-kemasan": {},
	"adm-18-pigmen-template": {},
	"adm-19-pigmen-baru": {
		ke: async (h) => {
			await h.page.evaluate(() => erpnext.item.show_single_variant_dialog(cur_frm));
			await h.page.locator(".modal.show").first().waitFor({ timeout: 15000 });
			await tidur(1000);
			await h.page.locator('.modal.show input[data-fieldname="Warna"], .modal.show [data-fieldname="Warna"] input').first().fill("Orange").catch(() => {});
			await tidur(1200);
		},
	},
	"adm-20-pigmen-catatan": {
		ke: async (h) => {
			await h.form("Item", "PIGMEN-CKM");
			await tidur(2000);
		},
	},
	"adm-22-merek": {},
	"adm-23-catatan-barang": {
		ke: async (h) => {
			const r = (await kurang(h, "kemasan")) || (await kurang(h, "harga"));
			if (!r) throw new Error("Missing Data lists no product");
			await h.form("Item", r.nama);
			await tidur(1500);
		},
	},
	"adm-102-harga-barang-baru": {
		ke: async (h) => {
			await h.saring("Item Price", { price_list: "Harga Pola 2026" });
			await tambah(h);
			for (const [k, v] of Object.entries({ price_list: "Harga Pola 2026", item_code: "CTH-GAYUNG", price_list_rate: 8500 })) {
				await h.page.evaluate(([k, v]) => { cur_dialog.set_value(k, v); }, [k, v]);
				await tidur(1500);
			}
			await h.page.locator(".modal.show .modal-title").first().click(); // closes the open item list
			await tidur(800);
		},
	},
	"adm-21-harga-barang": {
		ke: async (h) => {
			const daftar = await h.page.evaluate(() => frappe.db.get_single_value("Selling Settings", "selling_price_list"));
			await h.page.evaluate((d) => frappe.set_route("List", "Item Price", { price_list: d }), daftar);
			await h.tenang(2000);
		},
	},
	"adm-103-harga-daerah": { ke: hargaDaerah },
	"adm-104-pilih-pelanggan": {
		ke: async (h) => {
			await hargaDaerah(h);
			await h.page.locator(".erp-hd button").filter({ hasText: /Pilih pelanggan/ }).first().click();
			await h.page.locator(".modal.show").first().waitFor();
			await tidur(1500);
		},
	},
	"adm-24-mesin": { ke: (h) => h.klikTeks(".form-tabs .nav-link", /^\s*(Rincian|Detail|Details)\s*$/) },
	"adm-25-mesin-nonaktif": { ke: (h) => h.klikTeks(".form-tabs .nav-link", /^\s*(Rincian|Detail|Details)\s*$/) },
	"adm-26-kapasitas": { ke: async (h) => h.form("Machine Capacity", await h.satu("Machine Capacity", { item: "SEAL-CAP", workstation: "Mesin 04" })) },
	"adm-27-hasil-hitungan": {
		ke: async (h) => {
			await h.form("Machine Capacity", await h.satu("Machine Capacity", { item: "SEAL-CAP", workstation: "Mesin 04" }));
			// The computed fields sit in a section further down (collapsed when the form opens).
			const kepala = h.page.locator(".section-head").filter({ hasText: /Hasil hitungan|Computed|Results/i }).first();
			if (await kepala.count()) {
				if (await kepala.evaluate((e) => e.classList.contains("collapsed"))) await kepala.click();
				await kepala.evaluate((e) => e.scrollIntoView({ block: "start" }));
			} else await h.page.locator('[data-fieldname="pcs_per_hour"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(1000);
		},
	},
	"adm-28-buat-bom": {
		ke: async (h) => {
			await h.form("Machine Capacity", await h.satu("Machine Capacity", { item: "SEAL-CAP", workstation: "Mesin 04" }));
			// The answer is a toast (show_alert) that leaves after a few seconds: shoot as soon as it shows.
			const [jawab] = await Promise.all([
				h.page.waitForResponse((r) => r.url().includes("buat_bom_kapasitas"), { timeout: 180000 }),
				h.page.locator(".page-actions button:visible").filter({ hasText: /Buat Resep Produk|Make BOMs/ }).first().click(),
			]);
			if (!jawab.ok()) throw new Error(`Make BOMs answered ${jawab.status()}`);
			await tidur(700);
		},
	},
	"adm-29-isi-bom": {
		ke: async (h) => {
			const bom = await h.satu("BOM", { item: ["like", "SEAL-CAP-%"], is_default: 1, is_active: 1, docstatus: 1 });
			await h.form("BOM", bom);
			await h.page.locator('[data-fieldname="items"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(800);
		},
	},
	"adm-30-impor-kapasitas": {
		ke: async (h) => {
			const csv = join(tmpdir(), "kapasitas-seal-cap.csv");
			writeFileSync(csv, 'Kode Barang,Mesin,Cycle Time,Cavity,Berat,Runner,Bahan\nSEAL-CAP,Mesin 04,14,20,"0,88",0,BB-SEAL-CAP\nSEAL-CAP,Mesin 14,15,20,"0,88",0,BB-SEAL-CAP\n');
			const p = h.page;
			await p.waitForSelector(".list-row-container", { timeout: 30000 }).catch(() => {});
			await p.locator(".page-actions button:visible").filter({ hasText: /Impor dari Excel|Import from Excel/ }).first().click();
			await p.locator(".modal.show").first().waitFor({ state: "visible", timeout: 15000 });
			await tidur(800);
			await p.locator('.modal.show [data-fieldname="berkas"] button').first().click();
			const unggah = p.locator(".modal.show .btn-file-upload").filter({ hasText: /Perangkat Saya|My Device/ }).last();
			await unggah.waitFor({ state: "visible", timeout: 15000 });
			const [pemilih] = await Promise.all([p.waitForEvent("filechooser"), unggah.click()]);
			await pemilih.setFiles(csv);
			await tidur(1200);
			await p.locator(".modal.show .btn-modal-primary").last().click();
			await p.waitForFunction(() => document.querySelectorAll(".modal.show").length === 1, null, { timeout: 30000 }).catch(() => {});
			await tidur(1000);
			await p.locator(".modal.show .btn-modal-primary").first().click();
			await p.locator('.modal.show [data-fieldname="hasil"] table').first().waitFor({ state: "visible", timeout: 60000 });
			await tidur(1000);
			const berkas = await h.satu("File", { file_name: ["like", "kapasitas-seal-cap%.csv"] });
			if (berkas) h.jejak.push(["File", berkas]);
		},
		crop: ".modal.show .modal-dialog",
	},
	"adm-31-alasan-reject": { ke: (h) => h.saring("Reject Reason", { name: ["not like", "LAT%"] }) },
	"adm-33-stok-awal-kepala": {
		ke: async (h) => {
			await h.baru("Stock Reconciliation", { purpose: "Opening Stock", set_posting_time: 1, posting_date: iso(-1) });
		},
	},
	"adm-34-stok-awal-item": {
		ke: async (h) => {
			const gudang = await h.satu("Warehouse", { warehouse_name: "Gudang Bahan Baku" });
			await h.baru("Stock Reconciliation", { purpose: "Opening Stock", set_posting_time: 1, posting_date: iso(-1) }, "items", [
				{ item_code: "BB-SEAL-CAP", warehouse: gudang, qty: 500, valuation_rate: 13500 },
				{ item_code: "Karung", warehouse: gudang, qty: 200, valuation_rate: 3500 },
			]);
			await h.page.locator('[data-fieldname="items"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(800);
		},
	},
	"adm-35-saldo-stok": {
		ke: async (h) => h.laporan("Stock Balance", { warehouse: await h.satu("Warehouse", { warehouse_name: "Gudang Bahan Baku" }) }),
	},
	"adm-36-kartu-stok": { ke: (h) => h.laporan("Stock Ledger", { item_code: "BB-SEAL-CAP", from_date: iso(-60), to_date: iso() }) },
	"adm-64-nota-penerimaan": {
		ke: async (h) => {
			const gudang = await h.satu("Warehouse", { warehouse_name: "Gudang Bahan Baku" });
			const pig = await h.satu("Item", { variant_of: "PIGMEN", disabled: 0 });
			await h.baru("Stock Entry", { stock_entry_type: "Material Receipt", to_warehouse: gudang }, "items", [
				{ item_code: "BB-SEAL-CAP", qty: 100 },
				{ item_code: pig, qty: 500 },
				{ item_code: "Plastik 35x50", qty: 100 },
				{ item_code: "Karung", qty: 50 },
			]);
		},
	},
	"adm-65-kartu-stok-masuk": {
		ke: async (h) => {
			const se = await h.satu("Stock Entry", { docstatus: 1, purpose: "Material Receipt", posting_date: ["<", iso(-14)] });
			await h.laporan("Stock Ledger", { voucher_no: se, from_date: iso(-90), to_date: iso() });
		},
	},
	"adm-105-kirim-pluit": {
		ke: async (h) => {
			await h.page.locator("button:visible").filter({ hasText: "Kirim ke Gudang Pluit" }).first().click();
			await h.page.waitForFunction(() => cur_frm?.doctype === "Stock Entry" && cur_frm.is_new(), null, { timeout: 30000 });
			await tidur(1500);
			await h.baris("items", [{ item_code: "CTH-GAYUNG", qty: 50 }]);
			await h.tenang(1200);
		},
	},
	"adm-66-transfer-barang": {
		ke: async (h) => {
			// The book's example: goods back from Pluit to the factory.
			const dari = await h.satu("Warehouse", { warehouse_name: "Gudang Pluit" });
			const ke = await h.satu("Warehouse", { warehouse_name: "Gudang Barang Jadi" });
			await h.baru("Stock Entry", { stock_entry_type: "Material Transfer", from_warehouse: dari, to_warehouse: ke }, "items", [{ item_code: "CTH-GAYUNG", qty: 50 }]);
		},
	},
	"adm-37-stok-opname": {
		ke: async (h) => {
			const gudang = await h.satu("Warehouse", { warehouse_name: "Gudang Barang Jadi" });
			const item = (await h.page.evaluate((g) => frappe.db.get_list("Bin", { filters: { warehouse: g, actual_qty: [">", 0] }, fields: ["item_code", "actual_qty"], limit: 1 }), gudang))[0];
			await h.baru("Stock Reconciliation", { purpose: "Stock Reconciliation" }, "items", [
				{ item_code: item?.item_code || "CTH-GAYUNG", warehouse: gudang, qty: Math.max(0, (item?.actual_qty || 100) - 5) },
			]);
			await h.page.locator('[data-fieldname="items"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(800);
		},
	},
	"adm-39-pemasok": {
		ke: async (h) => {
			await h.saring("Supplier", {});
			await tambah(h);
			await h.page.evaluate(() => { cur_dialog.set_value("supplier_name", "PT Biji Plastik Nusantara"); });
			await tidur(1200);
		},
	},
	"adm-40-po-isi": {
		ke: async (h) => {
			const sup = await h.satu("Supplier", { disabled: 0, supplier_name: ["like", "PT Contoh%"] });
			const pig = await h.satu("Item", { variant_of: "PIGMEN", disabled: 0 });
			await h.baru("Purchase Order", { supplier: sup, schedule_date: iso(7) }, "items", [
				{ item_code: "BB-SEAL-CAP", qty: 500, rate: 13500 },
				{ item_code: pig, qty: 2, uom: "Kg", rate: 350000 },
			]);
		},
	},
	"adm-44-penerimaan": {
		ke: async (h) => {
			await h.form("Purchase Receipt", await h.satu("Purchase Receipt", { docstatus: 1, supplier: ["like", "%Contoh%"] }));
			await h.page.locator('[data-fieldname="items"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(800);
		},
	},
	"adm-106-pelanggan-baru": { ke: tambah },
	"adm-48-so-baru": {
		ke: async (h) => {
			await h.baru("Sales Order", { customer: "Toko Contoh Sejahtera", delivery_date: iso(14) }, "items", [{ item_code: "CTH-GAYUNG", qty: 500 }]);
		},
	},
	"adm-49-so-harga-nol": {
		ke: async (h) => {
			await h.baru("Sales Order", { customer: "Toko Contoh Sejahtera", delivery_date: iso(14) }, "items", [
				{ item_code: "CTH-GAYUNG", qty: 500 },
				{ item_code: "GAYUNG-LUMBA-SFT-CMP", qty: 100 }, // no price in any list
			]);
			await tidur(2000);
		},
	},
	"adm-50-so-seal-cap": {
		ke: async (h) => {
			const item = (await h.satu("Item", { name: "SEAL-CAP-MHG-CKM", disabled: 0 })) || (await h.satu("Item", { variant_of: "SEAL-CAP", disabled: 0 }));
			await h.baru("Sales Order", { customer: "PT. Empat Putra Pangestu", delivery_date: iso(14) }, "items", [{ item_code: item, qty: 20000, erp_mesin: "Mesin 04" }]);
			await tidur(2500);
			await h.page.locator('[data-fieldname="items"]').first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(800);
		},
		crop: '.frappe-control[data-fieldname="items"]',
	},
	"adm-52-cetak-so": { ke: async (h) => cetak(h, "Sales Order", await SO_SEAL(h), "PO Samuel") },
	"adm-67-surat-jalan": {
		ke: async (h) => {
			const pluit = await h.satu("Warehouse", { warehouse_name: "Gudang Pluit" });
			await h.baru("Delivery Note", { customer: "Toko Contoh Sejahtera", set_warehouse: pluit }, "items", [{ item_code: "CTH-EMBER-10L", qty: 5 }]);
		},
	},
	"adm-68-surat-jalan-ttd": {
		ke: async (h) => {
			const dn = await h.page.evaluate(async () => {
				const r = await frappe.db.get_list("Delivery Note", { filters: { docstatus: 1 }, fields: ["name"], order_by: "creation desc", limit: 20 });
				for (const { name } of r) {
					const n = await frappe.db.count("File", { filters: { attached_to_doctype: "Delivery Note", attached_to_name: name } });
					if (!n) return name;
				}
				return null;
			});
			if (!dn) throw new Error("every submitted Delivery Note has an attachment");
			await h.form("Delivery Note", dn);
		},
	},
	"adm-107-kirim-sebagian": {
		ke: async (h) => {
			// A first partial delivery of a sample order (cancelled after the picture), then the second one shows the rest.
			const buat = "erpnext.selling.doctype.sales_order.sales_order.make_delivery_note";
			const so = await h.satu("Sales Order", { docstatus: 1, customer_name: ["like", "%Contoh%"], per_delivered: 0, status: ["not in", ["Closed", "Completed"]] });
			const sj = await h.api(buat, { source_name: so });
			if (!sj.ok) throw new Error(sj.e);
			const gudang = await h.satu("Warehouse", { name: ["like", "Gudang Barang Jadi%"], is_group: 0 });
			sj.x.set_warehouse = gudang;
			for (const r of sj.x.items) Object.assign(r, { qty: Math.ceil(r.qty / 3), warehouse: gudang });
			const draf = await h.api("frappe.client.insert", { doc: sj.x });
			if (!draf.ok) throw new Error(draf.e);
			h.bersih = () => h.api("frappe.client.cancel", { doctype: "Delivery Note", name: draf.x.name });
			const kirim = await h.api("frappe.client.submit", { doc: draf.x });
			if (!kirim.ok) {
				h.bersih = null;
				h.jejak.push(["Delivery Note", draf.x.name]);
				throw new Error(kirim.e);
			}
			await h.form("Sales Order", so);
			await buatDari(h, buat, "Delivery Note");
		},
	},
	"adm-53-faktur-jual": { ke: async (h) => h.form("Sales Invoice", await h.satu("Sales Invoice", { docstatus: 1 })) },
	"adm-108-pembayaran": {
		tinggi: 1400,
		ke: async (h) => {
			const inv = await h.satu("Sales Invoice", { docstatus: 1, outstanding_amount: [">", 0] });
			await h.form("Sales Invoice", inv);
			await h.page.evaluate(() => cur_frm.cscript.make_payment_entry());
			await h.page.waitForFunction(() => cur_frm?.doctype === "Payment Entry", null, { timeout: 30000 });
			await h.tenang(1500);
			await h.page.locator('[data-fieldname="paid_amount"]').first().evaluate((e) => e.scrollIntoView({ block: "start" }));
			await tidur(800);
		},
	},
	"adm-109-daftar-penjualan": { lebar: 1920, tinggi: 700, ke: (h) => h.laporan("Sales List") },
	"adm-116-laporan-po": { lebar: 1920, tinggi: 700, ke: (h) => h.laporan("Order Progress", { dari: "2026-01-01" }) },
	"adm-117-buku-stok": {
		ke: async (h) => h.laporan("Stock Sheet", { dari: "2026-10-01", gudang: await h.satu("Warehouse", { warehouse_name: "Gudang Barang Jadi" }), item_code: ["CTH-BASKOM-40"] }),
	},
	"adm-55-wo-dari-so": {
		ke: async (h) => {
			// A sample order that still has something to make.
			const r = await h.api("frappe.client.get_list", { doctype: "Sales Order", filters: { docstatus: 1, customer_name: ["like", "%Contoh%"], status: ["not in", ["Closed", "Completed"]] }, limit_page_length: 20 });
			let so;
			for (const { name } of r.x) {
				const sisa = await h.api("erpnext.selling.doctype.sales_order.sales_order.get_work_order_items", { sales_order: name });
				if (sisa.ok && sisa.x?.length) so = name;
			}
			if (!so) throw new Error("every sample order already has its Work Orders");
			await h.form("Sales Order", so);
			await h.page.evaluate(() => cur_frm.cscript.make_work_order());
			await h.page.locator(".modal.show").first().waitFor({ timeout: 20000 });
			await tidur(1500);
		},
	},
	"adm-56-wo-mesin": { ke: async (h) => h.form("Work Order", await h.satu("Work Order", { production_item: ["like", "SEAL-CAP-%"], docstatus: 1, erp_mesin: "Mesin 04" })) },
	"adm-57-wo-pilih-mesin": {
		ke: async (h) => {
			await h.baru("Work Order", { production_item: "CTH-GAYUNG" });
			await tidur(1500);
			await h.page.locator('input[data-fieldname="erp_mesin"]').first().click();
			await tidur(2000);
		},
	},
	"adm-58-wo-catatan": {
		ke: async (h) => {
			const r = await kurang(h, "kemasan");
			if (!r) throw new Error("no product without packing");
			let item = r.nama;
			const varian = await h.satu("Item", { variant_of: r.nama, disabled: 0 });
			if (varian) item = varian;
			await h.baru("Work Order", { production_item: item });
			await tidur(2500);
		},
	},
	"adm-62-wo-status": {
		ke: async (h) => {
			await h.form("Work Order", await WO_JALAN(h));
			await h.page.locator(".page-actions .btn-group button, .inner-group-button button").filter({ hasText: /^\s*Status\s*$/ }).first().click();
			await tidur(1000);
		},
	},
	"adm-59-lantai-produksi": {
		ke: async (h) => {
			await lantai(h);
			await h.page.locator(".lantai-host .perhatian li[data-mesin]").first().click();
			await tidur(2500);
		},
	},
	"adm-60-input-harian-admin": { ke: inputHarian },
	"adm-61-rencana-aktual": { ke: (h) => h.laporan("Plan vs Actual") },
	"adm-110-kalender-shift": { ke: kalender, tinggi: 1180 },
	"adm-111-ubah-tanggal-shift": {
		ke: async (h) => {
			await kalender(h);
			await h.page.locator(".erp-js-ubah").nth(11).click();
			await h.page.locator('.modal.show input[data-fieldname="note"]').waitFor();
			await tidur(1000);
		},
	},
	"adm-70-catatan-biaya": {
		ke: async (h) => {
			await h.baru("Expense Entry", { posting_date: iso(), category: "Listrik", amount: 2500000, repeat: "Once" });
			await h.page.locator('.frappe-control[data-fieldname="repeat"] .es-combobox:visible').first().click();
			await tidur(800);
		},
	},
	"adm-71-gaji-operator": { ke: async (h) => h.form("Expense Entry", await h.satu("Expense Entry", { docstatus: 1, category: "Gaji Operator" })) },
	"adm-72-biaya-bulanan": { ke: (h) => h.laporan("Monthly Expenses") },
	"adm-75-siap-order": {
		lebar: 1920,
		ke: async (h) => {
			await h.laporan("Order Readiness");
			// The buckets only: one screen with several statuses.
			await h.page.locator(".dt-filter:not([disabled]):visible").first().pressSequentially("EMBER");
			await h.page.keyboard.press("Enter");
			await tidur(2000);
		},
	},
	"adm-79-lama-produksi": {
		ke: async (h) => {
			await h.baru("Item Lead Time", { item_code: "CTH-GAYUNG" });
			await h.nilai({ capacity_per_day: 5000, buffer_time: 1 });
		},
	},
	"adm-76-perkiraan": {
		ke: async (h) => {
			const bulan = new Date();
			bulan.setMonth(bulan.getMonth() + 1, 1);
			// A draft monthly forecast (deleted after the picture), then our "Fill from History" button.
			await h.baru("Sales Forecast", {
				from_date: lokal(bulan),
				frequency: "Monthly",
				demand_number: 1,
				parent_warehouse: await h.satu("Warehouse", { is_group: 1 }),
			});
			await h.page.evaluate(async () => {
				for (const item of ["CTH-GAYUNG", "CTH-EMBER-10L", "CTH-BASKOM-40"]) cur_frm.add_child("selected_items", { item_code: item });
				cur_frm.refresh_field("selected_items");
			});
			if (!(await h.simpan())) throw new Error("the Sales Forecast did not save");
			await h.klikTeks(".page-actions button:visible", /Isi dari Riwayat|Fill from History/);
			await h.page.locator(".modal.show .msgprint").first().waitFor({ timeout: 60000 });
			await tidur(1200);
		},
	},
	"adm-112-impor-pilih": {
		ke: async (h) => {
			await h.page.locator('.erp-ie-kartu[data-jenis]').filter({ hasText: "Harga jual" }).first().click();
			await tidur(1000);
		},
	},
	"adm-113-impor-hasil": {
		ke: async (h) => {
			const p = h.page;
			await p.locator('.erp-ie-kartu[data-jenis="customer"]').click();
			const csv = join(tmpdir(), "pelanggan.csv");
			// One new customer, one that is already there, one refused (an address without its city).
			writeFileSync(csv, "Nama Pelanggan,Telepon,Alamat,Kota,Daftar Harga\nToko Maju Jaya,0215550101,Jl. Melati 5,Jakarta,\nToko Contoh Sejahtera,,,,\nToko Sinar Baru,,Jl. Kenanga 8,,\n");
			await p.locator(".erp-ie-langkah button").filter({ hasText: /Pilih file/ }).first().click();
			await p.locator('.modal.show input[type="file"]').first().setInputFiles(csv);
			await p.locator(".modal.show .btn-modal-primary").click();
			await p.locator(".erp-ie .erp-hd-tabel tbody tr").first().waitFor({ timeout: 60000 });
			await tidur(1200);
			await p.locator(".erp-ie .erp-hd-tabel").first().evaluate((e) => e.scrollIntoView({ block: "center" }));
			await tidur(600);
			// The uploaded file goes away with the picture.
			const berkas = await h.satu("File", { file_name: ["like", "pelanggan%.csv"] });
			if (berkas) h.jejak.push(["File", berkas]);
		},
	},
	"adm-07-pengguna-baru": {
		ke: async (h) => {
			await h.saring("User", {});
			await tambah(h);
			await h.page.evaluate(async () => {
				await cur_dialog.set_value("email", "budi@example.com");
				await cur_dialog.set_value("first_name", "Budi");
				await cur_dialog.set_value("new_password", "contoh-saja-123"); // dots on the screen, never saved
			});
			await tidur(1200);
		},
	},
	"adm-08-profil-modul": {
		ke: async (h) => {
			// Admin sees only Role Profiles on this tab; the Module Profile follows it (pengguna.profil_modul).
			await h.form("User", h.akun["operator@example.com"]);
			await h.page.locator(".form-tabs:visible .nav-link").nth(1).click();
			await tidur(1200);
		},
	},
	"adm-09-sandi-diaktifkan": {
		ke: async (h) => {
			await h.form("User", h.akun["operator@example.com"]);
			await kartuPengaturan(h);
		},
	},
	"adm-51-perbarui-item": {
		ke: async (h) => {
			await h.form("Sales Order", await h.satu("Sales Order", { docstatus: 1, customer_name: ["like", "%Contoh%"], status: ["not in", ["Closed", "Completed"]] }));
			await h.klikTeks(".page-actions button:visible, .form-inner-toolbar button:visible", /Ubah Barang|Update Items/);
			await h.page.locator(".modal.show").first().waitFor({ timeout: 15000 });
			await tidur(1500);
		},
	},
	"adm-85-batalkan-amendemen": { ke: async (h) => h.form("Expense Entry", await h.satu("Expense Entry", { docstatus: 2 })) },
	"adm-73-data-belum-lengkap": { ke: (h) => h.laporan("Missing Data") },
	"adm-74-tautan-perbaiki": {
		ke: async (h) => {
			await h.laporan("Missing Data");
			await h.page.locator("a.erp-perbaiki").filter({ hasText: /Tambah harga jual|Add a selling price/ }).first().click();
			await h.page.locator('.modal.show .frappe-control[data-fieldname="price_list_rate"]').waitFor();
			await tidur(2000);
		},
	},
	"adm-69-dokumen-tanpa-lampiran": { ke: (h) => h.laporan("Missing Documents") },
	"adm-114-sa-menu": {
		ke: async (h) => {
			// Beranda has no side menu: any list has.
			await h.saring("Item", {});
			await h.page.locator(".body-sidebar").getByText("Super Admin", { exact: true }).last().click();
			await tidur(1000);
		},
		crop: ".body-sidebar",
		tepi: 0,
	},
	"adm-32-gudang": {
		ke: async (h) => {
			await h.klikTeks(".tree-link", /All Warehouses/);
			await h.tenang(1500);
		},
	},
	"adm-90-sa-profil-peran": {
		ke: async (h) => {
			// The New User dialog (setup.TATA_FORM puts Role Profile in it), never saved.
			await h.page.evaluate(() => frappe.new_doc("User"));
			await h.page.locator(".modal.show").first().waitFor({ timeout: 15000 });
			await tidur(800);
			await h.page.locator('.modal.show input[data-fieldname="email"]').fill("contoh.baru@example.com").catch(() => {});
			await h.page.locator('.modal.show input[data-fieldname="first_name"]').fill("Contoh").catch(() => {});
			await h.page.locator('.modal.show [data-fieldname="role_profiles"] input, .modal.show input[data-fieldname="role_profile_name"]').first().click();
			await tidur(2000);
		},
	},
	"adm-88-sa-selesai": {
		ke: async (h) => {
			await h.form("Work Order", await WO_JALAN(h));
			await garis(h, ".page-actions button:visible >> text=/^\\s*(Selesai|Finish)\\s*$/").catch(() => {});
		},
	},
};

// --- run ------------------------------------------------------------------------------------------------------------
if (!SANDI) {
	console.error("Set ERP_SANDI to the sample users' password (SAMPLE_PASSWORD in the bench's .env).");
	process.exit(2);
}
mkdirSync(GAMBAR, { recursive: true });
const PILIH = process.argv.slice(2);
const pilihan = SHOTS.filter((s) => !PILIH.length || PILIH.some((p) => s.id === p || s.id.startsWith(p)));

const browser = await chromium.launch();
const gagal = [];
const bahasaAsli = {}; // user → language before the run
const akun = {}; // shot-list user → the account that logs in

async function masuk(context, user) {
	for (const u of [akun[user], user].filter(Boolean)) {
		const r = await context.request.post(`${URL}/api/method/login`, { form: { usr: u, pwd: SANDI } });
		if (r.ok()) {
			akun[user] = u;
			return u;
		}
	}
	throw new Error(`login as ${user} failed`);
}

for (const shot of pilihan) {
	const r = RESEP[shot.id] || {};
	const crop = Boolean(r.crop || r.area);
	const context = await browser.newContext({
		viewport: { width: r.lebar || 1440, height: r.tinggi || (r.lebar && r.lebar < 500 ? 844 : 900) },
		deviceScaleFactor: crop || (r.lebar && r.lebar < 500) ? 2 : 1,
	});
	const page = await context.newPage();
	page.on("dialog", (d) => (d.type() === "beforeunload" ? d.accept() : d.dismiss()).catch(() => {}));
	const jejak = [];
	const h = alat(page, jejak);
	h.akun = new Proxy({}, { get: (_, k) => akun[k] || k });
	try {
		const user = await masuk(context, shot.user);
		// Frappe can answer 500 right after a login (two writes to the same user row): a reload cures it.
		for (let i = 0; i < 3 && (await page.goto(`${URL}/desk`)).status() >= 500; i++) await tidur(1500);
		await h.tenang(800);
		if (!(user in bahasaAsli)) bahasaAsli[user] = await page.evaluate(() => frappe.boot.lang || "en");
		const mau = r.bahasa || "id";
		if ((await page.evaluate(() => frappe.boot.lang)) !== mau) {
			const g = await h.api("erp_internal.bahasa.ganti", { lang: mau });
			if (!g.ok) throw new Error(`language: ${g.e}`);
		}
		if (r.keluar) {
			await h.api("logout");
			await context.clearCookies();
		}
		await h.ke(shot.url);
		if (r.ke) await r.ke(h);
		if (!r.keluar && !h.halaman && (await page.evaluate(() => frappe.boot.lang)) !== mau) throw new Error("another session switched this user's language: take it again");
		const potret = async () => {
			const p = h.halaman || page;
			if (r.area) await p.screenshot({ path: join(GAMBAR, `${shot.id}.png`), clip: r.area });
			else if (crop && !h.halaman) {
				const loc = p.locator(r.crop).first();
				await loc.waitFor({ state: "visible", timeout: 15000 });
				const k = await loc.boundingBox();
				const v = p.viewportSize();
				const pad = r.tepi ?? 12;
				const x = Math.max(0, k.x - pad);
				const y = Math.max(0, k.y - pad);
				await p.screenshot({ path: join(GAMBAR, `${shot.id}.png`), clip: { x, y, width: Math.min(v.width - x, k.width + 2 * pad), height: Math.min(v.height - y, k.height + 2 * pad) } });
			} else await p.screenshot({ path: join(GAMBAR, `${shot.id}.png`) });
		};
		if (h.statusLama)
			await statusMesin(h, h.statusLama[0], h.statusLama[1], async () => {
				if (h.setelahStatus) await h.setelahStatus();
				await potret();
			});
		else await potret();
		console.log(`ok   ${shot.id}`);
	} catch (e) {
		// What the screen showed when it failed, for the next fix (outside the repo).
		await (h.halaman || page).screenshot({ path: join(tmpdir(), `manual-gagal-${shot.id}.png`) }).catch(() => {});
		gagal.push(`${shot.id}: ${String(e.message || e).split("\n")[0]}`);
		console.log(`fail ${shot.id}: ${String(e.message || e).split("\n")[0]}`);
	} finally {
		if (h.kembalikan) await h.kembalikan().catch(() => {});
		// A list keeps its filters for the user's next visit: clear them.
		await page.evaluate(() => frappe.get_route()?.[0] === "List" && cur_list.filter_area.clear()).then(() => h.tenang(800)).catch(() => {});
		if (h.bersih) await h.bersih().catch(() => {});
		for (const [dt, nama] of jejak.reverse()) {
			const d = await h.api("frappe.client.delete", { doctype: dt, name: nama });
			if (!d.ok) gagal.push(`${shot.id}: could not delete ${dt} ${nama}: ${d.e}`);
		}
		await context.close();
	}
}

// Each user's language back as it was.
for (const [user, lang] of Object.entries(bahasaAsli)) {
	const context = await browser.newContext();
	const page = await context.newPage();
	try {
		await context.request.post(`${URL}/api/method/login`, { form: { usr: user, pwd: SANDI } });
		await page.goto(`${URL}/desk`);
		await page.waitForLoadState("networkidle");
		await page.evaluate((l) => frappe.xcall("erp_internal.bahasa.ganti", { lang: l }), lang);
	} catch (e) {
		gagal.push(`language of ${user} not restored: ${e.message}`);
	}
	await context.close();
}

await browser.close();
console.log(`manual_gambar: ${pilihan.length - gagal.filter((g) => !g.includes("delete") && !g.startsWith("language")).length}/${pilihan.length} pictures in ${GAMBAR}`);
if (gagal.length) {
	console.error(gagal.join("\n"));
	process.exit(1);
}
