// Beranda: the first page after login. The logic lives in beranda.bundle.js: Desk caches page scripts in the browser
// until `bench clear-cache`, so this file stays small. If the bundle fails, the user still gets their links.
frappe.pages["beranda"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: __("Home"),
		single_column: true,
		hide_sidebar: true,
		hide_dock: true,
	});
	page.page_head?.hide();
	const daftar = (e) => {
		console.error("erp_internal: beranda", e);
		const isi = document.createElement("div");
		isi.className = "erp-b erp-b-polos";
		isi.appendChild(document.createElement("p")).textContent = __("Home could not be drawn. These are your menus:");
		const ul = isi.appendChild(document.createElement("ul"));
		for (const i of (frappe.boot.erp_menu || []).flatMap((m) => m.items)) {
			const a = ul.appendChild(document.createElement("li")).appendChild(document.createElement("a"));
			a.href = frappe.ui.sidebar_item.get_route(i, false, i.erp_shell);
			a.textContent = __(i.label);
		}
		page.body[0].replaceChildren(isi);
	};
	Promise.resolve(frappe.require("beranda.bundle.js"))
		.then(() => erp.beranda.pasang(wrapper))
		.catch(daftar);
};
