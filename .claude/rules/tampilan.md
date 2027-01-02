---
paths: ["erp_internal/tampilan.py", "erp_internal/beranda.py", "erp_internal/lini.py", "erp_internal/public/js/lini.js", "tools/dua_lini.mjs", "erp_internal/public/js/beranda.bundle.js", "erp_internal/public/js/menu_samping.js", "erp_internal/public/js/memuat.js", "erp_internal/public/js/isian.js", "erp_internal/public/js/daftar.js", "erp_internal/translations/id.csv", "erp_internal/setup.py", "erp_internal/pengguna.py", "erp_internal/tests/test_tampilan.py", "tools/cek_layar.mjs", "erp_internal/contoh.py", "erp_internal/planning/**", "erp_internal/daily_input.py", "erp_internal/lampiran.py", "erp_internal/kelengkapan.py"]
---
# Navigation in Frappe v16 (what `tampilan.py` changes; built on v16.53, pinned v16.61 since 2026-11-30)

After login everyone lands on Beranda (page `beranda`, 2026-12-29, spec
`docs/superpowers/specs/2026-12-29-beranda-menu-kata-design.md`): big links in two layouts, "Kelompok" (groups) or "Alur
Kerja" (steps), kept per user (`beranda.simpan_tampilan`; Produksi has six buttons and no switch). It hides the left
menu; Data & Settings and Super Admin are views of the same page (`/desk/beranda/pengaturan`, `/super-admin`). One table,
`tampilan.MENU` (groups, `MENU_PRODUKSI`, steps `ALUR`, names `NAMA_MENU`, non-document links `LINK_URL`), feeds Beranda
and the left menu; a link shows only when the user's own sidebars hold it. `hooks.role_home_page` and
`frappe.re_route[""]` send login and a bare `/desk` there; the Apps screen is `/desk/desktop` (Super Admin: All apps).
When the bundle fails the page shows a plain list. Checks: `test_beranda`, `test_tampilan`, `tools/beranda.mjs`.

Under it the desk is module-first. Desktop Settings stays on "Apps" (`_halaman_apps`): no Desktop Icon grid, no Desktop
Icon rows. What a user sees, and the site layer we write for each (never the app's own row):

| Surface | App's row (read only) | Our site layer |
|---|---|---|
| Apps screen | `add_to_apps_screen` hook (erpnext: any desk user; hrms: Employee read) | `saring_aplikasi` (`extend_bootinfo`): a tile with no visible rail entry for the user is hidden |
| Rail of modules | `<app>/dock/<app>/<app>.json` (`Dock`, standard 1) | `Dock` with blank `user`: `IKON` order, rest `hidden` 1, title from `LABEL`; not shown on ERP and HR pages (the menu below) |
| Menu (ERP and HR pages) | none | `menu_samping` (`extend_bootinfo`, `erp_menu`) + `public/js/menu_samping.js`: Beranda, then the groups of `MENU` as collapsible headers |
| Module sidebar | `<app>/<module>/sidebar/<name>/<name>.json` (`Sidebar`) | `Custom Sidebar` with blank `user`: Home, then `SIDEBAR`, rest hidden |
| Module home | `Workspace` (standard, content blocks) | `Custom Workspace` (`PINTASAN`): shortcuts only (`BLOK_TETAP` empty: no number or link cards); each shortcut drawn as a card with its sidebar icon and a `KETERANGAN` line (boot `erp_pintasan`; a link in several sidebars keeps the first non-empty icon (Super Admin also gets Planning's own sidebar, whose rows are bare), else `IKON_LINK`; `test_kartu_pintasan` checks Admin and Super Admin on Stock, Buying, Manufacturing; `public/js/pintasan.js` wraps `frappe.widget.widget_factory.shortcut`; CSS `.erp-kartu`, Abel 2026-11-25) |
| Per user | none | `User.block_modules` from the Module Profile of the same name (`blok_profil`: Admin and Produksi outside `MODUL_BOLEH`, Super Admin only `MODUL_MATI`; `_modul_pengguna` keeps each profile's users on it at migrate, `pengguna.profil_modul` on every User save, and Administrator's own blocks on `MODUL_MATI`) |
| Unused modules | DocPerm | `MODUL_MATI` and HR's `DOCTYPE_MATI` (`_kunci_modul`, `doctype_mati()`): one Custom DocPerm for the Administrator role per DocType, so no other user reads, searches or opens them by URL; `saring_modul_mati` (`extend_bootinfo`) drops them and their reports from every boot (Administrator's search). Administrator still opens one by URL |

- `Sidebar` and standard `Dock`/`Workspace` content refuse edits outside developer mode; that is why everything is a
  layer. A saved dock layer drops entries it does not name, so `_dok` names every entry.
- Short screens (Samuel, 2026-10-28): each home's shortcuts point at exactly its sidebar's links
  (`test_rumah_sama_dengan_sidebar`), taken from the guides' flows (`docs/panduan/`). Modules (Admin): Stock, Selling, Buying,
  Manufacturing, Projects, HR (`Shift & Attendance`, `LABEL`), Settings; Produksi: Manufacturing only. Accounts and Leaves have no
  icon: invoices and payments sit in Selling and Buying, leave in HR. Their modules stay allowed
  (`MODUL_TANPA_IKON`) with a short sidebar and home, for a page Frappe opens in its own module. Admin-only
  shortcuts go last, so a Produksi home (which drops what they cannot read) has no gap. Stock Reconciliation
  (opening stock and stock count) is under Settings ("Opening Stock & Stock Count"). `_baris_sidebar` skips a
  base Dashboard row named like a DocType (Project, Attendance).
- The HR home is our own site Workspace "HR" (`RUMAH_SENDIRI`, `_rumah_sendiri`: public, module Shift and
  Attendance, `PINTASAN["HR"]` written into it), first in the Shift & Attendance sidebar; a standard Workspace keeps
  its app's title and `Custom Workspace` has no title field. So the page title, breadcrumb and tab read "HR"
  ("SDM" in Indonesian). The base "Shift & Attendance" home is hidden in the sidebar; its route still opens.
- Our module `Planning` has no Dock entry or Sidebar and stays blocked in the Admin and Produksi Module Profiles (Super Admin's blocks only `MODUL_MATI`); its Sales History
  is in `SIDEBAR["Selling"]` only, Order Readiness in Manufacturing, and the Planning
  DocTypes and reports in `SIDEBAR["Manufacturing"]` and `PINTASAN["Manufacturing"]`: Production Floor, Work Order,
  Daily Input (page `daily-input`, in place of the Production Entry list), Plan vs Actual, Machine Capacity, Shift Calendar (page `shift-calendar`) first (what Produksi reads), then Admin's (Workstation
  (`KHUSUS_ADMIN`: Produksi reads it but its menu leaves it out, `test_mesin_bukan_untuk_produksi`), Order
  Readiness, BOM, Sales Forecast, Item Lead Time), then MPS and MRP (Super Admin only). What Samuel did not ask for sits in
  `KHUSUS_SUPER_ADMIN` and closes its lists (Abel 2026-12-01; Sales Invoice and Payment Entry are Admin's since 2026-12-29, step "Bill the Customer"): Material
  Request and Purchase Invoice in Buying (after Expense Entry and Monthly Expenses), everything but Employee
  in HR (2026-12-29), so no lower profile's home has a gap; `menu_samping` builds `erp_sembunyi` from both tables; `SIDEBAR["Setup"]` and `PINTASAN["Home"]` hold
  Admin's four first (Users, Stock Reconciliation, Reject Reason, Missing Data (`kelengkapan.py`)), then the
  `KHUSUS_SUPER_ADMIN` settings pages and Frappe's Download Backups page (`backups`, `NAMA_LINK`) last, so an Admin's
  home has no gap (a Page shortcut the user may not open leaves an empty cell; Abel 2026-12-01; 13 shortcuts for
  Super Admin, the cap in `cek_layar`); Missing Documents (Admin only) and Warehouse (Super Admin only) close `SIDEBAR["Stock"]` and
  `PINTASAN["Stock"]`. The Planning module itself stays blocked for Admin and Produksi.
- Production Floor (page `production-floor`, `lantai.md`; in the menu under Every Day) is the first link of Manufacturing's sidebar after Home and
  the first shortcut of its home: `SIDEBAR` names it by its route and `NAMA_LINK` gives the label (a Page has no
  title in the sidebar row), `PINTASAN` uses `_p("production-floor", "Production Floor", "Page")`. The page hides the
  sidebar on purpose; coming back to it from a Work Order stays under `/desk/manufacturing/` (`cek_layar`).
- Production Floor tile on the Apps screen (Abel, 2026-10-29, "production floor di desk"): erp_internal's
  `add_to_apps_screen` (hooks.py; title Production Floor, `public/images/aplikasi-lantai.svg`, sequence 3), shown by
  `production_floor.boleh_buka` (the Page's own roles; never raises in boot). It has no dock, so `saring_aplikasi`
  skips it. Its route names the shell, `/desk/manufacturing/production-floor`: without it Frappe kept the user's home
  shell (`/desk/accounts/...`). Tile titles wrap to two lines (`erp_internal.bundle.css`, `.icons .icon-title`: Frappe's
  desktop.css loads later). `test_tile_production_floor`, `cek_layar` (tile, its href).
- Sidebar icons (Abel, 2026-10-29): `IKON_LINK` (link → lucide icon name, `/assets/frappe/icons/lucide/icons.svg`) gives
  every shown link an icon on every sidebar. `_baris_sidebar` sets it as the row's override only where it differs from
  the base row's icon (Frappe stores no override equal to the base, so an equal one would rewrite the sidebar on every
  migrate: `_jejak_sidebar` compares icons too). Add a link to `SIDEBAR` with an icon here; `test_ikon_sidebar` fails
  on a link without one.
- A form no sidebar lists opens under Frappe's `canonical_shell` guess, which sent the Production Entry form to
  Build (Produksi) and Accounts (Admin). `SHELL_DOKUMEN` (DocType → shells, the first the user has wins) overrides
  that boot map in `menu_samping` (Abel 2026-11-26; `test_menu_samping_per_profil`). Menus are unchanged.
- Blocking a module hides navigation only; DocPerm still decides document access.
- Keys are dock/sidebar names (`Shift & Attendance`), Module Profiles take Module Def names (`Shift and Attendance`).
- `Workspace Sidebar` and `Desktop Icon` are the retiring icon-grid batch (`frappe/desk/RETIRING.md`); don't use them.
- Reference code: `frappe/desk/doctype/{dock,sidebar,custom_sidebar,custom_workspace}/`, `frappe/desk/layers.py`.
- Three Role Profiles (`PROFIL_PERAN`): Produksi, Admin, Super Admin (were User, Admin, Developer until 2026-11-23: `patches/profil_tiga.py` renames them, `NAMA_LAMA`). Admin holds the manager roles plus ERPNext's *User roles (`_PERAN_USER`, not `ERP User`)
  (Stock Manager alone reads neither Company nor Stock Balance in v16) and `PERAN_ADMIN` ("ERP Admin"). Every
  profile must read Company (`test_izin_per_profil`); `setup.IZIN_TAMBAHAN` gives Manufacturing User that read.
- Produksi (was User; Samuel, 2026-11-23) is `PERAN_USER` ("ERP User") alone, no stock role: a plain list
  of six links (`MENU_PRODUKSI`), module Manufacturing only (`IKON`, `MODUL_BOLEH`). `PERAN_USER` holds Production Entry (create, submit, cancel, amend;
  its JSON), reads Machine Capacity, Reject Reason and Shift Group (JSON), Workstation, Work Order and Company
  (`setup.IZIN_TAMBAHAN`), opens the Production Floor, Shift Calendar and Plan vs Actual, and sets a machine's status through
  `production_floor.set_status` only; its Manufacturing sidebar shows only what it reads. No Sales History or Order
  Readiness. `setup.IZIN_DICABUT` (`_cabut_izin`) clears exactly the old User's listed rights on Price List, Account,
  Stock Settings and Customer Group at migrate, deleting a row only when no right is left on it. A Production Entry's Manufacture and Repack are made and cancelled with
  permissions ignored and `production_entry.FLAG_HASIL` (ERPNext v16.61 checks Work Order/BOM read on the session
  user while building the Manufacture lines, so `_baca_sumber` sets `frappe.session.user` to Administrator just for
  `make_stock_entry`, never `frappe.set_user`; the entry keeps its real owner); `production_entry.cek_stock_entry` (Stock Entry
  `validate`/`before_cancel`) refuses a Manufacture without it except for System Manager ("Record output in Daily
  Input."), and cancelling a Production Entry's own entry except through it. `work_order.js` hides ERPNext's
  Finish from anyone without System Manager; `setup.BAWAAN_WO` makes new Work Orders `skip_transfer` 1 (Property
  Setter `default`), so Produksi's output never waits for Start.
- Admin views Production Entry only (Manufacturing Manager and User keep read, report, export, print, email, share in
  its JSON) and does the stock work: Material Receipt, Delivery Note without a Sales Order (`setup.PENGATURAN_ALUR`
  `so_required` No). Frappe resaves a changed profile's users in a background job; `_pengguna_profil` does it at
  migrate.
- Admin's modules add `Setup`, shown as "Settings" (`LABEL`; in the menu, Data & Settings has users, opening stock and Missing Data; reject reasons are in no menu since 2026-12-30) (the business settings pages and Frappe's Download Backups page `backups` (`docs/cadangan-pc.md`), `KHUSUS_SUPER_ADMIN`, show only for System Manager: `menu_samping` drops them from the boot sidebars and sends `erp_sembunyi`, `pintasan.js` removes their home cards and editor blocks; DocPerms unchanged, the URL still opens; `test_pengaturan_khusus_super_admin`, Abel 2026-11-25); its home is
  ERPNext's `Home` Workspace (`PINTASAN["Home"]`). System Settings and Build stay with System Manager (`setup.PENGATURAN_SISTEM` sets `disable_system_update_notification` 1, so they never see Frappe's "New updates are available" popup: versions change only through `versi.json` and an image, 2026-11-30); Frappe's own
  Apps tile (`check_app_permission`) shows for Super Admin only.
- Excel export: `setup.IZIN_TAMBAHAN` gives `ERP Admin` read and `export` on Purchase Order, Sales Invoice and Delivery
  Note (ERPNext's manager roles have none), so their reports export too; `test_peran.test_admin_ekspor_dokumen`.
- User management: `setup.IZIN_TAMBAHAN` gives `ERP Admin` User read/write/create on permlevel 0 and 1 (roles sit on
  1). `pengguna.py` limits it: only roles in `PERAN_BOLEH_ADMIN` (Guest, All and Desk User pass; Administrator never does, though Frappe lists it in `AUTOMATIC_ROLES`), nothing that controls a Super Admin's or
  Administrator's access (`FIELD_AKSES`, roles, password, rename), and no sight of them in lists or link searches
  (`permission_query_conditions`: `daftar_user` leaves out those accounts, `daftar_profil_peran`/`daftar_profil_modul`
  show only Admin and Produksi; Abel 2026-11-30; a System Manager sees only the three `PROFIL_PERAN`, ERPNext's and
  HRMS's own profiles never, Abel 2026-12-01). `profil_modul` (User `before_validate`) sets the Module Profile from a
  single Role Profile of ours, and `user.js` hides the role and module grids and the Module Profile from users
  without System Manager. Frappe's `populate_role_profile_roles` drops any
  role ticked outside a user's Role Profiles by itself. ERPNext v16.61 refuses a non-System Manager linking an Employee to a Super Admin (`test_pengguna.test_karyawan_developer_tetap_bisa_disimpan`). An Admin- or Produksi-profile user never keeps the Employee role (neither
  profile has it; ERPNext adds it with an Employee record, hence its place in `PERAN_BOLEH_ADMIN`); HR Manager covers their attendance.
- Branding (`setup.MEREK`, `_pengaturan`): Website Settings `app_name`, `app_logo`, `splash_image`, `favicon` and
  Navbar Settings `app_logo` point at `/assets/erp_internal/images/` (public files, served through the
  `sites/assets` symlink, no build); System Settings `app_name` is "Delta Anugrah". Login uses `get_app_logo`
  (Website Settings first), the Apps screen top left Navbar Settings. `setup.LOGO` is `delta-anugrah.svg`, hand-drawn
  from the original JPEG; the PNGs (512 px logo, favicons) are rendered from it, the favicon stays PNG.
- App tiles, the sidebar header on ERP/HR pages and the rail's top slot on System pages: `tampilan.merek_aplikasi` (second `extend_bootinfo`, after `saring_aplikasi`)
  sets `app_title` from `NAMA_APLIKASI` (erpnext ERP, hrms HR, frappe System) and `app_logo_url` from
  `IKON_APLIKASI` (`public/images/aplikasi-*.svg`: Delta blue #1f4782 rounded square, white Lucide glyph, path data
  copied from lucide-static 1.47.0, ISC). The names are in `id.csv` and `test_layar_diterjemahkan`. The Delta logo
  stays on the navbar, login, splash and favicon only. Frappe's
  `workspace_payload` (the reply to a workspace saved from the desk) builds a fresh `app_data` without our hooks,
  so `hooks.override_whitelisted_methods` routes Frappe's five workspace writes (`new_page`,
  `update_workspace_settings`, `delete_page`, `set_workspace_module`, `restore_workspace_edits`) to
  `erp_internal/ruang_kerja.py`: Frappe's function runs unchanged, then `saring_aplikasi` and `merek_aplikasi` on
  the reply (`test_ruang_kerja`).
- One labelled menu instead of the rail (Abel, 2026-11-03: nobody knew what the bare icons meant), grouped by the work
  since 2026-12-29. `menu_samping` sends `erp_menu` (the groups of `MENU` the user has links in: `{kunci, label, icon,
  lipat, items}`), `erp_alur` (the steps) and `erp_shell` (the shells that show the menu). `public/js/menu_samping.js`
  (in `erp_internal.bundle.js`, needs `bench build`) patches Frappe's `Sidebar` on those shells and on Accounts/Leaves
  (`MODUL_TANPA_IKON`): Beranda first, then one `Section Break` per group (icon drawn by us, open/closed state under one
  key `erp_menu_2`, `lipat` starts folded), each link routed into its own shell (`TypeLink.get_path`); only the lit link's
  group is open (`satu_grup`, Abel 2026-12-29): one opened by hand stays until another link is lit, and a page the menu does not
  list keeps the last group. `public/js/memuat.js` (same bundle) wraps `frappe.router.route`: a "Loading..." sign when a move
  takes over 0.4 s, until the new page holds something; Daily Input and the Shift Calendar call `erp_internal.memuat` too,
  with `aria-busy` on their root. `cek_layar` checks both. Produksi's list has no groups. `Sidebar.dock_enabled` returns false there, so Frappe
  runs dock-less: search, notifications and the user menu sit in the sidebar, the header reads "Delta Anugrah", plus " · EPP" or " · Pola Plastik" while a line is picked, and offers
  no app or module switch, and folding leaves a rail of group icons (our CSS hides the links). Every patch falls back to
  Frappe's own code on an error. Frappe's System app (Build) keeps its rail. Every icon we name must exist in the sprite
  (`test_ikon_ada`). The old module homes still open by URL; nothing links to them (the floor's back button leads to
  Beranda). `cek_layar` checks the groups per profile, the lit link, a link of another group, an Accounts page (Admin),
  Build's rail (Super Admin), the folded rail and the phone menu (v16.61: a bottom sheet opened by tapping the page
  title, closed after a link).
- `MENU` is short on purpose (Abel 2026-12-30): a page nobody uses goes in no group; `SIDEBAR` keeps it, so it opens by
  URL. `test_menu_per_profil` holds the exact lists, `tools/beranda.mjs` `JUMLAH` the counts.
- Fields (`public/js/isian.js`, Abel 2026-12-30): Frappe's searchable combobox is a System Setting still labelled Beta
  (`enable_combobox_link_field`, `setup.PENGATURAN_SISTEM`; the browser reads it from the site's defaults, which only a
  save of System Settings writes, never `set_single_value`). We add its arrow, put the same dropdown over each
  `<select>` (the native one stays, class `erp-pilih-asli`; `erp_internal.dropdown` for our own pages), a placeholder per
  field type and drop "Create new" for Item Group and UOM. The placeholder is patched on the base class each control
  really has: another app replaces `ControlData` after dates, numbers and links were built on the first one.
- Item Group lists and dropdowns leave out ERPNext's own groups while no item uses them (`setup.daftar_grup_barang`).
- Lists (`public/js/daftar.js`, Abel 2026-12-30): a sort arrow on every header (Status sorts by its field; Item's by
  template and variant), no comments or likes, quick filters from `setup.TATA_FORM` `saring`, the Filter button offers the
  list's own fields first (typing finds all) and few conditions (`SYARAT`), stock reports show only `SARING_LAPORAN`, a
  report column sorts by a click. Stock Balance is no background report (`setup._laporan_langsung`).
- Missing data gets a button in the form's orange note that opens a small window on the same page and uses what was saved at once
  (Abel 2026-12-31; `kelengkapan.js`: `ALAMAT`, `JENDELA`, `isi_kemasan`). Never send the user to another page for one or two fields.
- `setup.TATA_FORM` `lepas` takes a column off a line table; it stays in the line's detail window, so a refused save can be fixed.
- Units: `setup._satuan_tersembunyi` switches off ERPNext's own, never one in use or the site's default: ERPNext refuses
  every document with a disabled unit, and Frappe fills an empty `stock_uom` with the default (now Pcs, was Nos).
- Words (2026-12-29): Indonesian is the default language (`setup.PENGATURAN_SISTEM`), a language stored on the account
  wins, English stays in the user menu. All words live in `translations/id.csv` (`source,target[,context]`), also the
  corrections of Frappe's and ERPNext's own. One word per thing: Konfirmasi (Submit), Perintah Produksi, Mesin, Barang,
  Stok, Merek, Invoice, Password, Anda, Qty. Abbreviations ((SO), (PO), (WO), (DO), (BOM)) only on menus, cards and page
  titles, never in our own sentences. A status whose English word is also a button takes a context (`Open` + `Project`).
  `test_bahasa` pins Abel's words (`KATA_WAJIB`) and refuses the other words (`KATA_LAIN`) in our rows. Changing a column
  label changes the Data Import template (`docs/impor.md`).
- Our work pages (Beranda, Daily Input, Shift Calendar): text of 16 px, buttons of 44 px, number cells 36 px with a mouse
  and 44 px on a touch screen; wide tables scroll in their own box. `tools/beranda.mjs lebar` measures six widths.
- `public/js/menu_buat.js` (Abel 2026-12-29) cuts the Create menus of Sales Order, Delivery Note and Sales Invoice to the steps in
  use (it wraps `Form.add_custom_button`): a new ERPNext entry stays away until it is added there.
- `public/js/harga_barang.js` fills the unit in the New Item Price dialog, where ERPNext's own `add_fetch` does not work.
- The line worked in (`lini.py`, `public/js/lini.js`, 2027-01-02): Beranda shows two cards until one is picked; the button beside the logo and the
  chip beside a list's title (`.erp-lini-tanda`) lead back. The line is a hidden filter: it is never saved with a list's own filters nor put in its
  address (`get_search_params`), or it would stay after a change of line. Changing it reloads the page. A link search through a query of
  ERPNext's gets the filter only when it passes filters on (`BISA_SARING`). `tools/dua_lini.mjs`.
- `public/js/asisten.js` (`.erp-as*`, Abel 2026-12-29): the assistant's bubble sits 68 px above the bottom, clear of a list's
  "Load More"; not on the Production Floor, not in print. Its text, tables included, goes in through `textContent` only. The panel is 560 px wide and up to
  860 px high, full screen under 768 px; both sides of the chat are bubbles; an offered document shows Unduh Excel and Unduh PDF.
- Sales Forecast's required Parent Warehouse is hidden (`sales_forecast.js`) and filled on the server
  (`planning/forecast.isi_gudang`): the company's top group.
- Our CSS is one bundle, `public/css/erp_internal.bundle.css` (`hooks.app_include_css`): run `bench build --app erp_internal` and
  `clear-cache` after a change. Until 2026-12-29 it was a plain `/assets` path, which a browser keeps for 12 hours: after a release the
  new JS met the old CSS and Beranda's logo filled the screen (Abel's Chrome; the checks start with an empty cache and never saw it).
  Never include a plain path: `test_berkas_tampilan_bernama_hash`. It gives the Apps screen avatar a pointer and
  keeps the sidebar's fold arrow visible on a desktop, and styles the version line at the foot of the Settings
  dialog (`public/js/versi.js`, in the same bundle as `menu_samping.js`: wraps `SettingsDialog.render_sidebar`), and
  the module home cards (`.erp-kartu`: icon and count on top, title and `KETERANGAN` line below, min-height 132px,
  none under 768 px; `public/js/pintasan.js`, same bundle), and narrows the padding of a query report's row number
  column (`.page-container[data-page-route="query-report"] .dt-cell__content--col-0`, 3 px): the datatable sizes it
  for the digits plus 22 px, but the cell's 8 px padding cut "45" to "4..." (Abel 2026-11-26). `public/js/angka.js`
  (same bundle, Abel 2026-11-27) shows a whole Float as "20.000" in inputs (`ControlFloat.format_for_input`, Float
  fieldtype only, not Currency) and in report cells (drops `always_show_decimals`): with float precision 3 a qty of
  20000 read "20.000,000", taken for twenty million; a fraction keeps its decimals. It also puts `__("Search…")` in
  the empty grey per-column filter row of a report table (`input.dt-filter`, one scan per frame). `public/js/judul_penuh.js` (same bundle, Abel 2026-11-27, 2026-12-30) shows any cut-off text ("..." or a hard edge: header, list or table cell, filled-in field) whole in its own box (`.erp-teks-penuh`) on hover; `title`s are taken off while the box is open and put back after. Checked by `node tools/teks_penuh.mjs`. `public/js/surel.js` (same bundle, Abel 2026-11-27) hides what needs email while `frappe.boot.erp_tanpa_email` (`surel.boot`) is set: `frappe.model.can_email` false, no Email in the message after Submit nor in the print view; `public/js/user.js` (`doctype_js` User) shows a user without System Manager only Role Profiles on the Roles & Permissions tab (Abel 2026-12-01), and drops Reset Password and Create User Email and hides Send Welcome Email; `surel.di_login` swaps the login page's "Forgot password?" for an ask-an-Admin line and drops "Login with Email Link"; `surel.boot` also drops the System rail's Email icon (`DOCK_EMAIL`) and the Users sidebar's User Invitation (`SEMBUNYI_TANPA_EMAIL`; both still open by URL). An Email Account set as Default Outgoing brings them back (`surel.ada_email`). `id.csv` translates Frappe's "Home" as "Beranda" (its own: "Rumah"; Abel 2026-11-27). Order Readiness colours its Stock cell (`.erp-stok-*`): red at 0 or less, orange under the item's Safety Stock, green otherwise (Abel 2026-11-27). `setup.TATA_FORM` (`_tata_form`, before the wizard check) tidies forms: unused standard fields hidden, a field moved after another through the DocType's `field_order` Property Setter (Sales Order: Customer and PO Number | Date | Delivery Date; then Delivery Note, Sales Invoice, Payment Entry, Purchase Order, Purchase Receipt, Purchase Invoice, Stock Entry, Stock Reconciliation: the lone warehouse, due date, party or supplier invoice fields moved into the top rows; POS, debit note, tax withholding, transit, putaway, inspection, alternative item, Customer/Supplier currency and Employee middle name/salutation hidden; Company left on Work Order and Stock Reconciliation, since a hidden required field could not be filled; Machine Capacity has its own Column Break before Machine in its JSON; `test_alur_jual_beli.test_tata_form`), and `cepat` puts a field in the New ... dialog (`hidden` 0 + `allow_in_quick_entry` 1: User's Set New Password, still inside the form's hidden Change Password section; Abel 2026-11-27). Since the Admin's meeting (2026-12-30) also `nama` (a label), `daftar` (a list column), `bawaan` (a default) and `syarat` (`depends_on`): PO Number is a list column; the Series of the selling and buying documents shows only on a return (`TANPA_SERI`, `SERI_RETUR`; ERPNext's script undoes a plain `hidden`), and one total shows (`SATU_TOTAL`: ERPNext's script forgets to hide the company-currency twins on the second form opened); the tax sections of Sales Order, Delivery Note, Sales Invoice and Purchase Receipt show only with tax rows, the Purchase Order's only for a row "PPN (%)" did not make; Customer Group is hidden and Disabled sits under Territory; Workstation Job Capacity is hidden, default 1. `SEMBUNYI` hides `BAGIAN_JUAL` and the tabs Terms and More Info on the three selling and two buying documents (Connections stays), the Purchase Order's Address & Contact tab, the warehouse on both orders and every Customer and Supplier tab but Overview, Details, Address & Contact. Checked by `tools/rapikan_form.mjs` and `tools/beli.mjs`. Frappe v16 (seen on v16.53) folds the module sidebar with that arrow
  (or the 8 px edge), but shows the arrow only on hover. On Frappe's own pages (System app), beside the pinned dock a folded sidebar slides shut and
  the dock stays as the rail; Frappe then parks the arrow half under the dock (z-index 1030), so our CSS moves
  it into the dock above the profile avatar as a 32 px button with border and shadow (`.sidebar-hidden`: left
  -45px, bottom 60px, z-index 1031; Abel 2026-10-29: the 24 px disc was too small). On the menu's folded rail it is the
  same 32 px button at its edge. The choice is kept in
  localStorage `desk-sidebar-collapsed`. `cek_layar` folds, checks the folded arrow is >= 32 px and on top at its
  centre, reloads and reopens it for each user.
- `setup.IMPOR_BOLEH` (`_impor_boleh`) sets `allow_import` 1 on Stock Reconciliation so Data Import loads opening stock.
- `tools/cek_layar.mjs` runs in English (it switches each sample user and back), opens each module home with `frappe.set_route("Workspaces", <name>)`, counts only message
  dialogs (`.msgprint-dialog`), and checks the rail of each tile on the user's Apps screen
  (`app_data[].on_apps_screen`), failing on a tile with nothing behind it. It also opens every home on the user's
  rail (`<profile>-home-<module>.png`): shortcuts only, each an `.erp-kartu` with icon and line, at most `PINTASAN_MAKS` (13). It reads the version on /login
  as a guest and in each user's Settings dialog (`.settings-dialog-sidebar .erp-versi` = `v` +
  `frappe.boot.versions.erp_internal`).
- Unused modules (Abel 2026-11-04, `MODUL_MATI`): a Module Profile block only hides the way in (`frappe.utils.modules`
  says so: never a security boundary), so a blocked module's documents still opened by search and URL. The lock is
  a Custom DocPerm for the Administrator role on each of their DocTypes (a DocType with Custom DocPerms ignores its
  standard ones); `_kunci_modul` removes it again when a module leaves `MODUL_MATI` or a DocType leaves `DOCTYPE_MATI`, only for a DocType it locked itself
  (global default `erp_modul_terkunci`): a Custom DocPerm set by hand elsewhere is never touched. A
  report of those modules can read an open DocType (Lead Conversion Time reads Communication, the VAT reports GL
  Entry), so `_matikan_laporan` disables every report of `MODUL_MATI` (refused even by URL, Administrator too) and
  enables again only those it disabled (`erp_laporan_mati`). `saring_modul_mati` also drops reports, pages and
  dashboards whose module is locked. Bulk Transaction stays open (list bulk actions log there). HR's DocTypes are all module "HR", mixed: the
  unused ones are named in `DOCTYPE_MATI` (Abel 2026-11-04) and locked the same way; `_matikan_laporan` also disables reports
  whose `ref_doctype` is one of them, plus `LAPORAN_MATI` (Vehicle Expenses reads Vehicle Log). The menu-only HRMS modules
  Recruitment, Performance, Expenses, Tenure and Tax and Benefits are in `MODUL_MATI`, and Frappe v16.61's Flow (AI agents; its sidebar row shows only to who reads Flow Session, so the lock removes it, and the menu fits again, Abel 2026-11-30). `test_nama_doctype_ada` catches a typo. The Employee form asks HRMS's
  `get_assignable_masters` for Salary Structure (Payroll, locked), which raised a Permission Error popup:
  `hooks.override_whitelisted_methods` routes it to `tampilan.master_karyawan` (same filters, an unreadable master is
  False; `test_master_karyawan`). `test_modul_mati`; `cek_layar` checks the boot, the menu, `/desk/lead`, `/api/resource/Lead` and `/api/resource/Expense Claim` (403), and Attendance still 200 where the profile has HR.
- Prints: Frappe stretches an image in a table cell to 100% (`.print-format td img`), so a logo there needs `width: auto !important` (2027-01-02: it
  printed 2.3 times too wide; `cetakan.mjs` measures it). A report `.js` with its own formatter escapes the value itself: names are HTML to the datatable.
- Where the Admin has an Excel for a print or report, ours has the same columns, places, sizes and colours (Abel 2027-01-02, "sama persis"): measure his
  file, never guess; `kertas.py`, `excel_admin.py`, `daily_input.buku`.
