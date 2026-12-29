# Beranda, a shorter menu and plain words (design, 2026-12-29)

Status: waiting for Abel's approval. The mock-up he approved (private to him):
https://claude.ai/artifact/AjPJ1nq5NsoxRFCPmwrusD

## Why

The factory's office staff are older and not technical. After login they choose between ERP, HR and Production Floor,
then face 43 menu links (Admin), and many Indonesian labels from ERPNext are stiff or wrong ("Kirim" for Submit reads
as sending goods, "Jenis Entri Saham"). Even Abel finds the order of work hard to see at first.

Success: an Admin logs in, sees the daily work on one page, and reaches any daily screen in one click, in words they
already use.

**Goals:** one first page after login with two layouts; 18 daily links; plain Indonesian by default; usable on a phone.
**Not goals:** a to-do list (option C), invoices, attendance, new reports, user-made layouts, translating every ERPNext
message. **Must not happen:** lost data, a wider permission, something Samuel asked for disappearing.

## Approaches

1. **One page of ours, drawn from one menu table (picked).** Two layouts of the same links, and the left menu reads the
   same table. More of our own code, but Frappe's module structure no longer dictates the menu.
2. A Frappe Workspace as home. Little code, but no grouped cards, no numbers with words, and no layout switch.
3. Landing on the current Stock home with a shorter menu (option D). Fastest, but it opens on the wrong subject for most
   work and keeps 18 links in a row.

Abel picked option A of the mock-up, each group in its own card, with a switch to option B, usable by Admin too.

## 1. Beranda

- A Page of ours, route `beranda`, built like `shift-calendar` (small page script plus a bundle). Roles: `ERP User`,
  `ERP Admin`, System Manager. Like the Production Floor, it hides the left menu.
- Login opens it (hook `role_home_page` for `ERP Admin` and `ERP User`), and so does a bare `/desk` or a click on the
  logo. A deep link opened before login still wins. If Beranda fails to load, it shows a plain list of the user's links.
- Super Admin lands there too and reaches the Apps screen and Frappe's System area through the menu group in section 2, whose link "All apps" opens it without the redirect.
- **Kelompok** (layout A): greeting by the time of day, date, then one card per group: Setiap hari, Penjualan, Pembelian,
  Stok, Biaya, Produksi, and Data & Pengaturan.
- **Alur kerja** (layout B): 1 Terima pesanan, 2 Cek dan beli bahan, 3 Produksi, 4 Kirim, then Stok, Biaya and
  Data & Pengaturan. Both layouts hold the same links; the first link of a step is its blue button:

  | Step | Links |
  | --- | --- |
  | 1 Terima pesanan | Sales Order, Customer |
  | 2 Cek dan beli bahan | Order Readiness, Purchase Order, Purchase Receipt, Supplier |
  | 3 Produksi | Daily Input, Production Floor, Work Order, Plan vs Actual, Shift Calendar |
  | 4 Kirim | Delivery Note |
  | 5 Tagih | Sales Invoice, Payment Entry (added the same day, see the end) |
- **The switch** ("Tampilan: Kelompok | Alur kerja", top right) shows for Admin and Super Admin. The choice belongs to
  the account, is kept on the server, so it follows the user to another device, and starts on Alur kerja.
- **Produksi** gets six large buttons (Input Harian, Lantai Produksi, Perintah Produksi, Rencana vs Aktual, Kalender
  Shift, Kapasitas Mesin) and no switch.
- **Data & Pengaturan** is a second view of the page (own URL, so Back works), five groups, 15 links.
- A link the user may not open is not drawn; an empty group is not drawn.

Numbers load after the page. One that fails or is not permitted is left out, never shown as 0. They count only what the
user may read:

| Card | Number |
| --- | --- |
| Lantai Produksi | numbered machines with status Production |
| Input Harian | yesterday's shifts (0 to 2) in which nothing at all was recorded in the whole factory; hidden when no Work Order is open. One machine left out is not caught: that needs a rule from Samuel |
| Siap Order | Order Readiness rows with status OK, and all other rows ("9 siap, 3 kurang") |
| Pesanan Penjualan | confirmed orders not fully delivered and not closed |
| Pesanan Pembelian | confirmed orders not fully received and not closed |
| Surat Jalan, Penerimaan Barang | drafts not confirmed yet |
| Perintah Produksi | Work Orders In Process |
| Pelanggan, Pemasok, Barang | enabled records (templates not counted) |

## 2. The menu

One table in `tampilan.py` feeds Beranda, Data & Pengaturan and the left menu. The left menu on every other page starts
with Beranda.

| Group | Links |
| --- | --- |
| Setiap hari | Production Floor, Daily Input, Order Readiness |
| Penjualan | Sales Order, Delivery Note, Customer |
| Pembelian | Purchase Order, Purchase Receipt, Supplier |
| Produksi | Work Order, Plan vs Actual, Shift Calendar |
| Stok | Item, Stock Balance, Stock Ledger, Stock Entry |
| Biaya | Expense Entry, Monthly Expenses |
| Data & Pengaturan (folded) | Item Price, BOM, Brand, Stock Reconciliation; Workstation, Machine Capacity, Reject Reason, Item Lead Time; Sales History, Sales Forecast, Project; Employee, User; Missing Data, Missing Documents |

- **Leave the Admin menu, stay with Super Admin** in one last group "Super Admin": Attendance, Leave Application, Shift
  Assignment, Holiday List, Leave Allocation, Warehouse, Company, Master Production Schedule, and all that is Super
  Admin's today (invoices, payments, settings, backups, ...), plus "All apps" and Frappe's System. Task and Timesheet are reached from a Project.
- No request from Samuel names these eight. Attendance he called "fingerprint, not a priority" (2026-10-31), so it
  comes back with the fingerprint machine.
- Nothing is deleted. DocPerms stay as they are, so a direct URL still works, except for three HR forms locked like
  `DOCTYPE_MATI` because search confuses them with the Shift Calendar: Shift Schedule, Shift Request, Attendance Request.
- Super Admin sees every group; Produksi's menu has its six links.
- Old module homes (`/desk/stock`, ...) still open, but nothing links to them.

## 3. Words

- Indonesian becomes the default language. An account with a language stored on it keeps it, one without
  follows the default; the switch to English stays. Before the release the server's accounts are listed: one stored as
  English that nobody chose is changed only with Abel's word. The login page keeps following the browser's language.
- Wrong or confusing: Submit → **Konfirmasi**; status Submitted → **Sudah Dikonfirmasi**; To Deliver / To Receive →
  **Belum Dikirim / Belum Diterima**; To Bill → **Belum Ditagih**; Stock Entry Type → **Jenis Mutasi**; Required By →
  **Dibutuhkan Tanggal**; employee status Left → **Sudah Keluar**.
- Stiff: Re-open → **Buka Lagi**; Amend → **Perbaiki**; Grand Total → **Total Akhir**; Letter Head → **Kop Surat**; Get
  Items → **Ambil Barang**; Email → **Email**; Maintain Stock → **Catat Stok**; Qty To Manufacture → **Jumlah yang Dibuat**.
- One word per thing: Perintah Produksi, Mesin, Barang, Stok, Merek, Password, Anda.
- Common abbreviations on menus, cards and page titles, never inside our own sentences: Pesanan Penjualan (SO), Pesanan
  Pembelian (PO), Perintah Produksi (WO), Surat Jalan (DO), Resep Produk (BOM), Invoice Penjualan, Invoice Pembelian. In
  English the menus and cards say Sales Order (SO) and so on; ERPNext's own page titles stay as they are.
- "No. PO" on Daily Input is the customer's number: **No. PO Pelanggan** on the screen, and **No. WO** where an order has
  no customer number (the page shows the Work Order's name there). Its print and Excel keep Samuel's "No.Po.", with a
  key of their own. The PO print's layout does not change; its three translated words (Customer, Supplier, Date) follow
  the user's language, as today.
- All of it lives in `translations/id.csv`, using a context where one English word has two meanings (Open as a status or
  a button). Each screen in the menu is read once in Indonesian, with its common refusals (missing field, not enough
  stock, no attachment, no permission), and what is wrong or still English is fixed the same way.
- Import files made with the old column titles may not map any more. `docs/impor.md` says to download the template again.
  The Machine Capacity import keeps accepting its old titles.

## 4. Sales Forecast's warehouse

"Parent Warehouse" is required but means only "all warehouses of the company". It is hidden by our form script (not a
Property Setter, which would outlive a rollback) and filled with the company's top warehouse group, in the form and on
the server. A test saves a forecast without touching it, and another checks the
clear message when a company has no such group. Existing forecasts are not changed.

## 5. Responsive and readable

- Beranda, Data & Pengaturan, Daily Input, Shift Calendar, the Production Floor and the left menu work at 360, 390, 768,
  1024, 1280 and 1440 px: the page never scrolls sideways (a wide table scrolls in its own box) and nothing is cut off or
  overlaps.
- Lists and the main form of every link in the daily groups are checked at 390 and 768 px. A fault in our own code or CSS
  is fixed; one inside Frappe is reported to Abel, not patched.
- Text on our pages is 16 px or more (15 px for a card's second line), menu text 16 px, buttons at least 44 px high,
  visible keyboard focus, contrast 4.5:1.

## 6. Order, tests, release

1. Menu table and Beranda. 2. Words and default language. 3. The forecast's warehouse. 4. Responsive pass. 5. Guides,
manual pictures and PDFs, video scripts. Videos are recorded again only when Abel says "rekam".

Step 5 is postponed (Abel 2026-12-29): this work ends after step 4. Until step 5 is done the guides, manual and videos
show the old menu and words, so they are not sent to Samuel.

- Server tests: links per role, the switch (saved per user, refused for Produksi, bad value refused), each number against
  known records and against a user without the right, the words table, the forecast.
- Browser checks: `cek_layar`, `jadwal_shift`, `lantai` and `e2e_samuel` updated and passing, plus a new Beranda check at
  every width above. Tools that click English labels set the sample user's language first.
- Then the full test run, a PR, Abel's own try on local, and only then a tag and deploy, both on his word.
- Rollback is the previous version: the menu is written again by migrate, no record is changed, and the saved layout is
  ignored. The old version's setup sets the default language back to English by itself.

## Left to the builder

File names, how the boot carries the table, caching of the numbers, exact spacing (follow the mock-up), icons.

## Changed after the design (Abel, 2026-12-29)

- Invoices to customers are made in the app: Sales Invoice and Payment Entry leave the Super Admin group for Penjualan,
  as step 5 "Tagih". That makes 20 daily links. Purchase Invoice stays with Super Admin.
- Gudang Produksi is retired (`setup.GUDANG_PENSIUN`): migrate disables it and takes it off the company's default, unless
  it holds stock or serves an open Work Order.
