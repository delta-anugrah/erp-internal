// Prices per Region. The logic lives in harga_daerah.bundle.js: Desk caches page scripts in the browser until
// `bench clear-cache`, so this file stays small.
frappe.pages["region-prices"].on_page_load = function (wrapper) {
	frappe.ui.make_app_page({ parent: wrapper, title: __("Prices per Region"), single_column: true });
	wrapper.siap = Promise.resolve(frappe.require("harga_daerah.bundle.js")).then(
		() => (wrapper.ctl = erp.harga_daerah.pasang(wrapper))
	);
	// No dialog: an inline line instead (textContent).
	wrapper.siap.catch(() => {
		wrapper.page.body[0].textContent = __("The prices could not be loaded.");
	});
};

frappe.pages["region-prices"].on_page_show = function (wrapper) {
	wrapper.siap?.then(() => wrapper.ctl.muat()).catch(() => {});
};
