import { el, panggil } from "./panggil.js";

// Beranda (page `beranda`, spec 2026-12-29): the user's links (`frappe.boot.erp_menu`, tampilan.MENU) as cards, in
// groups or as the five steps of the work (`erp_alur`), and the rarely used ones on a view of their own
// (/desk/beranda/pengaturan). Numbers come after the page (erp_internal/beranda.py). Text goes in through textContent.
frappe.provide("erp.beranda");

const SERVER = "erp_internal.beranda.";
// Groups with a view of their own: the group's key → its part of the URL and the line on its card.
const SENDIRI = {
	data: {
		jalan: "pengaturan",
		ket: () => __("Prices, recipes, machines, stock counts, Excel, users."),
	},
	super: { jalan: "super-admin", ket: () => __("Company, warehouses, backups and the system.") },
};

// What a card's number means: read aloud and on hover, the card itself shows the bare number.
const ARTI = {
	"Sales Order": () => __("not delivered yet"),
	"Purchase Order": () => __("not received yet"),
	"Delivery Note": () => __("not confirmed yet"),
	"Purchase Receipt": () => __("not confirmed yet"),
	"Work Order": () => __("in process"),
};
// The daily links say their number in words.
const KALIMAT = {
	"production-floor": (a) => __("{0} machines running", [a.n]),
	"daily-input": (a) => (a.n ? __("{0} shifts not recorded yesterday", [a.n]) : __("Yesterday is complete")),
	"Order Readiness": (a) => __("{0} ready, {1} short", [a.siap, a.kurang]),
};

// The two cards (lini.py): line → icon and sentence.
const KARTU_LINI = {
	EPP: { ikon: "disc", ket: () => __("Seal caps for PT. Empat Putra Pangestu.") },
	"Pola Plastik": { ikon: "shopping-basket", ket: () => __("Pails, hangers, jars and other household goods.") },
};

const ikon = (nama) => {
	const s = el("span", "erp-b-ikon");
	s.setAttribute("aria-hidden", "true");
	s.innerHTML = frappe.utils.icon(nama, "md", "", "", "current-color", true); // our own icon names only
	return s;
};
const tautan = (i) => frappe.ui.sidebar_item.get_route(i, false, i.erp_shell);

const nama_depan = () => frappe.boot.user?.first_name || frappe.session.user_fullname;

function salam() {
	const jam = new Date().getHours();
	const nama = [nama_depan()];
	if (jam < 11) return __("Good morning, {0}", nama);
	if (jam < 15) return __("Good day, {0}", nama);
	return jam < 18 ? __("Good afternoon, {0}", nama) : __("Good evening, {0}", nama);
}

function hari_ini() {
	const lang = frappe.boot.lang === "id" ? "id-ID" : "en-GB";
	return new Date().toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

erp.beranda.pasang = function (wrapper) {
	const akar = el("main", "erp-b");
	wrapper.page.body[0].replaceChildren(akar);
	const grup = frappe.boot.erp_menu || [];
	const semua = grup.flatMap((m) => m.items);
	const per_link = Object.fromEntries(semua.map((i) => [i.link_to, i]));
	const pilihan = frappe.boot.erp_beranda || {};
	const lini = frappe.boot.erp_lini || {};
	const produksi = !!grup.length && !grup[0].label; // tampilan.MENU_PRODUKSI: one plain list
	let nomor = 0;
	let data = {}; // the last numbers, shown at once on every redraw

	// One link: `gaya` is besar (icon, title, line, number in words), kecil (a tile) or tombol (one row).
	function kartu(i, gaya, utama = false) {
		const a = el("a", `erp-b-kartu erp-b-${gaya}${utama ? " erp-b-utama" : ""}`);
		a.href = tautan(i);
		a.dataset.link = i.link_to;
		const teks = el("span", "erp-b-teks");
		teks.append(el("span", "erp-b-nama", __(i.label)));
		if (gaya !== "tombol") teks.append(el("span", "erp-b-ket", __(i.ket)));
		a.append(ikon(i.icon), teks, el("span", "erp-b-angka"));
		return a;
	}

	function kotak(judul, items, gaya) {
		const s = el("section", "erp-b-kotak");
		if (judul) s.append(el("h2", null, judul));
		const isi = s.appendChild(el("div", `erp-b-isi erp-b-isi-${gaya}`));
		isi.append(...items.map((i) => kartu(i, gaya)));
		return s;
	}

	// The cards of the groups that have a view of their own.
	function lainnya() {
		return grup
			.filter((m) => SENDIRI[m.kunci])
			.map((m) => {
				const a = el("a", "erp-b-kartu erp-b-besar erp-b-lain");
				a.href = `/desk/beranda/${SENDIRI[m.kunci].jalan}`;
				const teks = el("span", "erp-b-teks");
				teks.append(el("span", "erp-b-nama", __(m.label)), el("span", "erp-b-ket", SENDIRI[m.kunci].ket()));
				a.append(ikon(m.icon), teks, ikon("chevron-right"));
				return a;
			});
	}

	function deret(...anak) {
		const d = el("div", "erp-b-deret");
		d.append(...anak);
		return d;
	}

	function kelompok() {
		const hasil = [];
		const harian = grup.find((m) => m.kunci === "harian");
		if (harian) {
			const isi = el("div", "erp-b-isi erp-b-isi-besar");
			isi.append(...harian.items.map((i, n) => kartu(i, "besar", n === 0)));
			hasil.push(isi);
		}
		// Production closes the page, next to Data & Settings (the mock-up's order).
		const biasa = grup.filter((m) => !SENDIRI[m.kunci] && m !== harian);
		biasa.sort((a, b) => (a.kunci === "produksi") - (b.kunci === "produksi"));
		hasil.push(deret(...biasa.map((m) => kotak(__(m.label), m.items, "kecil")), ...lainnya()));
		return hasil;
	}

	function alur() {
		const langkah = el("ol", "erp-b-alur");
		const dipakai = new Set();
		(frappe.boot.erp_alur || []).forEach((l, n) => {
			const li = langkah.appendChild(el("li", "erp-b-kotak"));
			const kepala = li.appendChild(el("div", "erp-b-langkah"));
			const no = kepala.appendChild(el("span", "erp-b-no", String(n + 1)));
			no.setAttribute("aria-hidden", "true");
			kepala.append(el("h2", null, __(l.label)));
			li.append(el("p", "erp-b-redup", __(l.ket)));
			const isi = li.appendChild(el("div", "erp-b-isi erp-b-isi-tombol"));
			l.link.forEach((t, k) => {
				dipakai.add(t);
				isi.append(kartu(per_link[t], "tombol", k === 0));
			});
		});
		const sisa = grup.filter((m) => !SENDIRI[m.kunci] && !m.items.every((i) => dipakai.has(i.link_to)));
		return [
			langkah,
			deret(
				...sisa.map((m) =>
					kotak(
						__(m.label),
						m.items.filter((i) => !dipakai.has(i.link_to)),
						"kecil"
					)
				)
			),
			deret(...lainnya()),
		];
	}

	function pindah() {
		const d = el("div", "erp-b-pindah");
		d.setAttribute("role", "group");
		d.setAttribute("aria-label", __("View"));
		d.append(el("span", "erp-b-redup", __("View")));
		for (const [kunci, label] of [
			["kelompok", __("Groups")],
			["alur", __("Workflow")],
		]) {
			const t = d.appendChild(el("button", null, label));
			t.type = "button";
			t.setAttribute("aria-pressed", String(pilihan.tampilan === kunci));
			t.addEventListener("click", async () => {
				if (pilihan.tampilan === kunci) return;
				pilihan.tampilan = kunci;
				gambar(false);
				akar.querySelector('.erp-b-pindah [aria-pressed="true"]')?.focus();
				try {
					await panggil(`${SERVER}simpan_tampilan`, { tampilan: kunci }, true);
				} catch (e) {
					frappe.show_alert({ message: __("The view could not be saved."), indicator: "red" });
				}
			});
		}
		return d;
	}

	// The menu search: a filter over the user's own links. Enter opens the first, Esc clears.
	function cari() {
		const k = el("div", "erp-b-cari");
		const inp = el("input");
		inp.type = "search";
		inp.placeholder = __("Search the menu");
		inp.setAttribute("aria-label", __("Search the menu"));
		inp.autocomplete = "off";
		const hasil = el("div", "erp-b-hasil");
		// Safari does not focus a clicked link: without this the results close before the click lands.
		hasil.addEventListener("mousedown", (e) => e.preventDefault());
		hasil.hidden = true;
		k.append(ikon("search"), inp, hasil);
		const saring = () => {
			const q = inp.value.trim().toLowerCase();
			hasil.hidden = !q;
			const cocok = semua.filter((i) => `${__(i.label)} ${__(i.ket)} ${i.link_to}`.toLowerCase().includes(q));
			// Enter opens the first: the exact name, then names that start with it, then the rest in menu order
			const tingkat = (i) => {
				const nama = __(i.label).toLowerCase();
				return nama === q ? 0 : nama.startsWith(q) ? 1 : nama.includes(q) ? 2 : 3;
			};
			cocok.sort((a, b) => tingkat(a) - tingkat(b));
			hasil.replaceChildren(...cocok.slice(0, 8).map((i) => kartu(i, "tombol")));
			if (!cocok.length) hasil.append(el("p", "erp-b-redup", __("No menu named like that.")));
		};
		inp.addEventListener("input", saring);
		k.addEventListener("keydown", (e) => {
			if (e.key === "Escape") {
				inp.value = "";
				saring();
				inp.focus();
			} else if (e.key === "Enter" && e.target === inp) hasil.querySelector("a")?.click();
		});
		k.addEventListener("focusout", (e) => {
			if (!k.contains(e.relatedTarget)) hasil.hidden = true;
		});
		inp.addEventListener("focus", saring);
		return k;
	}

	function kepala() {
		const h = el("header", "erp-b-kepala");
		const merek = h.appendChild(el("a", "erp-b-merek"));
		merek.href = "/desk/beranda";
		const logo = merek.appendChild(el("img"));
		logo.src = frappe.boot.app_logo_url;
		logo.alt = "";
		merek.append(el("span", null, "Delta Anugrah"));
		if (lini.pilihan && !memilih()) {
			const a = h.appendChild(el("a", "erp-b-lini"));
			a.href = "/desk/beranda/lini";
			a.setAttribute("aria-label", __("Change line, now {0}", [lini.aktif || __("Everything")]));
			a.append(el("span", null, lini.aktif || __("Everything")), ikon("chevrons-up-down"));
		}
		if (!produksi && !memilih()) h.append(cari());
		const akun = h.appendChild(el("button", "erp-b-akun"));
		akun.type = "button";
		akun.setAttribute("aria-label", __("Account menu"));
		akun.append(ikon("user"), el("span", null, nama_depan()));
		// Frappe's own user menu, with the language switch the hidden left menu would offer.
		const id = frappe.boot.lang === "id";
		const bahasa = {
			name: "bahasa",
			label: id ? __("English") : __("Bahasa Indonesia"),
			icon: "languages",
			onclick: () => erp_internal.ganti_bahasa(id ? "en" : "id"),
		};
		const menu = frappe.app.sidebar.user_menu_options();
		menu[0].options = [bahasa, ...menu[0].options.filter((o) => o.name !== "workspace-selector")];
		new frappe.ui.Dropdown({ trigger: $(akun), side: "bottom", align: "end", options: menu });
		return h;
	}

	function judul(h1, ket, kanan) {
		const d = el("div", "erp-b-judul");
		const kiri = d.appendChild(el("div"));
		kiri.append(el("h1", null, h1), el("p", "erp-b-redup", ket));
		if (kanan) d.append(kanan);
		return d;
	}

	function halaman_sendiri(m) {
		const balik = el("a", "erp-b-balik");
		balik.href = "/desk/beranda";
		balik.append(ikon("arrow-left"), el("span", null, __("Back to Home")));
		const ket = m.kunci === "data" ? __("Fill in once, rarely changed.") : SENDIRI[m.kunci].ket();
		const bagian = [...new Set(m.items.map((i) => i.bagian))];
		return [
			balik,
			judul(__(m.label), ket),
			...bagian.map((b) =>
				kotak(
					__(b),
					m.items.filter((i) => i.bagian === b),
					"baris"
				)
			),
		];
	}

	// The two cards: until a line is picked, and whenever the button beside the logo is used.
	const memilih = () => {
		const jalan = frappe.get_route()[1];
		return !!lini.bisa && (jalan === "lini" || (!jalan && !lini.pilihan));
	};

	function pilih_lini() {
		const isi = el("div", "erp-b-isi erp-b-isi-besar");
		const tombol = (nilai, nama, ket, gambar_ikon) => {
			const t = el("button", "erp-b-kartu erp-b-besar erp-b-pilih");
			t.type = "button";
			t.dataset.lini = nilai;
			if (lini.pilihan === nilai) t.setAttribute("aria-current", "true");
			const teks = el("span", "erp-b-teks");
			teks.append(el("span", "erp-b-nama", nama), el("span", "erp-b-ket", ket));
			t.append(ikon(gambar_ikon), teks);
			t.addEventListener("click", async () => {
				const semua_tombol = akar.querySelectorAll("button[data-lini]");
				for (const b of semua_tombol) b.disabled = true;
				try {
					await erp_internal.lini.pilih(nilai);
				} catch (e) {
					for (const b of semua_tombol) b.disabled = false;
					frappe.show_alert({ message: __("The line could not be saved."), indicator: "red" });
				}
			});
			return t;
		};
		isi.append(...lini.semua.map((n) => tombol(n, n, KARTU_LINI[n].ket(), KARTU_LINI[n].ikon)));
		const semua_lini = tombol("semua", __("Show everything"), __("Both lines together."), "layers");
		semua_lini.classList.add("erp-b-lain");
		return [
			judul(salam(), __("Which line do you want to work on? You can change it at any time.")),
			isi,
			semua_lini,
		];
	}

	function gambar(muat = true) {
		const jalan = frappe.get_route()[1];
		const m = grup.find((m) => SENDIRI[m.kunci] && SENDIRI[m.kunci].jalan === jalan);
		let isi;
		if (memilih()) isi = pilih_lini();
		else if (m) isi = halaman_sendiri(m);
		else if (produksi) {
			const d = el("div", "erp-b-isi erp-b-isi-operator");
			d.append(...semua.map((i, n) => kartu(i, "besar", n === 0)));
			isi = [judul(salam(), hari_ini()), d];
		} else {
			const a = pilihan.tampilan !== "kelompok";
			const ganti = pilihan.bisa_ganti ? pindah() : null;
			isi = a
				? [
						judul(
							__("What would you like to do?"),
							__("Follow the steps from left to right. The blue button is the one used most."),
							ganti
						),
						...alur(),
				  ]
				: [judul(salam(), hari_ini(), ganti), ...kelompok()];
		}
		akar.replaceChildren(kepala(), ...isi);
		frappe.utils.set_title(m ? __(m.label) : __("Home"));
		isi_angka();
		if (muat && !memilih()) angka();
	}

	// Numbers after the page; without them (no connection, no right) the cards stay as they are.
	async function angka() {
		const ini = ++nomor;
		try {
			const baru = await panggil(`${SERVER}angka`, {});
			if (ini !== nomor) return;
			data = baru;
		} catch (e) {
			return;
		}
		isi_angka();
	}

	function isi_angka() {
		for (const a of akar.querySelectorAll("a[data-link]")) {
			const nilai = data[a.dataset.link];
			const tempat = a.querySelector(".erp-b-angka");
			if (!nilai || !tempat) continue;
			tempat.replaceChildren();
			const arti = (ARTI[a.dataset.link] || (() => __("in the list")))();
			// A large button has room for the words; a tile shows the bare number.
			const kalimat =
				KALIMAT[a.dataset.link]?.(nilai) ||
				(a.classList.contains("erp-b-besar") ? `${nilai.n} ${arti}` : null);
			if (kalimat) {
				tempat.classList.add("erp-b-kalimat");
				tempat.textContent = kalimat;
				continue;
			}
			tempat.append(String(nilai.n), el("span", "sr-only", ` ${arti}`));
			tempat.title = `${nilai.n} ${arti}`;
		}
	}

	frappe.router.on("change", () => {
		if (frappe.get_route()[0] === "beranda") gambar();
	});
	gambar();
};
