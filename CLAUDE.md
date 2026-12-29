# Packaging Lead Hub

A static web app (no build step) for the PK030 packaging line: yield sheets,
paper forms, a Bulk Calculator and shared Stored Data, deployed to GitHub Pages
from branch `claude/modest-gauss-y18sdh` (the whole repository is published).
Data lives in Firebase Firestore (project `jde-schedule-database`), shared with
the JDE Sched app. See README.md for features, account types and the Firestore
rules.

## Adding data to Stored Data (FG items, bulk items, line rates, cotton, desiccant, allergen)

Requests like "add the missing FG items from this schedule" go straight into
the live database with `tools/pk030_db.py`. It signs in as the account in
`PK030_USERNAME` / `PK030_PASSWORD` (a Lead: it can only add, never change or
remove), adds only entries that aren't stored yet, writes an Activity Log entry
for each, and reads the data back to confirm.

1. Read the source carefully (crop/zoom screenshots before reading numbers).
   On the production line schedule, **ITEM** is the FG item and **COUNT** is
   its count; items ending in `SUB` are separate items (4251SUB is not 4251).
   Each item once, even if it appears on several rows.
2. Write the entries in the app's Stored Data export format to a file in the
   scratchpad, never in the repository (it would be published):
   `{"fgItems": [{"item": "2676", "count": 180}],
     "items": [{"item": "BU001565", "pieceWt": 1781}],
     "lineRates": [{"line": "10", "fgItem": "2676", "fullHour": 3000, "lunch": 1500, "break": null}],
     "cotton": [{"item": "2741", "cotton": "Yes"}],
     "desiccant": [{"item": "1717", "desiccant": "Yes"}],
     "allergen": [{"item": "1717", "allergen": "M"}]}`
   (`lunch`/`break` may be null for lines that run through them; cotton and
   desiccant are "Yes" or the one it takes; allergen is its code (M, S, C,
   ...); all three need an Admin or Owner account.)
3. `python3 tools/pk030_db.py add FILE --dry-run`, then without `--dry-run`.
   `python3 tools/pk030_db.py show fgItems` (or `bulkItems`, `lineRates`, `cottonItems`, `desiccantItems`, `allergenItems`)
   prints what's stored.
   To take one item off the cotton, desiccant or allergen list (only when
   asked; Admin or Owner account): `python3 tools/pk030_db.py remove
   desiccantItems ITEM --dry-run`, then without `--dry-run`. It logs
   "Removed desiccant" (cotton, allergen) and reads it back. Items, bulk
   items and line rates stay add-only.
4. Report a table of what was added, what was already stored, and anything
   stored with a different value. The script never changes those; tell the
   person, since only an Admin or Owner can change them in the app.

If `PK030_USERNAME` / `PK030_PASSWORD` aren't set, or sign-in or the network
fails, say so and what to do (they're environment variables in the cloud
environment's settings; a new session picks them up), and offer the same JSON
as a file instead: the app's Stored Data page → **Import** takes
it. Never ask for or print the password, and never write to the database any
other way.

## Filling Print Tray forms (Bulk Calculations, Standard Work, Unplanned Issues)

The lead (often by voice, so numbers may be misheard) says which form to fill
and the details; the form lands in their Print Tray (the hub's Print Tray
tab), under the account in `PK030_USERNAME` / `PK030_PASSWORD`, which should
be the lead's own hub login: each lead's tray is their own.

1. Write the forms to a file in the scratchpad (never in the repository), in
   the format `tools/pk030_db.py` documents (`python3 tools/pk030_db.py` with
   no arguments prints it):
   - `bulkCalc`: `bulkItem` (always the one the lead names) and `bags`, each
     bag's weight in kg as said (partial bags too; `tare` only if they name
     one, Grey Tote otherwise). Leave out `pieceWt`: Stored Data's is used.
     If the tool stops with `NEED_PIECE_WEIGHT`, ask the lead for the piece
     weight (mg) and add it as `pieceWt`; offer to save it to Stored Data
     too (the `add` command above).
   - `standardWork`: `quality` and `maintenance` (mechanical) issues as the
     lead describes them, or `"none"` (marked N/A).
   - `unplanned` (a component request): `line`, `reason` (for the comments)
     and `items`: `part` (component item number), `qty` (how many needed)
     and `perContainer` (how many come in one case). Nothing else: lot
     numbers and the other blanks stay empty.
   Ask for anything missing rather than guessing.
2. Read-back: `python3 tools/pk030_db.py tray FILE --dry-run` runs the forms'
   own math. Read its lines back to the lead, every number, and wait for a
   clear yes. Fix and read back again if anything is wrong.
3. Only then: `python3 tools/pk030_db.py tray FILE` (it saves, writes the
   Activity Log and reads it back). `tray-list` shows what's in the tray.
4. Never put initials, names or signature dates on a form: the lead signs
   with the hub's **Sign all** button, and nothing else does.

If the login isn't set, sign-in fails, or the database refuses (the Firestore
rules with the Print Tray part must be published), say so and what to do,
as above; never write the forms any other way.

## Changing the app

- Files: `index.html`, `style.css`, `app.js` (yield sheet, tabs, access, Stored
  Data UI, Activity Log), `stored-data.js`, `cloud-sync.js` (sign-in, account
  types, sync), `pdf-import.js`, `quality-check.js` (the yield sheet's quality
  check before printing), and one file per form (`bulk-return.js`,
  `unplanned-issue.js`, `hold-tag.js`, `standard-work.js`,
  `component-transfer.js`, `training-signin.js`, `troubleshooting.js`,
  `defective-component.js`, `pulse-check.js`, `rotation.js`,
  `bulk-calc.js`), and `end-of-shift.js`
  (the Print Tray tab: the tray of forms filled in through
  `tools/pk030_db.py tray`, filed by day, with Open, Print new and Sign all;
  and Typed here, which prints the chosen filled-in forms together).
- After changing `style.css` or any script, run `python3 tools/stamp_assets.py`
  before committing: it puts each file's hash in its link in `index.html`, so
  browsers never mix new files with old cached ones.
- Keep README.md up to date with each change.
- The Firestore rules are kept in README.md and pasted into the Firebase console
  by the owner. They also hold the JDE Sched rules (`jde-sched`, locked to the
  1st/2nd/3rd@jde-sched.local accounts): keep that part whenever the rules
  change, and give the owner the full block to paste.
- Tests must never touch the production database: in Playwright, block
  `**/assets/vendor/firebase/*` (the app then runs on its own copy) or serve
  stand-in modules; test rules in the Firestore emulator. Chromium is at
  `/opt/pw-browsers/chromium`.
