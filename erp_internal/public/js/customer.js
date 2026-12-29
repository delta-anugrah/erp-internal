// The price list a customer buys at (harga_daerah.py): selling lists only.
frappe.ui.form.on("Customer", {
	setup(frm) {
		frm.set_query("default_price_list", () => ({ filters: { selling: 1, enabled: 1 } }));
	},
});
