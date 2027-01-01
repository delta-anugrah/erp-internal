// seal_cap.py: a Seal Cap line's price follows its machine; set when the machine, item or UOM changes (the
// server sets it again on save).
// shortcut: delayed 800 ms to land after ERPNext's own item and UOM price lookups; on a very slow server the form
// may show the list price until save, when `harga_mesin` corrects it. Upgrade: chain on ERPNext's lookup promise.
function harga_mesin(frm, cdt, cdn) {
	const r = locals[cdt][cdn];
	if (!r.item_code || !r.erp_mesin) return;
	setTimeout(() => {
		frappe
			.xcall("erp_internal.seal_cap.harga", { item_code: r.item_code, mesin: r.erp_mesin })
			.then((harga) => {
				if (harga == null) return;
				const n = harga * flt(r.conversion_factor || 1);
				frappe.model
					.set_value(cdt, cdn, "price_list_rate", n)
					.then(() => frappe.model.set_value(cdt, cdn, "rate", n));
			});
	}, 800);
}

// The line's Machine list: only the machines its item is priced on (`seal_cap.cari_mesin`), else every machine.
frappe.ui.form.on("Sales Order", {
	setup(frm) {
		frm.set_query("erp_mesin", "items", (doc, cdt, cdn) => ({
			query: "erp_internal.seal_cap.cari_mesin",
			filters: { item: locals[cdt][cdn].item_code || "" },
		}));
	},
});

// A Seal Cap order's PO number is proposed (`pesanan.usul_nomor_po`): the number after the highest one, the brand, the
// month. It only ever replaces an empty number or its own earlier proposal on the same new order, never a typed one.
async function usul_nomor(frm) {
	const { doc } = frm;
	const punya_kita = () => !doc.po_no || (frm.erp_usul?.name === doc.name && frm.erp_usul.nomor === doc.po_no);
	if (!doc.__islocal || !punya_kita()) return;
	const items = (doc.items || []).map((d) => d.item_code).filter(Boolean);
	const nomor = items.length
		? await frappe.xcall("erp_internal.pesanan.usul_nomor_po", { items, tanggal: doc.transaction_date })
		: null;
	if (frm.doc !== doc || !punya_kita() || (nomor || "") === (doc.po_no || "")) return;
	frm.erp_usul = { name: doc.name, nomor };
	frm.set_value("po_no", nomor || "");
}

// ERPNext's "Update Items" window asks for a date on every line; here an order may have none.
if (!erpnext.utils.update_child_items.erp_internal) {
	const asli = erpnext.utils.update_child_items;
	erpnext.utils.update_child_items = function (opts) {
		if (opts.frm.doctype !== "Sales Order") return asli.call(this, opts);
		const { Dialog } = frappe.ui;
		frappe.ui.Dialog = class extends Dialog {
			constructor(o) {
				const tanggal = o.fields?.[0]?.fields?.find((f) => f.fieldname === "delivery_date");
				if (tanggal) tanggal.reqd = 0;
				super(o);
			}
		};
		try {
			return asli.call(this, opts); // builds its window before it returns
		} finally {
			frappe.ui.Dialog = Dialog;
		}
	};
	erpnext.utils.update_child_items.erp_internal = true;
}

frappe.ui.form.on("Sales Order", {
	setup(frm) {
		// ERPNext's form asks for a date on every line too.
		frm.cscript.toggle_delivery_date = () => frm.fields_dict.items.grid.toggle_reqd("delivery_date", false);
	},
	transaction_date: usul_nomor,
	delivery_date(frm) {
		// Cleared: the lines too, or ERPNext fills the order's date again from them on save.
		if (frm.doc.delivery_date) return;
		for (const d of frm.doc.items || []) frappe.model.set_value(d.doctype, d.name, "delivery_date", null);
	},
});
frappe.ui.form.on("Sales Order Item", {
	erp_mesin: harga_mesin,
	item_code(frm, cdt, cdn) {
		harga_mesin(frm, cdt, cdn);
		usul_nomor(frm);
	},
	items_remove: usul_nomor,
	uom: harga_mesin,
	conversion_factor: harga_mesin,
});
