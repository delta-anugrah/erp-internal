# Simpler forms: plan

**Goal:** the forms of `docs/superpowers/specs/2026-12-30-rapikan-form-design.md` (approved by Abel 2026-12-30). Built in one session, tests first.

**Architecture:** hidden and moved fields stay in the tables `tampilan.SEMBUNYI` and `setup.TATA_FORM`, applied at migrate. New module
`erp_internal/pesanan.py` holds the Sales Order class extension and the PO number proposal; `public/js/sales_order.js` uses it.

**Constraints:** no data changed; nothing hidden may still count in a total; English source text with `id.csv`; ruff 0.17.6.

## Review focus
1. The date is cleared on an order that had one: header and lines are cleared together, not refilled from the lines.
2. A number typed by hand stays when the item changes; the proposal of one new order never leaks into the next.
3. A document with tax rows still shows its tax section.
4. A line without a date changes its qty in Update Items.
5. A mistyped old number (`PO 12`, `061-PAS`) never breaks the proposal.

## Tasks
- [x] 1. `pesanan.SalesOrder.validate_delivery_date()` through `extend_doctype_class`. Tests in `test_pesanan`: no date saves, submits, gives
      a delivery note, an invoice and a Work Order; a date before the order's is refused; Update Items; Order Readiness; the PO print.
- [x] 2. `pesanan.usul_nomor_po(items, tanggal) -> str | None` (whitelisted, Sales Order create). Tests: none yet, `061-PAS`, `No. PO. 001 - MHG`,
      cancelled, next year, `PT CN`, an item that is no Seal Cap.
- [x] 3. `TATA_FORM` new keys `nama` (label), `daftar` (list column), `syarat` (`depends_on`), `bawaan` (default); the rows of Sales Order, Delivery Note,
      Sales Invoice, Customer, Workstation; `SEMBUNYI`. Tests: `test_tata_form`, `test_sembunyi_aman`, a new Workstation and Customer.
      The tax sections use `syarat` (shown only when the document has tax rows) instead of a count on the server.
- [x] 4. `sales_order.js`: the proposal, clearing the date, Update Items without a required date; words in `id.csv`; `bench build`.
- [x] 5. Browser check `tools/rapikan_form.mjs` as Admin; `run-checks`; docs.

Deviation 2026-12-31: the short Purchase Order (`beli.py`) and the missing-data windows were added outside this plan; see the spec, "Purchase Order".
