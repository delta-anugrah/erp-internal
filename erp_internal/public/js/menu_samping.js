// One menu grouped by the work instead of the icon rail and ERPNext's modules (Abel, 2026-11-03 and 2026-12-29).
// Every group of `frappe.boot.erp_menu` (tampilan.menu_samping, table MENU) becomes a collapsible Section Break with
// its links under it, on every page of a module in `frappe.boot.erp_shell`, so Frappe still draws, opens and
// highlights everything itself. Without a dock Frappe already puts search, notifications and the user menu in the
// sidebar and folds it to icons. A bare /desk opens Beranda. Any failure here leaves Frappe's own dock and sidebar.

frappe.provide("erp_internal.menu_samping");

// tampilan.MODUL_TANPA_IKON: no link of the menu, but a page Frappe opens there still shows it.
const TANPA_IKON = ["Accounts", "Leaves"];
// One open/closed state for the whole menu; Frappe keys it per module, so groups would jump between pages.
const KUNCI_STATUS = "erp_menu_2";

const punya_beranda = () => !!frappe.boot?.page_info?.beranda;

function pakai_menu(shell) {
	const s = frappe.boot.erp_shell || [];
	return s.includes(shell) || (s.length > 0 && TANPA_IKON.includes(shell));
}

// The menu as one sidebar item list: Beranda, then per group a Section Break with its links as children, each routed
// into its own module's shell. A group without a label (Produksi's) is a plain list.
erp_internal.menu_samping.gabung = function (menu, beranda = punya_beranda()) {
	const items = [];
	if (beranda)
		items.push({ type: "Link", link_type: "Page", link_to: "beranda", label: __("Home"), icon: "house", child: 0 });
	for (const m of menu) {
		if (m.label)
			items.push({
				type: "Section Break",
				label: __(m.label),
				icon: m.icon,
				collapsible: 1,
				keep_closed: m.lipat,
				erp_grup: m.kunci,
			});
		for (const i of m.items) items.push({ ...i, label: __(i.label), child: m.label ? 1 : 0 });
	}
	return items;
};

// A bare /desk (login of a signed-in browser, the logo, the phone's Home) is Beranda; the Apps screen keeps its own
// address, /desk/desktop. Frappe's own re-route table: coming from Beranda it goes back instead of looping.
if (punya_beranda()) frappe.re_route[""] = "beranda";

function tambal(cls, nama, baru) {
	const asli = cls.prototype[nama];
	cls.prototype[nama] = function (...args) {
		try {
			return baru.call(this, asli, args);
		} catch (e) {
			console.error("erp_internal menu_samping", e);
			return asli.apply(this, args);
		}
	};
}

tambal(frappe.ui.Sidebar, "load_sidebar_data", function (asli, args) {
	asli.apply(this, args);
	const pakai = pakai_menu(this.current_module);
	$("body").toggleClass("erp-menu", pakai);
	if (!pakai) return;
	this.sidebar_items = erp_internal.menu_samping.gabung(frappe.boot.erp_menu || []);
	this.nest_section_items();
});

// Only the group of the lit link is open (Abel 2026-12-29). A page the menu does not list keeps the last one; before
// any link was lit the groups stay as they are.
let grup_terakhir = null;
function satu_grup(sidebar) {
	const lit = sidebar.active_item?.get(0);
	const grup = sidebar.items.filter((i) => i.item?.erp_grup);
	if (lit) grup_terakhir = grup.find((g) => g.wrapper?.get(0)?.contains(lit))?.item.erp_grup || "";
	if (grup_terakhir === null) return;
	// Folded to icons, Frappe keeps every group open and takes `old_state` back when the menu unfolds.
	const ikon_saja = !sidebar.sidebar_expanded && !sidebar.panel_can_close();
	for (const g of grup) {
		const tutup = g.item.erp_grup !== grup_terakhir;
		g.old_state = tutup;
		if (!ikon_saja && g.collapsed !== tutup) tutup ? g.close() : g.open();
	}
}

tambal(frappe.ui.Sidebar, "make_sidebar", function (asli, args) {
	asli.apply(this, args);
	if (pakai_menu(this.current_module)) satu_grup(this);
});

// Frappe calls this on every move and when the menu unfolds: a group opened by hand stays until another link is lit.
tambal(frappe.ui.Sidebar, "highlight_active_item", function (asli, args) {
	const dulu = this.erp_nyala;
	asli.apply(this, args);
	this.erp_nyala = this.active_item?.find(".item-anchor").attr("href");
	if (this.erp_nyala !== dulu && pakai_menu(this.current_module)) satu_grup(this);
});

// No dock on our pages: the menu is the switcher.
tambal(frappe.ui.Sidebar, "dock_enabled", function (asli, args) {
	return pakai_menu(this.current_module) ? false : asli.apply(this, args);
});

// A link sits in its own module's shell, not in the shell on screen.
tambal(frappe.ui.sidebar_item.TypeLink, "get_path", function (asli, args) {
	if (!this.item.erp_shell) return asli.apply(this, args);
	return frappe.ui.sidebar_item.get_route(this.item, false, this.item.erp_shell);
});

tambal(frappe.ui.sidebar_item.TypeSectionBreak, "prepare", function (asli, args) {
	asli.apply(this, args);
	if (this.item.erp_grup) this.current_module = KUNCI_STATUS;
});

// Frappe draws no icon on a top-level Section Break; a menu header has one, and its name as a tooltip when folded.
tambal(frappe.ui.sidebar_item.TypeSectionBreak, "make", function (asli, args) {
	asli.apply(this, args);
	if (!this.item.erp_grup || !this.wrapper) return;
	this.wrapper
		.find(".section-break")
		.first()
		.attr("title", this.item.label)
		.prepend(
			`<span class="sidebar-item-icon">${frappe.utils.icon(
				this.item.icon,
				"sm",
				"",
				"",
				"current-color",
				true
			)}</span>`
		);
});

// The header names the company and the line worked in (lini.py), not a module, and its menu offers no module or app to switch to: that is the menu's
// (and Beranda's) work now.
tambal(frappe.ui.SidebarHeader, "get_display_title", function (asli, args) {
	if (!pakai_menu(this.sidebar.current_module)) return asli.apply(this, args);
	return ["Delta Anugrah", frappe.boot.erp_lini?.aktif].filter(Boolean).join(" · ");
});
tambal(frappe.ui.SidebarHeader, "switcher_items", function (asli, args) {
	return pakai_menu(this.sidebar.current_module) ? [] : asli.apply(this, args);
});
