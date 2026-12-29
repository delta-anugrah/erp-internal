import { el, panggil } from "./panggil.js";

// The chat assistant (erp_internal/asisten.py): a bubble at the bottom right of every desk page that opens a chat about
// how to use the app. Shown when `frappe.boot.erp_asisten` is there. The chat lives in this browser tab only. An answer
// is untrusted text: it goes in through textContent, and its [[page]] becomes a link only for a page of the user's menu.
const boot = frappe.boot?.erp_asisten;
const produksi = () => (frappe.boot.erp_menu || []).length === 1;
const CONTOH = () =>
	produksi()
		? [__("How do I record the output of a shift?"), __("How do I record rejects?"), __("What if I typed a wrong number?")]
		: [
				__("How do I enter a customer's order?"),
				__("How do I send goods and make the invoice?"),
				__("How do I set a different price for a region?"),
		  ];

let panel, log, isian, kirim, gelembung;
let riwayat = []; // {peran, teks}
let tunggu = false;
let giliran = 0; // a cleared chat ignores the answer still on its way

const ikon = (nama) => {
	const s = el("span", "erp-as-ikon");
	s.setAttribute("aria-hidden", "true");
	s.innerHTML = frappe.utils.icon(nama, "md", "", "", "current-color", true); // our own icon names only
	return s;
};
function tombol(kelas, nama, judul, klik) {
	const b = el("button", kelas);
	b.type = "button";
	b.title = judul;
	b.setAttribute("aria-label", judul);
	b.append(ikon(nama));
	b.addEventListener("click", klik);
	return b;
}

function tautan(kunci) {
	const i = (frappe.boot.erp_menu || []).flatMap((m) => m.items).find((i) => i.link_to === kunci);
	if (!i || i.link_type === "URL") return document.createTextNode(__(kunci));
	const a = el("a", "", __(i.label));
	a.href = frappe.ui.sidebar_item.get_route(i, false, i.erp_shell);
	return a;
}

// **bold** and [[page]] in one line.
function isi(induk, teks) {
	for (const potong of teks.split(/(\[\[[^\]]+\]\]|\*\*.+?\*\*)/)) {
		if (potong.startsWith("[[") && potong.endsWith("]]")) induk.append(tautan(potong.slice(2, -2)));
		else if (/^\*\*.+\*\*$/.test(potong)) isi(induk.appendChild(el("strong")), potong.slice(2, -2));
		else induk.append(potong);
	}
	return induk;
}

function gelembungPesan(peran, teks) {
	const p = el("div", `erp-as-pesan erp-as-${peran}`);
	if (peran !== "assistant") p.textContent = teks;
	else
		for (const baris of teks.split("\n").filter((b) => b.trim())) {
			const butir = baris.trim().match(/^(\d+\.|[-•])\s+(.*)$/);
			const b = el("p", butir ? "erp-as-butir" : "");
			if (butir) b.append(el("span", "", /\d/.test(butir[1]) ? butir[1] : "•"), isi(el("span"), butir[2]));
			else isi(b, baris.trim());
			p.append(b);
		}
	log.append(p);
	return p;
}

function kosongkan() {
	giliran++;
	riwayat = [];
	tunggu = false;
	log.replaceChildren();
	if (!boot.aktif) {
		gelembungPesan(
			"assistant",
			[
				__("The assistant is not switched on yet. Only a Super Admin sees this."),
				`1. ${__("Make an API key in the Claude Console, with a monthly spend limit.")}`,
				`2. ${__("Put it in the site config as {0}, then clear the cache.", ["erp_claude_kunci"])}`,
			].join("\n")
		);
		isian.disabled = kirim.disabled = true;
		return;
	}
	gelembungPesan("assistant", __("Hello! Ask me how to do something in this app."));
	const c = el("div", "erp-as-contoh");
	for (const t of CONTOH()) {
		const b = el("button", "btn btn-default", t);
		b.type = "button";
		b.addEventListener("click", () => tanya(t));
		c.append(b);
	}
	log.append(c);
	isian.disabled = kirim.disabled = false;
}

// The kind of page only ("Form/Sales Order"): a document's name can be a customer.
const halaman = () => {
	const r = frappe.get_route() || [];
	return (["Form", "List", "query-report"].includes(r[0]) ? r.slice(0, 2) : r.slice(0, 1)).join("/");
};

async function tanya(teks) {
	teks = teks.trim();
	if (!teks || tunggu || !boot.aktif) return;
	const ini = ++giliran;
	tunggu = true;
	kirim.disabled = true;
	log.querySelector(".erp-as-contoh")?.remove();
	log.querySelectorAll(".erp-as-galat").forEach((g) => g.remove());
	const milik = gelembungPesan("user", teks);
	const pikir = gelembungPesan("assistant", __("Looking it up..."));
	pikir.classList.add("erp-as-pikir");
	log.scrollTop = log.scrollHeight;
	isian.value = "";
	let r;
	try {
		const kirim_ini = JSON.stringify([...riwayat, { peran: "user", teks }].slice(-11));
		r = await panggil("erp_internal.asisten.tanya", { riwayat: kirim_ini, halaman: halaman() }, true);
	} catch (e) {
		r = { galat: e.message };
	}
	if (ini !== giliran) return;
	tunggu = false;
	kirim.disabled = false;
	pikir.remove();
	if (r.jawab) {
		riwayat.push({ peran: "user", teks }, { peran: "assistant", teks: r.jawab });
		gelembungPesan("assistant", r.jawab);
		// The question on top, so a long answer is read from its start.
		log.scrollTop = milik.offsetTop - 8;
	} else {
		milik.remove();
		if (!isian.value) isian.value = teks; // nothing typed is lost
		const g = gelembungPesan("user", r.galat);
		g.className = "erp-as-pesan erp-as-galat";
		log.scrollTop = log.scrollHeight;
	}
}

function buat() {
	panel = el("section", "erp-as");
	panel.setAttribute("role", "dialog");
	panel.setAttribute("aria-label", __("Assistant"));
	const kepala = el("header", "erp-as-kepala");
	kepala.append(
		ikon("message-circle-question-mark"),
		el("h2", "", __("Assistant")),
		tombol("erp-as-tombol", "rotate-ccw", __("New chat"), () => {
			kosongkan();
			isian.focus();
		}),
		tombol("erp-as-tombol", "x", __("Close"), tutup)
	);
	log = el("div", "erp-as-log");
	log.setAttribute("role", "log");
	log.tabIndex = 0;
	const form = el("form", "erp-as-form");
	isian = el("textarea", "form-control");
	isian.rows = 2;
	isian.maxLength = boot.maks;
	isian.placeholder = __("Type your question");
	isian.setAttribute("aria-label", __("Type your question"));
	kirim = tombol("btn btn-primary erp-as-kirim", "send-horizontal", __("Send"), () => {});
	kirim.type = "submit";
	form.append(isian, kirim);
	form.addEventListener("submit", (e) => {
		e.preventDefault();
		tanya(isian.value);
	});
	isian.addEventListener("keydown", (e) => {
		if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
		e.preventDefault();
		tanya(isian.value);
	});
	// The desk's own shortcuts (Esc, letters) must not run while somebody types here.
	panel.addEventListener("keydown", (e) => {
		e.stopPropagation();
		if (e.key === "Escape") tutup();
	});
	log.addEventListener("click", (e) => {
		if (e.target.closest("a") && window.innerWidth < 768) tutup();
	});
	const catatan = el("p", "erp-as-catatan", __("Answers come from AI and can be wrong. Do not type customer data or prices."));
	panel.append(kepala, log, form, catatan);
	document.body.append(panel);
	kosongkan();
}

function buka() {
	if (!panel) buat();
	document.body.classList.add("erp-as-buka");
	gelembung.setAttribute("aria-expanded", "true");
	// Switched off the box takes no focus, and Esc is heard only inside the panel.
	(isian.disabled ? log : isian).focus();
}
function tutup() {
	document.body.classList.remove("erp-as-buka");
	gelembung.setAttribute("aria-expanded", "false");
	gelembung.focus();
}

if (boot) {
	frappe.provide("erp_internal");
	erp_internal.asisten = { buka, tutup };
	$(document).on("app_ready", () => {
		gelembung = tombol("erp-as-gelembung", "message-circle-question-mark", __("Ask the assistant"), buka);
		gelembung.setAttribute("aria-expanded", "false");
		document.body.append(gelembung);
	});
}
