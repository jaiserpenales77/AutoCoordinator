# Packaging Lead Hub

Yield sheets, forms and calculators for the packaging floor. A small web app
that replaces the manual **PK030M [ALL] Final Packaging Yield Sheet** (QS017B)
Excel workbook with a live calculator and a saved-record list for tracking
multiple work orders, alongside fillable, printable copies of the paper forms
(Unplanned Issue, Bulk Return, Hold Tag, Standard Work) and a Bulk Calculator.

## What it replicates from the original spreadsheet

- **Work order header**: FG Item, WO #, Bulk Item.
- **Bulk reconciliation**: Total Packaged (Bottles), Count (Fill Rate),
  Bulk Rejected/Returned (TH), Issued Bulk (TH). Bulk Rejected and Bulk
  Returned are entered separately; their sum is the workbook's single
  Bulk Rejected/Returned value, in the yield math and on the printout.
- **Scrap calculations**: each of the three Packaging Scrap weighings and the
  Manufacturing Scrap weighing are entered as gross scale readings (Kg),
  netted against the container tare weight (fixed at 6 Kg, as in the
  spreadsheet), then converted to
  piece-equivalent thousands (TH) using the Bulk Piece Weight (mg).
- **Final Yield %** and the same pass/fail thresholds as the source sheet:
  values below 94.5% or above 102.4999% trigger a **VideoJet Count** flag and
  the matching **Low Yield NCCAPA** / **High Yield NCCAPA** label.
- **Incomplete sheets** (no Issued Bulk yet, or scrap entered without a Bulk
  Piece Wt) show a prompt instead of a yield status, where the workbook would
  show `#DIV/0!`. The printout still shows `#DIV/0!` in those cells, like the
  workbook.
- **VideoJet Count** entry (cell B21 in the workbook), printed on the
  VideoJet line when the yield is out of range.
- **Print report** that reproduces the workbook's print area
  (`PK030!E21:L71`) cell for cell. It uses the same column widths, row
  heights, Arial font sizes, borders, merged cells, logo placement, number
  formats and conditional formatting. It prints on Letter landscape at 88%
  with the workbook's margins and a page break after row 52, so page 1 is
  the yield sheet and page 2 is the List #/Lot #/CC # label. Sign-off lines
  stay blank for handwritten signatures, as on the paper form. One deliberate
  difference: the Partial Pallet Configuration line prints black text on
  yellow instead of the workbook's hard-to-read white. On that line and the
  VideoJet Count line, By: shows the Created By lead's initials and Date: the
  print date. When both **Layers** and **Boxes** are entered, the
  configuration blank reads e.g. "5 Layers + 2 Boxes".
- **Required before printing:** FG Item, WO #, Bulk Item, Quantity Completed,
  Retains, Donations, Count, Issued Bulk, Bulk Piece Wt and Packaging Scrap #1
  (0 counts as filled in). With any of them blank, **Print** doesn't print.
  It highlights the blank fields in red, names them in the steps and under
  them, and jumps to the first one. The highlights clear as each field is
  filled in, and **New** removes them. Ctrl+P and the browser's
  print menu can't be stopped, so they print a page listing the missing
  fields instead of the sheet. A blocked print isn't recorded in the
  Activity Log.

## The Yield Sheet page

- **Toolbar** (stays in view while scrolling): the sheet's WO # and FG item
  (or "New sheet"), "Saved sheet" once it's saved, the Final Yield as a green
  or red pill, and **Saved sheets** (with how many), **New**, **Save** (which
  shows "✓ Saved" for a moment) and **Print**.
- **Steps** under the toolbar: Reports (optional), Work order, Bottles, Bulk
  and Scrap. Each turns ✓ once its required fields are in, and shows how many
  are left; after a Print attempt the unfinished ones turn amber and name the
  missing fields. Clicking a step goes to its first empty field. On the right:
  how many fields are left before it can print, or "✓ Ready to print".
- **The form** is cards with short labels and the unit inside each box (btl,
  TH, kg, mg): Import from JDE Reports, Work order, Bottles (with the Total
  produced worked out below), Bulk (Count, Issued, Rejected, Returned) and
  Scrap (Piece Wt and the four scrap weights). A small **Stored Data** tag
  marks a Count or Piece Wt filled from Stored Data, and **JDE** a value filled
  by an import, until it's changed by hand. When the yield is out of range an
  **Out of range** card asks for the VideoJet Count and the partial pallet.
- **Twin pack** switch on the Work order card, for twin pack work orders.
  JDE counts twin packs, so when it's on the sheet doubles Total Packed (Qty
  Completed) and halves the Count. The boxes keep the numbers as JDE and
  Stored Data have them (e.g. Qty Completed 5,925 and Count 360); ×2 and ÷2
  tags appear on them and a line under the bottles shows what the sheet uses
  ("Total Packed 5,925 × 2 = 11,850 · Count 360 ÷ 2 = 180"). The yield, the
  pink card, the summary lines, the printout, Total produced and the saved
  list all use the adjusted numbers. Retains, Donations and Stability are
  bottles and aren't doubled. The setting is saved with the sheet (and the
  draft), shows as "Twin pack" in the toolbar chip and the Saved sheets list,
  is a `twinPack` column ("yes") in the CSV, and **New** turns it off. The
  quality check suggests turning it on when a report's item description says
  twin pack (TWIN, 2PK, 2-PACK, 2 X …), notes when it's on but the reports
  don't say so, and warns when the Count doesn't halve evenly.
- **Enter** moves to the next box (it no longer saves the sheet), and phones
  and tablets show the number keypad for number boxes.
- **Results** on the right: the **Final Yield** in large green or red figures
  with a bar showing where it lands against 94.5% – 102.5% (on a 90% – 107%
  scale), and the status line; **Where the bulk went**, a bar and list
  splitting the issued bulk into packaged, scrapped, rejected/returned and not
  accounted for (or how much more than issued was counted), with the net bulk
  issued; and tabs for the **Pink card**, the **Scrap table** and the
  **Summary lines**.
- **Quality check** before printing. Built-in rules that run on the computer
  (nothing is sent anywhere) compare the sheet with:
  - **the imported JDE reports**: WO #, FG item and bulk item (red when they
    don't match), Qty Completed, Issued and Returned, and whether the reports
    agree with each other (Close-out vs Pallet Transfers bottles, Close-out
    issued vs Charge Report charged, FG and bulk named the same). Reports
    imported one after another for the same WO add up, and what they say is
    kept with the draft;
  - **Stored Data**: Count and Piece Wt against the stored ones;
  - **common sense**: bottles in whole numbers, Retains/Donations/Stability
    unusually high, Count or Piece Wt unusual, scrap at or under the 6 kg tare
    or very heavy, a yield far off (under 80% or over 120%) or out of range,
    the VideoJet Count and partial pallet when out of range, an empty Created
    By, a date in the future, a WO # that isn't 6–8 digits, a WO that already
    has a saved sheet, and an unsaved sheet. When the yield is out of range it
    also tries ×10 and ÷10 on each entry not confirmed by a report or Stored
    Data, and suggests the ones that would bring it into range ("Possible typo
    in Count: with 180 instead of 1,800 the yield would be 98.94%").

  A summary next to the steps says "✓ No problems found", or how many
  problems (red) and things to check (yellow) there are; it waits until the
  required fields are in, and clicking it opens the list. **Print** opens the
  list first when there's anything red or yellow: each finding says what's
  wrong, with **Use …** to apply the correction when the right value is known
  and **Go to …** to jump to the field. **Print anyway** prints as it is, and
  the Activity Log entry then says how many findings were left open. With
  nothing red or yellow, Print prints straight away. (Ctrl+P and the browser's
  menu print without the check.)
- **Saved sheets** opens a panel from the right: search by WO #, FG item or
  bulk item, filters (All, Out of range, This week, and Mine for the signed-in
  lead's sheets) with counts, and a row per sheet with its yield in green or
  red. Clicking one opens it; the sheet on screen asks first if it has unsaved
  changes, and so does **New**. **Export CSV** is at the top of the panel.
- **Draft:** the sheet being typed is kept on that computer, so a reload or a
  closed tab picks up where it left off ("Start a new sheet instead" drops
  it). Imported report pages aren't kept, so import them again before
  printing them. Signing out removes the draft.
- **Animations:** the yield counts up to its new value, the range marker and
  the bulk bar slide, a step's ✓ pops in, the saved-sheets panel slides in
  and the result tabs fade. The quality check has its own: Print shows
  "Checking…" with a spinner for a moment, the findings slide in one after
  another, a fixed one shows "✓ Fixed" and folds away, "All clear" draws its
  tick, and the summary next to the steps pops when its result changes (with
  a tick drawing itself at "No problems found"). A computer or tablet set to
  reduce motion gets none of them, and no "Checking…" pause.

## Layout

A dark **sidebar** on the left holds the sections: **Yield Sheet**, **Forms**,
**Print Tray** and **Stored Data**, then, for Admins and Owners, an **Admin** group with
**Accounts & Leads** (the Admin tab) and **Activity Log**. Its bottom shows
the sync status, who is signed in (name, initials and account type), **Sign
out** and the theme button. A slim **top bar** says where you are, e.g.
"Forms / Bulk Return"; clicking **Forms** there goes back to the list of forms.
The form opened last is listed under Forms in the sidebar.
Each account only sees the sections it can open.

**Search** in the top bar (or **Ctrl+K**, ⌘K on a Mac) finds sections and
forms (by name, code or what they're for), stored FG and bulk items, and
saved yield sheets (by WO #, FG item or bulk item). Arrow keys and Enter pick
a result, Esc closes it. A form opens; an FG or bulk item opens its Stored
Data list filtered to it; a saved sheet opens the Saved sheets panel
filtered to its WO. Only what the account can open is listed.

On tablets (up to 1100 px wide) the sidebar keeps just its icons. On phones
(up to 760 px) the sections become a **bottom bar** (Yield, Forms, Print Tray,
Data, Accounts, Activity) and the sync dot, sign-out and theme buttons move to the
top bar. Printouts never show any of it.

## Light and dark theme

The **Dark theme / Light theme** button at the bottom of the sidebar switches the app's
colors. The choice is remembered on that computer (it survives sign-out);
until someone picks one, the app follows the computer's own light/dark
setting. Printouts are always black on white.

## Card Preview

The **Pink card** tab of the results shows the paper card's table, filled in as you
type, ready to copy onto the card:

| Card row | From the form |
|---|---|
| Total Packed | Quantity Completed |
| Packaging Scrap | Packaging Scrap #1 + #2 + #3, as entered (gross) |
| Manufacturing Scrap | Manufacturing Scrap, as entered (gross) |
| Bulk Piece Weight | Bulk Piece Wt |
| Bulk Issued | Issued Bulk |
| Bulk Rejected / Bulk Returned | Bulk Rejected / Bulk Returned |
| Total Bottles Yielded | Total Bottles Produced |

## Print Tray tab

Two parts, picked with the tabs under the title: the **tray** (**All**,
**Bulk Calculations**, **Standard Work**, **Unplanned Issues**), with the
forms Claude fills in for you during the shift, and **Typed here**, with the
forms typed on that computer. The tab picked is remembered on that computer.

### The tray

During the shift, tell Claude which form to fill in and the numbers (for
example "bulk calc, BU001565, bags 42, 38.5 and 12.3 kilos"). Claude runs
the form's own math, **reads it back to you**, and only after you confirm
puts the form in your tray (`tools/pk030_db.py tray`, signed in with your own
hub account).

A **Bulk Calculations**, **Standard Work** or **Unplanned Issue** you fill in
on the hub yourself while signed in (Lead and up) goes in your tray too, on
any computer: as soon as the form has something in it, it shows in the tray
on every computer signed in to your account, and follows what you type. Its
**Clear** starts the next one (the one before stays in the tray). Printing it
from its own form marks it printed. A form taken off the tray stays off until
that form is cleared. A form already filled in on a computer goes in the
tray the next time that computer signs in. PLT and MLT accounts don't use
the database, so theirs stay on their computer (Typed here).

What Claude fills:

- **Bulk Calculations:** the bulk item you name and each bag's weight
  (partial bags too), on a Grey Tote unless you say another tare. The piece
  weight is Stored Data's; if the item has none, Claude asks you for it.
- **Standard Work:** the Quality issues and Maintenance issues boxes:
  ticked, with what you said as the comment, or N/A when there were none.
  Nothing else.
- **Unplanned Issues** (a component request): each component's Part No.,
  Total Qty. Required and Qty per Container (the form works out the
  containers), and the line and the reason in Comments. Lot numbers and the
  other blanks stay empty.

The tray files them by day (**Today**, **Yesterday**, then the date), newest
first, each with the time it was added, a one-line summary (e.g.
"BU001565 · 3 bags · 49 TH") and its marks: **New** or **Printed** (with the
time, and ×2 for a second copy), and **Signed JP** once signed. The tabs
count the new ones. It's kept 30 days, then removed. Only you see your tray:
each lead has their own.

- **Open** shows the form on the hub's own page (its own math, layout and
  Print), with a bar on top saying it's a Print Tray form. Anything you fix
  there saves to that tray form; **Back to Print Tray** (or going anywhere
  else) puts your own copy of that form, as you'd typed it, back.
- **Print** prints that one form (**Print again** once printed, for a second
  copy); **✕** removes it from the tray.
- **Print new (N)** prints the forms not printed yet, in the tab shown (All:
  every form), oldest first, each as its own Print button prints it, in one
  print job; Ctrl+P on the tray does the same. They're then marked
  **Printed**, so the next Print new only picks up newer ones. The browser
  can't tell whether the print went ahead, so the message afterwards offers
  **Didn't print? Mark them as before**. A tray form printed from its own
  page (after Open) is marked printed too.
- **Sign all (N):** the forms are never signed automatically. Type your
  initials once in **Your initials for Sign all** (kept on that computer);
  **Sign all** then asks, and puts those initials and today's date on every
  form not printed yet: the Bulk Calculations report's Initial and Date
  lines, both Initials boxes and the Date on Standard Work, and Originated By
  and the Date on the Unplanned Issue. The Standard Work lead name isn't
  filled in by itself on a tray form either.

Printing and signing are in the Activity Log ("Printed the Print Tray",
"Signed the Print Tray"), and so is each form Claude adds ("Added to the
Print Tray") or you remove. The tray needs a Lead (or Admin/Owner) account
and the Firestore rules below with the Print Tray part.

### Typed here

The forms printed when the shift ends, in one go. The tab lists them in
order, each with its icon and code and whether it has anything in it
(**✓ Filled in**, or **Empty · skipped**), with **Open** (go to the form to
fill it in), **↑ / ↓** to change the order and **✕** to take it off the tab;
**+ Add a form…** puts any other form back on (at the end). It starts with
the Production and People forms: Unplanned Issue, Bulk Return, Component
Transfer, Bulk Calculator, Rotation Schedule, Standard Work, Training
Sign-in Sheet and Pulse Check Conversation; HOLD TAG, the Trouble
Shooting Template and the Defective Component Report can be added. The list
and its order are kept on that computer.

Fill the forms in during the shift as usual (on their own pages), then
**Print All (N forms)** prints the filled-in ones as one print job, in the
tab's order, each starting on a new page and printed exactly as its own
Print button prints it (both sides of Standard Work, page 2 of the Training
Sign-in Sheet if it's set to print, the Bulk Calculator's report, every
bulk of a Bulk Return). Empty forms are skipped, and the message under the
button says which were printed and which skipped. What a form fills in by
itself doesn't count as filled in: a date put in when its box is clicked,
the lead's name and initials (Standard Work, Component Transfer), PACKAGING
(Training Sign-in Sheet) and a Time put in when clicked (Trouble
Shooting, Defective Component Report).
With nothing filled in, Print All is greyed out, and Ctrl+P on this tab
prints a page saying nothing was printed. Each print is in the Activity Log
("Printed the Print Tray", with the forms printed). Each account sees only
the forms it can open (a PLT: Unplanned Issue, Bulk Return and the Bulk
Calculator), and PLT and MLT accounts only have Typed here. Every form
keeps a draft (see the Forms tab), so what's typed during the shift is
still there after a reload.

## Forms tab

**Forms** lists the paper forms and the Bulk Calculator as cards in three
groups: **Production** (Unplanned Issue, Bulk Return, Component Transfer, Bulk
Calculator, Rotation Schedule), **Quality & problems** (HOLD TAG, Trouble
Shooting Template, Defective Component Report) and **People** (Standard Work,
Training Sign-in Sheet, Pulse Check Conversation). Each card has an icon, the form's code and one line
on what it's for; an account only sees the forms it can open, and a group with
none of them is left out. **Recent** above the groups lists the last four
forms opened on that computer.

An open form starts with one toolbar line: its name, its code, an **ⓘ** that
shows or hides how to fill it in, and its buttons (Fill from Yield Sheet,
Clear, Print, ...). On computers and tablets the toolbar stays in view while
the form scrolls. The form opened last is listed under **Forms** in the
sidebar, to get back to it from anywhere, and the top bar's **Forms** goes
back to the list. What's typed in a form stays there while switching between
forms and sections.

**Drafts:** like the yield sheet, every form (and the Bulk Calculator) keeps
what's typed on that computer, so a reload or a closed tab picks up where it
left off. It's saved a moment after each change (and right away when the
page is left), with everything the form holds: the boxes ticked or circled,
Bulk Return's extra bulks and "same lot", Standard Work's work order list,
the Rotation Schedule's "stays put" and extra people, whether the Training
Sign-in Sheet prints page 2, and each bulk of the Bulk Calculator. A form's
**Clear** empties its draft, and signing out removes them all. Drafts stay
on that computer only; nothing goes to the database.

On every paper form, an entry too long for its box shrinks to fit, the same
way on screen and on the printout (down to 5 pt on the Unplanned Issue form,
6 pt on the others); anything longer still is squeezed into its box when
printed, so nothing runs past the box. Each form's own layout details follow.

- **Unplanned Issue** — the [VALA] Unplanned Issue Request Form (PK007B),
  drawn to the form PDF's exact measurements on one Letter landscape page (the
  spreadsheet's PDF spills the end of its Comments box onto a second page; here
  it's joined back on and the form sits 0.5 in higher). Type in
  the header blanks, the 10-line table and the comment lines, and click the
  line next to "Unplanned Issue" or "Unplanned Issue to Work Order" to mark it
  with an X. An empty Date starts with today; long table entries print on two
  lines in their cell. On each line, typing **Total Qty. Required** and **Qty
  per Container** fills in **Total No. of Containers** (rounded up to whole
  containers, e.g. 1,000 ÷ 300 → 4) and **Actual Qty.** (containers × Qty per
  Container, e.g. 1,200); a number typed over either stays until those two
  change. **Fill from Yield Sheet** puts the yield sheet's W.O. #
  in Work Order # on every line with a Part No. **Print Unplanned Issue** (or
  printing while this form is open) prints the page.
- **Bulk Return** — the PK120A [VALA] Packaging - Bulk Return form (QS106A),
  drawn to the paper form's exact measurements (logo, fonts, table, blanks,
  footer). Type in the blanks and click a reason to circle it; an empty Date
  blank starts with today's date, and typing an "Other" reason circles Other.
  Entries are 12 pt and shrink to fit (e.g. a long Product Description).
  **More bulks** (beside the form; under it on narrow screens) is for returning or rejecting several bulks
  at once that differ only in Bulk Lot Number and Qty.: **+ Add Bulk** (next to the
  panel's heading) adds one, and printing gives one page per bulk, each a full form with everything
  else copied from the form (Bulk 1). Tick **All bulks use the same lot
  number** and the extra bulks only take a Qty.; every page gets the form's
  lot number.
  **Fill from Yield Sheet** copies the W.O. #, Bulk Item (as Bulk Commodity)
  and Bulk Returned (as Qty.). **Print Bulk Return** (or printing while this
  form is open) prints the form on Letter landscape with the entries on its lines.
- **HOLD TAG** — the QA263C [ALL] QA Hold Tag, drawn to the tag PDF's exact
  measurements (red page, Calibri text, table, logo, footer). Type in the value
  boxes; Work Order/Lot #, Tote/Pallet # and Reason/Comment print large (up to
  34 pt) and centred in their box, taking several lines and shrinking only as
  much as needed to fit. An empty Date starts with today. **Fill from Yield Sheet**
  copies the FG Item (as Item #) and W.O. # (as Work Order/Lot #). **Print
  Hold Tag** (or printing while this form is open) prints the tag with its red
  background; turn off **Red background** to print it black on a clear page,
  for red paper (remembered on that computer).
- **Standard Work** — the two-sided Team Lead Standard Work sheet (front) and
  Steady State Tasks & Habits (back). Each side is the original scan,
  straightened and cleaned up (paper tint and show-through removed), so it
  looks exactly like the paper form. Type in the blanks (Lead Name, Line,
  Shift, Date, Initials, Video Jet WO1/COUNT, the
  "## : 25" hours and the comments, plus a large **Total Bottles Produced
  (Shift)** box added beside "I followed the shift startup timeline", and a
  **Comments** box under QUALITY ISSUES and under MAINTENANCE ISSUES in the
  Passdown section) and click
  a box to mark it: each click cycles
  tick / N/A / empty. The Lead Name prints large and bold;
  opening the form fills it with the signed-in lead (or the yield sheet's
  Created By), and both Initials blanks follow it with the lead's initials
  unless something else was typed there. **Fill from Yield Sheet** fills the
  Lead Name (Created By, or the signed-in lead), today's date, WO1 and its
  VideoJet count, and (if empty) the total bottles from the yield sheet.
  **Total Bottles Produced (Shift)**, above the sheet, chooses how the box is
  filled: **Type the total** (type it in the box, as before) or **Add up by
  work order**: a list of WO # and bottles (commas fine; Enter moves on, and
  from the last Bottles adds a row; ✕ removes one) that adds itself up. The
  box then shows a small table on the left (WORK ORDER and BOTTLES
  headings, a row per work order with light lines between, smaller
  the more there are; past five, "+ N more work orders") and the total large
  on the right with "bottles from N work orders" under it; it's read-only on
  screen. **Add a saved yield sheet…** (Leads and up) lists the
  saved sheets dated in the last three days and adds one with its WO and
  Total Bottles Produced (twin packs counted as on the sheet); a WO already
  listed is updated, not added twice. In this mode **Fill from Yield Sheet**
  adds the yield sheet's WO and bottles to the list. Switching back to Type
  the total keeps the sum as the typed total. **Clear** empties the list.
  **Print Standard Work** prints both sides, front then back, for
  double-sided printing. The two Passdown comment boxes are framed like the
  form's own boxes, run from the check boxes to just short of the MDI Board
  icons, and are as tall as the room down to the footer allows; "Comments:"
  is written inside and the entry starts on the same line. The text sizes
  itself to fit as it's typed: up to 10.5pt for a short note, then smaller
  and onto more lines (about 380 characters still print clearly, down to
  5pt). Longer than that, the box turns yellow on screen ("too long to print
  clearly"; carry on in the comments on the back) and the printout squeezes
  the end into the last line, so it never runs outside the box. The typing
  box shows the lines broken where the printout breaks them. A blank box
  prints two light lines to write on. To make room for them the
  MAINTENANCE ISSUES row sits a little lower than on the original sheet.
  The MDI Board is tidied too: the target icon, which sat on top of TOTAL
  DOWNTIME's box on the scan, is beside that box like the other icons (and
  their size), the TOTAL DOWNTIME / RCO STICKERS ADDED column is a little
  further right to make room, and all four boxes have clean, even borders.
- **Component Transfer** — a Component Transfer Notice (the app's own form;
  there's no paper original): Component, Item Number and Amount; From and To
  Work Order # and Line; Reason for Transfer (a large box; the text wraps and is centred); Lead
  Name and Supervisor Name; Date (an empty Date starts with today); and "Did
  you create an Unplanned Issue Request?", a Yes/No dropdown whose answer
  prints on its line. Lead
  Name suggests the leads and starts with the signed-in lead, Line suggests
  the lines in Stored Data's line rates. **Fill from Yield Sheet** fills the
  Lead Name, today's date and (if empty) From Work Order # with the yield
  sheet's W.O. #. **Print Transfer Notice** prints it on one Letter landscape
  page, and the Activity Log records what was transferred.
- **Training Sign-in Sheet** — the TR002B [CA] Training Sign-in Sheet (Employee
  Training Program, QS016A), redrawn from the paper form's own measurements:
  two Letter portrait pages with the logo, headings, shading and footer as
  on the original. Department(s) starts filled in with PACKAGING (Clear
  puts it back; it can still be changed). Print it like that for people to
  fill in by hand, or type in any of its boxes first: Contract Number,
  Course Number (wraps), Date (an empty Date starts with today), Start, End and Total
  Time, the Other (Describe) lines, two instructors, and the employees'
  Job Number, names and ID # (18 on page 1, 31 more on page 2). Signatures
  stay blank. Click a Delivery Method to circle it and a Training Type to
  tick it (one of each; click again to clear); describing an Other training
  ticks Other. Page 2's Course # and Date follow page 1's until typed over.
  Start Time, End Time and Total Time work each other out: type any two
  and the third fills in (start and end give the total, start and total
  the end, end and total the start). The two typed most recently decide
  which one is worked out, and a worked-out time clears again when one of
  its two goes. Times can be typed as "4:00 AM", "4am", "4:30 p.m.",
  "16:30" or "1630" (no AM/PM means 24-hour time), and lengths as "1 hour",
  "1.5 hours", "90 min", "1 hr 30 min", "1:30" or a plain number of hours.
  A worked-out time is written like "04:00 AM"; a total like "1 HOUR",
  "2 HOURS", "45 MINUTES" or "1 HR 30 MIN". An end time earlier than the
  start counts as past midnight.
  Entries print in plain Arial like the paper form's, shrinking to fit their
  box. **Print Sign-in Sheet** prints both pages, or page 1 only with
  **Print page 2** off, and the Activity Log records the course, date and
  number of employees.
- **Trouble Shooting Template** — the form started when there's an
  equipment failure. There's no file of the original, only a photo of the
  printed page, so it's redrawn from the photo's proportions on one Letter
  portrait page, with its wording and layout: the heading box (title,
  instructions, DATE and TIME blanks, Brief description of the Problem);
  Lead / MLL / MLT / PLT Name(s), Line / Area, Equipment and Downtime; "After
  15 minutes of downtime call for a mechanic" with 13 rows of SME / Mechanic
  Checked and Did This Correct The Issue; Corrective Action; and the notes
  underneath. Print it blank to fill in by hand, or type in any box first
  (an empty Date starts with today, an empty Time with the time now; Line /
  Area suggests the lines in Stored Data's line rates). The round button
  beside a row circles that check as the cause, as the form asks (one row;
  click again to clear). Entries print in plain Arial, shrinking to fit their
  box; the description, names and corrective action wrap, and every entry is
  centred in its box. **Print Trouble
  Shooting** prints it, and the Activity Log records the line, equipment
  and problem.
- **Defective Component Report** — the Defective Component Report Sheet
  (PE003A), filled in and taped to the samples when defective components are
  found during packaging. There's no file of the original, only a photo of
  the printed page, so it's redrawn with its wording and order of boxes and
  spread out to fill one Letter landscape page (the paper form left wide
  empty margins): the logo is in the title row, 7. Defect Description has
  room for four lines, and the space to attach the manufacturer case labels
  is the full width of the page. The blanks have lines to write on, and the
  paper's "AM" is "AM / PM" to circle one. Print it blank to fill in by hand,
  or type in the blanks first: Name, Date and Time; Shift, Line # (suggests
  the lines in Stored Data's line rates), W.O. #, Component Name, the total
  defective pieces and the minutes of down time; the defect; and the
  Packaging Coordinator's Name, Date and Time and the Problem Report #. An
  empty Date starts with today and an empty Time with the time now (AM or PM
  circled too); click AM or PM to circle it (again to clear), or type it with
  the time ("3:20 pm"). Entries are bold and centred in their blank,
  shrinking to fit; the description starts at the left and wraps. **Fill from Yield Sheet** puts in the W.O. #. **Print Defective
  Component** (or printing while this form is open) prints it, and the
  Activity Log records the line, W.O. #, component, pieces and minutes.
- **Pulse Check Conversation** — "Prepare for Your Pulse Check
  Conversation", the prep sheet for a pulse check with a manager. There's no
  file of the original, only a photo of the printed page, so it's redrawn
  from the photo's proportions on one Letter portrait page: the logo and
  heading, the WHAT (teal), HOW (purple) and SUPPORT (copper) bands, the five
  questions (Accomplishment, Goal progress, Amplify impact, Manager support,
  Communication) with their hints, prompts and ruled lines, and the closing
  line and footer. Under the heading it adds Name, Shift and Date blanks
  (not on the photographed sheet; an empty Date starts with today's date).
  Print it blank to jot on by hand, or type each answer
  first: it's written on the ruled lines, left-aligned like handwriting,
  carries on down the box when it's longer, and shrinks to fit when it's
  longer than the box. **Print Pulse Check** prints it (colours included).
  Answers aren't saved or sent anywhere, and the Activity Log records only
  that the sheet was printed, not what's on it.
- **Rotation Schedule** — the hourly rotation sheet posted on the MDI
  board, redrawn from a scan of the paper form on one Letter landscape page
  (straightened, and a little narrower than the original so its right edge
  prints): Line, Shift and Date; the six "mark all that apply" boxes
  (Dumping, Lead running 2x lines, Desiccant by hand, Stretch - Line 6,
  Heavy bottles, Short skillset / 1 PLT), clicked to mark them; a time
  above each of the 8 rotations; and 7 positions down the left with who's
  on each in every rotation. An empty Date starts with today. Entries are in
  bold Arial (on screen and printed), shrinking to fit their box. Print it
  blank, or filled in.
  **Line positions:** typing a line in the sheet's Line box ("5", "Line 5",
  "VPKL05") fills in that line's positions when the position column is
  empty; the panel's **Line positions** picker and **Fill positions** do it
  any time (asking before replacing typed ones). Line 5: Packing, Shippers,
  Pallet, Labeler/Cremer, Inside Utility, Outside Utility. Line 7: Labeler,
  Filler, Hand Packing 1, Hand Packing 2, Shipper/Casepacker, Inside
  Utility, Outside Utility. Line 8: Filler, Labeler, Inside Utility,
  Outside Utility, Case Packer. Line 9: Labeler/Cremer, Inside Utility,
  Outside Utility, Case Packer. Line 10: Labeler, Cremer, Utility, Case
  Packer. Line 11: Labeler, Filler, Utility, Case Packer. Line 12: the same
  as Line 10. The positions
  can still be typed over. (The presets are in `LINE_POSITIONS` in
  `rotation.js`.)
  **Auto rotation** (the panel beside the sheet), skill-based: type the
  positions and the 1st rotation's names on the sheet, choose the start
  time, how often (30 minutes to 2 hours, 1 hour by default) and how many
  rotations, then **Fill in the rotations**. **Skills** (under the sheet) is
  a grid of the people who rotate (the 1st rotation's and the extra people)
  against the positions that rotate: everyone starts trained on every
  position; untick a box when someone isn't, and it's remembered on that
  computer (by name and position). Each later rotation is worked out as a
  best fit: only people trained on a position go there; a person must
  rotate twice before coming back to a position (two rotations elsewhere,
  being off counts as one: A, B, C, A is fine; A, B, A isn't), unless
  nobody else trained is free; people go to the positions they've had
  least and take turns being off when there are more people than
  positions. As one rotation's choice can box in a later one, the plan is
  worked out many times with small changes and the one breaking the fewest
  rules is kept (an empty position worst, then someone staying put, then
  someone back after one rotation away); the same sheet always fills in
  the same way. With everyone trained on
  everything it's simply everyone moving down one position. Positions
  ticked **Stays put** keep their person all shift (for example the lead).
  The panel lists anything to look at: two names that look like one person
  spelled two ways ("Fransisco" / "Francisco", one or two letters apart),
  which are treated as two people and could be put in two places at once;
  someone in the 1st rotation not
  trained on their position, someone kept on a position or back on it after
  only one rotation away because nobody else trained was free, or a
  position left empty because nobody trained was.
  The times fill in at the same interval, past midnight too. It asks before
  replacing names already in the later rotations, and clears the rotations
  past the number chosen.
  **Clear rotations** (in the panel) empties the 2nd to 8th rotations and
  the times, keeping the positions, the 1st rotation and the rest of the
  sheet, to try again. **Undo** (beside Clear) steps back through the
  sheet's changes one at a time: Fill in the rotations, Fill positions
  (including from typing the line), Clear rotations, Clear, a box marked,
  Stays put and Extra people, and typing in a box (a box's typing is one
  change). The Skills grid isn't part of it: those are settings.
  Printing is logged with the line, shift and date.
- **Bulk Calculator** — turns weighed bulk containers into thousand-piece
  units (TH), with the Bulk Weighing Calculator v2.5 formulas: net kg = bulk
  weight − tare (Big Blue Pallet 23.9, Small Blue Pallet 18.5, Grey Tote 17.5,
  Blue Tote 16.9 kg); grams = net kg × 1000 rounded; TH = grams ÷ piece weight
  (mg), rounded to a whole number. Add as many bulks as needed; the total of
  their rounded TH shows at the top of the results. Typing a Bulk Item fills
  the piece weight from Stored Data, and a new piece weight can be saved
  there. **Print Report** (or printing while it is open) prints one portrait
  page per bulk with Initial and Date lines; **Sign the report** (Initial,
  Date) prints on them when filled in, and they're left blank to sign by
  hand otherwise.

## Admin tab

Only Admins and Owners see this tab (see **Account types** below; with no
database, as when `index.html` is opened from disk, whoever uses that copy
does). It's **Accounts & Leads** in the sidebar, and shows one part at a time
from its tabs: **Accounts** (the account list, with the account types
explained under it), **Leads** (Leads & Usernames) and, for Owners only,
**LineUp network**. The tab picked last is remembered on that computer.

- **Accounts** — everyone who has signed in, with their account type. Change
  the type to promote or demote someone (new sign-ups are PLT and marked
  **New**). Admins can change anyone's type except their own, an Owner's or
  another Admin's; only Owners demote Admins. Making someone a Lead or Admin
  adds their name to the leads list below and links their username; making
  them PLT or MLT takes them off it.
- **Leads & Usernames** — the names in the **Yield Sheet Created By**
  dropdown. **Other…** lets someone type a name that isn't listed yet. The
  chosen name prints on the "Yield Sheet Created By:" line; with none chosen,
  the line prints blank as on the paper form.
  Each lead can be **linked to a sign-in username** (the box next to their
  name). When that person is signed in, the sidebar shows their name instead
  of the username, and new sheets start with them as Created By; anyone can
  still pick someone else in the dropdown, and saved sheets keep their own.
  A username links to one lead at a time. Leads without an account can be
  added here by hand. Linking a username to a lead before that person signs
  up makes their new account a Lead straight away.
- **LineUp: Network Access** (Owners only) — LineUp (JDE Sched) can be set
  to open only from the company's network and the networks allowed here.
  It shows this computer's network and whether LineUp opens from it.
  **Allow LineUp from this network** (from home) allows it for 30 days;
  pressing it again replaces the Owner's last one, and **Remove mine** takes
  it off. The table also lists the networks allowed from the Activity Log
  (with their name and who added them) and those set in the Firebase
  console: each permanent one (until removed) has **Make temporary** (30
  days from now), each temporary one **Make permanent** (its name kept),
  and every one **Remove** (after a confirmation). An Owner's home network
  is kept apart: pressing **Allow LineUp from this network** again only
  replaces that one. **Add a network** puts any network on the list by
  hand: an IP address (IPv4 or IPv6) or a range like 198.51.100.0/24, an
  optional name (else "Added by" the Owner), and how long: until removed, 7
  or 30 or 90 days, or a year. A typo is caught before anything is sent (the
  same rules the function uses), one already listed asks before it's
  replaced, and each one added is logged in the Activity Log ("added by
  hand"). The list is kept by JDE Sched's `lineupNetwork` Cloud
  Function in `jde-sched-access/network` (see JDE Sched's
  `docs/NETWORK_ACCESS_PLAN.md`). Logged in the Activity Log.
- **Account Types** — what each type can use.

## Activity Log tab

Only Admins and Owners see this tab. It lists what everyone does in the app,
and every sign-in to the apps that share the database, grouped by account
with names A–Z (click a name to open their entries, newest first), with a
search box (names, activities, details and IP addresses), an app filter (the
Hub, LineUp, Cremer Recipes), a time range (today, last 7 or 30 days, all)
and **Export CSV** (with the app and IP address). It shows the newest 1,000
entries and updates live.

**Sign-ins, with IP addresses:** JDE Sched's sign-in check (the
`allowedNetworksOnly` Cloud Function, which runs on Firebase's servers for
every sign-in) logs each one: **Signed in**, or **Sign-in refused
(network)** when LineUp's network check turned it away, with the app, the
account and the network's IP address as Firebase saw it. It logs whether the
network check is on or off; `logSignIns` = false in
`jde-sched-access/network` stops it (see JDE Sched's
`docs/NETWORK_ACCESS_PLAN.md`, which also has the deploy step). LineUp and
Cremer Recipes sign in with shared accounts, so their entries show as e.g.
**LineUp · 3rd shift** or **Cremer Recipes · Mech**, not a person. A
sign-in is typing the password: opening an app that's still signed in isn't
one. Project Hub isn't included (it doesn't sign in through this database).

**Networks:** each account's entries start with the networks (IP addresses)
it signed in from, one chip each with how many sign-ins and the last one, as
an account can use several. For Owners, a network already on LineUp's
allowed list (or in an allowed range) shows **✓ Allowed**; the others have
**Allow**, which opens a small window: a name (for example "Plant" or
"Home - Jaiser") and how long, **Until removed (permanent)** or **For 30
days**. A temporary one then shows **✓ Allowed until** its date. Either can
be changed or removed in **Admin → LineUp: Network Access**. Admins see the
networks without the buttons.

Logged by the app: signing out and creating an account; saving, updating,
deleting, printing and exporting yield sheets; importing JDE report PDFs;
adding, changing and removing bulk items (also from the Bulk Calculator), FG
items, line rates, cotton, desiccant and allergen; importing and exporting Stored Data; adding and removing leads
and linking usernames; changing account types; and printing each form and
the Bulk Calculator report.

The app's entries are written by each person's own app as they act: the
database only accepts entries in their own name with the server's time
(the sign-in entries come from the sign-in check itself), and nobody can
change or delete them from the app (an Owner can delete them in the Firebase
console, **Firestore Database → Data → pk030-activity**). Something done
while offline is logged when the connection comes back. The log records what
people do through the app; it isn't a tamper-proof audit trail.

## Stored Data tab

Stored Data shows one list at a time: the tabs along the top (Bulk Items, FG
Items, Line Rates, Cotton, Desiccant, Allergen) show how many entries each
has, and the one picked last is remembered on that computer. Each list has
one line on top: its name, an **ⓘ** that explains what it's for, a search box
and **+ Add**, which opens the add form (**Close** folds it away; **Edit** on a
row opens it with that entry filled in). Accounts that can't add to a list
(Leads, for Cotton, Desiccant and Allergen) don't get **+ Add** there.

- **Bulk Items & Piece Weights** — when a stored Bulk Item is typed or
  imported on the yield sheet, Bulk Piece Wt fills in.
- **FG Items & Counts** — when a stored FG Item is typed or imported, Count
  (Fill Rate) fills in.
- **Line Rates** — Full Hour, Lunch and Break for each line and FG item (one
  entry per line + FG item pair). Lunch and Break are optional: leave them
  empty for a line that runs through lunch or breaks (they show as "—"). Line keeps its value after saving, so several
  FG items can be entered for one line; the FG Item box suggests the stored FG
  items. Search finds lines and FG items.
- **Cotton** — the FG items that take cotton, and which: "Yes" (Cotton left
  empty) or the cotton it takes (e.g. "Large coil"). Several FG items can be
  saved at once, with commas between them; the FG Item box suggests the stored
  FG items. LineUp (JDE Sched) reads this list for its changeover notes (Add
  Cotton, Change Cotton, Remove Cotton). Only Admins and Owners add, change and
  remove cotton (the database allows Leads only new bulk and FG items); Leads
  see the list.
- **Desiccant** — the FG items that take desiccant, and which, the same way as
  Cotton: "Yes" (Desiccant left empty) or the desiccant it takes. LineUp reads
  it when a work order's DES box is empty, for its changeover notes (Add,
  Change, Remove Desiccant) and its QA sheets. Admins and Owners change it;
  Leads see it.
- **Allergen** — the FG items with an allergen, and its code as the
  schedule's Allergen column has it (M, S, C, ...; the code must be typed,
  and is saved in capitals). LineUp reads it when a work order's Allergen box
  is empty, for the allergen highlight, the Washroom Prep List and the QA
  allergen test. Admins and Owners change it; Leads see it.

A value typed by hand is never overwritten, and a loaded saved sheet keeps its
own values.

**Leads** can only add new items and line rates: one that's already stored
can't be saved again with other values, and there are no Edit or Remove
buttons (the database refuses it too). **Admins and Owners** can add, edit and remove.

Stored Data is shared through the database (see below). **Export** (top
right of the page) saves a JSON backup; **Import** adds a backup's entries back
(its leads, usernames, cotton, desiccant and allergen only for admins; for Leads, items already
stored keep their values).

## Importing the JDE report PDFs

Drop the work order's report PDFs on **Import from JDE Reports** (or use
**Choose PDFs**). The app reads them in the browser, so nothing is uploaded.
Once they're in, the box folds to one green line ("✓ 3 reports imported for
WO ..."), with **Choose PDFs** to add more and **Show what was imported** for
the table of reports and the notes; warnings stay in view.
**Preview the PDFs** (shown once any are imported) opens the imported PDFs
in a window, one per tab (WO Close-out, Pallet Transfers, Charge Report,
with their page counts), each page as it will print; Esc or ✕ closes it.
**Zoom** from 50% to 300% (100% fits the page to the window): the **−** and
**+** buttons or keys, the % button or **0** to fit again, Ctrl/⌘ + mouse
wheel, a two-finger pinch on a tablet or phone, or double-click a page (200%
there, again to fit). Zooming keeps the spot you're looking at in place, and
the zoom stays when switching PDFs.

| Yield sheet field | Taken from |
|---|---|
| FG Item, WO # | Either report |
| Quantity Completed (Bottles) | WO Close-out (R5504801) — Quantity Completed |
| Bulk Item | WO Close-out (R5504801) — the bulk row in Issues (see below) |
| Issued Bulk (TH) | WO Close-out — that row's Issued Quantity |
| Bulk Returned (TH) | WO Close-out — that row's Return Quantity (blank = 0) |

The bulk row is the Issues item saved on the Stored Data tab, else a `BU…`
item, else the one item that isn't packaging (plain-number shippers/pallets,
`CP…` bottles, `PK…` caps/labels, or a packaging description) — e.g. `A845`.

**Total Bottles Produced** (the workbook's Total Packaged) is calculated as
Quantity Completed + Retains + Donations + Stability; the last three are
entered by hand. If no Close-out is imported, Quantity Completed falls back to the
Packaging Pallet Transfers (R593111FG) `Total Qty.`, and the app flags any
difference between the two.

**Charge Reports** (R593111CV) can be imported too; PH0001 (every item) and
PH0002 (bulk only) overlap, so each bulk container is counted once. The bulk
charged total is checked against the Close-out's Issued Quantity. Without a
Close-out, Bulk Item and Issued Bulk come from the Charge Report instead.

After an import, a small **preview** lists each report with its WO #, FG Item
and key values, and says whether all reports are for the same work order.
Reports for different work orders are refused: nothing is filled in and the
odd work order is shown in red.

**Printing the reports:** Print on the Yield Sheet (or Ctrl+P) prints the imported
reports after the yield sheet's two pages: Close-out, then Pallet Transfers,
then Charge Reports, one page each at actual size (the report pages print
without the yield sheet's margins, so they keep the PDFs' own margins).
Reports dropped in separate imports for the same work order are all kept;
importing another work order or **New** drops them. They only print
while the sheet's WO # matches their work order, and the checkbox under the
buttons turns them off. The PDFs stay in the browser tab, not in the saved
sheet, so a sheet loaded later prints without them unless they're imported
again.

**Printing on both sides:** with **Printing on both sides: start each report
on a new sheet** ticked (shown under the buttons when reports will print; on
by default and remembered on that computer), each PDF starts on the front of
a fresh sheet. The yield sheet is two pages, so it fills one sheet; a report
with an odd number of pages gets a blank back page when another report
follows it, and the checkbox says how many blank pages that adds. Untick it
when printing single-sided. Turn on two-sided printing in the print dialog
itself (in Chrome: **More settings → Two-sided**); a web page can't switch
it on for you.

Fields the original "PDF Import Setup" sheet notes as **not automatable**
(Count/Fill Rate, Bulk Piece Wt, and the four scrap weights) aren't in any
source PDF. Bulk Piece Wt and Count fill from the Stored Data tab when the
item is stored there; the rest are entered by hand.

## Running it

No build step or server-side code is required — it's a static HTML/CSS/JS app.

```bash
# from the repo root
python3 -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` directly from disk works too, except for PDF import and
database sync, which browsers only allow over `http(s)://`.

## Data storage

Saved yield sheets and Stored Data sync live between computers through the
same Firebase Firestore database as the JDE Sched app (project
`jde-schedule-database`):

- each yield sheet is a document in the `pk030-yield-sheets` collection;
- leads, username links (`leadUsers`, username → lead name), bulk piece
  weights, FG counts, line rates (`lineRates`, "LINE|FG ITEM" → Full Hour,
  Lunch, Break), cotton (`cottonItems`, FG item → "Yes" or the cotton),
  desiccant (`desiccantItems`, FG item → "Yes" or the desiccant) and allergen
  (`allergenItems`, FG item → its code) are maps in `pk030/storedData`. JDE
  Sched's shift accounts read it too, for its estimated times and its
  cotton, desiccant and allergen information;
- each Print Tray form is a document in `pk030-print-tray`: whose it is
  (`uid`, `username`), the form (`bulkCalc`, `standardWork`, `unplanned`),
  its content (`data`, as the hub's form keeps it), `source` (`claude` from
  tools/pk030_db.py, `hub` for one typed in the hub while signed in: each
  filled-in form is one tray form that follows what's typed until its Clear,
  from any computer, and printing it from its own form marks it printed),
  `createdAt`,
  `updatedAt`, `printedAt` / `printCount` and `signed` (initials, date).
  Only its owner reads or changes it; the hub removes ones older than 30
  days.

The status under the title shows **Synced**, **Saving…**, **Offline** (changes
are kept and sent when the connection returns, even across reloads) or a
"saving on this computer only" message when the database can't be used. The
browser's `localStorage` stays the working copy, so the app keeps working
either way. The first time a browser connects, sheets and Stored Data it had
saved before the database existed are uploaded.

**Export CSV** in the Saved sheets panel still exports the saved sheets.

## Sign-in

People sign in with a **username and password** before the app shows or syncs
anything. Accounts are Firebase Authentication email/password accounts named
`username@pk030.local`; the address is never emailed, and the sign-in screen
only asks for the username. **Create an account** on the sign-in screen lets
anyone sign up with their full name, a username and a password; every new
account starts as a **PLT** until an Admin or Owner changes it. The app remembers the sign-in on that computer.
**Sign out** clears this computer's copies of the shared data (saved sheets,
Stored Data, the Print Tray, the forms' drafts and the offline cache);
signing in again downloads them (drafts excepted). If the
database library can't load at all (e.g. `index.html` opened from disk), the
app runs without sign-in on that computer's own copy.

### One-time setup (Firebase console, project `jde-schedule-database`)

1. **Authentication → Sign-in method → Email/Password → Enable** (leave
   "Email link" off).
2. **Authentication → Settings → User actions → check "Enable create
   (sign-up)"** so the app's **Create an account** works. (Unchecked, only
   accounts added in the console exist: **Authentication → Users → Add
   user**, email `theirname@pk030.local`, a password of 6+ characters.) A new
   account can only make itself a PLT, which never reaches the database's
   data; the rules below enforce that.
3. **Firestore Database → Data** → `pk030` collection → **Add document**
   with Document ID `admins` (or open it, if it's there) and a field named
   `owners`, type **array**, with your username (lowercase, without
   `@pk030.local`) as a string element. See **Account types** below.
4. **Firestore Database → Rules** → replace them with the rules below →
   **Publish**. The rules also cover the JDE Sched app, which shares this
   database: its `jde-sched` collection opens only for its three shift
   accounts (`1st@jde-sched.local`, `2nd@jde-sched.local`,
   `3rd@jde-sched.local`), each to its own shift, and Packaging Lead Hub
   accounts can't reach it (nor can JDE Sched accounts reach this app's data).
   Keep that part when changing the rules. Until these rules are published,
   the app treats everyone signed in as a Lead, as before account types.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // JDE Sched: each shift's data opens only with that shift's password.
    // The accounts are 1st@jde-sched.local, 2nd@jde-sched.local and
    // 3rd@jde-sched.local (created in the Firebase console). Any other
    // account - including Packaging Lead Hub accounts - gets nothing.
    function jdeShiftAccount(shift) {
      return request.auth != null
        && shift in ['1st', '2nd', '3rd']
        && request.auth.token.email == shift + '@jde-sched.local';
    }
    match /jde-sched/{shift} {
      allow read, write: if jdeShiftAccount(shift);
    }
    match /jde-sched/{shift}/{rest=**} {
      allow read, write: if jdeShiftAccount(shift);
    }

    // Packaging Lead Hub. Accounts are username@pk030.local.
    function signedIn() {
      return request.auth != null
        && request.auth.token.email.matches('[^@]+@pk030[.]local');
    }
    function username() {
      return request.auth.token.email.split('@')[0];
    }
    function doc(path) {
      return /databases/$(database)/documents/pk030/$(path);
    }
    // Owners: the usernames in pk030/admins "owners" (Firebase console only).
    function owners() {
      return exists(doc('admins')) ? get(doc('admins')).data.get('owners', []) : [];
    }
    function isOwner() {
      return signedIn() && username() in owners();
    }
    // Everyone else's account type is in their pk030-users record.
    function myRole() {
      let me = /databases/$(database)/documents/pk030-users/$(request.auth.uid);
      return exists(me) ? get(me).data.role : 'none';
    }
    function isAdmin() {
      return isOwner() || (signedIn() && myRole() == 'admin');
    }
    function isLead() {
      return isAdmin() || (signedIn() && myRole() == 'lead');
    }
    // A Lead's change to Stored Data: only new bulk/FG items and line rates,
    // none changed or removed.
    function onlyAddsItems() {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(['bulkItems', 'fgItems', 'lineRates'])
        && onlyAdds('bulkItems') && onlyAdds('fgItems') && onlyAdds('lineRates');
    }
    function onlyAdds(field) {
      let change = request.resource.data.get(field, {}).diff(resource.data.get(field, {}));
      return change.removedKeys().size() == 0 && change.changedKeys().size() == 0;
    }
    // Usernames an admin has linked to a lead.
    function linkedToLead() {
      return exists(doc('storedData'))
        && username() in get(doc('storedData')).data.get('leadUsers', {});
    }

    // Saved yield sheets: Lead and up.
    match /pk030-yield-sheets/{id} {
      allow read, write: if isLead();
    }
    // Stored Data: Leads read it and add new bulk/FG items and line rates;
    // only admins change or remove them, and change leads and their usernames.
    match /pk030/storedData {
      allow read: if isLead();
      allow create: if isAdmin()
        || (isLead() && request.resource.data.keys().hasOnly(['bulkItems', 'fgItems', 'lineRates']));
      allow update: if isAdmin() || (isLead() && onlyAddsItems());
      allow delete: if isAdmin();
    }
    // The owners list: read by the app, changed only in the Firebase console.
    match /pk030/admins {
      allow read: if signedIn();
      allow write: if false;
    }
    // Account records. A new account makes its own as a PLT (or as a Lead if
    // an admin already linked its username to a lead). Admins change account
    // types; only owners change an admin's; nobody changes their own.
    match /pk030-users/{uid} {
      allow read: if signedIn() && (uid == request.auth.uid || isAdmin());
      allow create: if signedIn() && uid == request.auth.uid
        && request.resource.data.keys().hasOnly(['username', 'name', 'role', 'createdAt'])
        && request.resource.data.username == username()
        && request.resource.data.name is string
        && request.resource.data.name.size() <= 60
        && request.resource.data.createdAt == request.time
        && (request.resource.data.role == 'plt'
          || (request.resource.data.role == 'lead' && linkedToLead()));
      allow update: if isAdmin() && uid != request.auth.uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['role'])
        && request.resource.data.role in ['plt', 'mlt', 'lead', 'admin']
        && !(resource.data.username in owners())
        && (isOwner() || resource.data.role != 'admin');
      allow delete: if false;
    }
    // Print Tray: each Lead's own forms (filled in by Claude with the
    // lead's own sign-in, through tools/pk030_db.py). Only the owner reads,
    // changes (the form, printed and signed marks) or removes them.
    function trayForm(d) {
      return d.form in ['bulkCalc', 'standardWork', 'unplanned']
        && d.data is map
        && d.printCount is int
        && (d.printedAt == null || d.printedAt is number)
        && (d.signed == null || d.signed is map);
    }
    match /pk030-print-tray/{id} {
      allow read, delete: if isLead() && resource.data.uid == request.auth.uid;
      allow create: if isLead()
        && request.resource.data.keys().hasOnly(['uid', 'username', 'form', 'data', 'source',
             'createdAt', 'printedAt', 'printCount', 'signed'])
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.username == username()
        && request.resource.data.source is string
        && request.resource.data.createdAt == request.time
        && request.resource.data.printCount == 0
        && request.resource.data.printedAt == null
        && request.resource.data.signed == null
        && trayForm(request.resource.data);
      allow update: if isLead() && resource.data.uid == request.auth.uid
        && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['data', 'printedAt', 'printCount', 'signed', 'updatedAt'])
        && request.resource.data.updatedAt == request.time
        && trayForm(request.resource.data);
    }
    // Activity log: everyone signed in adds entries as themselves; only
    // admins read it; nobody changes or deletes entries.
    match /pk030-activity/{id} {
      allow read: if isAdmin();
      allow create: if signedIn()
        && request.resource.data.keys().hasOnly(['uid', 'username', 'action', 'detail', 'at'])
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.username == username()
        && request.resource.data.action is string
        && request.resource.data.action.size() <= 60
        && request.resource.data.detail is string
        && request.resource.data.detail.size() <= 300
        && request.resource.data.at == request.time;
      allow update, delete: if false;
    }
  }
}
```

### Account types

| Type | Can use |
|---|---|
| **PLT** | Unplanned Issue, Bulk Return and the Bulk Calculator. Every new account starts here. |
| **MLT** | Every form except the Hold Tag, and the Bulk Calculator. |
| **Lead** | Everything except the Admin tab: yield sheets, all forms, and Stored Data, where they can add new bulk items, FG items and line rates but not change or remove stored ones. |
| **Admin** | Everything, plus the Admin and Activity Log tabs. |
| **Owner** | Same as Admin, and can't be demoted or removed in the app; only Owners demote Admins. |

PLT and MLT never reach the saved yield sheets or Stored Data (the database
refuses them), so their forms' **Fill from Yield Sheet** buttons and the
calculator's save-to-Stored-Data button are hidden.

Each account's type is in its `pk030-users/{uid}` record (keyed by the
sign-in account's unique ID, so a deleted account's username signed up again
starts over as a PLT). The first sign-in makes the record: a PLT, or a Lead
if an admin has linked that username to a lead (so existing leads keep their
access). Owners are the usernames in the `owners` array of the `pk030/admins`
document, which the app can't change: add or remove an Owner in the Firebase
console (**Firestore Database → Data → pk030 → admins → owners**). Before
deleting an Owner's sign-in account, take them off `owners` first, or someone
could sign up with that username and be an Owner.

### Forgotten password / removing someone

The console's "Reset password" sends an email, which can't reach a
`@pk030.local` address. Instead, **delete the user and add them again** with a
new password (or let them sign up again; a new account starts as a PLT). To
remove someone's access, delete (or disable) their user.

## Files

- `index.html` — page structure and form fields.
- `style.css` — screen layout plus the print stylesheet (page setup and
  cell styles).
- `app.js` — calculations, saved-record persistence (localStorage), CSV
  export, and print-report generation.
- `pdf-import.js` — reads the JDE report PDFs and extracts the values above.
- `bulk-calc.js` — the Forms tab's Bulk Calculator.
- `bulk-return.js` — the Forms tab's Bulk Return form.
- `unplanned-issue.js` — the Forms tab's Unplanned Issue form.
- `hold-tag.js` — the Forms tab's Hold Tag.
- `standard-work.js` — the Forms tab's two-sided Standard Work sheet.
- `component-transfer.js` — the Forms tab's Component Transfer Notice.
- `training-signin.js` — the Forms tab's Training Sign-in Sheet.
- `troubleshooting.js` — the Forms tab's Trouble Shooting Template.
- `defective-component.js` — the Forms tab's Defective Component Report Sheet.
- `pulse-check.js` — the Forms tab's Pulse Check Conversation prep sheet.
- `rotation.js` — the Forms tab's Rotation Schedule, with Auto rotation.
- `assets/pharmavite-logo-qs106a.png` — logo taken from the Bulk Return form (also on the
  Defective Component Report).
- `assets/pharmavite-logo-pk007b.jpg` — logo taken from the Unplanned Issue form.
- `assets/pharmavite-logo-qa263c.png` — logo taken from the Hold Tag.
- `assets/pharmavite-logo-qs016a.png` — logo taken from the Training Sign-in Sheet.
- `assets/standard-work-front.png`, `assets/standard-work-back.png` — the
  Standard Work sheet's two sides, from the 600 dpi scans (straightened,
  cleaned, 300 dpi).
- `stored-data.js` — leads (Admin tab), bulk piece weights, FG counts, line rates, cotton, desiccant and allergen (Stored Data tab).
- `cloud-sync.js` — sign-in and sign-up, account types, and syncing sheets and Stored Data with Firestore.
- `tools/pk030_db.py` — adds FG items, bulk items, line rates, cotton, desiccant and allergen to Stored Data
  from a file in the export format, and fills Print Tray forms (`tray`, with
  a `--dry-run` read-back that runs the forms' own math; `tray-list`),
  signed in as the account in `PK030_USERNAME` / `PK030_PASSWORD` (add-only,
  with Activity Log entries); used by Claude Code sessions (see `CLAUDE.md`).
- `tools/stamp_assets.py` — run after changing the styles or a script: puts each
  file's hash in its link in `index.html`, so a browser never mixes new files
  with ones it kept from before an update (which made a new form print with
  the yield sheet).
- `end-of-shift.js` — the Print Tray tab: the tray (sub-tabs, Open, Print
  new, Sign all) and Typed here.
- `CLAUDE.md` — instructions Claude Code reads at the start of each session.
- `assets/pharmavite-logo.png` — logo taken from the workbook.
- `assets/vendor/firebase/` — Firebase JS SDK 12.19.0 app, Firestore and Auth
  (Apache-2.0); the Firestore and Auth files import the local app file instead
  of Google's CDN.
- `assets/vendor/pdfjs/` — Mozilla pdf.js 4.10.38 (Apache-2.0), used to read
  the PDFs.
