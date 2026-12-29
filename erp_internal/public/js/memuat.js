// "Loading..." on every page of the desk (Abel 2026-12-29): Frappe leaves the old page or a blank one on screen until the
// server answers. Shown when a move takes longer than TUNDA, until the new page holds something.
const TUNDA = 400;
const BATAS = 30000; // a page that stays empty must not spin for ever

const tanda = document.createElement("div");
tanda.className = "erp-memuat";
tanda.setAttribute("role", "status");
let jam = null;

// The page on screen has nothing to read yet. The Production Floor draws in a shadow root and has its own card.
function kosong(hal) {
	if (hal.querySelector(".erp-ih[aria-busy='true'], .erp-js[aria-busy='true']")) return true;
	const lantai = hal.querySelector(".lantai-host");
	if (lantai) return !lantai.shadowRoot;
	return !(hal.querySelector(".layout-main-section") || hal).innerText.trim();
}

function selesai() {
	clearInterval(jam);
	jam = null;
	tanda.remove();
}

// Also called by the pages that fetch their own data (Daily Input, Shift Calendar), with aria-busy on their root.
function mulai() {
	selesai();
	const awal = Date.now();
	const dulu = frappe.container?.page;
	jam = setInterval(() => {
		const hal = frappe.container?.page;
		const lewat = Date.now() - awal;
		// Still the old page: on its way only while a request runs (a move within one page changes nothing).
		const jalan = !hal || (hal === dulu && frappe.request.ajax_count > 0) || kosong(hal);
		if (!jalan || lewat > BATAS) return selesai();
		if (lewat < TUNDA || tanda.isConnected) return;
		tanda.textContent = __("Loading...");
		document.body.append(tanda);
	}, 100);
}

frappe.provide("erp_internal");
erp_internal.memuat = mulai;

const asli = frappe.router.route;
frappe.router.route = function (...args) {
	try {
		mulai();
	} catch (e) {
		console.error("erp_internal memuat", e);
	}
	return asli.apply(this, args);
};
