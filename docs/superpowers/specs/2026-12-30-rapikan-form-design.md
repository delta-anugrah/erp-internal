# Simpler forms (Admin's meeting 2026-12-30, step 1 of `docs/TODO.md`)

Status: approved by Abel 2026-12-30, built on the dev sites the same evening.

**Why.** The factory's Admin types every order by hand and met fields the factory never uses. Abel 2026-12-30: keep only what is
needed, and whatever can be filled by itself is filled by itself.

**Goals.** A Sales Order is: customer, PO number, date, items. Fewer things to type, fewer to read.
**Not in this step.** The EPP / Pola Plastik split, prints, partial deliveries and status words, returns, opening stock, menu changes.
**Must not happen.** A hidden field that still changes a total; an order that cannot be saved because of a field nobody sees; lost data.

## What changes

| Form | Before | After |
|---|---|---|
| Sales Order, delivery date | required | may stay empty, on the order and on each line |
| Sales Order, PO number | "Customer's Purchase Order", at the bottom of the tab More Info | "PO Number", at the top, and a column in the list |
| Sales Order, Delivery Note, Sales Invoice | Scan Barcode, Currency and Price List, Taxes, Incoterm, Tax Breakup shown | hidden |
| Customer | 10 tabs or more, with Customer Group | Overview, Details, Address & Contact; no group |
| Workstation | Job Capacity required | hidden, always 1 |

Purchase forms: see "Purchase Order" below; the receipt shows its tax sections only with tax rows.

### Added 2026-12-31, after Abel tried the forms

- **Tabs** Terms and More Info go on the Sales Order, Delivery Note, Sales Invoice, Purchase Order and Purchase Receipt; the invoice's
  Payments tab too. Nothing in the Admin's Excel files uses them. Address & Contact stays (typed once, reused) except on the Purchase Order, where it is filled from the supplier and a missing one is asked for in a window; Connections stays too: the
  only place that lists an order's delivery notes and invoices until the report per PO of step 5.
- **One total**, the Grand Total. The subtotal shows only when it differs, the rounding only when there is one, the "Company Currency" twins
  never (they are for foreign currency; ERPNext forgets to hide them on the second form opened).
- **Series** is hidden on all five; on a return it shows, since returns have a series of their own.
- **Warehouse** of the Sales Order goes: it is picked on the Delivery Note. The Purchase Order's too (each line has the item's own). The
  Purchase Receipt keeps it; its Rejected Warehouse shows with a rejected quantity, since ERPNext refuses one without the other.
- **Purchase Order and Receipt** lose Scan Barcode, Currency and Price List, Incoterm, Tax Category.
- **Add row** waits while a row has no item (`baris_kosong.js`).

## What fills itself

1. **PO number (Seal Cap only).** The Admin's Excel runs `001-…/EPP/DA/2026-06` to `061-PAS/EPP/DA/2026-12` without starting again
   each month. When the first Seal Cap line is picked, the form proposes `PO-<next>-<brand>/EPP/DA/<year>-<month>`: the highest
   number so far plus one, the line's brand, the order date's month.
   - It stays editable, and a number typed by hand is never overwritten. The paper from EPP is right, not the proposal.
   - With no earlier number it proposes 001 (Abel 2026-12-31); the Admin types the real one over it, and it counts on from there.
   - A number used twice for one customer is refused, as ERPNext does today.
   - Cancelled orders do not count. With several brands, the first line's is used. Brand "PT CN" is written `CN`.
   - Pola Plastik orders come by WhatsApp without a number: the field stays empty.
2. **Price.** Already automatic and unchanged: Seal Cap by machine, the rest from the customer's price list.
3. **Address.** Already automatic and unchanged: typed once on the customer, then used by every document.
4. **Unit.** Already Pcs for Seal Cap by default. Refusing other units is left to step 5.
5. **Customer EPP.** Prefilled in step 2, when the EPP card tells the form which line it is.

## How

- Hidden and moved fields go in the existing tables `tampilan.SEMBUNYI` and `setup.TATA_FORM`; migrate applies them.
- ERPNext refuses an order without a delivery date in `SalesOrder.validate_delivery_date`. Our class, mixed in through the hook
  `extend_doctype_class`, skips that check only when neither the order nor a line has a date. With a date, ERPNext's check runs as is.
- The "Update Items" window also requires a date on each line; it is made optional for Sales Orders.
- The proposal is one server method (next number, brand, month) called from `public/js/sales_order.js`.

## Approaches for the empty delivery date

1. **Really empty** (picked). True data; needs the small class above.
2. Fill in today's date or a fixed number of days. No override, but the list then marks open orders "Overdue" and Order Readiness plans
   on a date nobody gave.
3. Hide the field and keep it required. Same false dates, now invisible.

## Purchase Order (Abel 2026-12-31, "langsung gas")

- `erp_nomor` "PO Number": proposed (`beli.usul_nomor`: the newest order's number in its own shape, plus one, with the month and year of the order;
  PO-001/<company>/<month> at first), free to type, filled on save when empty, refused when another order that is not cancelled has it; a cancelled order's number is not proposed again (its amendment keeps it). The document name stays PUR-ORD-….
- `erp_ppn` "PPN (%)" makes, changes and removes the one tax row; the tax table shows only for a row it did not make. The receipt takes the row over.
- A line without a listed price starts at the last one paid, this supplier's first (`beli.harga_terakhir`); the price list always wins. On a change of quantity, unit or supplier a typed price stays (`beli.harga_ulang`) until the list has another price for the line.
- Finished goods are not bought (`is_purchase_item` 0 on new ones and by patch); one on a purchase document keeps the tick, or its order could not be received.
- Missing data opens a window on the same page (`kelengkapan.js`): address, selling price, packing, machine capacity. A missing pigment, wage or
  stock still opens its own form.
- Risk: the last price may be old, so the Admin checks it. Undo: the hidden parts come back by the tables; the patch's items by their tick.

## Risks and what guards them

- **Order Readiness** without a date falls back to the start of the month (`rumus`, already so). It needs no change, but gets a test.
- **PO print** leaves TGL KIRIM blank (`tanggal_panjang` already does).
- **List colour**: an order without a date must not show "Overdue"; checked in the browser.
- **Hidden tax** would still count on a document that has it. No tax template is the default. So the tax sections
  are not hidden but shown only on a document that has tax rows (`depends_on`); nothing to count on the server.
- **Hidden price list**: the price on each line stays visible. The list comes from the customer, so another price for one order is typed on
  the line.
- **Job Capacity** is required and has no default: the default 1 is set together with hiding it, or a new machine could not be saved.
- **Disabling a customer** sits in the tab Settings, which goes: the tick "Disabled" moves to Details.
- **Two people at once** may get the same proposal: the second save is refused by the duplicate check, and the number is raised by hand.
- **Undo**: only form settings and one check change, no data. Orders already saved without a date would need one before going back.

## Calls made (Abel may change them)

- "Harga" to hide is the section Currency and Price List, not the price column: the Admin also asked to pick 23 or 24, which needs the column.
- Delivery Note and Sales Invoice are cleaned the same way as the Sales Order, though the Admin named only the Sales Order.
- **Stock Balance stays for now.** The Admin does not use it, but it is the only page with stock per warehouse until the stock card of step 6
  exists. It is hidden then. (2027-01-02: Stock Sheet is built; Stock Balance is still shown, waiting on Abel.)

## Open

- January 2027: does the PO number go on (069, 070) or start again at 001? Until answered it goes on; editable either way.

## Tests

- Server: order without a date saves and submits, then a delivery note, invoice and Work Order from it; an order with a date before the order
  date is still refused; Update Items without a date; Order Readiness; the PO print; next number (none yet, Excel's spacing, cancelled,
  another year, `PT CN`); a new Workstation and a new Customer save.
- Browser as Admin: the four forms, the typed number kept after changing the item, the list without "Overdue", in Indonesian and at 390 px.
- Then the full run (`run-checks`). The manual and guide pictures of these forms are retaken with the release.
