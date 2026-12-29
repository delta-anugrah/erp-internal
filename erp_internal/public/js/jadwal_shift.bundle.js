// Shift Calendar (page `shift-calendar`, Samuel 2026-12-28): a month of the three groups' day, night and off, and each
// group's names. Admin changes a date by clicking it, and one button brings the month's rotation back (Abel 2026-12-29). Server: erp_internal/jadwal_shift.py. Record text goes in through textContent only.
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
	const reset = tombol(__("Back to default"), null, kembali);
	reset.classList.add("erp-js-reset");
	reset.hidden = true;
	const isi = akar.appendChild(el("div"));
	mundur.disabled = maju.disabled = true; // until the first month is there

	function pindah(bulan) {
		s.bulan = bulan;
		return muat();
	}

	async function muat() {
		const nomor = ++s.nomor;
		mundur.disabled = maju.disabled = true; // a second click would count from a month not known yet
		akar.setAttribute("aria-busy", "true");
		erp_internal.memuat?.(); // "Loading..." when it takes long
		let data;
		try {
			data = await panggil(`${JADWAL}get_data`, { bulan: s.bulan });
		} catch (e) {
			if (nomor === s.nomor) galat(e);
			return;
		} finally {
			if (nomor === s.nomor) akar.removeAttribute("aria-busy");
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
		reset.hidden = !d.boleh_ubah;
		reset.disabled = !d.hari.some((h) => h.diubah);
		isi.replaceChildren(
			el("p", "erp-js-catatan", __("Only for the Seal Cap machines: {0}.", [d.mesin.join(", ")])),
			...(d.boleh_ubah ? [el("p", "erp-js-catatan", __("Click a date to change it."))] : []),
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
			const lengkap = kata(h.tanggal, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
			const tgl = el("time", "erp-js-tgl", String(utc(h.tanggal).getUTCDate()));
			tgl.dateTime = h.tanggal;
			if (d.boleh_ubah) {
				// A real button for the keyboard; its ::after covers the whole cell for the mouse and the finger.
				const t = sel.appendChild(el("button", "erp-js-ubah"));
				t.type = "button";
				t.setAttribute("aria-label", __("Change {0}", [lengkap]));
				t.appendChild(tgl);
				t.addEventListener("click", () => ubahHari(h, lengkap));
			} else {
				tgl.setAttribute("aria-label", lengkap);
				sel.appendChild(tgl);
			}
			if (h.tanggal === d.hari_ini) {
				sel.className = "erp-js-hari-ini";
				sel.setAttribute("aria-current", "date");
			}
			for (const [nama, j] of Object.entries(h.group))
				sel.appendChild(el("div", `erp-js-giliran erp-js-${j}`, `${nama} ${label(j).toLowerCase()}`));
			if (h.diubah) {
				sel.classList.add("erp-js-diubah");
				sel.appendChild(el("div", "erp-js-tanda", h.note || __("Changed")));
			}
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

	// A dialog whose primary button calls the server: a refusal shows inside it and the typed values stay.
	function dialogSimpan({ title, fields, tombol: teks, kirim, sukses }) {
		const dialog = new frappe.ui.Dialog({
			title,
			fields,
			primary_action_label: teks || __("Save"),
			async primary_action(nilai) {
				if (tombolSimpan.disabled) return;
				tombolSimpan.disabled = true;
				pesan.textContent = "";
				try {
					await kirim(nilai);
				} catch (e) {
					pesan.textContent = e.message;
					return;
				} finally {
					tombolSimpan.disabled = false;
				}
				dialog.hide();
				frappe.show_alert({ message: sukses, indicator: "green" });
				muat();
			},
		});
		const tombolSimpan = dialog.get_primary_btn()[0];
		const pesan = dialog.body.appendChild(el("p", "erp-js-galat"));
		pesan.setAttribute("role", "alert");
		dialog.$wrapper.on("hidden.bs.modal", () => dialog.$wrapper.remove());
		dialog.show();
		return dialog;
	}

	function ubah(g) {
		dialogSimpan({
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
			kirim: (n) => panggil(`${JADWAL}save_members`, { group: g.nama, members: n.members || "" }, true),
			sukses: __("Names saved"),
		});
	}

	function ubahHari(h, lengkap) {
		const dialog = dialogSimpan({
			title: lengkap,
			fields: [
				...Object.entries(h.group).map(([nama, j]) => ({
					fieldname: nama,
					fieldtype: "HTML",
					options: `<fieldset class="erp-js-pilih"><legend>${__("Group {0}", [nama])}</legend>${JENIS.map(
						(x) =>
							`<label class="erp-js-giliran erp-js-${x}"><input type="radio" name="erp-js-${nama}" value="${x}"${
								x === j ? " checked" : ""
							}> ${label(x)}</label>`
					).join("")}</fieldset>`,
				})),
				{ fieldname: "kurang", fieldtype: "HTML", options: '<p class="erp-js-catatan" role="status"></p>' },
				{
					fieldname: "note",
					fieldtype: "Data",
					label: __("Note"),
					length: 140,
					placeholder: __("Budi replaced by Andi"),
					default: h.note,
				},
			],
			kirim: (n) => {
				const p = pilihan();
				return panggil(`${JADWAL}save_day`, { tanggal: h.tanggal, a: p.A, b: p.B, c: p.C, note: n.note || "" }, true);
			},
			sukses: __("Schedule saved"),
		});
		const badan = dialog.body;
		const pilihan = () => Object.fromEntries(Object.keys(h.group).map((g) => [g, badan.querySelector(`[name="erp-js-${g}"]:checked`).value]));
		// Allowed, only pointed out: a shift nobody works, or two groups on one.
		const status = badan.querySelector('[role="status"]');
		const periksa = () => {
			const p = Object.values(pilihan());
			status.textContent = ["day", "night"]
				.map((j) => [label(j), p.filter((x) => x === j).length])
				.filter(([, n]) => n !== 1)
				.map(([nama, n]) => (n ? __("{0}: {1} groups.", [nama, n]) : __("{0}: no group.", [nama])))
				.join(" ");
		};
		badan.addEventListener("change", periksa);
		periksa();
		if (h.diubah)
			dialog.set_secondary_action_label(__("Use the default")),
				dialog.set_secondary_action(() => {
					for (const [g, j] of Object.entries(h.pola)) badan.querySelector(`[name="erp-js-${g}"][value="${j}"]`).checked = true;
					dialog.set_value("note", "");
					periksa();
				});
	}

	function kembali() {
		const n = s.data.hari.filter((h) => h.diubah).length;
		const bulan = judul.textContent;
		dialogSimpan({
			title: __("Back to default"),
			fields: [
				{
					fieldname: "tanya",
					fieldtype: "HTML",
					options: `<p>${__("{0} changed dates in {1} go back to the standard rotation. Other months and the names stay.", [n, bulan])}</p>`,
				},
			],
			tombol: __("Back to default"),
			kirim: () => panggil(`${JADWAL}reset_month`, { bulan: s.bulan }, true),
			sukses: __("Back to the standard rotation"),
		});
	}

	return { muat };
};
