# Beranda, a shorter menu and plain words: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** after login everyone lands on one page of ours with the daily links, a shorter menu and plain Indonesian.

**Architecture:** `MENU` in `tampilan.py` groups the links; `SIDEBAR` stays as the per-module layer Frappe needs (routes,
permissions, old homes). The boot hook resolves `MENU` against the user's own boot sidebars, so a link the user may not
open never arrives, and both the left menu and the page `beranda` draw that same list. Words live in `id.csv` only.

**Tech stack:** Frappe/ERPNext v16.61, plain JS bundles, Playwright scripts in `tools/`.

**Spec:** `docs/superpowers/specs/2026-12-29-beranda-menu-kata-design.md`

## Global constraints

- Local only, branch `feat/lokal`. No push, PR, merge, tag, deploy. Step 5 (guides, manual, pictures, videos) is not in here.
- `docs/PROGRESS.md` and `docs/video/README.md` hold another session's edits: never staged, never edited.
- The dev server on :8002 is Abel's: not stopped or restarted without asking.
- Nothing deleted, no DocPerm widened, no ERPNext or HRMS file patched, setup idempotent.
- Every string of ours is English source with an `id.csv` row; no Claude attribution in commits.
- Text on our pages 16 px or more (card's second line 15 px), menu 16 px, buttons 44 px high, contrast 4.5:1.
- Gudang Produksi stays on: the company default, one Work Order and two Stock Entries still name it (stock 0). Abel decides.

## Review focus

1. A user whose rights cover none of a group's links: the group is not drawn (Task 1).
2. The Back button from Beranda after a bare `/desk`: it leaves, it does not loop (Task 2, browser).
3. One number fails (a broken report): the others still arrive (Task 2).
4. A stored layout value nobody knows any more: Alur kerja, no error (Task 2).
5. An Admin opens a link they lost from the menu by URL (`/desk/attendance`): it opens, with the menu (Task 1, browser).

---

### Task 1: the menu table and the left menu

**Files:** modify `erp_internal/tampilan.py`, `public/js/menu_samping.js`, `translations/id.csv`, `tests/test_tampilan.py`,
`tests/test_modul_mati.py`, `tests/test_bahasa.py`.

**Produces**
- `MENU: tuple[dict]`: `kunci`, `label`, `ikon`, `link` or `bagian` (`((label, links), ...)`), optional `lipat`.
  Keys in order: `harian, penjualan, pembelian, produksi, stok, biaya, data, super`.
- `MENU_PRODUKSI`: the six links, in the mock-up's order. `ALUR`: four `(label, sentence, links)`.
- `NAMA_MENU`: link → menu label where it differs (`"Sales Order": "Sales Order (SO)"`, PO, WO, DO).
- Boot: `erp_menu` = `[{kunci, label, icon, lipat, items: [{type, link_type, link_to, label, icon, erp_shell, ket, bagian?}]}]`,
  `erp_shell` = the shells that show our menu, `erp_alur` = `[{label, ket, link: [link_to]}]`. `erp_menu_atas` is gone.
- `KHUSUS_SUPER_ADMIN` gains the eight; `DOCTYPE_MATI` gains Shift Schedule, Shift Request, Attendance Request.

- [ ] Tests first in `test_tampilan.py`: `test_menu_per_profil` (Admin's groups and links equal the spec's table, no `super`
  group; Super Admin's all, `super` holding the eight, today's `KHUSUS_SUPER_ADMIN`, All apps and System; Produksi one
  group without a header with its six), `test_menu_tanpa_hak` (a user with Stock User only: no `penjualan` group),
  `test_menu_satu_tabel` (every `MENU` link is in some `SIDEBAR` or a fixed URL; every `ALUR` link is in `MENU`).
  `test_modul_mati`: the three HR forms refused for Admin.
- [ ] Implement; `Item Price` joins `SIDEBAR["Selling"]`, `PINTASAN`, `KETERANGAN`, `IKON_LINK`. Links that leave Admin move
  to the end of their `SIDEBAR` and `PINTASAN`, so an old home has no gap.
- [ ] `menu_samping.js`: first row Beranda, then one Section Break per group (open, except `lipat`), Produksi's group flat.
- [ ] `bench --site erp-test.localhost migrate`, then `run-tests --module erp_internal.tests.test_tampilan` and `test_modul_mati`: OK.
- [ ] Commit `feat: one short menu for everyone`.

### Task 2: Beranda

**Files:** create `erp_internal/beranda.py`, `erp_internal/erp_internal/page/beranda/{__init__.py,beranda.js,beranda.json}`,
`public/js/beranda.bundle.js`, `tests/test_beranda.py`, `tools/beranda.mjs`; modify `hooks.py`, `erp_internal.css`, `id.csv`.

**Produces**
- `beranda.angka() -> dict[str, dict]` (GET): link → `{"n": int}`, Order Readiness `{"siap": int, "kurang": int}`.
- `beranda.simpan_tampilan(tampilan: str) -> str` (POST): `"alur"` or `"kelompok"`, per user (user default
  `erp_beranda`), refused without `ERP Admin` or System Manager. Boot `erp_beranda` = `{"tampilan", "bisa_ganti"}`.
- Routes `/desk/beranda`, `/desk/beranda/pengaturan`, `/desk/beranda/super-admin` (system page: no module in the URL).
- `role_home_page` for both roles; a bare `/desk` re-routes to `beranda` for who may open it; `/desk/desktop` stays the Apps screen.

- [ ] Tests first: `test_simpan_tampilan` (per user, bad value refused, Produksi refused, unknown stored value gives `alur`),
  one test per number against records made in the test and against a user without the right (key absent),
  `test_angka_satu_gagal`, `test_shift_kemarin` (2, 1, 0, and absent without an open Work Order), `test_halaman_awal`.
- [ ] Implement the server, then the page after the approved mock-up; numbers load after the cards; a bundle that fails to load
  leaves a plain list from `frappe.boot.erp_menu`.
- [ ] `tools/beranda.mjs`: per profile: login lands there, `/desk` and the logo too, a deep link wins, Back leaves, the switch
  survives a new session, every link opens, no switch for Produksi; at 360, 390, 768, 1024, 1280, 1440: no sideways scroll,
  no cut text, sizes and heights as in the constraints; the bundle blocked: the plain list.
- [ ] Module tests OK, `bench build --app erp_internal`, `node tools/beranda.mjs` PASS. Commit `feat: Beranda, the first page after login`.

### Task 3: words and the default language

**Files:** `translations/id.csv`, `setup.py` (`PENGATURAN_SISTEM["language"] = "id"`), `bahasa.py`, `input_harian.bundle.js`,
`daily_input.py`, `docs/impor.md`, `tests/test_bahasa.py`, `tests/test_setup.py`, `tests/test_input_harian.py`.

- [ ] `test_kata_wajib`: every pair of spec section 3, by `frappe.translate.get_all_translations("id")`. `test_impor_kapasitas`
  already covers the old Machine Capacity titles; `test_input_harian`: print and Excel still say "No.Po.".
- [ ] A script in the scratchpad dumps every label, option and button of each menu screen with its Indonesian text; read it once,
  fix what is wrong or still English in `id.csv` (a context where the English word has two meanings).
- [ ] Daily Input's screen says "No. PO Pelanggan" or "No. WO".
- [ ] Look at every menu screen in Indonesian in the browser, with its common refusals. Commit `feat: plain Indonesian by default`.

### Task 4: the forecast's warehouse

**Files:** `planning/forecast.py`, `public/js/sales_forecast.js`, `hooks.py` (Sales Forecast `before_validate`), `id.csv`, `tests/test_forecast.py`.

**Produces** `forecast.gudang_induk(company: str) -> str | None` (whitelisted) and `forecast.isi_gudang(doc, method=None)`.

- [ ] Tests: `test_gudang_induk_terisi` (insert without `parent_warehouse`: the company's top group is stored; a filled one is
  kept), `test_gudang_induk_tidak_ada` (no such group: a clear message naming the company).
- [ ] Implement; the form hides the field and fills it when the company changes. Commit `feat: the forecast finds its warehouse itself`.

### Task 5: responsive pass, tools, docs

- [ ] `tools/beranda.mjs` also measures Daily Input, Shift Calendar, Production Floor and the left menu at the six widths, and
  the list and main form of each daily link at 390 and 768. Our faults are fixed, Frappe's are listed for Abel.
- [ ] `cek_layar`, `jadwal_shift`, `lantai`, `e2e_samuel` updated (they set the sample user's language first) and passing.
- [ ] Full run (`/run-checks`), docs (`CLAUDE.md`, `.claude/rules/tampilan.md`, `docs/TODO.md`, `docs/impor.md`), docs sweep, commit.
