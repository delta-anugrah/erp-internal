// The User form. Without outgoing email (erp_internal/surel.py, `frappe.boot.erp_tanpa_email`): no Reset Password
// (it mails a link), no Create User Email, no Send Welcome Email. Passwords are set with Password > Change Password
// or the New User dialog's Set New Password. Loaded after Frappe's user.js (hooks doctype_js), so its buttons exist.
// For an Admin (no System Manager) the Roles & Permissions tab shows the Role Profiles only (Abel 2026-12-01): the
// grid of every role and module meant nothing to them, and the Module Profile follows the Role Profile on save
// (pengguna.profil_modul).

frappe.ui.form.on("User", {
	refresh(frm) {
		if (!frappe.user.has_role("System Manager")) {
			for (const f of ["roles_html", "sb_allow_modules", "module_profile", "modules_html"]) frm.toggle_display(f, false);
		}
		// Training Mode: for a Super Admin, where a training site exists (erp_internal/latihan.py)
		frm.toggle_display("erp_latihan", Boolean(frappe.boot.erp_latihan_ada) && frappe.user.has_role("System Manager"));
		if (!frappe.boot.erp_tanpa_email) return;
		frm.remove_custom_button(__("Reset Password"), __("Password"));
		frm.remove_custom_button(__("Create User Email"));
		frm.toggle_display("send_welcome_email", false);
	},
});
