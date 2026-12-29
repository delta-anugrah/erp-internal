// Import from Excel. The logic lives in impor_excel.bundle.js: Desk caches page scripts in the browser until
// `bench clear-cache`, so this file stays small.
frappe.pages["import-excel"].on_page_load = function (wrapper) {
	frappe.ui.make_app_page({ parent: wrapper, title: __("Import from Excel"), single_column: true });
	wrapper.siap = Promise.resolve(frappe.require("impor_excel.bundle.js")).then(
		() => (wrapper.ctl = erp.impor_excel.pasang(wrapper))
	);
	// No dialog: an inline line instead (textContent).
	wrapper.siap.catch(() => {
		wrapper.page.body[0].textContent = __("The import page could not be loaded.");
	});
};

frappe.pages["import-excel"].on_page_show = function (wrapper) {
	wrapper.siap?.then(() => wrapper.ctl.tampil()).catch(() => {});
};
