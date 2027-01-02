// Sales List: every item sold in a period, one row per invoice line, like the Admin's monthly Excel.
frappe.query_reports["Sales List"] = {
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
		{ fieldname: "customer", label: __("Customer"), fieldtype: "Link", options: "Customer" },
	],
	// Nothing to say (the total's quantity, a second line's open amount) is an empty cell, not a zero.
	formatter: (value, row, column, data, asli) => {
		if (value == null) return "";
		// Names typed by people are escaped: Frappe puts a cell in as HTML.
		const aman = column.fieldtype === "Data" && typeof value === "string" ? frappe.utils.escape_html(value) : value;
		return asli(aman, row, column, data);
	},
	// The Admin's own Excel layout (excel_admin.py); Frappe's plain export stays in the menu.
	onload: (laporan) =>
		laporan.page.add_inner_button(__("Download Excel"), () =>
			open_url_post("/api/method/erp_internal.excel_admin.unduh", {
				laporan: "Sales List",
				filters: JSON.stringify(laporan.get_filter_values(true)),
			})
		),
};
