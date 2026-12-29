# Shift Calendar (Samuel 2026-12-28, approved by Abel 2026-12-28)

**Why.** Samuel runs the gas-cap ("tutup gas", the Seal Cap line only, Mesin 04 and 14; Abel 2026-12-28) around the clock with three
groups of four people on two 12 h shifts, and wants to see who is on which shift, as in his picture of January 2027.

**The rotation.** 4 days on, 2 off, then the other shift: a 12-day cycle (4 day, 2 off, 4 night, 2 off). B starts its
day run on 1 January 2027, A on 5 January, C on 9 January, so every date has one group on days, one on nights and one
off. "Off" is the group's rest; the machines never stop. His January totals (day/night/off): A 11/10/10, B 12/9/10,
C 8/12/11.

**What is built.** Page `shift-calendar` ("Shift Calendar", Kalender Shift) in Manufacturing: a month, Monday first, each
date with its three groups, and under it each group's names and totals. Months before January 2027 do not exist. The
schedule is computed (`jadwal_shift.py`), only hand-edited dates are stored. DocType Shift Group (A, B, C, made by setup) holds the names,
one per line; Admin and Super Admin edit them on the page, Produksi reads.

**Approaches.** (1) HRMS Shift Schedule: repeats by whole weeks only (every 1 to 4), so a 12-day cycle does not fit.
(2) One Shift Assignment per person per run: hundreds of records kept by hand, and every worker needs an Employee.
(3) A computed calendar: picked.

**Edits** (Abel 2026-12-29). The Admin clicks a date and picks each group's shift. Only edited dates are stored (DocType Shift
Change); every other date stays computed. "Use the default" then Save clears one date, "Back to default" the month.

**Not in it** (Samuel has not answered): swaps per person, attendance, pay per person. Since only
edits are stored, changing the rotation changes past months too: freeze it before any pay is counted from it.

**Sample names** only on dev sites (`contoh.py`); on the server the names start empty.
