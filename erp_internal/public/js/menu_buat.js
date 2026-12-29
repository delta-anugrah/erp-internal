// The Create menu of the sales forms keeps only what the factory uses (Abel 2026-12-29, "ringkas step2nya"): an order
// offered eleven documents. ERPNext adds the buttons itself, so the ones named here are dropped on their way in.
const BUANG = {
	"Sales Order": [
		"Pick List",
		"Production Plan",
		"Material Request",
		"Request for Raw Materials",
		"Purchase Order",
		"Project",
		"Payment Request",
	],
	"Delivery Note": ["Shipment", "Installation Note", "Delivery Trip", "Packing Slip"],
	"Sales Invoice": ["Payment Request", "Invoice Discounting", "Dunning", "Maintenance Schedule"],
};

const asli = frappe.ui.form.Form.prototype.add_custom_button;
frappe.ui.form.Form.prototype.add_custom_button = function (label, fn, grup) {
	if (grup === __("Create") && BUANG[this.doctype]?.some((b) => __(b) === label)) return $();
	return asli.apply(this, arguments);
};

// A Delivery Note made from an order: the order's lines know their warehouse, the note's own field stayed empty and
// had to be typed. With one warehouse on every line it fills by itself.
frappe.ui.form.on("Delivery Note", {
	refresh(frm) {
		if (!frm.is_new() || frm.doc.set_warehouse) return;
		const gudang = new Set((frm.doc.items || []).filter((i) => i.item_code).map((i) => i.warehouse));
		if (gudang.size === 1 && !gudang.has(undefined) && !gudang.has("")) frm.set_value("set_warehouse", [...gudang][0]);
	},
});
