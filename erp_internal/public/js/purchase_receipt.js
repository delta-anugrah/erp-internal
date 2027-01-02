// The header's Rejected Warehouse shows once a line has a rejected quantity (setup.TATA_FORM `syarat`); Frappe looks at
// `depends_on` again only when a field of the form itself changes, not one of a line.
frappe.ui.form.on("Purchase Receipt Item", {
	rejected_qty: (frm) => frm.layout.refresh_dependency(),
	items_remove: (frm) => frm.layout.refresh_dependency(),
});
