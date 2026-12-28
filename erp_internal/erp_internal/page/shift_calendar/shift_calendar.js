// Shift Calendar: which group works which shift. The logic lives in jadwal_shift.bundle.js: Desk caches page scripts
// in the browser until `bench clear-cache`, so this file stays small.
frappe.pages["shift-calendar"].on_page_load = function (wrapper) {
	frappe.ui.make_app_page({ parent: wrapper, title: __("Shift Calendar"), single_column: true });
	wrapper.siap = Promise.resolve(frappe.require("jadwal_shift.bundle.js")).then(
		() => (wrapper.ctl = erp.jadwal_shift.pasang(wrapper))
	);
	// No dialog: an inline line instead (textContent).
	wrapper.siap.catch(() => {
		wrapper.page.body[0].textContent = __("The shift calendar could not be loaded.");
	});
};

frappe.pages["shift-calendar"].on_page_show = function (wrapper) {
	wrapper.siap?.then(() => wrapper.ctl.muat()).catch(() => {});
};
