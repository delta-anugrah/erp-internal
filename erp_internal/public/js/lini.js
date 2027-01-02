// The line an Admin works in, EPP or Pola Plastik (erp_internal/lini.py, `frappe.boot.erp_lini`): lists, the dropdowns of
// items, customers and suppliers, and reports show that line and what both share. A chip beside a list's title and the Line filter of a report say so.

frappe.provide("erp_internal.lini");

const lini = () => frappe.boot?.erp_lini || {};
const PILIH = "/desk/beranda/lini"; // the two cards
const saring = (nilai) => ["in", [nilai, ""]];

erp_internal.lini.pilih = async function (nilai) {
	await frappe.xcall("erp_internal.lini.pilih", { lini: nilai });
	// A full load: the menu, open lists and report filters all follow the new line.
	window.location.href = "/desk/beranda";
};

function tanda(page) {
	const { aktif } = lini();
	const judul = page?.wrapper?.find(".page-title, .title-area").first();
	if (!judul?.length || judul.find(".erp-lini-tanda").length || !aktif) return;
	const a = document.createElement("a");
	a.className = "erp-lini-tanda";
	a.href = PILIH;
	a.textContent = aktif;
	a.title = __("Only {0} and what both lines share. Click to change.", [aktif]);
	judul.append(a);
}

// ---- lists ----

const { ListView, QueryReport } = frappe.views;
const berlini = (doctype) => lini().aktif && lini().doctype.includes(doctype);

let untuk_alamat = false;
const saringan = ListView.prototype.get_filters_for_args;
ListView.prototype.get_filters_for_args = function (...args) {
	const hasil = saringan.apply(this, args);
	if (untuk_alamat || !berlini(this.doctype) || hasil.some((f) => f[1] === "erp_lini")) return hasil;
	return [...hasil, [this.doctype, "erp_lini", ...saring(lini().aktif)]];
};
// The address of a list keeps the user's own filters only: opened later, in the other line, it must not bring this one.
const alamat = ListView.prototype.get_search_params;
ListView.prototype.get_search_params = function (...args) {
	untuk_alamat = true;
	try {
		return alamat.apply(this, args);
	} finally {
		untuk_alamat = false;
	}
};
const gambar = ListView.prototype.render;
ListView.prototype.render = function (...args) {
	if (berlini(this.doctype)) tanda(this.page);
	return gambar.apply(this, args);
};

// ---- dropdowns ----

// Searches that pass our filter on to the table.
const BISA_SARING = ["item_query", "party_query"].map((q) => `erpnext.controllers.queries.${q}`);
// A document that has a line offers that line, whichever one is being worked in.
for (const Kelas of new Set([frappe.ui.form.ControlLink, frappe.ui.form.ControlLinkCombobox].filter(Boolean))) {
	if (!Object.hasOwn(Kelas.prototype, "set_custom_query")) continue;
	const asli = Kelas.prototype.set_custom_query;
	Kelas.prototype.set_custom_query = function (args) {
		asli.call(this, args);
		if (!lini().bisa || !lini().cari.includes(args.doctype) || (args.query && !BISA_SARING.includes(args.query))) return;
		const nilai = this.frm?.doc.erp_lini || lini().aktif;
		if (!nilai) return;
		if (Array.isArray(args.filters)) args.filters = [...args.filters, ["erp_lini", ...saring(nilai)]];
		else args.filters = { ...(args.filters || {}), erp_lini: saring(nilai) };
	};
}

// ---- reports ----

const siapkan = QueryReport.prototype.setup_filters;
QueryReport.prototype.setup_filters = function (...args) {
	const f = this.report_settings.filters;
	if (lini().bisa && lini().laporan.includes(this.report_name) && f && !f.some((d) => d.fieldname === "lini")) {
		f.push({
			fieldname: "lini",
			label: __("Line"),
			fieldtype: "Select",
			options: ["", ...lini().semua],
			default: lini().aktif || "",
			placeholder: __("Both lines"),
		});
	}
	return siapkan.apply(this, args);
};

// ---- a new Sales Order of a line with one customer ----

frappe.ui.form.on("Sales Order", {
	onload(frm) {
		const { pelanggan } = lini();
		if (pelanggan && frm.is_new() && !frm.doc.customer) frm.set_value("customer", pelanggan);
	},
});
