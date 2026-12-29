// "Send to Gudang Pluit" on the Stock Entry list: a new Material Transfer with both warehouses filled, so only the
// items are left to type (the Admin moves finished goods every 2 or 3 days, Abel 2026-12-29). ERPNext's own list
// settings stay.
{
	const s = (frappe.listview_settings["Stock Entry"] ??= {});
	const asli = s.onload;
	s.onload = function (listview) {
		asli?.call(this, listview);
		if (!frappe.model.can_create("Stock Entry")) return;
		listview.page.add_inner_button(__("Send to Gudang Pluit"), async () => {
			const company = frappe.defaults.get_user_default("Company");
			const { message } = await frappe.db.get_value("Company", company, "abbr");
			// Not frappe.new_doc: it leaves out both warehouses, which ERPNext marks `no_copy`.
			await frappe.model.with_doctype("Stock Entry");
			const doc = Object.assign(frappe.model.get_new_doc("Stock Entry", null, null, true), {
				company,
				stock_entry_type: "Material Transfer",
				purpose: "Material Transfer",
				from_warehouse: `Gudang Barang Jadi - ${message.abbr}`,
				to_warehouse: `Gudang Pluit - ${message.abbr}`,
			});
			frappe.set_route("Form", "Stock Entry", doc.name);
		});
	};
}
