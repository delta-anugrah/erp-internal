// An items table with an empty row gets no further one (Abel 2026-12-31): "Add row" waits, and Tab on the last field goes to
// the empty row. Rows added by code (Add multiple, a paste, Get Items From) are not touched: they never ask to `show` one.

// Tab after the price makes the next row by itself; left empty, it had the save refused ("Item Code is required in row 2").
// A row somebody typed a quantity or a price in is not empty: it stays, and the save says which row has no item.
const ANGKA = ["qty", "received_qty", "rejected_qty", "rate", "price_list_rate", "basic_rate", "valuation_rate"];
const terisi = (d) =>
	d.item_code ||
	d.item_name ||
	d.description ||
	ANGKA.some((f) => flt(d[f]) !== flt(frappe.meta.get_docfield(d.doctype, f)?.default));

const sudah = new Set();
function buang_saat_simpan(doctype, tabel) {
	if (sudah.has(`${doctype}.${tabel}`)) return;
	sudah.add(`${doctype}.${tabel}`);
	frappe.ui.form.on(doctype, "validate", (frm) => {
		const semua = frm.doc[tabel] || [];
		const kosong = semua.filter((d) => !terisi(d));
		if (!kosong.length || kosong.length === semua.length) return; // none left: the form's own message says so
		for (const d of kosong) frappe.model.clear_doc(d.doctype, d.name);
		frm.refresh_field(tabel);
	});
}

const { ControlTable } = frappe.ui.form;
const buat = ControlTable.prototype.make;
ControlTable.prototype.make = function (...args) {
	buat.apply(this, args);
	const { grid, frm } = this;
	if (!frm || !grid || !frappe.meta.has_field(this.df.options, "item_code")) return;

	const kosong = () => (frm.doc[this.df.fieldname] || []).some((d) => !d.item_code && !d.item_name);
	const tandai = () => {
		const tunggu = kosong();
		grid.wrapper
			?.find(".grid-add-row")
			.prop("disabled", tunggu)
			.attr("title", tunggu ? __("Fill in the empty row first") : null);
	};
	const tambah = grid.add_new_row;
	grid.add_new_row = function (idx, callback, show, ...sisa) {
		if (show && !idx && kosong()) return;
		return tambah.call(this, idx, callback, show, ...sisa);
	};
	const segarkan = grid.refresh;
	grid.refresh = function (...a) {
		const hasil = segarkan.apply(this, a);
		tandai();
		return hasil;
	};
	frappe.model.on(this.df.options, "item_code", tandai);
	buang_saat_simpan(frm.doctype, this.df.fieldname);
};
