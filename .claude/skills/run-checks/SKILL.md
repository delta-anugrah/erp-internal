---
name: run-checks
description: Run before calling any erp-internal task done - migrates the dev sites, runs the app's tests and lint, and checks commits carry no Claude attribution.
---
From `~/Desktop/Projects/pabrik-plastik/erp-internal-bench` (sites must exist: `tools/setup_bench.sh sites wizard`):

1. `bench --site erp-test.localhost migrate && bench --site erp.localhost migrate`
2. `bench --site erp-test.localhost run-tests --app erp_internal` - all must pass; report the count.
3. `cd ~/Desktop/Projects/pabrik-plastik/erp-internal && uvx ruff@0.17.6 check erp_internal && uvx ruff@0.17.6 format --check erp_internal`
   (the version CI pins in `.github/workflows/ci.yml`).
4. If JS changed: `bench build --app erp_internal`.
5. If screens changed: `node tools/cek_layar.mjs` (Task 4b) and look at `tools/hasil/` (each home may hold at most `PINTASAN_MAKS` = 13 shortcuts, each an `.erp-kartu` with its icon and line, a failure naming the bare ones; raise it in `tools/cek_layar.mjs` only on purpose and say so) and
   `node tools/beranda.mjs` (parts `superadmin admin produksi lebar harian`; its NOTE lines are Frappe's own faults); if the Production Floor
   page changed, also `node tools/lantai.mjs`. If the Shift Calendar or `panggil.js` changed: `node tools/jadwal_shift.mjs`. If Prices per Region, Import from Excel, Sales List or the Stock Entry list changed: `node tools/admin_mudah.mjs`; the assistant: `node tools/asisten.mjs`; `pesanan.py`, `sales_order.js`, `baris_kosong.js`, `SEMBUNYI` or `TATA_FORM`: `node tools/rapikan_form.mjs`; `beli.py`, `purchase_order.js` or `kelengkapan.js`: `node tools/beli.mjs`; `lini.py`, `lini.js`, `beranda.bundle.js` or a report's Line filter: `node tools/dua_lini.mjs`; `cetak.py`, `kertas.py`, `excel_admin.py`, a print template, `sales_invoice_list.js`, `delivery_note_list.js` or the reports Order Progress, Stock Sheet and Sales List: `node tools/cetakan.mjs`. If roles, Daily Input, the Work Order machine lock or the PO print
   changed: `node tools/e2e_samuel.mjs` (each profile's flow, all steps PASS) and `node tools/lantai.mjs` (its wo/xss
   cases make a Work Order through the machine lock).
   If `judul_penuh.js` or `surel.js` changed: `node tools/teks_penuh.mjs` (reads only, about 45 s). If `latihan.py` or the `erp_situs` map
   changed: `node tools/mode_latihan.mjs` (its head says what to set up).
6. If shell scripts or Makefiles changed: `for f in deploy/*.sh deploy/server/*.sh tools/*.sh; do bash -n "$f" || echo "FAIL $f"; done` (bash -n reads only its first file) and `shellcheck -x deploy/*.sh deploy/server/*.sh tools/setup_lokal.sh`,
   and `make -n setup-local WIZARD=otomatis` / `make -C deploy/server -n langkah` read right.
   If `deploy/Containerfile`, `versi.json`, `deploy/*.sh` or `.github/workflows/` changed: `docker build -f
   deploy/Containerfile -t erp-internal:uji . && deploy/check_image.sh erp-internal:uji && deploy/ci_tes.sh
   erp-internal:uji` (what CI's "Tes" runs), and actionlint on the workflow.
7. `git log --format=%B origin/main..HEAD | grep -ci co-authored` must print 0.
8. Run the `docs-sync` agent with the changed files; update `docs/TODO.md` and `docs/PROGRESS.md`.

Write results exactly as run; a step not run is "not run" with the reason.

## Mistakes already made

- 2027-01-02: `test_semua_teks_kita_diterjemahkan` passed here and failed in CI: a built bundle in `public/dist` was scanned first and, doubles being
  dropped, hid the source file's text. It now keeps doubles. Three browser checks also timed out at load 60: see `uptime` first, rerun them alone.
- 2027-01-02: reran a browser check without `ERP_SANDI` and took "no FAIL in the log" for a pass: it had stopped at once. A pass is exit code 0
  and the script's own last line with its count.
- 2027-01-02: checks written in December failed on 1 January or once the dev site had a Claude key (an empty month in Monthly Expenses, a saved list
  filter on a deleted order, "no key"). A check sets the month, filter or switch it relies on itself.
- 2027-01-01: called a batch of background runs done from the wrapper's exit code 0; inside, most had failed. Read each script's own last line.
- 2027-01-01: every test module stopped before its first test ("Duplicate entry 'Salary Slip Test Holiday List'"): HRMS's test data is per year and
  the test site still had last year's. `tests.utils.sebelum_tes` now removes it. A run across midnight also fails `test_contoh`: start before 22:00.
- 2027-01-01: finished goods were made unpurchasable, but a test elsewhere still bought one: after changing a default of Item, run every module
  that makes a document with items, not only the changed ones.
- 2026-12-31: a script set quantity and price in one go, the price fell back to 0, and it was put down to the script's speed. It was a real bug (our
  `apply_price_list` answered 0, which the form writes over a typed price), found by a review. Explain a wrong number from the code before
  changing the check; after a typed value, change the fields beside it.
- 2026-12-31: typing with the keyboard showed what set_value missed: Tab after the price adds a row that has the save refused. Type in forms.
- 2026-12-31: hid the Purchase Receipt's Rejected Warehouse, which ERPNext demands with a rejected quantity. Before hiding a field, grep
  ERPNext's controllers for a check that throws without it.
- 2026-12-31: opened a page right after `bench start`, before its first build ended: the server kept the old asset list, every CSS answered 404
  and hidden fields "showed" (7 false FAILs); `clear-cache` did not cure it, a restart did. Wait for `Watching for changes` in its output
  before the first request, and look at the screenshot before blaming the form.
- 2026-12-30: a field hidden by Property Setter still showed (`naming_series`) and a date no longer required still had its red star: ERPNext's form
  scripts set both again. Check a hidden or optional field in the browser, not only in the meta. `depends_on` survives them.
- 2026-12-30: `cur_dialog` is not set yet right after a dialog's `show()`, so a change to it silently did nothing.
- 2026-12-30: ran `mode_latihan.mjs` beside `beranda.mjs`: both sign in as the sample Super Admin, and Frappe ends a user's older
  sessions, so one timed out. Browser checks on one site run one after the other; only server tests on `erp-test` may run beside them.
- 2026-12-30: Training Mode passed its unit tests and still threw everybody out at once: they mocked `login_as`, so nobody saw the real answer's
  cookies. A sign-in change needs a browser that already holds an old session.
- 2026-12-30: browser checks timed out while the full test run and another project kept the load above 50. Look at `uptime` first.
- 2026-12-30: the hover check said a cell was still cut while the cell was scrolled out of sight. In a mouse check, take the
  position just before the move and require `elementFromPoint` to be inside the element.
- 2026-12-30: started server tests while another session ran the full suite on the same site: deadlocks and wrong failures, in both
  runs perhaps. First `pgrep -fl run-tests`; if something runs, wait for its pid (`while kill -0 <pid>`): a loop on
  `pgrep -f run-tests` finds its own command line and never ends.
- 2026-12-30: units nobody used were disabled, among them Nos, the site's default, so ERPNext filled empty units with a disabled one and refused
  the recipe. Before disabling a record, look for it in the defaults and settings too, then click one full order.
- 2026-12-30: `set_single_value("System Settings", ...)` does not write the site's defaults, which the desk reads. Save the document.
- 2026-12-30: `$(el).trigger("change")` does not reach listeners added with `addEventListener`; the machine filter of Daily Input stayed
  dead. Dispatch a native event, and pick a value in every screen that uses a shared control.
- 2026-12-30: test modules run alone on an Indonesian site failed on English messages: setup switches the session's language. `tests/utils.py` now
  sets it back; keep it so.
- 2026-12-30: `lantai.mjs` with `ERP_URL` on a copy still switched machines on in `erp.localhost`, because `bench execute` had its own default site.
  It now follows `ERP_URL`. Before pointing a script at a copy, grep it for `bench(` and `SITUS`; afterwards list what was modified on the real site.
- 2026-12-30: the short manual and the assistant's guide left out "Buat Resep Produk", because the flow had only been checked with
  sample products that already had a recipe. Check a guide by clicking it from empty data, as the role that reads it.
- 2026-12-29: 446 tests passed on `erp-test.localhost` and two failed in CI, whose site is new each time: the default language had
  become Indonesian, so a new company got Indonesian account names, and `Create` had no row in `id.csv`. After a change to
  `PENGATURAN_SISTEM` or to anything a new company or site gets, only CI's fresh site proves it: wait for it before calling the tests done.
- 2026-12-29: reported `asisten.mjs` as passed from the last lines of its log while it had failed. Report a check only from its
  exit code, after it ended.
- 2026-12-29: Import from Excel allowed 2000 customers a file, about 70 s on the Mac against the server's 120 s limit, after which
  nothing is saved. Time a new upload or batch with a file at its own limit before calling it done.
- 2026-12-29: `npx playwright install webkit` in the repo root fetched another version's browser. Run it in `tools/`. And log in once
  per user: four scripts logging in as the same user at once ended each other's session.
- 2026-12-29: a short English word translated in `id.csv` ("No", "Left", "Open", "Overdue", "Check") changed every Frappe and ERPNext
  screen where it means something else. Give such a word a context, and look at the screens in Indonesian, not only at the tests.
- 2026-12-29: `beranda.mjs` opened search results with Enter in Chromium only; in Safari a click on them did nothing. Anything that closes
  on `focusout` needs a real mouse click in WebKit.
- 2026-12-29: `lantai.mjs` run beside the full server suite failed on load (`perf`, page timeouts). Run them one after the other, and rerun
  a failed case alone before calling it load: two of the five failures were real.
- 2026-12-29: `sed` with a line break in the replacement joined the lines, so a comment swallowed the code after it. Use Edit for more
  than one line, then read the diff.
- 2026-12-29: Playwright's `networkidle` returns at once after a move inside the desk, so `beranda.mjs` left reports half loaded and blamed
  the next page. Wait for the requests themselves (`tenang`).
- 2026-12-29: `page.evaluate(() => frappe.set_route(x))` returns a promise the browser may collect; Playwright then says "Execution context was
  destroyed" though nothing reloaded. Write `void frappe.set_route(x)`.
- 2026-12-29: every browser check starts with an empty cache, so none saw that a returning browser kept the old CSS beside the new JS
  (Beranda's logo filled the screen). Every included file needs a hashed name (`*.bundle.css`, `*.bundle.js`).
- 2026-12-29: `until ! pgrep -f "tools/beranda.mjs"` never ended, because `pgrep -f` also matched the waiting shell itself. Wait on the PID
  (`while kill -0 <pid>`).
- 2026-12-29: after `bench build` Beranda lost all its styles: `/desk` asked for the old `css/erp_internal.css` (404) and `frappe.boot.erp_beranda`
  was undefined. The likely cause is a `bench start` worker older than the last `hooks.py` change refilling the hooks cache; `bench --site
  erp.localhost clear-cache` cured it, a restart of `bench start` after a `hooks.py` change should prevent it.
- 2026-12-29: three tests in `test_hasil_produksi` passed in the full run but failed alone: they matched English messages while the
  site speaks Indonesian. Match with `_()`, and run a changed module alone too.
- 2026-12-29: a probe that searched the whole error answer for an English message always found it: in developer mode the traceback
  holds the source line. Read `_server_messages` only, and run a new probe against the old code too: it must fail there.
- 2026-12-29: every menu link has a `.nested-container` of its own, so "is this group open" needs `:scope > .nested-container`.
- 2026-12-29: two parallel logins of the same user answered HTTP 500 in a browser check (likely a database deadlock). Log in one at a time.
- 2026-12-29: a new Item Price without `valid_from` got today's date (Frappe refills defaults on insert), so an order dated earlier missed
  the price. Test a new price with an older document date too.
- 2026-12-29: `frappe.local.__dict__` raises AttributeError; keep a per-request cache in `frappe.flags`.
- 2026-12-29: Esc closed the assistant only while something inside it had focus, and a disabled field takes none. Test keys in the disabled state too.
