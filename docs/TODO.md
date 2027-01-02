# TODO

## Next: EPP and Pola Plastik apart (Abel's meeting with the factory's Admin, 2026-12-30)

Sources: the meeting notes, two pictures (Dadap stock 28 Dec, packing table) and three Excel files in Abel's `~/Downloads/ERP Plastik/`.
Steps 1 to 6 are built and merged to `main` (PR #32 to #37, 2027-01-02), none released; the server's data was not checked. Decided (Abel): one company, two product lines, each with its own data; unused
features are switched off.

Ready to start, in this order (short design first, Abel approves it, then the plan):
- [x] 1. Forms made simple (approved and built on the dev sites 2026-12-30, PR #32, not released): spec
      `docs/superpowers/specs/2026-12-30-rapikan-form-design.md`. The PO number is proposed by the app and stays editable; Stock Balance
      stays in the menu for now (Abel 2027-01-02), until the Admin has used Stock Sheet. Added 2026-12-31 after Abel tried it: one total, no Terms and More Info tabs, no series, the two
      purchase forms too, no further row beside an empty one, and the first PO number proposed as 001.
      The purchase order the same day (`beli.py`, spec "Purchase Order"): number proposed, PPN %, last price, address window.
- [ ] Ask the Admin: does any supplier charge PPN; is any finished good bought; is material ordered first or only recorded when it arrives.
      Then maybe: "copy the last purchase", and order plus receipt in one step.
- [ ] Before the release, on the server (read only): which finished goods are on a purchase order (they stay buyable, `patches/barang_jadi_tidak_dibeli.py`).
- [ ] (2027-01-02: the manual's and the guides' pictures and the PDFs are retaken, but `adm-108` needs an unpaid sample invoice, `op-38` shows Daily Input's old landscape print, `adm-43` and `adm-52` the old wide logo; `ringkas/`, `latihan/` and
      `latihan-lengkap/` still show the old forms, the last needs `tools/latihan_lengkap.mjs` on a training site) With the release of step 1: retake the pictures of the Sales Order, Delivery Note, Sales Invoice, Purchase Order, Purchase Receipt, Customer and Supplier forms (`adm-39` to `-42`,
      `-44`, `-48` to `-50`, `-53`, `-67`, `-68`, `-95`, `-107`, `ringkas/dn-isi`, `si-isi`, `latihan/pesanan`, `latihan-lengkap/2-*`, `penjualan-2`, `pembelian-2`, `-3`, `gudang-3`,
      `ringkas/so-isi.jpg`, `latihan-lengkap/3-14-seal-cap.png`, `panduan/gambar/penjualan-1`, `-3`), then the PDFs. On the server the first
      Seal Cap order is proposed as 001: type the real number over it; the proposals count on from that.
      Give the sample supplier an address first, or the orange address note is in the purchase pictures.
- [x] 2. (built 2027-01-02, branch `feat/dua-lini`, not released; spec `docs/superpowers/specs/2027-01-02-dua-lini-design.md`, whose "Decisions to check" wait on Abel) The line itself: every item belongs to EPP or Pola Plastik, documents take it from their items, a Sales Order, Delivery Note or Sales Invoice never mixes both (purchases and stock entries may).
      Beranda opens with two cards; menu, lists, stock and reports then show that line only. Largest step; 3 to 6 build on it.
- [x] 3. (built 2027-01-02, branch `feat/data-barang`; on the server only after the three loaders are run again, `docs/impor.md`) Items: fill the packing from the table (34 products); Piring Rotan becomes 4 items (Super Warna, Super Coklat, DX Warna, DX Gold);
      add the seal caps LMU Putih, TSE Pink, SAS, RPE Coklat/Pink/Putih. Pola: ordinary colours in one item, Hitam/Coklat/Gold apart
      (so no pigment per colour for Pola). Old items are disabled, never deleted or merged.
- [x] 4. (built 2027-01-02, branch `feat/cetakan`) Prints like the Admin's Excel: delivery note, invoice, Tanda Terima, PT Empat Putra Pangestu prefilled for EPP. Left: a test print on
      their paper (pre-printed: the sheets hold only loose text), and a Super Admin types the bank account in Company, Payment Text on Invoices.
- [x] 5. (built 2027-01-02, branch `feat/po-epp`: report Order Progress, "One Invoice for All"; the unit was pcs already. Left: the resin bill, until the
      Admin says who bills whom; the use in kg is in Stock Ledger, item BB-SEAL-CAP) EPP: unit always pcs, partial deliveries with what is left per PO, status Outstanding/Done computed from it (ERPNext's Hold blocks
      delivery notes, so it is not used for this), one invoice for several delivery notes, report per PO, resin use and its bill to EPP
      (Rp13.500/kg, by use).
- [x] 6. (built 2027-01-02, branch `feat/buku-stok`: report Stock Sheet, goods and materials apart, Dadap = warehouse Gudang Barang Jadi; the Monday
      count goes in as a Stock Reconciliation or by Import from Excel. Left, for the Admin: booking material at the transfer. Daily Input books it
      already; both would count it twice, so it waits on whether Pola's daily output will be typed) Pola: Dadap stock each Monday, transfer Dadap to Pluit that also books the material (pieces x weight; dates match 11 of 11 in the
      Excel), stock card like "stok jembatan 3", finished goods and material stock apart. Units stay Lusin/Gross.

Next, in this order:
- [x] Every print and report that has an Excel of the Admin: the same layout, positions and sizes as that sheet (Abel 2027-01-02, branch
      `feat/cetakan-sama-excel`: `kertas.py`, `excel_admin.py`, `daily_input.buku`).
- [ ] Sheets that have no place in the app yet: "Penj & Retur" (returns, see below), "Inv Bahan" (the resin bill, see below), "Pemakaian" and
      "Pembelian Bahan Baku", and the cards per material in "Rincian" (today: Stock Sheet with Item Group Bahan Baku).
- [ ] Abel tries everything on the dev site, then the release: bump `__version__`, tag, deploy, the three loaders (`docs/impor.md`), the bank
      account in Company, a test print on their paper.
- [ ] Playwright in `tools/` below 1.55.1 (Dependabot alert 1; development only, not on the server).

Waiting on Abel:
- [ ] The 8 "Decisions to check" in `docs/superpowers/specs/2027-01-02-dua-lini-design.md`.
- [ ] The rest of the menu per line (done: Shift Calendar only in EPP, Prices per Region only in Pola Plastik), and hiding four more pages from Admin: Sales Forecast, Item Lead Time, Order Readiness, Plan vs Actual. Order
      Readiness was Samuel's request: tell him first.

Waiting on the Admin (each holds up only what it names):
- [ ] The seal cap resin: who bills whom? The bill is not built until then.
- [ ] Will Pola's daily output be typed? If so, material is not booked again at the Dadap transfer.
- [ ] Packing that differs between his table and the price list, left as the price list has it: Baskom 303 Super (dus of 3 gross, list: ball of 18 lusin),
      Toples 1½ kg (7 lusin, list: 10), Sendok JSW (120 packs a dus, list: 250). And the price of Piring Rotan DX warna: 14.250 (list) or 19.750 (his invoices)?
- [ ] Which box or plastic bag a ball or dus uses, and its price: until then the packing cost of Pola Plastik is not counted (Missing Data).
- [ ] Machine numbers of the codes M1G, M1H, M1U, M2U: seal cap price by machine (M1G 24, the others 23 in 13 of 13 December POs; the app
      knows two seal cap machines).
- [ ] EPP's PO number in January 2027: does it go on (069, 070) or start again at 001?
- [ ] Shift Calendar: 11 or 12 people (it has 3 groups of 4), and does Pluit keep it?
- [ ] Pola returns, on 33 of 91 invoices in Nov/Dec: how are they recorded?
- [ ] Still sold: Segitiga, Wedge Clamp, Double Nepel 1", Plug 1/2"? Not in the app, like Jepitan Kabel (47 dus in stock, so add it).
- [ ] A physical count before opening stock: PP Warna is 13,138 kg in "Pola Plastik" and 8,576 kg in "Rincian" (the 3,000 kg bought on
      17 Dec is missing there, and its opening is 1,551 kg lower).

## Now (2026-12-29): Beranda, shorter menu, plain words

Spec: `docs/superpowers/specs/2026-12-29-beranda-menu-kata-design.md`.

- [x] Plan (`docs/superpowers/plans/2026-12-29-beranda-menu-kata-plan.md`), then steps 1 to 4 of the spec on local.
- [x] Gudang Produksi retired (Abel 2026-12-29): `setup.GUDANG_PENSIUN` disables it on migrate and clears the company's
      default, unless it holds stock or serves an open Work Order. Old documents stay. The next release does the same on
      the server: check its stock and open Work Orders there first.
- [x] Step 5 "Tagih" (Sales Invoice, Payment Entry) in Admin's menu and on Beranda (Abel 2026-12-29).
- [ ] The Admin's two Excel files are read; gaps and questions: `docs/menunggu-samuel.md`, "From the factory's Admin".
      Nothing of it is built before Abel picks.
- [x] A Sales Invoice is confirmed without a photo (Abel 2026-12-29). The guides say so too since 2026-12-30.
- [x] Language switch cleared the cache before the commit, so a page could stay in the old language (`bahasa.ganti`).
- [x] Left menu: only the lit link's group is open; "Loading..." on every slow page (Abel 2026-12-29).
- [x] Shift Calendar: a date can be edited, "Back to default" for the month (Abel 2026-12-29). What they really need to change:
      `docs/pertanyaan-admin.md`.
- [x] Easier for the Admin (Abel 2026-12-29): Prices per Region, Import from Excel, Sales List, the invoice takes its
      Delivery Note's number, Send to Gudang Pluit, short Create menus.
- [x] Assistant (chat) built, tested with faked answers only.
- [x] Admin pages checked as the Admin role in Chromium and WebKit (Safari's engine), 247 checks each; `beranda.mjs` full run
      251 checks. Import: 500 customers or suppliers a file (16 s), prices faster (1000 in 12 s).
- [ ] Abel: Console organization, link the Max credit (US$100 a month; expires each month), spend limit, API key into
      `erp_claude_kunci` (README "The assistant"). Then try real questions, before it goes to the server.
- [x] Short manual for the Admin (Abel 2026-12-29): `docs/manual/admin-ringkas.md`, 10 pages, cover v0.0.6 (`versi` at
      the top of the file: change it with each release that changes its screens).
- [ ] Frappe's own bug, not patched (found 2026-12-29): the first page after login of the same user on two devices in the same
      instant can answer 500 (`sessions.update_user_metadata`, MariaDB 1020 loses the savepoint). A reload cures it. Look again
      at the next Frappe version.
- [x] Found while clicking the training sheet, fixed 2026-12-30, not in v0.0.6: the New Item Price dialog fills the item's unit
      (`harga_barang.js`); a Work Order made from an order takes the item's unit instead of Nos (`kapasitas.satuan_barang`);
      Beranda's tiles fill their rows evenly at every width.
- [x] Training mode on the server: v0.0.7 deployed 2026-12-30 10:13, `make latihan` done 10:33 (20 min). Left for Abel: tick the accounts, and
      the assistant's key on `latihan.internal` if it is wanted in training.
- [x] Checked on the server 2026-12-30: cookie removed answers 401, a normal account sees the real data (an API key was not tried).
      Training mode, known problem to look at again after the v0.0.7 deploy (Abel 2026-12-30: note it, fix later). A ticked account that
      dropped the cookie `erp_latihan` could reach the real data with its own rights (security review of PR #31). `995d8ac` closes it
      (`latihan._jaga_asli`) with unit tests only: try it in a browser on the server's image (cookie removed, an API key, a normal account).
- [ ] The assistant makes data from the chat (Abel 2026-12-30), after training mode is on the server: "make an order for shop X" gives a
      draft that the Admin checks and submits. Suggested limits: drafts only, with the asker's own rights, never submit, cancel or
      delete. Try it on the training site first.
- [ ] Train the Admin in the cloud with Training Mode (not on the local site, Abel 2026-12-30) with `docs/manual/latihan-lengkap.md` (Admin and operator) and ask `docs/pertanyaan-admin.md`.
- [x] Dropdowns, placeholders, sort on every column, short filters, no comments or likes, shorter menus, the assistant on data with
      Excel/PDF, three manuals (Abel 2026-12-30, night): `docs/PROGRESS.md`. Goes out with the next release (v0.0.7 on the manuals' covers).
- [ ] **v0.0.6 on the server:** in Indonesian the Admin has no "Ganti Password" on another user's page. Fixed here; until the next release switch the
      app to English for it.
- [ ] Small things seen, not fixed: "Tools"-like English in some ERPNext messages ("sudah Stopped", "File Format"), the narrow Qty column in the
      window that makes a Work Order from an order, Production's own Profile page opens with empty fields, Order Readiness needs scrolling at 1280 px.
- [ ] Assistant, before it goes to the server: tell Samuel which data goes to Anthropic (customer and supplier names, prices, amounts, notes,
      technicians' names), and check that the server's image can make a PDF.
- [ ] Watch the searchable link fields: Frappe marks `enable_combobox_link_field` as Beta. Off again: System Settings.
- [ ] Rejects have a form (`/desk/production-entry`) that no menu shows; "Retur" still stands in the Delivery Note's Create menu. Abel decides.
- [ ] After those answers: returns, print layouts for their paper, reject back to material, the customer's own resin,
      supplier bills.
- [ ] Before the release: list the language stored on the server's accounts (one stored as English keeps English).
- [ ] Frappe's lists cut the last column (amount, status) at 390 px on nine lists: Frappe's own fault, not patched.
- [ ] Later, on Abel's word: new recordings of the videos (scripts and `tools/rekam_demo.mjs` together; they still show invoices as unused and five warehouses). Do not send the current videos to Samuel.

Order follows the plan (`docs/superpowers/plans/2026-10-27-erp-internal-plan.md`, Revisions 4, 2 and 3 first).

Last full run (2026-12-29 21:30, before the manual and training): 446 integration + 13 unit tests, all OK; `cek_layar` 3 users,
`jadwal_shift`, `admin_mudah` 247, `e2e_samuel` 15/15, `beranda.mjs` 251, `denah.test.mjs` OK; `asisten` (27) and `lantai.mjs status`
failed beside the server tests, then OK (causes in the checks' comments).
Run before it (2026-12-29 18:35, Admin shortcuts, import, assistant): 445 integration + 13 unit tests, all OK; `beranda.mjs` all parts
OK, `cek_layar` 3 users OK, `e2e_samuel` 15/15, `admin_mudah` 247 checks, `jadwal_shift` and `asisten` OK (faked answers).
Run before it (2026-12-29 evening, step "Tagih" and Gudang Produksi retired): 419 integration + 13 unit tests, all OK;
`beranda.mjs` 245 checks, `cek_layar` 3 users OK, `e2e_samuel` 15/15.
Run before it (2026-12-29, Beranda, menu and words): 417 integration + 13 unit tests, all OK (then `test_tampilan` 32 OK with the hashed CSS); `cek_layar` 3 users OK;
`tools/e2e_samuel.mjs` 15/15; `jadwal_shift` OK; `beranda.mjs` 243 checks; `lantai.mjs` all OK (60.0 fps).
Run before it (2026-12-28, Shift Calendar): 402 integration + 13 unit tests, all OK.
Run before it (2026-12-01 afternoon, after the menu trim): 393 integration + 13 unit tests, all OK.
Run before it (2026-12-01, after Super Admin was hidden from Admin): 392 integration + 13 unit tests, all OK.
Run before it (2026-11-30, pins raised to frappe/erpnext v16.61.0, hrms v16.60.1): 391 integration + 13 unit
tests, all OK; `cek_layar` 3 users OK; `tools/e2e_samuel.mjs` 15/15. The first run on the new pins failed 22:
Produksi's submit (v16.61 checks BOM read on the session user, fixed by `production_entry._baca_sumber`), HRMS
dropped Daily Work Summary (out of `DOCTYPE_MATI`), and v16.61 refuses Admin linking an Employee to a Super Admin
(test updated).
Before that (2026-11-27, after the no-email mode): 398 tests (13 unit + 385 integration), all OK.
Before that (after the Seal Cap packing prices): 385 tests, all OK.
Before that (2026-11-24, after the Seal Cap material commit 2033cab, run by the controller): 383 tests (13 unit + 370 integration), all OK; `lantai.mjs` all OK after Mesin 14 became active. Before that the same 383 with `test_mesin_barang.test_jumlah` failing (Mesin 14 now has a row), fixed. Before that (Task 16 review fixes): 380 tests, all OK; `cek_layar` 3 users
OK. Before that (Task 15 missing data notices): 364 tests (13 unit + 351 integration), all OK; `cek_layar`
3 users OK. Before that (2026-11-23, final review fixes): 349 tests (13 unit + 336 integration), all OK; `cek_layar` 3 users
OK; `tools/e2e_samuel.mjs` 15/15; `lantai.mjs` all cases OK. Before that (plan Task 12: sample data and the full check): 346 tests (13 unit + 333 integration),
all OK; `cek_layar` 3 users OK; `tools/e2e_samuel.mjs` 14/14. Before that (plan Task 2: Produksi records production
only): 262 tests (13 unit + 249 integration), all OK; `cek_layar` 3 users OK. Before that (Task 1, profile rename): 265 tests, all OK. Before that
(price list defaults): 263 tests (13 unit + 250 integration), all OK. Before that
(2026-11-06, make setup / make up): 263 tests, all OK. Before that
(2026-11-04, HR DocTypes locked): `run-tests --app erp_internal` 262 tests (13 unit + 249 integration), all
OK (then `test_modul_mati` 11 OK after the Employee form fix); before that (module and report lock) 260 tests, all OK; `cek_layar` 3 users OK (back button and unused modules included); `lantai.mjs` all OK (60 fps). Before that
(2026-11-03, app version): 252 tests, all OK; `cek_layar` 3 users OK (login and Settings version included). Before that (one-command setup): 248 tests, all OK.
Before that (2026-11-03, accordion menu): `run-tests --app erp_internal` 239 tests (13 unit + 226 integration),
all OK; `cek_layar` 3 users OK (menu checks included); `lantai.mjs` all OK (pilih and perf rerun alone: during the
full run they failed on load); `denah.test.mjs` 6 OK.
Before that (2026-11-03, guide pictures): 233 tests (13 unit + 220 integration), all OK; since then
`test_set_status_mesin_tidak_aktif` (module `test_production_floor` 16 OK, twice) and `test_akun` 2 OK.
Before that (2026-11-02, item-to-machine list): 232 tests (13 unit + 219 integration), 231 OK + 1 fixed and rerun.
Before that (2026-11-02, after the simpler User role): `bench --site erp-test.localhost run-tests --app erp_internal`:
222 tests (13 unit + 209 integration), all OK. `node tools/cek_layar.mjs`: 3 users OK, every home shortcuts only.

## Next: Shift Calendar (Samuel 2026-12-28, built on the dev sites)

- [x] Page, names per group, tests, guides.
- [x] Commit and PR (#28).
- [x] Merged #28 (2026-12-29, CI 402 + 13 tests OK).
- [ ] Abel: test it by hand, then a release with approval.
- [ ] Admin types the real names on the server (they start empty there).
- [ ] Samuel: swaps per person? used for pay? (`docs/menunggu-samuel.md`)
- [ ] Retake the manual shots that show Manufacturing's menu or home (`op-08-beranda-produksi` first).

## Excel import for Admin, no terminal (discussion 2026-11-28; built 2026-12-29 as page Import from Excel)

Found on erp.localhost: Data Import is System Manager only (Admin cannot open it, not just missing from the menu);
Admin may create Item, Customer, Supplier, Stock Reconciliation, Sales History, Item Price, Brand; Expense Entry has
`allow_import` 0. Draft split: Data Import for customers, suppliers, Brand; a custom import like Machine Capacity
(match by name, Preview, Apply) for opening stock and sales history, since Samuel's Excel is per product + type in
Lusin/Gross and knows no variant codes.

- [ ] Abel: ask Samuel which Excel files he still keeps outside the ERP (customers, suppliers, opening stock, sales
      history of a year or more, pigment list, packing list) and get a sample of each, as he uses it.
- [x] Data Import stays Super Admin only; the Admin has our own page (customers, suppliers, materials, prices, stock count).
- [ ] Sales history from Excel is still only through Data Import. Check the v16.61 Data Import wizard in the browser and
      drop the "Belum dicek di situs" note in `docs/impor.md`.

## Next: Samuel's requests of 2026-11-23 (decisions in `docs/menunggu-samuel.md`, 2026-11-23 table)
- [x] Commit the price list default fix, after `/run-checks` (2026-11-23: 263 tests OK).
- [x] Spec `docs/superpowers/specs/2026-11-23-permintaan-samuel-design.md` (items 1-5, 7, plus Abel's attachments and
      pigment; Samuel's two pictures beside it) and plan `docs/superpowers/plans/2026-11-23-permintaan-samuel-plan.md`
      (14 tasks), 2026-11-23.
- [ ] Abel: read the spec's "Calls made" (11) and the addendum's four (A1-A4) and agree or change them.
- [x] Plan Task 1: profiles renamed Super Admin / Admin / Produksi (`9cc5116`, patch `profil_tiga`).
- [x] Plan Task 2: Produksi records production only (`ERP User` alone), Admin only views it, `batas_user.py`
      removed, Finish on a Work Order Super Admin's only, new Work Orders skip the transfer.
- [x] Plan Task 3: Work Order machine lock (`kapasitas.mesin_terdaftar`, `cari_mesin`).
- [x] Plan Task 4: warehouse Pluit (`GUDANG_JUAL`, `pengiriman.ikut_gudang`, Order Readiness sums both).
- [x] Plan Task 5: real documents attached (`lampiran.py`, report Missing Documents, `test_lampiran`).
- [x] Plan Task 6: Daily Input server (`daily_input.py`, one Production Entry per cell, `test_input_harian`).
- [x] Plan Task 7: Daily Input page (`daily-input`, `input_harian.bundle.js`) in Samuel's Excel layout, in the menu
      under the Production Floor; "Record Output" opens it.
- [x] Plan Task 8: Daily Input print and Excel (`buku`, `export_excel`, `print_html`).
- [x] Plan Task 9: monthly expenses (Expense Entry, Expense Category, report Monthly Expenses, `test_biaya`).
- [x] Plan Task 10: Sales and Purchase Order print in Samuel's PO layout (`cetak.py`, `test_cetak`).
- [x] Plan Task 11: pigment per colour in the capacity BOMs (template `PIGMEN` in grams, bought per Kg, `test_bom_kapasitas`).
- [x] Plan Task 13: packing per product in the capacity BOMs (Item `erp_kemasan`, Item Packing), Pigmen and Kemasan
      rows in Monthly Expenses (`test_bom_kapasitas`, `test_biaya`).
- [x] Plan Task 14: Seal Cap brand codes with their mould inserts (Brand `erp_jumlah_insert`, `master._merek`, `test_master`).
- [x] Plan Task 12: sample data (daily input with technicians Yudi/Fadli, Pluit delivery, two pigments, packing,
      four expenses), guide pictures `produksi-2`, `admin-1`, `admin-2`, browser run `tools/e2e_samuel.mjs` (14/14).
- [x] Task 15 (Abel 2026-11-24): missing data notices with fix links (`kelengkapan.py`, report Settings → Missing
      Data, notes on Item, Sales Order, Work Order and Monthly Expenses, `test_kelengkapan`).
- [ ] Samuel: pigment list and prices, packing per product (Seal Cap packing priced 2026-11-25; erp.localhost: 23 products without packing, 9 colours
      without a pigment; the Missing Data report lists them).
- [ ] Access PDF `Hak-Akses-ERP-Delta-Anugrah-revisi.pdf` for the three new roles: not regenerated (no tool or
      source in the repo; the 2026-11-02 one was made by hand from the live permissions and is gone from the Desktop).
- [x] Abel: approve tagging (bump `erp_internal.__version__`); PR #11 (Tasks 1-16) merged 2026-11-24; `v0.0.1`
      tagged and deployed 2026-11-26.
- [x] `v0.0.2` (Abel 2026-11-27): PR #18 (password in the New User dialog, `make akun`, no-email mode `surel.py`,
      `./cadangan` owner, the 2026-11-27 work) merged, tagged, image in GHCR, deployed on the server 2026-11-27
      (backup, pull, migrate, ping OK; the login page shows `v0.0.2` and the ask-an-Admin line at 390 and 768 px).
- [x] `v0.0.3` (Abel 2026-11-30): PC backup installer, manual books, Company card text (PRs #19-#21); deployed
      2026-11-30 11:10 (backup incl. R2, pull, migrate, ping 200, login shows `v0.0.3`).
- [x] `v0.0.4` (Abel 2026-11-30): pins raised to frappe/erpnext v16.61.0, hrms v16.60.1 (Frappe email security
      fix), update popup hidden, Produksi submit fix `_baca_sumber` (PR #22); deployed 2026-11-30 16:15 (backup
      `20261130_161206` incl. R2, pull, migrate, ping 200, login `v0.0.4`, `bench version` 16.61.0/16.61.0/16.60.1,
      popup flag 1). Rollback = `.env.v0.0.3` on the server and restoring that backup (the schema moved).
- [x] `v0.0.5` (Abel 2026-11-30): Frappe's Flow AI agents locked (`MODUL_MATI`, PR #24); deployed 2026-11-30 20:45
      (backup `20261130_204110` incl. R2, pull, migrate, ping 200, login `v0.0.5`, Flow Session locked to
      Administrator). Rollback = `.env.v0.0.4` on the server (no schema change).
- [x] `v0.0.6` (Abel 2026-12-29): the Admin's new pages, Indonesian by default, the assistant (PR #29); deployed 2026-12-30 00:40
      (backup `20261230_003842` incl. R2, pull, migrate, ping 200, login `v0.0.6`, Gudang Produksi disabled, 156 items). The
      assistant's key is not on the server. Rollback = tag v0.0.5 in `ERP_IMAGE` and restoring that backup (the schema moved).
- [x] `v0.0.7` (Abel 2026-12-30): training mode, the assistant on data, easier fields and lists (PR #31); deployed 2026-12-30 10:13 (backup
      `20261230_101125` incl. R2, pull, new `docker-compose.yml` and `Makefile`, migrate, ping 200, login `v0.0.7`). Rollback =
      `.env.v0.0.6` and the files in `lama-v0.0.6/` on the server, and restoring that backup (the schema moved).
- [ ] Error Log on the server: "module 'erp_internal.production_floor' has no attribute '__module__'", 359 times since 2026-12-19, from
      guests opening `/api/method/erp_internal.production_floor` (no such function; harmless). The last one came through a foreign
      domain that points at our server's address: let the proxy answer only our own domain.
- [ ] Pins: check Frappe/ERPNext security advisories monthly (the popup is hidden now); raise them through a PR
      with the full run, as on 2026-11-30.
- [x] Server `~/erp` files from the tag `v0.0.2` (2026-11-27): `Makefile`, `setup.sh`, `akun.sh`, `README.md`,
      `pemeliharaan.html` copied (the old ones in `~/erp/lama-v0.0.1/`); `make check` OK, `make akun` listed.
- [x] nginx serves `pemeliharaan.html` on 502/503/504: `/var/www/erp/pemeliharaan.html` (same sha256 as `v0.0.2`)
      and `snippets/erp-pemeliharaan.conf` included in the 443 block; seen live 2026-11-27 with
      `docker compose stop frontend` (Abel's screenshot).
- [ ] Email (Resend, postponed): set an Email Account as Default Outgoing; the Email buttons, Reset Password and
      Forgot password come back by themselves (`surel.py`), and so do the System rail's Email icon and the Users
      sidebar's User Invitation (hidden while there is no email, Abel 2026-11-27).
- [x] CI: `.github/workflows/ci.yml` (job "Tes" on pull requests to main and `vX.Y.Z` tags) replaces `image.yml`;
      `deploy/ci_tes.sh` runs the tests inside the image.
- [x] Repository rulesets (Abel 2026-11-24): `main-ci` makes "Tes" a required check on `main` (not "up to date");
      `tag-release` lets only repository admins create, move or delete `v*` tags.
- [ ] First CI run on a real pull request: check it passes and note its minutes.
- [x] Database snapshot for CI measured on GitHub and dropped (2026-11-25): the site install is about 1.5 min there.
- [x] Plan Task 16: the Seal Cap line (item 6, spec A6): `seal_cap.py`, `data/seal_cap.json` (17 variants, packing,
  pigments, customer EPP), price by machine on the Sales Order line (Mesin 04 Rp24, Mesin 14 Rp23), Work Order takes
  the line's machine, PO print shows it, Mesin 14 active; cavities 20 and cycle time 14 s stored (`test_seal_cap`).
- [x] Seal Cap material `BB-SEAL-CAP` (Rp13.500/kg) and 0.88 g: Machine Capacity rows on Mesin 04 and 14 and their
  capacity BOMs made by `master.muat`; a Seal Cap Work Order on Mesin 04 submits.
- [x] Module home cards (Abel 2026-11-25): icon, title, count and a one-line explanation per shortcut
  (`tampilan.KETERANGAN`, `public/js/pintasan.js`, `test_kartu_pintasan`).
- [x] Settings pages for Super Admin only (Abel 2026-11-25): the seven business settings pages
  (`tampilan.KHUSUS_SUPER_ADMIN`) leave Admin's menu and Settings home (`menu_samping`, `erp_sembunyi`,
  `public/js/pintasan.js`; DocPerms unchanged), `test_pengaturan_khusus_super_admin`. Full run pending (CI on PR #15).
- [x] Seal Cap packing prices (Samuel 2026-11-25): Plastik 35x50/30x45 500, Karung 3.500 per Buah as valuation and
  in Harga Bahan Baku (`seal_cap.json` `harga_kemasan`, `test_seal_cap`).
- [ ] Samuel: confirm "category sendiri" means its own raw material item (built), not a new Item Group.
- [ ] Item 6 leftovers: M1G/M1H in Samuel's PO and Excel are ignored for now (spec A6); "CN" and "PT CN" kept apart
  until he says they are one.
- [x] DigitalOcean server in its own session: live 2026-11-26 at `erp-delta.usaha.ai` (Cloudflare A record, DNS
      only), image `v0.0.1`, abbreviation `DA`. Backups: server nightly + R2 live; admin PC installer built 2026-11-27
      (`docs/cadangan-pc.md`), still open: Abel's Windows test, the R2 read-only key, the install on the admin PC.
- [ ] Server, Abel's to-dos (deploy session, 2026-11-28). R2 is live since 2026-11-27 18:15: bucket
      `erp-delta-anugrah-backup` in the usaha.ai Cloudflare account, official rclone v1.76.0 on the server, Bucket lock
      `retain-13-days` (tested: a delete is refused with 409).
  - [x] 2026-11-28 morning: the first 02:00 run reached R2 (an `OK` line and a `20261128_02…` set; checked 2026-11-30: nightly `OK`):
        `ssh erpdeltaprod 'tail -5 ~/erp/cadangan.log && rclone ls r2:erp-delta-anugrah-backup/erp'`.
  - [x] The rclone/R2 note in `deploy/server/README.md` "First install" (committed, PR #19).
  - [x] First restore drill from R2 on a scratch stack, never on production (runbook "Monthly restore drill"):
        2026-12-01 on Abel's Mac with the v0.0.5 image, counts equal (runbook "Restore drills").
  - [ ] Admin PC copy (`docs/cadangan-pc.md`, built 2026-11-27, merged to `main` in PR #19, db39925):
    - [x] R2 token (made and saved by Abel 2026-12-01): Create Account API token, Object Read only, only bucket `erp-delta-anugrah-backup`, TTL
          Forever, no IP filter (never the server's key). Endpoint, Access Key ID, Secret to Bitwarden "Delta Anugrah
          ERP Prod R2 backup (read-only)".
    - [ ] Test on Abel's Windows laptop with `~/Desktop/pasang-cadangan-pc.cmd` (CRLF copy): expect "Akses baca OK",
          "Jadwal dipasang", "SELESAI". A failure: photo of the screen to the session. Afterwards remove the task
          "ERP Delta Anugrah - tarik backup" and `C:\CadanganERP` from the laptop.
          No Windows laptop at hand (Abel 2026-12-01): a Windows 11 ARM virtual machine on the Mac (UTM, free;
          about an hour to set up, ~30 GB disk). The installer's rclone is `windows-amd64`, which Windows 11 ARM runs
          under emulation, so a pass there is close to, not the same as, the factory PC.
    - [x] Committed and merged (PR #19) before the Windows test; a fix the test needs goes in a new PR. It reaches
          production with the next tag.
    - [ ] At the factory: the admin PC's Windows account has a password (BitLocker if Pro), then Settings > Download
          Backups > PC Backup Installer as Super Admin, run it, check `C:\CadanganERP\log.txt` the next morning.
  - [ ] Repo `delta-anugrah/erp-internal` back to Private (it holds Samuel's prices and customers); raise the
        Actions spending limit if minutes were the reason.
  - [x] Delete the old sslip.io certificate (Abel 2026-12-01; `erp-delta.usaha.ai` still answers 200 over HTTPS).
  - [ ] Tell Samuel the off-site backups sit in Nexio's (usaha.ai) Cloudflare account.
  - [ ] Clean up tokens: delete the broad "Linux Token" on `marcoabelz`, old tokens on `supportusahaai`; save the
        GitHub recovery codes in Bitwarden.
  - [ ] Monthly: the restore drill, and a newer rclone (the `.deb` does not update itself:
        `curl -fsS https://downloads.rclone.org/version.txt` against `rclone version`).
  - [ ] After 2026-12-10: `rclone deletefile r2:erp-delta-anugrah-backup/tes/lock.txt` (the lock test file).
  - [ ] Decide: encrypt the sets before upload (rclone crypt; the key must live in Bitwarden or the sets are lost).
- [ ] Abel watches the new A2, A6, A7, A9, P2 (retaken 2026-12-28) in `~/Desktop/Projects/media/erp-next/video-panduan/ulang-2026-12-28/`:
      wrong screens in A2, A6, A9, the new Shift Calendar in A7 and P2. The older takes stay until Abel approves the new ones.
- [ ] Guide videos: all 16 recorded with voice in `~/Desktop/Projects/media/erp-next/video-panduan/` (moved from
      `~/Desktop/video-panduan/`; lengths and status per video in
      `docs/video/README.md`; tool and scripts committed in fdd9646, 3f099eb). Ringkas Operator approved by Abel
      2026-11-27; Ringkas Admin (10:54, after PR #18) and the 14 Lengkap (2026-11-27/28) wait for his verdict.
      A UI change after a take means that video is recorded again (rules: `docs/video/README.md` "Aturan naskah").
- [x] Abel 2026-11-26: sample users renamed to `superadmin@`, `admin@`, `operator@example.com` (2026-11-30:
      `contoh.py` `SUREL`, tests, tools, docs; on erp.localhost through `frappe.rename_doc`, so their records follow).
- [ ] Re-record all guide videos (Abel 2026-11-30: dropdowns picked from the list, no Super Admin in Admin videos,
      "Tim IT", H1 without attendance; 2026-12-01: trimmed menus, new voice after `contoh-lafal.mp3`). All 16
      re-recorded 2026-12-01 evening to 2026-12-02 10:44 into `~/Desktop/video-panduan/ulang-2026-12-01-malam/`
      (lengths in `docs/video/README.md`); the older takes deleted 2026-12-02 (to the Trash), so this folder is the only
      copy; waiting for Abel's verdict. Recorder fixes in the PR after #26 (`rekam_demo.mjs`:
      edge-tts retry, H1 cleanup cancels a failed take's HR documents, December holiday date; P2 script wording).
- [x] Menus trimmed to what Samuel asked (Abel 2026-12-01, code merged in PR #26: `KHUSUS_SUPER_ADMIN` now hides
      Sales/Purchase Invoice, Payment Entry, Material Request, MRP, Employee Checkin, Shift Type from Admin; new
      Workstation "Mesin" link for Admin (`KHUSUS_ADMIN`); Sales History out of Manufacturing). Docs done 2026-12-01:
      guides `panduan/pembelian.md`, `penjualan.md`, `produksi.md` (those pages marked "belum dipakai", Super Admin
      menu only), manual `admin.md` (menu rows, Produksi > Mesin, HR six cards, MRP and invoices marked unused, new
      Lampiran A.7 listing the Super Admin-only pages), shotlist states of `adm-38`, `adm-47`, `adm-80`, video scripts
      A3, A5, A6, A10, H1 and `docs/video/README.md`; shots `adm-04`, `adm-38`, `adm-47`, `adm-80` retaken and
      `admin.pdf` rebuilt; the A3, A5, A6, A10, H1 scenarios of `rekam_demo.mjs` follow the new scripts (dry runs
      without voice all exit 0). Full run 393 integration + 13 unit OK, `cek_layar` 3 users OK (run with the sample
      users' language set to English, then back to Indonesian: the Apps tile check reads English titles). Still
      open: nothing (PR #26 merged 2026-12-01, 042f194; videos re-recorded 2026-12-02).
- [ ] Warehouses (Abel 2026-12-01 asked if one is enough): advice given is four in use (Bahan Baku, Barang Jadi,
      Reject, Pluit), Gudang Produksi unused since `skip_transfer`; he agreed 2026-12-29, see Now.
- [ ] Ask Abel whether the Admin manual also says "Tim IT" instead of Super Admin (shot `adm-10` retaken
      2026-12-01 with the role Auditor, `admin.pdf` rebuilt).
- [ ] The new admin's onboarding (test everything together first).
- [ ] Abel 2026-11-27: all guide videos (done 2026-11-28, waiting for his verdict), then a professional manual book
      PDF for Admin and one for Operator, in Indonesian, with real screenshots. Drafts: `docs/manual/operator.md`,
      `admin.md`, `shotlist.json` (133 shots, paths checked against the menus 2026-11-28); PDFs built by
      `node tools/manual_pdf.mjs`. Screenshots: `tools/manual_gambar.mjs` (one recipe per id), all 133 taken
      2026-11-28 into `docs/manual/gambar/` (gitignored for now, like the PDFs) and the PDFs rebuilt. Next: Abel reads
      the PDFs; then fix labels the shots show differently. One bench: never alongside a recording.
      2026-12-01 after the sample user rename (every shot shows the login's email bottom left, and the old ones
      `v0.0.2`): all 133 retaken (the last five at 04:55; `manual_gambar` opens a User form through
      `/desk/setup/user` first, since on v16.61 `set_route("Form", "User", …)` reloads into Frappe's Users shell) and
      both PDFs rebuilt. Shot `adm-08-profil-modul` (tab with only Profil Peran) retaken 12-01 midday and
      `admin.pdf` rebuilt. Next: Abel reads the PDFs in `../manual-book/` (2026-12-30).
- [ ] v16.61: a User form opened by link (not from Settings > Users) lands in Frappe's Users shell with the System
      rail, also for Admin. Consider `tampilan.SHELL_DOKUMEN` User → Setup, then check as Admin (found 2026-12-01).
- [x] The Company form's logo field is hidden by ERPNext v16 (IT sets the logo), so the Settings home card now says
      "Company details" ("Data perusahaan"), no longer "... and logo" (Abel 2026-11-29: change the text, keep the field hidden).

## Next: one-command setup with questions, wizard automatic or by hand (Abel, 2026-11-03)
- [x] Spec `docs/superpowers/specs/2026-11-03-setup-tanya-jawab-design.md` (builder check done, Abel's answers in).
- [x] Plan `docs/superpowers/plans/2026-11-03-setup-tanya-jawab-plan.md`, built (Tasks 1-6): `make up`, `make setup`,
      `make dev`, `erp_internal/wizard.py`; end to end on the Mac, automatic and by hand (PROGRESS 2026-11-03).
- [x] `make setup` once after the clone (the questions and the whole setup), `make up` only starts (Abel 2026-11-05).
- [x] `make setup`, then `make up`, from a fresh clone on the Mac: automatic and by hand (2026-11-06, PROGRESS).
- [ ] The same on Samuel's Windows/WSL.
- [x] By-hand ending now says "When the wizard is done, run make up here" (`make setup` on the server) instead of
      "wait a minute": the wizard's own jobs kept the background load waiting over 3 minutes (Abel 2026-11-06).
- [ ] On the real server: `make setup` (needs the server, Samuel question 6).
- [x] The app version (`v0.0.1`) under the login card and at the foot of the Settings dialog's left menu
      (`erp_internal/versi.py`, `public/js/versi.js`); CI (`ci.yml`) refuses a tag other than
      `v` + `erp_internal.__version__`. Tests `test_versi`, `cek_layar` checks both.
- [ ] Abel: look at the version on the login page and in Settings (your name at the bottom left > Settings).
- [x] Unused modules locked (`tampilan.MODUL_MATI`, Abel 2026-11-04): no menu, search or URL for anyone but Administrator.
- [x] HR's unused DocTypes locked the same way (`tampilan.DOCTYPE_MATI`, Abel 2026-11-04): recruitment, appraisal,
      training, expenses, travel, lifecycle, vehicles, skills, overtime; attendance, shift and leave stay open.
- [ ] Abel: as Admin, open HR (Attendance, Leave Application) and check nothing you use is gone.
- [ ] Then the same setup work for BPT, then the sawit autoerp, one at a time in their own sessions.

## Done: one labelled menu instead of the icon rail (Abel, 2026-11-03)
- [x] Spec `docs/superpowers/specs/2026-11-03-sidebar-accordion-design.md`, plan `docs/superpowers/plans/2026-11-03-sidebar-accordion-plan.md`.
- [x] `tampilan.menu_samping` (`erp_menu` in boot), `IKON_MODUL`, `IKON_RUMAH`, link icons that no longer repeat their
  module's icon; `public/js/menu_samping.js` (one collapsible header per module, ERP and HR share it, dock-less);
  `cek_layar` checks it per role; guide pictures retaken (9).
- [ ] Abel: try it in the browser (`bench build --app erp_internal` already run; hard reload), incl. a phone.

## make akun (2026-11-25)
- [x] `make akun` (`setup_lokal.sh --akun` / `setup.sh --akun`, `tanya_akun --ubah`): checklist pty test 5 cases OK,
      `test_akun` 4 OK (another role for an existing account refused).
- [ ] `make akun` end to end on the local stack (stopped at the image pull, PROGRESS 2026-11-25) and on the server.

## Done: run it on a laptop with only Docker (2026-11-03)
- [x] Root `Makefile`: `make start-local` (first time `setup-local`: check-local, env-local, image-local, the server
      Makefile's `db site wizard`, configure-local, data-local, up; then ping-local and the accounts once; later runs
      only start the containers), `stop` (now `down`), `update-local`. `users`/`password` dropped (Abel 2026-11-03): an Admin
      makes later accounts and resets passwords in the app (2026-11-25: `make akun` brings back new passwords and
      accounts from the terminal, local and server). Compose project `erp-local`, `.local/`
      git-ignored, image `erp-internal:local` built from the repo or a released `ERP_IMAGE`.
- [x] `deploy/server/akun.sh` checklist (Administrator always; Super Admin, Admin, Produksi optional; were Developer, Admin, User), Administrator password only; the others each email + password, typed twice,
      shown as `*` (echo off for the whole answer) → `erp_internal/akun.py` in env `ERP_AKUN`; `test_akun` OK.
- [x] `deploy/server/Makefile` targets in English: check, check-env, configure, backup. `.gitattributes` LF everywhere.
- [x] Real run on the Mac 2026-11-03 from an empty `.local` and no volumes: setup 7 min 40 s (image already built,
      a build is 10-20 min), 127 items, 54 Machine Capacity rows, 513 Sales History rows; the account picker (Admin + User,
      every refusal tried), logins by API 200 (wrong password 401), `make stop` (now `make down`), `make start-local` again in 24 s.
- [ ] Samuel: a fresh clone on his Mac. Not tried yet: Windows + WSL, `make update-local`.

## Done: a simpler User role (Samuel 2026-11-02)
(superseded 2026-11-23: batas_user.py removed, row 1 of the 2026-11-23 table in `docs/menunggu-samuel.md`)
Samuel agreed: User records only the three daily jobs, everything else is view only; purchasing and selling are not
used for now. Admin makes Work Orders, BOMs and master data (items, customers, machines).
- [x] User = Stock User + our role `ERP User` (`tampilan.PERAN_USER`): creates only Production Entry, a Delivery Note
      made directly (`so_required` No) and a Material Receipt Stock Entry (`batas_user.py`); Stock User's other
      documents (`HANYA_ADMIN`) and Work Orders, BOMs, items, customers are read only. `test_batas_user`.
- [x] User reads: Production Floor, Stock Balance, Stock Ledger, Item, Warehouse, Plan vs Actual, Order Readiness,
      Work Order. Rail: Stock and Manufacturing only; Delivery Note moved into Stock's sidebar and home.
- [x] User may change a machine's status on the Production Floor (Samuel 2026-11-02): `set_status` lets `ERP User`
      change the status only (Workstation stays read only); an inactive machine is refused with a note
      (`test_set_status_mesin_tidak_aktif`).
- [x] Production Entry still makes its Manufacture/Repack entries as the User (flag `FLAG_HASIL`), and cancels them.
- [x] Admin unchanged. Projects and HR are Admin's now (`test_proyek` uses an office worker with the roles given directly).
- [x] Guides: `docs/panduan/user.md` (new), `gudang.md` (raw material in, direct delivery), `penjualan.md`/
      `pembelian.md` "not used yet" (used by Admin since 2026-11-23), `admin.md`, `produksi.md`, `proyek.md`, `absen.md`.
- [x] Access PDF rebuilt from the live permissions: `~/Desktop/Hak-Akses-ERP-Delta-Anugrah-revisi.pdf` (Abel sends it).
      Since gone from the Desktop, and it described the old roles: see the open access PDF item under "Next".
- [x] `cek_layar` 3 users 2026-11-02 (web only, no socket.io): User rail Stock + Manufacturing, Sales Forecast moved
      last in Manufacturing so User's home has no gap. `run-tests --app erp_internal`: 222 OK (13 unit + 209 integration).
- [x] Retook `docs/panduan/gambar/` with `tools/panduan_gambar.mjs` (9 pictures, as `admin@`; `gudang-2` Material
      Receipt and `gudang-3` direct Delivery Note as `user@`, in `gudang.md`). Found: User's forms hit 403 on Stock
      Settings and Customer Group; read added (`setup.IZIN_TAMBAHAN`, `test_batas_user.test_baca_untuk_form`).
      Save + Submit of both as `user@` in the browser OK 2026-11-02.

## Done: item-to-machine list into Machine Capacity (Samuel 2026-11-02)
Samuel's Excel `Perhitungan & Penjualan Barang Plastik (1).xlsx` (Abel's Downloads, 2026-11-02) has a new sheet
"Mesin & Kapasitas": No. Mesin, Kapasitas (tonnage), Barang Cetak; the machine cell is merged over its items.
33 pairs on 6 machines: 2 (180 Ton), 3 (260 Ton), 4 (210 Ton), 5 (160 Ton), 6 (160 Ton), 8 (360 Ton). One item may
run on several machines (Pot Bunga on 2, 4 and 6). Sheet "Bahan Baku" keeps cycle time, cavities, kg per pcs and material.
- [x] `data/mesin_barang.json` (the sheet; the xlsx itself was gone from Downloads, copied from the earlier
      session's dump) and `mesin_barang.muat`: 46 Machine Capacity rows + BOMs, idempotent, `test_mesin_barang` (8).
      Loaded on `erp.localhost` 2026-11-02 (168 records, second run 0).
- [x] Names matched in the file's `barang`. Samuel 2026-11-02 (via Abel): Gantungan DX = Gantungan Dinda DX, Folding
      one item on the stick's machines (135 s a set), Body PLN dropped: 54 rows.
- [x] Samuel 2026-11-02 (via Abel): machines 1, 7 and 9-14 are made inactive for now; "( 2 )"/"( 4 )" after a name is
      the mould's cavity count (so the same product may have other cavities on another machine).
- [x] Machines 1, 7, 9-14: `mesin.json` `"aktif": false` → Workstation `disabled` + status Off (`master._mesin`);
      `kapasitas.mesin_aktif` refuses a new or moved Work Order on them; the Production Floor still shows them (Off).
      Sample data moved from Mesin 01/02 to 02/03. "( n )" read as `cavities`.
- [x] Tonnage: `mesin.json` already has it and matches the sheet (2: 180, 3: 260, 4: 210, 5: 160, 6: 160, 8: 360).
- [ ] Optional, Samuel: Toples Nastar 40 s per set, runner weight per mould (`menunggu-samuel.md` row 15 d, e).
- BS (reject) answered 2026-11-02: every reject is reground and moulded again, no material is counted as wasted. The
  current flow already counts the reject's material as used (Repack into Gudang Reject); nothing to change for now.

## Plan vs Actual (docs/superpowers/plans/2026-10-29-plan-vs-actual-plan.md)
- [x] Task 1: Machine Capacity and the lookup (`kapasitas.py`, `test_kapasitas`)
- [x] Task 2: BOMs from capacity (Make BOMs button)
- [x] Task 3: Excel import of capacity (`impor_kapasitas.py`, `test_impor_kapasitas`)
- [x] Task 4: Production Entry (stock entries, cancel; `test_hasil_produksi`)
- [x] Task 5: Plan vs Actual report (`planning/report/plan_vs_actual/`, `test_plan_vs_actual`)
- [x] Task 6: sample capacity, BOMs and production entries in `contoh.py` (`test_contoh` 7 OK), docs, full run
- [x] Abel, in the browser on `erp.localhost` (the sample data is there): Machine Capacity list, "Import from Excel"
      with `erp_internal/tests/data/kapasitas.xlsx` (Preview, then Apply; check the BOMs it makes). Done 2026-10-31 with a file of the sample rows (that test file
      only refuses: its items exist only during tests); the dialog now closes after Apply unless a row is Refused.
- [x] Abel: open a Work Order and use its button to record output (good qty, rejects, shift); check the stock entries
      and the order's produced qty.
- [x] Abel: open Plan vs Actual in both target modes (a Work Order's planned days, and Machine Capacity when the order
      has no plan) and group it by Machine, Day, Item, Work Order and Shift; then again in Indonesian.

## Waiting on Abel
- [x] A Work Order's machine changes only while Not Started / In Process (Abel 2026-10-31: lock it). `kapasitas.kunci_mesin`,
      `test_kunci_mesin`; Playwright: read-only on a Completed order, editable In Process.
- [x] In the browser: Machine Capacity list → Import from Excel (Preview, Apply), Make BOMs, Record Output on a Work
      Order, Plan vs Actual in both target modes, in Indonesian too. Done 2026-10-31 (the three items above).
- [x] Task 7 Steps 2-4 (compose boot, `cadangan.sh` against it, restore drill), 2026-10-31 on the Mac with the
      Makefile (the passwords generated into a local `.env`): fresh site, backup, restore drill with equal counts
      (`deploy/server/README.md`). The same again on the DigitalOcean server at go-live.
- [x] Look at the screens in Indonesian once (switch the language in the user menu) and click Fill from History and
      Order Readiness in the browser: their server side ran in the dry runs, the buttons were not clicked. Playwright 2026-10-31 as `user@` in Indonesian: Fill from History (6 rows, message in Indonesian), Order Readiness (102 rows, no template), Sales Order, Work Order, Stock Balance, Production Entry: no dialog, no page error.
- [x] Take the `docs/panduan/` screenshots (`docs/panduan/gambar/*.png`, 6 for penjualan, pembelian, gudang, plus `produksi-1`;
      retake with `ERP_SANDI=<password> node tools/panduan_gambar.mjs`). `absen.md` and `proyek.md`
      reference no picture yet; `produksi.md` has `produksi-1.png` (the Production Floor).
- [ ] Deferred (Samuel 2026-10-31: the office uses fingerprint, HR not a priority; location needs https, so test on the server): try the phone check-in (`/hrms`, Add to Home Screen) as `operator@example.com` on a real phone. The sample
      password is `SAMPLE_PASSWORD` in `~/Desktop/Projects/pabrik-plastik/erp-internal-bench/.env`.
- [x] Sign in as `user@` and `admin@example.com`: User has no Settings, Admin does; full width. `cek_layar` 3 users OK 2026-10-31.
- [x] As `admin@`: create a user with Role Profile User, then try to give it Developer (must be refused). Playwright/API 2026-10-31: Developer refused (403, "You cannot give these roles").
- [x] As `user@`: Sales Order → Delivery Note → Sales Invoice → Payment Entry ends Paid. API as `user@` 2026-10-31: SAL-ORD-2026-00007 → MAT-DN-2026-00003 → ACC-SINV-2026-00003 Paid (ACC-PAY-2026-00002). Found: the default price list was the empty Standard Selling (Rate 0), fixed in `master._harga_bawaan`.
- [x] 2026-11-23, with Samuel's items as `admin@` (script, rolled back): SO → DN → SI → Payment, PO → PR → PI all OK.
      Found: the global defaults `selling_price_list`/`buying_price_list` stayed Standard Selling/Buying (orders made
      by the server at price 0, PO always), since `set_single_value` skips the Settings' validate. Fixed in
      `master._harga_bawaan` (buying: `penjualan._bahan` → `Harga Bahan Baku`), `patches/harga_bawaan.py`.
- [ ] Abel: in the browser as `admin@`, a new Sales Order and Purchase Order fill their rates by themselves.
- [ ] Optional: the official vector logo from the designer. `delta-anugrah.svg` is our redraw of the 200 px JPEG;
      replace it under the same name and rerender the PNGs (no code change).
- [x] Add `127.0.0.1 erp.localhost` to `/etc/hosts` (sudo; present, checked 2026-11-03): Node's socket.io can't resolve `*.localhost` on macOS,
      so live updates (Production Floor) fall back to a 60 s poll without it.
- [x] Review and approve PR #1 (`feat/lokal` → `main`) and the Production Floor plan (PR approved by Abel 2026-10-31)
      (`docs/superpowers/plans/2026-10-28-production-floor-plan.md`).
- [x] In the browser: the Delta Anugrah logo and the ERP/HR tiles, the HR home titled "HR", the sidebar arrow folds
      and opens (and stays after a reload), the avatar shows a pointer. `cek_layar` (tiles, fold kept after reload, rail logo) + Playwright (HR home title "HR", avatar cursor pointer) 2026-10-31.
- [x] As `admin@`: open a few catalog items (e.g. Gayung Lumba-Lumba) and check variants, UOMs and the prices in
      `Harga Pola 2026` against Samuel's list. 2026-10-31: every variant, price and packing of `data/katalog.json`
      (the paper list) against `erp.localhost`, 228 matches, 0 differences; the item form opens as `admin@`. The
      Soft types from the sales Excel have no price yet (`docs/menunggu-samuel.md` row 14c).
- [x] After each Production Floor task that runs `bench build`: restart `bench start`, then look at the floor in your
      own Chrome and say whether it feels smooth. Abel 2026-10-31: smooth in his Chrome.
- [x] Production Floor (`/desk/production-floor`, signed in as `user@example.com`). 2026-11-03: `lantai.mjs` all cases OK,
  perf 60.0 fps with 0 frames over 25 ms. Earlier, 2026-10-31: `lantai.mjs` (states, label, pilih,
  status, live, reconnect, hud, perhatian, dekor-gelap, glass, memuat, strip, id, 13-machines, no-webgl, zona; all OK), perf then
  1.65-2 % frames over 25 ms (budget 1 %) with the Mac at load 12-20 from other Docker projects; fixed by the 2026-11-03 run.
  - [x] 14 machines in two rows: back 14 13 12 11 10 9 8, front 1 2 3 4 5 6 7.
  - [x] Orbit (drag), zoom (scroll), pan (right drag), then the home button in the camera bar: smooth, no stutter, no error dialog. Abel 2026-10-31.
  - [x] They look like injection moulding machines; JSW, NISSEI and CHENDE in different colours. Abel 2026-10-31: layout fine.
  - [x] Set a machine's status in its Workstation form (Production, Problem, Maintenance, Off), reload the floor:
        green lamp + mould moving + breathing green ring + lit screen, red blinking, blue + dimmed, unlit + darker. Put the status back.
  - [x] Go to another page and come back 5 times: still smooth, the laptop fan stays quiet. Abel 2026-10-31.
  - [x] Labels like "03 · NISSEI 260T" show a status chip, and the Work Order item and progress when one runs.
  - [x] Click a machine: the camera flies to it and a side panel opens (a bottom sheet on a narrow window).
  - [x] Press one of the six status buttons in the panel: the machine changes. Put the status back.
  - [x] Change a status in the Workstation form: the floor follows without a reload (or within 60 s without
        `/etc/hosts`).
  - [x] Top bar: company logo or initials and name, "Live" dot, date and a ticking clock; KPI cards (machines,
        running, problem, Work Orders running, output) match what you see.
  - [x] Machine table (top left, under the bar), with the "Needs attention" card under it: click a row, the camera flies to that machine and the panel opens; the arrow
        folds it and it stays folded after a reload; +, − and home buttons work.
  - [x] Switch Desk to dark (user menu): the cards, labels and text stay readable; same in Indonesian. The building, truck and floor lettering turn dark too.
  - [x] Labels shrink to a chip where they would overlap and never sit under a card.
        Fixed 2026-11-03: the front row has one depth seen square on, so float noise decided which label was placed
        first; level labels now keep a fixed order (`label.js` `SERI`). `lantai.mjs` all cases OK.
        Before: 2026-11-03: `label-rapi 1440x900` fails "labels flipped while the camera jiggled by a few px" (no label code
        changed since); every other `lantai.mjs` case OK.
        2026-10-31: `lantai.mjs label-rapi` fails one check: dollying out, four front labels change in two steps
        (06 first, 03/05/07 on the next camera move) and the test reads the first step as a flip; nothing flips back.
  - [x] A loading card shows until the floor is ready.
  - [x] Manufacturing in the rail: "Production Floor" is the first link in the sidebar and the first shortcut on
        the home; it opens the floor.
  - [x] Go to a Work Order and come back (sidebar link and browser back): the floor fills the screen, no empty strip.

## Production Floor, next round (Abel, 2026-10-28 22:32)
Plan: `docs/superpowers/plans/2026-10-29-production-floor-richer-plan.md` (spec Revision 2).
- [x] Labels overlap from the default camera (08/09, 05/06): spread or stack them so none covers another.
- [x] Zoomed in, the KPI cards cover the back row's labels: hide or fade a label under a card, or keep labels out
      of the cards' area.
- [x] The floor looks too empty and plain next to BPT Live. Make it richer and livelier: a factory building around
      the floor (walls, roof edge, doors), material and product areas (resin bags by the hoppers, product crates,
      a dryer or mould rack), forklift and operator figures, floor markings, light from the windows. Keep the
      smoothness budget (`.claude/rules/lantai.md`); plan it first (spec revision, then tasks).
- [x] Abel: look at the fuller floor (light and dark, a phone width) and say if the left column, the attention card and
      the loading screen are right. Abel 2026-10-31: the layout looks fine. Also: the default view fits the 14 machines; Raw Material sits under the left column and Reject, grinder, door and truck are off-screen. Say whether the default view should show the whole building.
- [ ] Parked (forklift removed 2026-10-29), only if it comes back: the forklift's rear corner stands about 0.5 m on the end of the "Finished Goods" lettering at its jadi stop
      (`denah.js` JALUR stop 28.3, -7, arriving at about 45°). Move the stop to z <= -9 or x >= 30 and add a body-footprint
      check against the lettering plates to `tools/denah.test.mjs`.
- [x] 2026-10-29: `erp.localhost`'s company renamed PT Contoh Plastik → PT Delta Anugrah (abbreviation CPL kept) with the logo
      (`contoh._logo`), so the floor's top bar shows both. At go-live the wizard makes PT Delta Anugrah; attach the logo there too.
- [x] 2026-10-29: Running reads apart from Idle (breathing green ring, lit screen; Idle dimmer with a dark screen).
- [x] Abel: look at the floor in your own Chrome (restart `bench start` first): is Production vs Idle clear enough now?
      2026-10-31 by Playwright (Abel's ask), 02/04/06 set Idle and put back: yellow chip, no green ring, listed in Needs
      attention; Production keeps its green ring and lit screen.

## Abel 2026-10-29 evening (next session, in order)
- [x] Commit this session's work (company rename + logo, Running vs Idle, `penjualan.py`).
- [x] Production Floor: turn machines 01-07 like 08-14 (lamps visible); Problem's red lamp blinks clearly.
- [x] Production Floor: remove the forklift for now.
- [x] Hide IDs users don't need (Sales History's hash name first; sweep the other forms). Only Sales History and
      Machine Capacity are hash-named; Production Entry's `PE-…` stays (a document number). Company hidden too (2026-10-30, Abel).
- [x] Order Readiness: leave template items out (`has_variants` 0; `test_template_tidak_ikut`).
- [x] Desk sidebar: the collapsed sidebar's expand button is tiny and covered (now a 32 px button in the dock; `cek_layar` checks it).
- [x] Fitting icons for our sidebar links (`tampilan.IKON_LINK`, every shown link of every sidebar; `test_ikon_sidebar`).
- [x] Makefile for the server setup (`deploy/server/Makefile`: `make env`, `make setup`; dry run on a Mac with fakes). A real run on the server 2026-11-26 (`erp-delta.usaha.ai`).
- [x] "Production floor di desk": done as the default, a Production Floor tile on the Apps screen (opens `/desk/manufacturing/production-floor`). Abel confirmed 2026-10-30.

## Waiting on Mas Samuel
- See `docs/menunggu-samuel.md`. Nothing there blocks the local build.
- [ ] Ask Samuel `docs/menunggu-samuel.md` rows 16-18: his full PO header, his pigment list, his packing list.
- [ ] Plan vs Actual: reject types (`docs/menunggu-samuel.md` row 10): no answer, keep the defaults (editable list).
      Shifts answered 2026-11-02: two of 12 h (done). Runner: answered 2026-10-29, thrown away (default kept).
- [x] Capacity: which item runs on which machine (asked 2026-10-29; list received 2026-11-02, loaded by `mesin_barang.muat`, see above). Samuel's Excel (2026-10-29) gave cycle time,
      cavities, kg per pcs (the "Gr" header is kg), material and its price per kg, and Jan-Sep 2026 sales per item.
- [x] 2026-10-29: that Excel's sales history, raw materials with their price and minimum stock (`penjualan.muat`, run on
      `erp.localhost`: 513 Sales History rows over 90 variants, 7 raw materials; `test_penjualan` 7 OK).
- [ ] Ask Samuel `docs/menunggu-samuel.md` rows 13-14 (Ball Kecil and Pack contents, colours of the new types, which
      price is the selling price).
- [x] Abel: Sales History list (group by Month) and Order Readiness with the new minimum stock on `erp.localhost`. 2026-10-31: list in Indonesian, 9 months Jan-Sep 2026, 90 items with a minimum stock; Order Readiness above.

## Master data
- [x] Samuel's catalog and machines (`erp_internal/master.py`, `test_master` 9 OK; run twice on `erp.localhost`,
      the second run writes nothing): 21 templates, 84 variants, 157 prices in `Harga Pola 2026`, `Mesin 01`..`14`.
- [ ] Still from Samuel (`docs/menunggu-samuel.md` row 4): capacity per product per machine (cycle time, cavities),
      mould per machine, raw material per product (kg per pcs, PP/HDPE, masterbatch), minimum stock, spoons per
      Sendok Makan pack; confirm the "per ball" contents taken from prices and Gantungan Dinda Super's Dus price.
- [ ] At go-live: the items are loaded into the default company's setup (PT Delta Anugrah, CPL, on `erp.localhost`);
      on PT Delta Anugrah's site rerun `muat` after the wizard.

## Part A: foundation and the factory
- [x] Task 1: repo, bench, sites, app (sites by Abel; test site's wizard now via our `before_tests` hook)
- [x] Task 2: site setup on every migrate (`test_setup` 7 OK)
- [x] Task 3: only the used modules (`test_tampilan` 13 OK; Gudang gained Stock User, Apps screen tiles filtered)
- [x] Task 4: English default, Indonesian switch (`test_bahasa` 6 OK)
- [x] Task 4b: friendly screens (`cek_layar` 3 users OK after Revision 4, screenshots checked)
- [~] Task 5: sales and purchasing flow (`test_alur_jual_beli` 5 OK; guide screenshots still to take)
- [x] Task 6: import guide (`test_impor` 4 OK; Stock Reconciliation import allowed by `setup.IMPOR_BOLEH`; headers
      equal the site's Download Template)
- [~] Task 7: server image, compose, backups (image, compose boot, backup and restore drill done locally
      2026-10-31; the server is live since 2026-11-26 at `erp-delta.usaha.ai`, image `v0.0.1`; R2 live; the admin PC copy has its installer (`docs/cadangan-pc.md`), install still open)
- [~] Task 8: go-live wave 1 (local dry run done 2026-10-28; the real go-live waits on Samuel: PT Delta Anugrah,
      tick `erp_aktif`, users as Admin or Produksi)
- [x] Revision 4: one company, three roles (`test_pengguna` 9 OK, `test_tampilan` 14 OK)

## Part B: production and forecast
- [x] Task 9: Sales History (`test_sales_history` 5 OK, twice in a row)
- [x] Task 10: forecast math (`test_rumus` 13 unit tests OK under `bench run-tests`)
- [x] Task 11: Fill from History (`test_forecast` 9 OK; server method ran in the Task 14 dry run)
- [~] Task 12: production flow (`test_alur_produksi` 2 OK; guide screenshots still to take)
- [x] Task 13: Order Readiness report (`test_order_readiness` 9 OK; checked by hand in the Task 14 dry run)
- [~] Task 14: go-live wave 2 (local dry run done 2026-10-28; the real go-live waits on Samuel)

## Part C: office
- [x] Task 15: attendance (`test_absen` 5 OK; check-in and auto attendance in the Task 17 dry run)
- [x] Task 16: projects (`test_proyek` 5 OK)
- [~] Task 17: go-live wave 3 (local dry run done 2026-10-28; the real go-live waits on Samuel)
- [x] `erp_internal/contoh.py` sample data (`test_contoh` 5 OK; run twice on `erp.localhost`, the second run writes
      nothing)
