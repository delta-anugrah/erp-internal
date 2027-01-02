# Two lines: EPP and Pola Plastik (step 2 after the Admin's meeting)

Asked by the factory's Admin on 2026-12-30 and repeated by Abel: Beranda opens with two cards, EPP and Pola Plastik, one
web, each with its own data. Abel asked for it to be built overnight without questions (2027-01-02), so every choice
below is ours. **The list "Decisions to check" is for him.**

## What the user sees

- **Beranda** (Admin, Super Admin): two cards until a line is picked, and "Show everything". Then the Beranda of that
  line; the button beside the logo names it and leads back to the cards (`/desk/beranda/lini`). The pick is kept per user.
- **Lists, item/customer/supplier dropdowns, reports, Beranda's numbers**: only that line, plus what belongs to neither
  (pigments, shared packing, suppliers). A chip beside a list's title names the line (a click leads to the cards); a report has the filter Line.
- **Produksi** sees no cards and no filter: Daily Input and the Production Floor serve both lines.

## How it works (`erp_internal/lini.py`)

- One field `erp_lini` ("EPP", "Pola Plastik" or empty = both). Set by hand on Item, Customer and Supplier; computed and
  hidden on the documents, from their items, else their customer or supplier; a payment follows what it pays.
- New records take a line by themselves: `epp_awal()` names EPP's items and customer, a variant follows its template, another
  finished good, raw material or customer takes the line being worked in, else Pola Plastik. A new supplier stays shared.
- Existing rows (`erp_lini` is NULL) are filled at migrate. An item moved to the other line takes its documents along.
- It is a view, not a wall: a document of the other line still opens by its link, and rights do not change.

## Decisions to check (Abel)

1. One sales document holds one line: EPP and Pola items together are refused on Sales Order, Delivery Note and Sales
   Invoice. Purchases may mix (one supplier's bill can hold both) and then show in both lines, as do stock entries.
2. Customers: PT. Empat Putra Pangestu is EPP, every other one Pola Plastik. Suppliers are shared until set.
3. Raw material: BB-SEAL-CAP, Plastik 35x50, Plastik 30x45 and Karung are EPP; other raw material is Pola Plastik;
   pigments, other packing and spare parts are shared.
4. Monthly Expenses stays for the whole factory: wages and electricity are not split by line.
5. Menu: Shift Calendar only in EPP, Prices per Region only in Pola Plastik; "Show everything" has both.
6. Daily Input and the Production Floor are not split.
7. A new Sales Order in EPP starts with its one customer filled in.
8. After login the last line opens directly; the two cards come back with the button beside the logo.

## Not built

Separate companies, warehouses, number series or rights per line. The Admin asked for two views of one factory.
