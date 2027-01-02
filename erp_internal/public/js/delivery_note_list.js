// "One Invoice for All" on the Delivery Note list: one draft Sales Invoice for the ticked notes of one customer
// (the Admin 2026-12-30). ERPNext's own action makes an invoice per note.
{
	const s = (frappe.listview_settings["Delivery Note"] ??= {});
	const asli = s.onload;
	s.onload = function (listview) {
		asli?.call(this, listview);
		if (!frappe.model.can_create("Sales Invoice")) return;
		listview.page.add_action_item(__("One Invoice for All"), async () => {
			const surat = listview.get_checked_items();
			if (surat.some((d) => d.docstatus !== 1)) return frappe.msgprint(__("Submit the delivery notes first."));
			if (new Set(surat.map((d) => d.customer)).size !== 1) {
				return frappe.msgprint(__("Pick delivery notes of one customer."));
			}
			await frappe.model.with_doctype("Sales Invoice");
			const { message } = await frappe.call({
				method: "frappe.model.mapper.map_docs",
				args: {
					method: "erpnext.stock.doctype.delivery_note.delivery_note.make_sales_invoice",
					source_names: JSON.stringify(surat.map((d) => d.name).sort()),
					// A new invoice to fill, as a form sends it: the web API turns null into "", which ERPNext refuses.
					target_doc: frappe.model.get_new_doc("Sales Invoice"),
				},
				freeze: true,
			});
			const [faktur] = frappe.model.sync(message);
			frappe.set_route("Form", faktur.doctype, faktur.name);
		});
	};
}
