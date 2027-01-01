// Missing data notices (kelengkapan.py): orange notes on the Item, Sales Order and Work Order forms, and the link
// in every notice that opens the place where it is fixed. A fix is a plain object from the server:
//   {doctype, name, field}        that form, scrolled to the field
//   {doctype, name, varian}       the template's Create Variant dialog, filled (the pigment of a colour)
//   {doctype, baru, baris}        a new document prefilled with `baru`, rows `baris` added on its form
//   {laporan, filters}            a report
//   {alamat: {doctype, name}}     the address of a customer or supplier
// What a small window can hold is filled in there, on the page the user is on (Abel 2026-12-31): an address, a price, a
// machine capacity, a product's packing. The rest opens its own form.
// Notes never block a save; any error leaves the form as it is.

frappe.provide("erp.kelengkapan");

let tunggu = null; // a fix to finish once its form has loaded

const JENDELA = ["Item Price", "Machine Capacity"]; // new ones made in Frappe's own New ... dialog

function boleh(fix) {
	if (fix.alamat) return frappe.model.can_create("Address");
	if (fix.laporan) return true;
	if (fix.baru || fix.varian) return frappe.model.can_create(fix.doctype);
	return frappe.model.can_write(fix.doctype);
}

// An HTML link, or the plain text when this user cannot open the fix. Text and fix are escaped.
erp.kelengkapan.tautan = function (teks, fix) {
	const aman = frappe.utils.escape_html(teks || "");
	if (!fix || !boleh(fix)) return aman;
	const data = frappe.utils.escape_html(JSON.stringify(fix));
	return `<a href="#" class="erp-perbaiki" data-perbaiki="${data}">${aman}</a>`;
};

function selesaikan(frm, fix) {
	if (fix.field) {
		frm.scroll_to_field(fix.field);
	}
	if (fix.varian && window.erpnext?.item?.show_single_variant_dialog) {
		window.erpnext.item.show_single_variant_dialog(frm);
		// ERPNext keeps the dialog to itself; it becomes cur_dialog once shown.
		const isi = (sisa) => {
			const d = window.cur_dialog;
			if (d && Object.keys(fix.varian).every((k) => d.fields_dict[k])) {
				Object.entries(fix.varian).forEach(([k, v]) => d.set_value(k, v));
			} else if (sisa > 0) {
				setTimeout(() => isi(sisa - 1), 100);
			}
		};
		isi(30);
	}
	Object.entries(fix.baris || {}).forEach(([tabel, rows]) => {
		frm.clear_table(tabel);
		rows.forEach((nilai) => {
			const row = frm.add_child(tabel);
			// set_value runs the row's triggers (item details, rate, UOM).
			frappe.model.set_value(row.doctype, row.name, nilai);
		});
		frm.refresh_field(tabel);
	});
}

// The page below the window shows the new data at once.
function segarkan_layar() {
	if (frappe.get_route()[0] === "query-report") frappe.query_report?.refresh();
	else if (cur_frm) muat(cur_frm);
}

function jendela(title, fields, simpan) {
	const d = new frappe.ui.Dialog({
		title,
		fields,
		primary_action_label: __("Save"),
		async primary_action(isi) {
			d.disable_primary_action(); // a second click would save it twice
			try {
				await simpan(isi);
				d.hide();
			} finally {
				d.enable_primary_action(); // refused: the server's message shows, what was typed stays
			}
		},
	});
	d.show();
}

async function isi_alamat({ doctype, name }) {
	const frm = cur_frm;
	const { doc } = frm;
	const field = ALAMAT[frm.doctype][1];
	const pakai = (alamat) => frm.doc === doc && frm.set_value(field, alamat);
	// Filled in elsewhere since this form was opened: use that one, never a second.
	const ada = await frappe.xcall("frappe.contacts.doctype.address.address.get_default_address", { doctype, name });
	if (ada) return pakai(ada);
	jendela(
		__("Address of {0}", [name]),
		[
			{ fieldname: "address_line1", fieldtype: "Small Text", label: __("Address"), reqd: 1, max_height: "80px" },
			{ fieldname: "city", fieldtype: "Data", label: __("City"), reqd: 1 },
			{ fieldtype: "Column Break" },
			{ fieldname: "phone", fieldtype: "Data", label: __("Phone"), options: "Phone" },
			{ fieldname: "pincode", fieldtype: "Data", label: __("Postal Code") },
		],
		async (isi) => {
			const alamat = await frappe.db.insert({
				doctype: "Address",
				address_title: name,
				address_type: "Billing",
				country: frappe.boot.sysdefaults.country || "Indonesia",
				is_primary_address: 1,
				links: [{ link_doctype: doctype, link_name: name }],
				...isi,
				address_line1: isi.address_line1.replace(/\s*\n\s*/g, ", "), // one line in ERPNext
			});
			await pakai(alamat.name);
		},
	);
}

function isi_kemasan(item) {
	jendela(
		__("Packing of {0}", [item]),
		[
			{
				fieldname: "kemasan",
				fieldtype: "Table",
				label: __("Packing"),
				reqd: 1,
				in_place_edit: true,
				data: [{ idx: 1, name: "row 1" }], // ready to type in
				fields: [
					{
						fieldname: "packing_item",
						fieldtype: "Link",
						options: "Item",
						label: __("Packing Item"),
						in_list_view: 1,
						reqd: 1,
						get_query: () => ({ filters: { item_group: "Kemasan", disabled: 0 } }),
					},
					{ fieldname: "pieces", fieldtype: "Int", label: __("Pieces per Packing"), in_list_view: 1, reqd: 1 },
				],
			},
		],
		async ({ kemasan }) => {
			const doc = await frappe.xcall("frappe.client.get", { doctype: "Item", name: item });
			for (const { packing_item, pieces } of kemasan) (doc.erp_kemasan ||= []).push({ packing_item, pieces });
			await frappe.xcall("frappe.client.save", { doc });
			segarkan_layar();
		},
	);
}

// The Machine Capacity form's button (machine_capacity.js) and its window: without BOMs a Work Order cannot use the row.
erp.kelengkapan.buat_bom = async function (nama) {
	const h = await frappe.xcall("erp_internal.planning.kapasitas.buat_bom_kapasitas", { nama });
	frappe.show_alert({
		message: __("BOMs made: {0}, unchanged: {1}, switched off: {2}.", [
			h.dibuat.length,
			h.tetap.length,
			h.nonaktif.length,
		]),
		indicator: "green",
	});
};

function buat_di_jendela(fix) {
	frappe.model.with_doctype(fix.doctype, () => {
		const doc = Object.assign(frappe.model.get_new_doc(fix.doctype, null, null, true), fix.baru);
		const selesai = async (baru) => {
			if (baru.doctype === "Item Price") isi_harga(baru);
			segarkan_layar();
			if (baru.doctype === "Machine Capacity") await erp.kelengkapan.buat_bom(baru.name);
		};
		// Refused: the window stays, instead of opening the full form.
		const siap = (d) => (d.skip_redirect_on_error = true);
		frappe.ui.form.make_quick_entry(fix.doctype, selesai, siap, doc, true);
	});
}

// The order below: its lines of this item still at 0 take the new price.
function isi_harga({ item_code, uom, price_list_rate }) {
	if (cur_frm?.doctype !== "Sales Order" || cur_frm.doc.docstatus !== 0) return;
	for (const d of cur_frm.doc.items || []) {
		if (d.item_code !== item_code || d.uom !== uom || flt(d.rate)) continue;
		frappe.model
			.set_value(d.doctype, d.name, "price_list_rate", price_list_rate)
			.then(() => frappe.model.set_value(d.doctype, d.name, "rate", price_list_rate));
	}
}

erp.kelengkapan.buka = function (fix) {
	if (fix.alamat) return isi_alamat(fix.alamat);
	if (fix.baru && JENDELA.includes(fix.doctype)) return buat_di_jendela(fix);
	if (fix.field === "erp_kemasan" && !(cur_frm?.docname === fix.name && frappe.get_route()[0] === "Form"))
		return isi_kemasan(fix.name);
	if (fix.laporan) {
		frappe.set_route("query-report", fix.laporan, fix.filters || {});
		return;
	}
	if (fix.baru) {
		tunggu = fix.baris ? { ...fix, baru_doctype: fix.doctype } : null;
		frappe.new_doc(fix.doctype, { ...fix.baru });
		return;
	}
	if (cur_frm && cur_frm.doctype === fix.doctype && cur_frm.docname === fix.name) {
		selesaikan(cur_frm, fix);
		return;
	}
	tunggu = fix;
	frappe.set_route("Form", fix.doctype, fix.name);
};

$(document).on("click", "a.erp-perbaiki", function (e) {
	e.preventDefault();
	try {
		erp.kelengkapan.buka(JSON.parse($(this).attr("data-perbaiki")));
	} catch (err) {
		console.error(err);
	}
});

// One orange block of our own per form, removed and redrawn on each refresh (never another note's).
function tampilkan(frm, baris) {
	frm.__erp_kelengkapan?.remove();
	frm.__erp_kelengkapan = null;
	if (!baris.length) return;
	const html = baris.map((b) => `<div>${b}</div>`).join("");
	frm.__erp_kelengkapan = frm.dashboard.set_headline_alert(html, "orange");
	frm.__erp_kelengkapan?.find("a.erp-perbaiki").addClass("btn btn-default btn-xs").attr("role", "button");
}

function baris_server(pesan) {
	return pesan.map(
		(p) =>
			`${frappe.utils.escape_html(p.pesan)} ${erp.kelengkapan.tautan(p.cara, p.perbaiki)}`
	);
}

// Form → the party and its address field. The address is typed once and then used by every document.
const ALAMAT = {
	"Purchase Order": ["supplier", "supplier_address", "Supplier"],
	"Sales Order": ["customer", "customer_address", "Customer"],
	"Delivery Note": ["customer", "customer_address", "Customer"],
};

function baris_alamat({ doctype, doc }) {
	const [pihak, field, jenis] = ALAMAT[doctype];
	if (doc.docstatus !== 0 || !doc[pihak] || doc[field]) return [];
	const teks = __("{0} has no address yet.", [frappe.utils.escape_html(doc[`${pihak}_name`] || doc[pihak])]);
	const fix = { alamat: { doctype: jenis, name: doc[pihak] } };
	return [`${teks} ${erp.kelengkapan.tautan(__("Fill in the address"), fix)}`];
}

const hanya_alamat = (frm) => tampilkan(frm, baris_alamat(frm));

const MUAT = {
	"Purchase Order": hanya_alamat,
	"Delivery Note": hanya_alamat,
	Item(frm) {
		if (frm.is_new()) return tampilkan(frm, []);
		// The form object is reused for the next Item: draw only if it still shows this one.
		const nama = frm.doc.name;
		frappe
			.xcall("erp_internal.kelengkapan.untuk_item", { item: nama })
			.then((pesan) => frm.doc.name === nama && tampilkan(frm, baris_server(pesan)));
	},
	"Work Order"(frm) {
		const buka = frm.doc.docstatus === 0 || ["Not Started", "In Process"].includes(frm.doc.status);
		if (!buka || !frm.doc.production_item) return tampilkan(frm, []);
		const nama = frm.doc.name;
		const item = frm.doc.production_item;
		frappe
			.xcall("erp_internal.kelengkapan.untuk_produksi", { work_order: nama, item })
			.then(
				(pesan) =>
					frm.doc.name === nama &&
					frm.doc.production_item === item &&
					tampilkan(frm, baris_server(pesan))
			);
	},
	"Sales Order"(frm) {
		if (frm.doc.docstatus !== 0) return tampilkan(frm, []);
		// No list on the order yet: the default one (master._harga_bawaan keeps the global default set).
		const daftar = frm.doc.selling_price_list || frappe.defaults.get_default("selling_price_list");
		const baris = (frm.doc.items || [])
			.filter((r) => r.item_code && !flt(r.rate))
			.map((r) => {
				const fix = {
					doctype: "Item Price",
					baru: { item_code: r.item_code, price_list: daftar },
				};
				const teks = __("Line {0}: {1} has no selling price.", [
					r.idx,
					frappe.utils.escape_html(r.item_code),
				]);
				return `${teks} ${erp.kelengkapan.tautan(__("Add a selling price"), fix)}`;
			});
		tampilkan(frm, [...baris_alamat(frm), ...baris]);
	},
};

function muat(frm) {
	try {
		MUAT[frm.doctype]?.(frm);
	} catch (e) {
		// A courtesy note: never break a form for it.
	}
}

frappe.ui.form.on("Work Order", "production_item", muat);
// ERPNext writes `rate` without its trigger while it fills a line: look once the line is filled, not before.
const nanti = frappe.utils.debounce(muat, 400);
for (const [doctype, [pihak, field]] of Object.entries(ALAMAT))
	frappe.ui.form.on(doctype, { [pihak]: nanti, [field]: nanti }); // ERPNext fills the address after the party
frappe.ui.form.on("Sales Order Item", { item_code: nanti, price_list_rate: nanti, rate: nanti, items_remove: muat });

$(document).on("form-refresh", (e, frm) => {
	muat(frm);
	if (!tunggu) return;
	const fix = tunggu;
	const cocok = fix.baru_doctype
		? frm.doctype === fix.baru_doctype && frm.is_new()
		: frm.doctype === fix.doctype && frm.docname === fix.name;
	if (cocok) {
		tunggu = null;
		setTimeout(() => {
			try {
				selesaikan(frm, fix);
			} catch (err) {
				console.error(err);
			}
		}, 300);
	}
});
