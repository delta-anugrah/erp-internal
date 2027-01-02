// Order Progress: what was ordered, delivered and billed per PO, and what is left, like the Admin's monthly Excel.
frappe.query_reports["Order Progress"] = {
	filters: [
		{
			fieldname: "company",
			label: __("Company"),
			fieldtype: "Link",
			options: "Company",
			default: frappe.defaults.get_user_default("Company"),
			reqd: 1,
		},
		// Three months: in January an order of December that is still open must show.
		{
			fieldname: "dari",
			label: __("From"),
			fieldtype: "Date",
			default: frappe.datetime.add_months(frappe.datetime.month_start(), -2),
			reqd: 1,
		},
		{ fieldname: "sampai", label: __("To"), fieldtype: "Date", default: frappe.datetime.month_end(), reqd: 1 },
		{ fieldname: "customer", label: __("Customer"), fieldtype: "Link", options: "Customer" },
		{
			fieldname: "status",
			label: __("Status"),
			fieldtype: "Select",
			options: [
				{ value: "", label: __("All") },
				...["Outstanding", "Complete", "Closed"].map((value) => ({ value, label: __(value, null, "Order Progress") })),
			],
		},
	],
	formatter: (value, row, column, data, asli) => {
		if (value == null) return ""; // a second delivery's ordered quantity is an empty cell, not a zero
		// Names typed by people are escaped: Frappe puts a cell in as HTML.
		const aman = column.fieldtype === "Data" && typeof value === "string" ? frappe.utils.escape_html(value) : value;
		const isi = asli(aman, row, column, data);
		if (column.fieldname !== "status" || !data || data.total) return isi;
		return `<span class="indicator-pill ${data.selesai ? "green" : "orange"}">${frappe.utils.escape_html(value)}</span>`;
	},
	// The Admin's own Excel layout (excel_admin.py); Frappe's plain export stays in the menu.
	onload: (laporan) =>
		laporan.page.add_inner_button(__("Download Excel"), () =>
			open_url_post("/api/method/erp_internal.excel_admin.unduh", {
				laporan: "Order Progress",
				filters: JSON.stringify(laporan.get_filter_values(true)),
			})
		),
};
