// Prices per Region (page `region-prices`, Abel 2026-12-29): one price list per region or special customer. Pick a list,
// type only the prices that differ; an empty box is the normal price. Server: erp_internal/harga_daerah.py. The rows
// arrive whole, so search, sort and pages work on all of them here. Record text goes in through textContent only.
import { el, panggil } from "./panggil.js";

frappe.provide("erp.harga_daerah");

const HARGA = "erp_internal.harga_daerah.";
const PER = 25;
const uang = (n) => (n == null ? "" : format_number(n, null, Number.isInteger(n) ? 0 : 2));

erp.harga_daerah.pasang = function (wrapper) {
	const akar = wrapper.page.body[0].appendChild(el("div", "erp-hd"));
	const s = { data: null, daftar: null, nomor: 0, urut: "barang", turun: false, awal: 0, cari: "", isi: "" };

	const tombol = (teks, aksi, kelas = "btn btn-default btn-sm") => {
		const t = el("button", kelas, teks);
		t.type = "button";
		t.addEventListener("click", aksi);
		return t;
	};

	const alat = akar.appendChild(el("div", "erp-hd-alat"));
	const pilih = frappe.ui.form.make_control({
		parent: $(alat.appendChild(el("div", "erp-hd-pilih"))),
		df: {
			fieldname: "daftar",
			fieldtype: "Link",
			options: "Price List",
			label: __("Price list"),
			placeholder: __("Pick a region or customer"),
			only_select: 1,
			get_query: () => ({ filters: { name: ["in", s.data?.daftar.length ? s.data.daftar : [""]] } }),
			change: () => {
				const v = pilih.get_value() || null;
				if (v === s.daftar || (v && !s.data?.daftar.includes(v))) return;
				Object.assign(s, { daftar: v, awal: 0 });
				muat();
			},
		},
		render_input: true,
	});
	alat.appendChild(tombol(__("New price list"), daftarBaru, "btn btn-primary btn-sm"));
	const pesan = akar.appendChild(el("p", "erp-hd-pesan"));
	pesan.setAttribute("role", "status");
	const isi = akar.appendChild(el("div"));

	async function muat() {
		const nomor = ++s.nomor;
		akar.setAttribute("aria-busy", "true");
		erp_internal.memuat?.();
		try {
			const data = await panggil(`${HARGA}get_data`, { daftar: s.daftar });
			if (nomor !== s.nomor) return;
			s.data = data;
			pesan.textContent = "";
			gambar();
		} catch (e) {
			if (nomor !== s.nomor) return;
			const p = el("p", "erp-hd-galat", `${__("The prices could not be loaded.")} ${e.message}`);
			p.setAttribute("role", "alert");
			isi.replaceChildren(p, tombol(__("Try again"), muat));
		} finally {
			if (nomor === s.nomor) akar.removeAttribute("aria-busy");
		}
	}

	let tabel;
	function gambar() {
		const d = s.data;
		if (!d.pilih) {
			isi.replaceChildren(
				el("p", "erp-hd-kosong", d.daftar.length
					? __("Pick a price list above. A customer without one buys at the normal price ({0}).", [d.normal])
					: __("No regional prices yet: every customer buys at the normal price ({0}). Make one with New price list, for example Harga Bandung.", [d.normal]))
			);
			// The first ones as buttons, so nobody has to know a name to type.
			const cepat = isi.appendChild(el("div", "erp-hd-alat"));
			for (const nama of d.daftar.slice(0, 12)) cepat.appendChild(tombol(nama, () => pilih.set_value(nama)));
			return;
		}
		const orang = el("div", "erp-hd-orang");
		orang.append(
			el("span", null, d.pelanggan.length
				? __("Customers with these prices: {0}", [d.pelanggan.map((p) => p.customer_name).join(", ")])
				: __("No customer has these prices yet.")),
			tombol(__("Pick customers"), pilihPelanggan)
		);
		const saring = el("div", "erp-hd-alat");
		const cari = saring.appendChild(el("input", "form-control erp-hd-cari"));
		cari.type = "search";
		cari.placeholder = __("Search an item");
		cari.setAttribute("aria-label", __("Search an item"));
		cari.value = s.cari;
		cari.addEventListener("input", () => {
			Object.assign(s, { cari: cari.value, awal: 0 });
			gambarTabel();
		});
		const deret = saring.appendChild(el("div", "erp-hd-saring"));
		deret.setAttribute("role", "group");
		deret.setAttribute("aria-label", __("Show"));
		for (const [k, teks] of [["", __("All")], ["ada", __("Own price")], ["normal", __("Normal price")]]) {
			const t = deret.appendChild(tombol(teks, () => {
				Object.assign(s, { isi: k, awal: 0 });
				for (const x of deret.children) x.setAttribute("aria-pressed", x === t);
				gambarTabel();
			}));
			t.setAttribute("aria-pressed", s.isi === k);
		}
		tabel = el("div");
		isi.replaceChildren(
			orang,
			el("p", "erp-hd-catatan", __("Type only the prices that differ, they are saved by themselves. Empty = the normal price.")),
			saring,
			tabel
		);
		gambarTabel();
	}

	const KOLOM = [
		["barang", () => __("Item"), (r) => `${r.barang} ${r.jenis} ${r.warna.join(" ")}`],
		["satuan", () => __("Unit"), (r) => r.satuan],
		["normal", () => __("Normal price"), (r) => r.normal],
		["harga", () => __("Price here"), (r) => r.harga],
	];

	function tampil() {
		const kata = s.cari.toLowerCase().split(/\s+/).filter(Boolean);
		const nilai = KOLOM.find(([k]) => k === s.urut)[2];
		return s.data.baris
			.filter((r) => {
				const teks = `${r.barang} ${r.jenis} ${r.warna.join(" ")} ${r.satuan} ${r.items.join(" ")}`.toLowerCase();
				return kata.every((k) => teks.includes(k)) && (!s.isi || (s.isi === "ada") === (r.harga != null));
			})
			.sort((a, b) => {
				const [x, y] = [nilai(a), nilai(b)];
				if (x == null || y == null) return (x == null) - (y == null); // empty stays last both ways
				const beda = typeof x === "number" ? x - y : x.localeCompare(y, "id", { numeric: true });
				return s.turun ? -beda : beda;
			});
	}

	function gambarTabel(fokus) {
		const kena = tampil();
		if (s.awal >= kena.length) s.awal = Math.max(0, Math.ceil(kena.length / PER) - 1) * PER;
		const t = el("table", "erp-hd-tabel");
		const kepala = t.createTHead().insertRow();
		for (const [k, judul] of KOLOM) {
			const th = kepala.appendChild(el("th", k === "normal" || k === "harga" ? "erp-hd-angka" : null));
			th.scope = "col";
			if (s.urut === k) th.setAttribute("aria-sort", s.turun ? "descending" : "ascending");
			const b = th.appendChild(tombol(judul(), () => {
				Object.assign(s, { turun: s.urut === k && !s.turun, urut: k, awal: 0 });
				gambarTabel(`[data-urut="${k}"]`);
			}, "erp-hd-urut"));
			b.dataset.urut = k;
			b.appendChild(el("span", null, s.urut === k ? (s.turun ? "↓" : "↑") : "↕")).setAttribute("aria-hidden", "true");
		}
		const badan = t.createTBody();
		for (const r of kena.slice(s.awal, s.awal + PER)) badan.appendChild(baris(r));
		if (!kena.length) {
			const sel = badan.insertRow().insertCell();
			sel.colSpan = KOLOM.length;
			sel.textContent = s.data.baris.length ? __("Nothing matches. Try another word.") : __("No item has a normal price yet. Fill it in Item Price first.");
		}
		const kotak = el("div", "erp-hd-kotak");
		kotak.appendChild(t);
		const kaki = el("div", "erp-hd-kaki");
		if (kena.length > PER) {
			const geser = (n, teks, mati, nama) => {
				const b = kaki.appendChild(tombol(teks, () => {
					s.awal += n * PER;
					gambarTabel(`[data-geser="${nama}"]`);
				}));
				b.dataset.geser = nama;
				b.disabled = mati;
			};
			kaki.appendChild(el("span", null, __("{0} to {1} of {2}", [s.awal + 1, Math.min(s.awal + PER, kena.length), kena.length])));
			geser(-1, __("Previous"), !s.awal, "mundur");
			geser(1, __("Next"), s.awal + PER >= kena.length, "maju");
		}
		tabel.replaceChildren(kotak, kaki);
		if (fokus) tabel.querySelector(fokus)?.focus();
	}

	function baris(r) {
		const tr = document.createElement("tr");
		const judul = [r.barang, r.jenis].filter(Boolean).join(" ");
		const nama = tr.insertCell();
		nama.append(el("div", "erp-hd-nama", judul), el("div", "erp-hd-warna", r.warna.join(", ")));
		tr.insertCell().textContent = r.satuan;
		const normal = tr.insertCell();
		normal.className = "erp-hd-angka";
		normal.textContent = uang(r.normal) || "-";
		const sel = tr.insertCell();
		sel.className = "erp-hd-angka";
		const input = sel.appendChild(el("input", "form-control"));
		input.inputMode = "decimal";
		input.autocomplete = "off";
		input.value = uang(r.harga);
		input.placeholder = uang(r.normal);
		input.setAttribute("aria-label", __("Price of {0} per {1}", [judul, r.satuan]));
		const galat = sel.appendChild(el("div", "erp-hd-galat"));
		galat.setAttribute("role", "alert");
		input.addEventListener("keydown", (e) => {
			if (e.key === "Enter") input.blur();
			if (e.key === "Escape") input.value = uang(r.harga);
		});
		input.addEventListener("change", async () => {
			const teks = input.value.trim();
			// The site's own number format (1.250,50) is what flt reads: "abc" would be 0, "24.5" would be 245.
			if (teks && !/^(\d+|\d{1,3}(\.\d{3})+)(,\d+)?$/.test(teks)) {
				galat.textContent = __("Type a number, with a comma for decimals: 24,5");
				return;
			}
			const harga = teks ? flt(teks) : null;
			galat.textContent = "";
			if (harga === (r.harga ?? null)) {
				input.value = uang(r.harga);
				return;
			}
			input.disabled = true;
			try {
				await panggil(`${HARGA}save_price`, { daftar: s.data.pilih, items: JSON.stringify(r.items), satuan: r.satuan, harga: harga ?? "" }, true);
				r.harga = harga;
				input.value = uang(harga);
				pesan.textContent = __("Saved: {0} per {1}, {2}", [judul, r.satuan, harga == null ? __("Normal price") : uang(harga)]);
			} catch (e) {
				galat.textContent = e.message; // the typed price stays
			} finally {
				input.disabled = false;
			}
		});
		return tr;
	}

	function dialog(title, fields, kirim) {
		const d = new frappe.ui.Dialog({
			title,
			fields,
			primary_action_label: __("Save"),
			async primary_action(nilai) {
				if (simpan.disabled) return;
				simpan.disabled = true;
				galat.textContent = "";
				try {
					await kirim(nilai);
					d.hide();
				} catch (e) {
					galat.textContent = e.message;
				} finally {
					simpan.disabled = false;
				}
			},
		});
		const simpan = d.get_primary_btn()[0];
		const galat = d.body.appendChild(el("p", "erp-hd-galat"));
		galat.setAttribute("role", "alert");
		d.$wrapper.on("hidden.bs.modal", () => d.$wrapper.remove());
		d.show();
		return d;
	}

	function daftarBaru() {
		dialog(
			__("New price list"),
			[{ fieldname: "nama", fieldtype: "Data", label: __("Name"), reqd: 1, placeholder: "Harga Bandung", description: __("A region or one customer, for example Harga Bandung.") }],
			async ({ nama }) => {
				s.daftar = await panggil(`${HARGA}create_list`, { nama }, true);
				s.awal = 0;
				await muat();
				pilih.set_input(s.daftar);
			}
		);
	}

	function pilihPelanggan() {
		const { pilih: daftar, pelanggan } = s.data;
		const d = dialog(
			__("Customers who buy at {0}", [daftar]),
			[
				{
					fieldname: "pelanggan",
					fieldtype: "MultiSelectPills",
					label: __("Customers"),
					default: pelanggan.map((p) => p.name),
					get_data: (teks) => frappe.db.get_link_options("Customer", teks),
					description: __("A customer has one price list: picked here, it leaves its old one. Taken off, it buys at the normal price."),
				},
			],
			async (nilai) => {
				await panggil(`${HARGA}set_customers`, { daftar, pelanggan: JSON.stringify(nilai.pelanggan || []) }, true);
				frappe.show_alert({ message: __("Customers saved"), indicator: "green" });
				await muat();
			}
		);
		// Frappe opens the list again after each pick, over the Save button.
		const input = d.fields_dict.pelanggan.$input;
		input.on("awesomplete-selectcomplete", () => input.blur());
	}

	return { muat };
};
