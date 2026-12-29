// Shift Calendar (page `shift-calendar`, Samuel 2026-12-28): a month of the three groups' day, night and off, and each
// group's names. Server: erp_internal/jadwal_shift.py. Record text goes in through textContent only.
import { el, panggil } from "./panggil.js";

frappe.provide("erp.jadwal_shift");

const JADWAL = "erp_internal.jadwal_shift.";
const JENIS = ["day", "night", "off"];
const label = (jenis) =>
	({ day: __("Day", null, "Shift"), night: __("Night", null, "Shift"), off: __("Off", null, "Shift") }[jenis]);
const utc = (iso) => new Date(`${iso}T00:00:00Z`);
// A date's words in the user's language: "January 2027", "Mon", "Monday, 4 January 2027".
const kata = (iso, bentuk) => utc(iso).toLocaleDateString(frappe.boot.lang === "id" ? "id" : "en-GB", { ...bentuk, timeZone: "UTC" });
const geser = (bulan, n) => {
	const d = utc(`${bulan}-01`);
	d.setUTCMonth(d.getUTCMonth() + n);
	return d.toISOString().slice(0, 7);
};

erp.jadwal_shift.pasang = function (wrapper) {
	const akar = wrapper.page.body[0].appendChild(el("div", "erp-js"));
	// The buttons stay in place while the month below is redrawn, so the keyboard's focus does too.
	const alat = akar.appendChild(el("div", "erp-js-alat"));
	const tombol = (teks, nama, aksi) => {
		const t = alat.appendChild(el("button", "btn btn-default btn-sm", teks));
		t.type = "button";
		if (nama) t.setAttribute("aria-label", nama);
		t.addEventListener("click", aksi);
		return t;
	};
	const s = { bulan: null, data: null, nomor: 0 };
	const mundur = tombol("‹", __("Previous month"), () => pindah(geser(s.bulan, -1)));
	tombol(__("This month"), null, () => pindah(null));
	const maju = tombol("›", __("Next month"), () => pindah(geser(s.bulan, 1)));
	const judul = alat.appendChild(el("h2", "erp-js-judul"));
	judul.setAttribute("aria-live", "polite");
	const legenda = alat.appendChild(el("div", "erp-js-legenda"));
	const isi = akar.appendChild(el("div"));
	mundur.disabled = maju.disabled = true; // until the first month is there

	function pindah(bulan) {
		s.bulan = bulan;
		return muat();
	}

	async function muat() {
		const nomor = ++s.nomor;
		mundur.disabled = maju.disabled = true; // a second click would count from a month not known yet
		let data;
		try {
			data = await panggil(`${JADWAL}get_data`, { bulan: s.bulan });
		} catch (e) {
			if (nomor === s.nomor) galat(e);
			return;
		}
		if (nomor !== s.nomor) return;
		s.data = data;
		s.bulan = data.bulan;
		gambar();
	}

	function galat(e) {
		judul.textContent = "";
		const p = el("p", "erp-js-catatan", __("The shift calendar could not be loaded."));
		p.setAttribute("role", "alert");
		p.append(" ", e.status === 401 || e.status === 403 ? __("Your session may have ended: log in again.") : e.message);
		const lagi = el("button", "btn btn-default btn-sm", __("Try again"));
		lagi.type = "button";
		lagi.addEventListener("click", muat);
		isi.replaceChildren(p, lagi);
	}

	function gambar() {
		const d = s.data;
		mundur.disabled = d.bulan <= d.bulan_awal;
		maju.disabled = false;
		judul.textContent = kata(`${d.bulan}-01`, { month: "long", year: "numeric" });
		legenda.replaceChildren(
			...JENIS.map((j) => el("span", `erp-js-giliran erp-js-${j}`, [label(j), d.jam[j]].filter(Boolean).join(" ")))
		);
		isi.replaceChildren(
			el("p", "erp-js-catatan", __("Only for the Seal Cap machines: {0}.", [d.mesin.join(", ")])),
			kalender(d),
			el("p", "erp-js-catatan", __("Off means the group rests. The machines keep running.")),
			ringkasan(d)
		);
		// On a phone the month is wider than its box: start at today's column.
		const kini = isi.querySelector(".erp-js-hari-ini");
		if (kini) kini.closest(".erp-js-kotak").scrollLeft = kini.offsetLeft - 8;
	}

	function kalender(d) {
		const tabel = el("table", "erp-js-kalender");
		const kepala = tabel.createTHead().insertRow();
		for (let n = 0; n < 7; n++) {
			// 4 January 2027 is a Monday.
			const th = kepala.appendChild(el("th", null, kata(`2027-01-${String(4 + n).padStart(2, "0")}`, { weekday: "short" })));
			th.scope = "col";
		}
		const badan = tabel.createTBody();
		let baris = badan.insertRow();
		const kosong = (n) => {
			while (n-- > 0) baris.insertCell().className = "erp-js-kosong";
		};
		kosong((utc(d.hari[0].tanggal).getUTCDay() + 6) % 7);
		for (const h of d.hari) {
			if (baris.cells.length === 7) baris = badan.insertRow();
			const sel = baris.insertCell();
			const tgl = sel.appendChild(el("time", "erp-js-tgl", String(utc(h.tanggal).getUTCDate())));
			tgl.dateTime = h.tanggal;
			tgl.setAttribute("aria-label", kata(h.tanggal, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
			if (h.tanggal === d.hari_ini) {
				sel.className = "erp-js-hari-ini";
				sel.setAttribute("aria-current", "date");
			}
			for (const [nama, j] of Object.entries(h.group))
				sel.appendChild(el("div", `erp-js-giliran erp-js-${j}`, `${nama} ${label(j).toLowerCase()}`));
		}
		kosong(7 - baris.cells.length);
		const kotak = el("div", "erp-js-kotak");
		kotak.appendChild(tabel);
		return kotak;
	}

	function ringkasan(d) {
		const tabel = el("table", "erp-js-ringkasan");
		const kepala = tabel.createTHead().insertRow();
		for (const teks of [__("Group"), ...JENIS.map(label)]) kepala.appendChild(el("th", null, teks)).scope = "col";
		const badan = tabel.createTBody();
		for (const g of d.group) {
			const baris = badan.insertRow();
			const sel = baris.appendChild(el("th"));
			sel.scope = "row";
			sel.append(el("span", "erp-js-group", g.nama), el("span", "erp-js-nama", g.anggota.join(", ") || __("No names yet")));
			if (d.boleh_ubah) {
				const t = sel.appendChild(el("button", "btn btn-default btn-xs", __("Edit names")));
				t.type = "button";
				t.setAttribute("aria-label", __("Edit the names of group {0}", [g.nama]));
				t.addEventListener("click", () => ubah(g));
			}
			for (const j of JENIS) baris.appendChild(el("td", null, String(g[j])));
		}
		return tabel;
	}

	function ubah(g) {
		const dialog = new frappe.ui.Dialog({
			title: __("Names of group {0}", [g.nama]),
			fields: [
				{
					fieldname: "members",
					fieldtype: "Small Text",
					label: __("Names"),
					description: __("One name per line."),
					default: g.anggota.join("\n"),
				},
			],
			primary_action_label: __("Save"),
			async primary_action() {
				if (tombolSimpan.disabled) return;
				tombolSimpan.disabled = true;
				pesan.textContent = "";
				try {
					await panggil(`${JADWAL}save_members`, { group: g.nama, members: dialog.get_value("members") || "" }, true);
				} catch (e) {
					pesan.textContent = e.message; // the typed names stay
					return;
				} finally {
					tombolSimpan.disabled = false;
				}
				dialog.hide();
				frappe.show_alert({ message: __("Names saved"), indicator: "green" });
				muat();
			},
		});
		const tombolSimpan = dialog.get_primary_btn()[0];
		const pesan = dialog.body.appendChild(el("p", "erp-js-galat"));
		pesan.setAttribute("role", "alert");
		dialog.$wrapper.on("hidden.bs.modal", () => dialog.$wrapper.remove());
		dialog.show();
	}

	return { muat };
};
