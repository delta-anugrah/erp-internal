// Stock Sheet: one warehouse, a row per document, in / out / left per item, like the Admin's "stok jembatan 3".
frappe.query_reports["Stock Sheet"] = {
	filters: [
		{
			fieldname: "company",
			label: __("Company"),
			fieldtype: "Link",
			options: "Company",
			default: frappe.defaults.get_user_default("Company"),
			reqd: 1,
		},
		{ fieldname: "dari", label: __("From"), fieldtype: "Date", default: frappe.datetime.month_start(), reqd: 1 },
		{ fieldname: "sampai", label: __("To"), fieldtype: "Date", default: frappe.datetime.month_end(), reqd: 1 },
		{
			fieldname: "item_group",
			label: __("Item Group"),
			fieldtype: "Select",
			options: ["Barang Jadi", "Bahan Baku", "Bahan Penolong", "Kemasan", "Pigmen"],
			default: "Barang Jadi",
			reqd: 1,
			// Another group lives in another warehouse: back to that group's own.
			on_change: (laporan) => {
				if (laporan.get_filter_value("gudang")) laporan.set_filter_value("gudang", ""); // refreshes by itself
				else laporan.refresh();
			},
		},
		{
			fieldname: "gudang",
			label: __("Warehouse"),
			fieldtype: "Link",
			options: "Warehouse",
			description: __("Empty: Gudang Pluit for finished goods, Gudang Bahan Baku for the rest."),
			get_query: () => ({
				filters: { company: frappe.query_report.get_filter_value("company"), is_group: 0 },
			}),
		},
		{
			fieldname: "item_code",
			label: __("Item"),
			fieldtype: "MultiSelectList",
			options: "Item",
			get_data: (txt) =>
				frappe.db.get_link_options("Item", txt, {
					item_group: frappe.query_report.get_filter_value("item_group"),
					has_variants: 0,
				}),
		},
	],
	formatter: (value, row, column, data, asli) => {
		if (value == null) return ""; // nothing in or out: an empty cell, not a zero
		// Names typed by people are escaped: Frappe puts a cell in as HTML.
		const aman = column.fieldtype === "Data" && typeof value === "string" ? frappe.utils.escape_html(value) : value;
		const isi = asli(aman, row, column, data);
		return /^s\d+$/.test(column.fieldname) ? `<b>${isi}</b>` : isi;
	},
	// The Admin's own Excel layout (excel_admin.py); Frappe's plain export stays in the menu.
	onload: (laporan) =>
		laporan.page.add_inner_button(__("Download Excel"), () =>
			open_url_post("/api/method/erp_internal.excel_admin.unduh", {
				laporan: "Stock Sheet",
				filters: JSON.stringify(laporan.get_filter_values(true)),
			})
		),
};
