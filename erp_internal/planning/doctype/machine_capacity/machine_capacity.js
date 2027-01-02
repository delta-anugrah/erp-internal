frappe.ui.form.on("Machine Capacity", {
	onload(frm) {
		if (!frm.is_new() || frm.doc.runner_reground) return;
		frappe.call({
			method: "erp_internal.planning.kapasitas.runner_digiling",
			callback: (r) => frm.set_value("runner_reground", r.message || 0),
		});
	},
	refresh(frm) {
		if (frm.is_new() || !frappe.user.has_role("Manufacturing Manager")) return;
		frm.add_custom_button(__("Make BOMs"), () => {
			frappe.dom.freeze();
			return erp.kelengkapan.buat_bom(frm.doc.name).finally(() => frappe.dom.unfreeze());
		});
	},
});
