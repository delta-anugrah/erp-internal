// Import from Excel (page `import-excel`, Abel 2026-12-29): pick what, download the template, choose the filled file, look
// at every row, save. Nothing is written before Save. Server: erp_internal/impor_excel.py. The file's text goes in through
// textContent only.
import { API, el, panggil } from "./panggil.js";

frappe.provide("erp.impor_excel");

const IMPOR = "erp_internal.impor_excel.";
const PER = 50;
const HASIL = () => [
	["New", __("New", null, "Import"), "green"],
	["Changed", __("Changed", null, "Import"), "blue"],
	["Unchanged", __("Unchanged"), "gray"],
	["Skipped", __("Skipped"), "gray"],
	["Refused", __("Refused"), "red"],
];
const JENIS = () => [
	["customer", __("Customers"), __("New customers with phone, address and price list.")],
	["supplier", __("Suppliers"), __("New suppliers with phone and address.")],
	["item", __("Materials and packing"), __("New items without colours or types.")],
	["price", __("Selling prices"), __("The template lists every item, only the new price is left to fill.")],
	["stock", __("Stock count"), __("The template lists the stock now, only what you counted is left to fill.")],
];

erp.impor_excel.pasang = function (wrapper) {
	const akar = wrapper.page.body[0].appendChild(el("div", "erp-hd erp-ie"));
	const s = { jenis: null, berkas: null, data: null, saring: "", awal: 0, nomor: 0 };
	const tombol = (teks, aksi, kelas = "btn btn-default btn-sm") => {
		const t = el("button", kelas, teks);
		t.type = "button";
		t.addEventListener("click", aksi);
		return t;
	};
	const langkah = (n, judul) => {
		const d = akar.appendChild(el("section", "erp-ie-langkah"));
		d.append(el("h2", null, `${n}. ${judul}`));
		return d.appendChild(el("div"));
	};

	const satu = langkah(1, __("What do you want to import?"));
	satu.className = "erp-ie-jenis";
	satu.setAttribute("role", "group");
	for (const [k, judul, ket] of JENIS()) {
		const t = satu.appendChild(tombol("", () => pilih(k), "erp-ie-kartu"));
		t.dataset.jenis = k;
		t.setAttribute("aria-pressed", "false");
		t.append(el("strong", null, judul), el("span", null, ket));
	}
	const dua = langkah(2, __("Download the template and fill it in Excel"));
	const tiga = langkah(3, __("Choose the filled file"));
	const empat = langkah(4, __("Check, then save"));
	empat.setAttribute("aria-live", "polite");

	function pilih(jenis) {
		Object.assign(s, { jenis, berkas: null, data: null });
		s.nomor++;
		for (const t of satu.children) t.setAttribute("aria-pressed", t.dataset.jenis === jenis);
		gambar();
	}

	function gambar() {
		dua.replaceChildren(
			s.jenis
				? tombol(__("Download template"), () => (window.location.href = `${API}${IMPOR}template?jenis=${s.jenis}`))
				: el("p", "erp-hd-catatan", __("Pick one above first."))
		);
		tiga.replaceChildren(
			...(s.jenis
				? [tombol(s.berkas ? __("Choose another file") : __("Choose file"), unggah), el("span", "erp-ie-berkas", s.berkas?.file_name || "")]
				: [])
		);
		empat.replaceChildren();
	}

	function unggah() {
		new frappe.ui.FileUploader({
			allow_multiple: false,
			restrictions: { allowed_file_types: [".xlsx", ".csv"] },
			make_attachments_public: false,
			allow_toggle_private: false, // customers and prices never become a public file
			disable_file_browser: true,
			allow_web_link: false,
			allow_take_photo: false,
			on_success(berkas) {
				s.berkas = berkas;
				gambar();
				jalan("pratinjau");
			},
		});
	}

	async function jalan(metode) {
		const nomor = ++s.nomor;
		const { jenis, berkas } = s;
		akar.setAttribute("aria-busy", "true");
		empat.replaceChildren(el("p", null, metode === "terapkan" ? __("Saving...") : __("Reading the file...")));
		try {
			const data = await panggil(IMPOR + metode, { jenis, file_url: berkas.file_url }, metode === "terapkan");
			if (nomor !== s.nomor) return;
			Object.assign(s, { data, saring: "", awal: 0 });
			gambarHasil(metode === "terapkan");
		} catch (e) {
			if (nomor !== s.nomor) return;
			const p = el("p", "erp-hd-galat", e.message);
			p.setAttribute("role", "alert");
			empat.replaceChildren(p);
		} finally {
			if (nomor === s.nomor) akar.removeAttribute("aria-busy");
		}
	}

	function gambarHasil(selesai) {
		const { baris, kolom, kolom_asing } = s.data;
		const jumlah = (k) => baris.filter((b) => b.hasil === k).length;
		const tulis = jumlah("New") + jumlah("Changed");
		const isi = [];
		if (selesai) {
			isi.push(el("p", "erp-ie-selesai", __("Saved: {0} rows.", [tulis])));
			if (s.data.dokumen) {
				const p = el("p", null, __("The stock count is a draft. Check it, then submit it: only then the stock changes.") + " ");
				const a = p.appendChild(el("a", null, s.data.dokumen));
				a.href = `/desk/stock-reconciliation/${encodeURIComponent(s.data.dokumen)}`;
				isi.push(p);
			}
		}
		// One button per result: how many, and only those rows when pressed.
		const saring = el("div", "erp-hd-saring");
		saring.setAttribute("role", "group");
		saring.setAttribute("aria-label", __("Show"));
		for (const [k, teks] of [["", __("All")], ...HASIL()]) {
			const n = k ? jumlah(k) : baris.length;
			if (!n && k) continue;
			const t = saring.appendChild(tombol(`${teks}: ${n}`, () => {
				Object.assign(s, { saring: k, awal: 0 });
				gambarHasil(selesai);
			}));
			t.setAttribute("aria-pressed", s.saring === k);
		}
		isi.push(saring);
		if (kolom_asing.length) isi.push(el("p", "erp-hd-catatan", __("Columns ignored: {0}", [kolom_asing.join(", ")])));

		const kena = baris.filter((b) => !s.saring || b.hasil === s.saring);
		const tabel = el("table", "erp-hd-tabel");
		const kepala = tabel.createTHead().insertRow();
		for (const teks of [__("Row"), __("Result"), __("Reason"), ...kolom]) kepala.appendChild(el("th", null, teks)).scope = "col";
		const badan = tabel.createTBody();
		const arti = Object.fromEntries(HASIL().map(([k, teks, warna]) => [k, [teks, warna]]));
		for (const b of kena.slice(s.awal, s.awal + PER)) {
			const tr = badan.insertRow();
			tr.insertCell().textContent = b.no;
			tr.insertCell().appendChild(el("span", `indicator-pill ${arti[b.hasil][1]}`, arti[b.hasil][0]));
			for (const v of [b.alasan, ...b.sel]) tr.insertCell().textContent = v;
		}
		const kotak = el("div", "erp-hd-kotak");
		kotak.appendChild(tabel);
		isi.push(kotak);
		if (kena.length > PER) {
			const kaki = el("div", "erp-hd-kaki");
			const geser = (n, teks, mati) => {
				const t = kaki.appendChild(tombol(teks, () => {
					s.awal += n * PER;
					gambarHasil(selesai);
				}));
				t.disabled = mati;
			};
			kaki.appendChild(el("span", null, __("{0} to {1} of {2}", [s.awal + 1, Math.min(s.awal + PER, kena.length), kena.length])));
			geser(-1, __("Previous"), !s.awal);
			geser(1, __("Next"), s.awal + PER >= kena.length);
			isi.push(kaki);
		}
		if (!selesai) {
			if (jumlah("Refused")) isi.push(el("p", "erp-hd-galat", __("Refused rows are left out. Fix them in Excel and choose the file again, or save the rest.")));
			const t = tombol(__("Save {0} rows", [tulis]), () => {
				t.disabled = true; // a double click saves once
				jalan("terapkan");
			}, "btn btn-primary btn-sm");
			t.disabled = !tulis;
			isi.push(t);
		}
		empat.replaceChildren(...isi);
	}

	gambar();
	return { tampil() {} };
};
