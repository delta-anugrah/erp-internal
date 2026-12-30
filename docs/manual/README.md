# Manual book

Everything here is in Indonesian, with screen labels as the Indonesian UI shows them. When a screen or label changes, change
the books that name it too.

| File | For | What |
|---|---|---|
| `admin.md` | Admin | the full manual, current screens; nothing for the IT team in it |
| `super-admin.md` | Super Admin (IT team) | only what the Super Admin has on top of the Admin |
| `operator.md` | role Produksi | the full manual, current screens |
| `latihan-lengkap.md` | Admin and Operator | the practice book: all the work from 0 to finished, with the number to check after each step |
| `admin-ringkas.md` | Admin | the short one: one order from start to paid, fixing mistakes, prices, stock and costs |
| `latihan-admin.md` | Admin | the first day's training sheet: master data from nothing, one order to paid, a checklist |

**Pictures**

- `gambar/` (gitignored): the two full manuals. `shotlist.json` lists each `<id>.png` (not every one is used in a manual; user, desk path, what must be on
  screen, caption); `ERP_SANDI=<SAMPLE_PASSWORD> node tools/manual_gambar.mjs [id or prefix ...]` takes them on
  `erp.localhost` (one recipe per id in `RESEP`). It deletes its drafts, cancels what it submitted and puts machine statuses
  and languages back. Never run it while a video is being recorded on the same bench.
- `latihan-lengkap/`: taken by `tools/latihan_lengkap.mjs`, which does the whole practice book with real clicks and stops at
  the first number that differs. It leaves its records behind: run it on the training site
  (`tools/situs_latihan.sh`, `ulang` empties it after) or a copy of the sample site (usage at the top of the script).
- `ringkas/` and `latihan/`: committed, taken by hand from the sample data (v0.0.6 screens).

**PDFs**: `node tools/manual_pdf.mjs [name ...]` (the file name without `.md`) writes `docs/manual/pdf/<name>.pdf`
(gitignored); a missing picture prints as a grey box. Front matter: `tinggi_gambar` caps the picture height,
`bab_menyambung: ya` lets chapters follow on without a new page each. The PDFs for the user go to the folder `manual-book/` next to the
repo.
