# Waiting for Mas Samuel

None of these blocks the local build: each has a default (plan, Revision 3). When an answer arrives, change the
place in the last column and strike the row.

| # | Question | Default until answered | Where the answer goes |
|---|---|---|---|
| ~~1~~ | ~~Legal names and abbreviations of the factory and the office company~~ | answered: one company, PT Delta Anugrah; abbreviation `DA` on the production wizard (2026-11-26; the dev and local default stays DAN) | go-live wizard, Task 8 |
| 2 | Where past orders are kept and how many months (at least 3 per product) | 6 months of sample Sales History | Sales History import, Task 14 |
| 3 | Invoices from the system? Is the factory PKP (PPN)? | invoices on (in the Admin's menu since 2026-12-29), PPN templates not default | template `is_default`, Task 8 |
| 4 | ~~Products, machines~~ (received 2026-10-28). Still open: capacity per product per machine (cycle time, cavities), which mould runs on which machine, raw material per product (kg per pcs and material per product arrived 2026-10-29; masterbatch still open), minimum stock per product (suggested from sales since 2026-10-29: confirm only); spoons per Sendok Makan pack; confirm the "per ball" contents taken from the price ratio and Gantungan Dinda Super's Dus price (262.250, but 3 x 87.550 = 262.650) | 5 sample products for BOMs and lead times; real items without BOM, lead time or safety stock | BOMs, Item Lead Time, Item `safety_stock`, `data/katalog.json` (`docs/impor.md`) |
| 4b | Production recording (asked 2026-10-29; shifts answered 2026-11-02, see 9): the reject types the operators use; is the runner reground and reused (counts less material) or thrown away; the column headers of the capacity Excel he will send | 7 reject types (Short Shot, Flashing, Belang / Warna, Pecah / Retak, Bubble, Sink Mark, Lainnya); runner thrown away (`runner_reground` 0); the headers `KOLOM_IMPOR` already reads (by meaning, so a renamed header still maps) | `setup.SHIFT_PABRIK`, `setup.ALASAN_REJECT` (Reject Reason rows), `kapasitas.RUNNER_DIGILING`, `impor_kapasitas.KOLOM_IMPOR` |
| ~~5~~ | ~~Attendance by phone (location) or fingerprint (brand)?~~ answered: fingerprint, HR not a priority (2026-10-28, again 2026-10-31). Still open later: the fingerprint brand, office hours, headcount | phone check-in stays built, 08:00-17:00 | `setup.SHIFT_KANTOR`, Task 15 |
| 6 | Budget, domain, off-site backup bucket (DigitalOcean, confirmed by Samuel 2026-11-23 on his card; backups to the admin's PC and Cloudflare R2; domain later: 2026-11-23 table, item 8) | server live 2026-11-26 at `erp-delta.usaha.ai` (Cloudflare DNS only, tag `v0.0.1`); the backup bucket is not needed to go live (`make setup` lets you skip it: backups stay in `~/erp/cadangan`) | `deploy/server/.env`, Task 7/8 |
| 7 | Who uses it, and which of them are Admin (roles since 2026-11-23: Super Admin, Admin, Produksi, built: 2026-11-23 table, item 1; a new admin hired this week) | one sample user per role (`superadmin@` Super Admin, `admin@` Admin, `operator@example.com` Produksi) | users at go-live |
| 8 | Office days off and leave: Saturday off? Which leave types and how many days of annual leave? | Saturday and Sunday off; Cuti Tahunan 12, Sakit, Izin (unpaid); national holidays entered by HR from the SKB | `setup.LIBUR_MINGGUAN`, `setup.JENIS_CUTI`, Task 15/17 |
| ~~9~~ | ~~Factory shifts: how many, and their hours?~~ answered 2026-11-02: two shifts of 12 h (clock times Shift 1 08.00-20.00, Shift 2 20.00-08.00, his Excel 2026-11-23; used by Daily Input, `setup.JAM_SHIFT`) | done: `setup.SHIFT_PABRIK` Shift 1 and 2, 12 h each | Plan vs Actual target per shift, Production Entry |
| 10 | Which reject types are recorded? (asked 2026-10-29) | the sample Reject Reasons: Short Shot, Flashing, Belang / Warna, Bubble, Pecah / Retak, Sink Mark, Lainnya | Reject Reason list, Plan vs Actual reason columns |
| ~~11~~ | ~~Runner (the leftover plastic in the mould's channels): ground and reused, or thrown away? (asked 2026-10-29)~~ answered 2026-10-29: treat it as thrown away | counted in the material per shot (`runner_weight`), not returned to stock | capacity BOM material, a regrind item if reused |
| 12 | Which item runs on which machine? 2026-11-02: list received (Excel sheet "Mesin & Kapasitas", 33 pairs on machines 2-6 and 8). Answered 2026-11-02 (via Abel): machines 1, 7, 9-14 inactive for now; "( 2 )"/"( 4 )" is the mould's cavity count. The "Gr" column of his capacity Excel is kg (confirmed, Abel 2026-10-30). | done 2026-11-02: `mesin_barang.muat` makes 54 Machine Capacity rows (31 pairs on machines 2-6, 8; 46 before the stick machines and Body PLN were settled) and their BOMs; machines 1, 7, 9-14 disabled and Off (14 active again 2026-11-24). What is left: row 15; the Missing Data report lists what is still empty (products without capacity) | `data/mesin_barang.json`, rerun `mesin_barang.muat` |
| 13 | How many pcs in a "Ball Kecil" (Sendok Bebek Catering) and a "Pack" (Sendok Panjang JSW)? | not converted to pcs: Sendok Bebek is stocked and sold in `Ball Kecil` (`SENDOK-BEBEK-CMP`), Sendok Panjang JSW is taken to be Sendok Makan Pack (same price 6.250) | Item UOM conversion, `master.PISAH` |
| 14 | Sales Excel (2026-10-29), loaded by `penjualan.muat`: (a) sales are per product and type, not per colour; (b) colours of the new types are guessed: Gayung Lumba Soft = DX's (Hijau, Ungu, Orange), Gayung Bajigur DX Soft = DX's, Gantungan Folding Soft = Super's, Gantungan Dinda Hitam = Hitam, Toples Nastar = Bening, Sendok Bebek = one "Campur"; (c) the Excel's prices are lower than the price list (Gayung Lumba Super 16.500 vs 20.500 a lusin): which is the selling price? (d) its Total row leaves out row 1 (Gantungan Dinda Super); (e) "Gayung Bajigur DX, Soft" is one sales figure for two types | (a) spread evenly over the type's items (the ordinary colours are one item since 2027-01-02, so the guesses in (b) no longer matter but for Hitam and Bening); (b) as listed, plus Ember Vincent 3 Galon DX (no price); (c) `Harga Pola 2026` stays, the new types have no price; (d) every row counted; (e) spread over both types' items | `data/penjualan_2026.json` (`produk_baru`, `penjualan`), rerun `penjualan.muat` |
| 15 | ~~Item-to-machine list (2026-11-02): (a) "Body PLN" (Mesin 02): which product is it? It is not in the price list or the sales Excel. (b) "Stik Folding" (Mesin 02, 03, 06) is one part of Gantungan Folding: on which machines are the Batok and Tongkat moulded? (c) "Gantungan DX" ( 4 ) on Mesin 04, ( 2 ) on Mesin 05: is it Gantungan Dinda DX? (d) Toples Nastar body (30 s) and lid (10 s) on Mesin 05: one set every 40 s? (e) runner weight per shot of each mould?~~ (a)-(c) answered 2026-11-02 (via Abel): Body PLN no longer made; Folding is one item on the machine that moulds the stick; Gantungan DX = Gantungan Dinda DX. (d), (e) optional, not asked yet | (a)-(c) done in `mesin_barang.json` (54 rows); (d) 40 s per set; (e) runner 0, only the piece's weight is counted as material | `data/mesin_barang.json` `barang` (map the name), rerun `mesin_barang.muat` |
| 16 | His full PO: the header (logo, number, customer, date); only the lines table came 2026-11-23 | our header in the same style (spec section 6, plan Task 10) | print formats `PO Samuel`, `PO Samuel Beli` |
| 17 | His pigment list: colour, ratio (g per kg of material; "1 gram pigment : 1 kg bahan"), price per kg | Admin makes pigments by hand, ratio 1 (spec section 8, plan Task 11, built 2026-11-23: template `PIGMEN` stocked in grams, bought per Kg; the dev sample data has Merah and Biru); since 2026-11-24 `seal_cap.muat` makes the Seal Cap colours Coklat Muda, Hijau, Biru, Pink, Putih, Coklat at 1 g/kg with 350.000/Kg in Harga Bahan Baku, the other colours are still open (Pola Plastik's ordinary colours are `Campur` since 2027-01-02, so only Hitam, Coklat, Gold and Putih Susu remain); Bening, Bening Transparan, Campur and Neutral are treated as made without pigment (`kelengkapan.WARNA_TANPA_PIGMEN`; Neutral by Abel's default, spec A6), so Missing Data does not list them; Samuel to confirm; the Missing Data report lists what is still empty | `PIGMEN` variants, `penjualan.muat` |
| 18 | His packing list: packing item, pieces per packing, price (spec A2) | Admin fills Packing rows and prices in Harga Bahan Baku by hand; dev sample data has CTH-DUS and CTH-PLASTIK; the Seal Cap packing (Plastik 35x50, Plastik 30x45 500, Karung 3.500 per piece, Samuel 2026-11-25) is priced by `seal_cap.muat`; the Missing Data report lists what is still empty | Item Packing rows, Harga Bahan Baku |

## Shift Calendar (Mas Samuel, WhatsApp 2026-12-28), built on the dev sites

He asked for a calendar of 3 groups on 2 shifts for the "tutup gas" machines: the Seal Cap only (Mesin 04 and 14), not the others (Abel 2026-12-28; spec
`docs/superpowers/specs/2026-12-28-jadwal-shift-design.md`). Still open:

| Question | Default until he answers |
|---|---|
| The names of the 4 people per group | made-up names on dev; empty on the server, Admin types them |
| Swaps or absences per person? | not possible; the Admin can change a date's groups (Abel 2026-12-29) |
| Only to look at, or also to count pay per person? | only to look at |

## Answers and new requests (Mas Samuel, WhatsApp 2026-11-23), items 1-7 built

Agreed with Abel. Items 1-7 are built on the dev sites (2026-11-23; 6 Seal Cap, 2026-11-24, plan Task 16; plan
`docs/superpowers/plans/2026-11-23-permintaan-samuel-plan.md`, spec
`docs/superpowers/specs/2026-11-23-permintaan-samuel-design.md`). Open asks: rows 16 (his full PO header), 17 (his pigment list) and 18 (his packing list) of the first table.

| # | Decision | What it changes |
|---|---|---|
| 1 | Three roles: Super Admin (us = today's Developer, no limits), Admin (Work Orders, POs/Sales Orders, delivery notes, raw material in, expenses; daily production view only, cannot change it), Produksi (only daily production input, sees nothing outside production) | done 2026-11-23 (plan Tasks 1-2): profiles renamed, Produksi = `ERP User` only (Production Entry, machine status, read Work Order and Plan vs Actual), Admin only views Production Entry and makes Delivery Notes and Material Receipts; `batas_user.py` removed; Finish on a Work Order is Super Admin's only |
| 2 | Work Order refuses a machine not in the item's Machine Capacity list (Samuel: "biar ga masukin mesin yg gbs produksi brg itu") | done 2026-11-23: `kapasitas.mesin_terdaftar` refuses an unlisted machine; the machine field offers only the listed ones (`cari_mesin`) |
| 3 | A second warehouse "Pluit"; a delivery goes from the factory or Pluit, Admin picks per delivery | done 2026-11-23: Gudang Pluit (`setup.GUDANG_JUAL`); every Delivery Note names its warehouse; Order Readiness counts both |
| 4 | Daily input after the job, one screen per Work Order, like his Excel (picture 2026-11-23): per PO rows per date, columns Shift 1 (08-20) and Shift 2 (20-08), total; technician pagi/malam per period. Production Floor stays how Admin finds an empty machine | done 2026-11-23: page **Daily Input** (one block per Work Order, Shift 1/Shift 2, technicians, TOTAL), Print and Excel in his layout |
| 5 | Monthly expenses: operator 105.000 per 12 h shift, counted from machine state (24 h = 2 shifts, 12 h = 1, off = 0); electricity, fixed salaries and fuel entered by Admin as plain expenses (fuel not linked to deliveries). Spec call 1: counted from the daily input instead (a shift with a number = the machine ran it) | done 2026-11-23: Expense Entry (Once / Every month / Per machine shift) and the Monthly Expenses report, the operator wage counted from the daily input (spec call 1); pigment and packing used by production as rows of their own |
| 6 | Second product line "Seal Cap", one customer PO per run (e.g. "Seal Cap NKP (Neutral) - M1G, 400.000 pcs, kirim 27 Nov 2026, @24/pcs"): machines M1x always 24 h, one type per machine; brand codes (NDY, NKP, PPK, SBU, ...: a fixed set) and colours change per PO; the selling price follows the machine (Rp23 or Rp24 per pcs, by contract). Proposed: items split by price (Rp23/Rp24) with variants per brand code and colour; PO → Sales Order → Work Order on the PO's machine | DONE 2026-11-24 (spec A6, plan Task 16): the 21 brand codes with their insert counts (Task 14); his table of 2026-11-24 (17 brands, one colour each, plastic bag and pieces, pieces per sack; Mesin 04 = Rp24, Mesin 14 = Rp23; pigment 350.000/kg) loaded as template `SEAL-CAP` with 17 variants, packing, pigments, customer PT. Empat Putra Pangestu; the Sales Order line picks the machine and the price follows it; Mesin 14 active. Defaults taken: the table's pcs per sack over the message's "20.000"; Neutral needs no pigment; pigment ratio 1 g/kg; "CN" and "PT CN" kept apart; M1G/M1H in his PO and Excel ignored for now; a pigment that already has a price in Harga Bahan Baku keeps it. Packing prices received 2026-11-25: both plastic bags 500 per piece, a sack 3.500 (`seal_cap.json` `harga_kemasan`). Cavities 20, cycle time 13-14 s (14 s used), weight 0.88 g per piece (Samuel 16:40: really 0.8, the extra covers bad material; runner 0) and the material (a new raw material only for Seal Cap, Rp13.500/kg) received 2026-11-24, in `data/seal_cap.json`: `BB-SEAL-CAP` "Bahan Seal Cap" (Bahan Baku, Kg, Harga Bahan Baku), Machine Capacity rows on Mesin 04 and 14 and their capacity BOMs; a Seal Cap Work Order can be submitted. Open: "category sendiri" read as its own raw material item, not a new Item Group (Samuel may confirm) |
| 7 | Every Excel/PO screen and print follows Samuel's own templates (no relearning): PO print like his PO picture, daily recap like his Excel, Excel export in the same layout | done 2026-11-23: print formats `PO Samuel` / `PO Samuel Beli` (lines like his picture, our header until row 16), daily recap Print and Excel |
| 8 | Hosting: DigitalOcean (Samuel's card, paid); backups to the admin's PC and Cloudflare R2; domain later | done 2026-11-26: `erp-delta.usaha.ai` (Cloudflare DNS only), tag `v0.0.1`; backups to R2 live; the admin PC installer built 2026-11-27 (`docs/cadangan-pc.md`), its Windows test still open |
| 9 | Demo videos for Produksi and Admin after it is built; Abel onboards the new admin (hired this week) | after testing |

Defaults in force until Abel or Samuel say otherwise: the spec's "Calls made" 1-11 and A1-A6
(`docs/superpowers/specs/2026-11-23-permintaan-samuel-design.md`).

## Answers (Mas Samuel, 2026-11-02)

| # | Answer | What it changes |
|---|---|---|
| 9 | Two factory shifts of 12 h | done: `setup.SHIFT_PABRIK` |
| 7 | Admin and User are enough | nothing (already so) |
| 12 | Each item is tied to particular machines; the list came the same day (Excel sheet "Mesin & Kapasitas") | `docs/TODO.md` "Next: item-to-machine list" |
| 11 | Every reject (BS) is reground and moulded again; no material counted as wasted | nothing: reject material already counts as used |
| new | User records only daily output, deliveries and raw material in; everything else view only (Production Floor, stock, production reports, Work Orders). Admin makes Work Orders, BOMs and master data. Purchasing and selling not used for now | done 2026-11-02: `batas_user.py`, guide `docs/panduan/user.md`, PDF `Hak-Akses-ERP-Delta-Anugrah-revisi.pdf` (superseded 2026-11-23: batas_user.py removed, row 1 of the 2026-11-23 table; the access PDF is gone and described the old roles) |
| new | User may change a machine's status on the Production Floor | nothing (already so) |

## Answers (Mas Samuel, 2026-10-28)

| # | Answer | What it changes |
|---|---|---|
| 1 | Delta Anugrah, one company (confirmed by Abel 2026-10-28) | done: `erp_aktif` on one company, wizard name PT Delta Anugrah (`DA` on production since 2026-11-26; DAN is the dev and local default) (plan Revision 4) |
| 2 | Excel, a year or more; he will send it | Sales History import (`docs/impor.md`) |
| 3 | No invoices for now, only recording; invoices may stay for recording | done: invoice screens kept, in Super Admin's menu only from 2026-12-01, in the Admin's menu again since 2026-12-29 (Purchase Invoice in no menu), PPN templates never default |
| 4 | All of it exists; he will send the data. 2026-10-28: the price list "POLA PLASTIK TAHUN 2026" (Dinda House Ware, 20 products) and the 14 machines arrived | done: `erp_internal/master.py` loads them (21 templates, 84 variants, 157 prices in `Harga Pola 2026`, `Mesin 01`..`14`); BOMs, Item Lead Time and minimum stock is suggested from sales (`penjualan.muat`, 2026-10-29); BOMs and Item Lead Time wait for the rest of 4 |
| 5 | Fingerprint, but HR is not a priority now | attendance waits; phone check-in stays built |
| 6 | Roles: admin and user only | done: Role Profiles User, Admin, Developer (plan Revision 4); renamed Produksi, Admin, Super Admin 2026-11-23 |
| 7 | "host" (meaning still to confirm) | server, Task 7/8 |
| 4 (2026-10-28 17:40) | Machines often switch products; material price changes per purchase batch; minimum stock is what he wants the software to work out; reject is internal only (bad or broken pieces), never from customers | machine per Work Order (`erp_mesin`), so switching is fine; material cost follows each purchase through stock valuation, so only grams per pcs and PP/HDPE are needed; minimum stock to be suggested from the sales history (Excel, row 2; done 2026-10-29: `safety_stock` = half an average month, `penjualan.STOK_MIN_BULAN`); reject goes to Gudang Reject at production, no customer-return flow |

## From the factory's Admin (WhatsApp with Abel, 2026-12-29, and two Excel files read the same day)

Works in Excel today. Built 2026-12-29: the invoice step, and points 1 (number only), 2, 4 and 5 below. Questions to ask:
`docs/pertanyaan-admin.md`.

| What the Admin does or said | In the app now | Gap |
|---|---|---|
| Inventory: material stock, material use, material purchases | Stock Sheet (in, out and left per item, since 2027-01-02), Stock Balance, Daily Input (uses material by the recipe), Purchase Order, Purchase Receipt | compare columns with the Excel |
| Sales: delivery note, invoice/faktur, sales list | Delivery Note, Sales Invoice and Payment Entry in the Admin's menu; Sales List since 2026-12-29 | **Abel 2026-12-29: invoices are made in the app**, which replaces Samuel's "no invoices for now" (above); done the same day: step "Tagih" |
| Goods are made in Dadap and carried to Jembatan 3, where sales go out; two stocks, the main one in Dadap | Gudang Barang Jadi and Gudang Pluit; moving is a Stock Entry, with a "Send to Gudang Pluit" button | Jembatan 3 = Gudang Pluit (Abel 2026-12-29); who records the move and when; do sales ever leave Dadap directly |

What the Excel files (November and December 2026: seal caps for one customer, household goods for many) show:

| In the Excel | In the app now | Suggested |
|---|---|---|
| Delivery note and invoice share one running number; both go on what looks like pre-printed paper; a receipt ("Tanda Terima") lists several invoices handed over at once | invoice number follows the Delivery Note (since 2026-12-29), print formats Surat Jalan and Faktur (only the texts, for their pre-printed paper; "Kertas Polos" formats for plain paper), Print Tanda Terima in the Sales Invoice list (2027-01-02) | 1: done. Open: a test print on their paper, the bank account typed in Company |
| Prices differ per region (Jakarta, Tangerang, Bandung), per customer and for cash; some discounts and shipping costs | a price list per region or customer (Prices per Region) | 2: done: page Prices per Region. Open: cash price, discounts, shipping costs |
| Returns on about a third of the household invoices, taken off the same invoice at a lower price | no return step (Samuel said no customer returns: this contradicts it) | 3: ask Samuel and the Admin, then a return step |
| Goods move Dadap to Jembatan 3 every 2 or 3 days under a numbered note; material use is booked at that moment | Stock Entry from the "Send to Gudang Pluit" button; material use booked at Daily Input | 4: done: button "Send to Gudang Pluit"; material use stays at Daily Input |
| Monthly sales list; for seal caps also per customer order with deliveries and invoices | reports Sales List and Order Progress, each with "Download Excel" in the Admin's own layout | 5: done; per customer order since 2027-01-02 |
| Rejects come back as material | stay in Gudang Reject | 6: a step back to material |
| The seal cap customer supplies the resin and bills it weekly by usage (pieces x weight) | resin is bought and received like any other | 7: decide after asking whose the resin is until used |
| Supplier bills are marked paid | Purchase Invoice is in no menu (by URL, Super Admin) | 8: ask whether the Admin tracks it here |

A Sales Invoice no longer needs a photo before it is confirmed (Abel 2026-12-29); one may still be attached.
Seal cap weight: 0.86 g in the Excel now (0.9177 g before), 0.88 g in our BOM. The Excel's seal cap material balance is
wrong from 9 December (71 formulas skip rows, about 1,913 kg too high): count by hand before the opening stock. Two
technicians swap day and night weekly there; the Shift Calendar has three groups, 4 days on and 2 off.
