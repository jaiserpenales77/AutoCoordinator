// Standard Work tab: the two-sided "Team Lead Standard Work" sheet (front) and
// "Steady State Tasks & Habits" (back). Each side is the original scan,
// straightened and cleaned up (assets/standard-work-*.png), on a Letter
// landscape page; positions below are in pt from the page's top-left,
// measured on those scans. On screen the blanks are inputs and the boxes tick
// when clicked; printing gives both sides with the entries written in.
// Uses el, escapeHtml, showMsg, todayISO, formatDateMMDDYY, getCreatedBy, initials and
// currentUser/StoredData and onViewShown from app.js.
const StandardWork = (() => {
  const SANS = `Calibri, Carlito, Arial, "Liberation Sans", sans-serif`;

  // Passdown comment boxes, added under QUALITY ISSUES and MAINTENANCE
  // ISSUES. There's no room between the two rows on the scan, so the
  // Maintenance row (icon, box, words; left column only) is moved down by
  // MAINT_DY into the empty space above the footer: MAINT_FROM is where it is
  // on the scan [x0, y0, x1, y1].
  const MAINT_FROM = [40, 477, 300, 515];
  const MAINT_DY = 31;
  // id -> [x0, y0, x1, y1, label]: from the check boxes' left edge to just
  // short of the MDI Board icons, and as tall as the room between the rows and
  // the footer allows. "Comments:" is written inside, and the entry starts
  // after it; a long one shrinks and wraps onto more lines to fit (see
  // noteLayout). Empty boxes get two light lines to write on.
  const NOTES = {
    pdQualityNote: [106, 476, 328, 505, "Quality issues: comments"],
    pdMaintNote: [106, 547.5, 328, 576.5, "Maintenance issues: comments"]
  };
  const NOTE_MAX = 10.5;
  const NOTE_MIN = 5;
  const NOTE_BLANK = 9; // the size the empty box's label and lines are laid out for
  const NOTE_LABEL = "Comments:";
  const NOTE_LINE = 1.15; // line spacing, in sizes

  // MDI Board, tidied: on the scan the target icon sits on top of TOTAL
  // DOWNTIME's box and the right column's boxes have broken edges. The icon
  // moves to the left of that box at the other icons' size (centred on the
  // row), the right column (TOTAL DOWNTIME, RCO STICKERS ADDED, their
  // captions) moves right by MDI_DX to make room, and all four boxes are
  // drawn with clean borders. Positions measured on the scan, in pt.
  const MDI_DX = 26;
  // All four the size of the left ones (as on the scan); the right ones end
  // where they did, a little before their words.
  const MDI_W = 446.3 - 390;
  const MDI_RIGHT = 618.2 + MDI_DX;
  const MDI_BOXES = {
    mdiHourly: [390, 436.8, 446.3, 465.7],
    mdiBtls: [390, 480.1, 446.3, 504.8],
    mdiDowntime: [MDI_RIGHT - MDI_W, 436.8, MDI_RIGHT, 465.7],
    mdiRco: [MDI_RIGHT - MDI_W, 480.1, MDI_RIGHT, 504.8]
  };
  // The target on the scan (bounding box; the ring, as an ellipse; the arrow),
  // and where it goes: the left column's icon-to-box gap, as tall as the
  // checklist icon.
  const TARGET_FROM = [570.5, 412.5, 609.5, 447];
  const TARGET_RING = [589.4, 430.1, 18.4, 16.3];
  const TARGET_ARROW = [594, 412, 16, 18];
  const TARGET_H = 26;
  const TARGET_SCALE = TARGET_H / (TARGET_FROM[3] - TARGET_FROM[1]);
  const TARGET_W = (TARGET_FROM[2] - TARGET_FROM[0]) * TARGET_SCALE;
  const TARGET_AT = [MDI_BOXES.mdiDowntime[0] - 23 - TARGET_W, (MDI_BOXES.mdiDowntime[1] + MDI_BOXES.mdiDowntime[3]) / 2 - TARGET_H / 2];

  // Written-in blanks: id -> [side, x from, x to, baseline, size, label].
  const TEXT_FIELDS = {
    leadName: ["front", 140, 414, 76, 18, "Lead Name"],
    line: ["front", 446, 515, 75, 13, "Line"],
    shift: ["front", 548, 616, 75, 13, "Shift"],
    date: ["front", 649, 742, 75, 13, "Date"],
    initials1: ["front", 106.3, 162.7, 162, 13, "Initials: I followed the shift startup timeline"],
    initials2: ["front", 106.3, 162.7, 220.5, 13, "Initials: I informed my team of our rotation & stretching schedule"],
    wo1: ["back", 497, 600, 314.5, 12, "Video Jet WO1 (first)"],
    count1: ["back", 650, 722, 314.5, 12, "Video Jet count (first)"],
    wo2: ["back", 497, 600, 331, 12, "Video Jet WO1 (second)"],
    count2: ["back", 650, 722, 331, 12, "Video Jet count (second)"],
    untilYes: ["back", 202, 215, 520.4, 9, "Yes: remain on line until ## : 25"],
    untilNo: ["back", 657.5, 670.5, 520.4, 9, "No: remain on line until ## : 25"]
  };
  // The printed "##" an entry replaces (whited out under it): id -> [x0, y0, x1, y1].
  const COVERS = {
    untilYes: [203.4, 510.5, 213.4, 522],
    untilNo: [659.1, 510.5, 669.1, 522]
  };
  const DATE_FIELDS = ["date"];

  // Boxes ticked by clicking: id -> [side, x0, y0, x1, y1, label]. Each click
  // cycles tick -> N/A -> empty.
  const CHECKS = {
    rotStandard: ["front", 49.68, 237.6, 105.84, 273.84, "Standard 4x ROT - 2 HRs"],
    rotDumping: ["front", 219.84, 237.6, 276.72, 273.84, "Dumping 8x ROT - 1 HR"],
    rotDesByHand: ["front", 390, 237.6, 445.92, 273.84, "Des by Hand 8x ROT - 1 HR"],
    rotHeavy: ["front", 559.68, 237.6, 617.52, 273.84, "Heavy Bottles 8x ROT - 1 HR"],
    rot4_1: ["front", 162.96, 284.88, 219.84, 321.12, "4X ROT box 1"],
    rot4_2: ["front", 220.08, 284.88, 276.96, 321.12, "4X ROT box 2"],
    rot4_3: ["front", 276.96, 284.88, 333.36, 321.12, "4X ROT box 3"],
    rot4_4: ["front", 333.6, 284.88, 389.76, 321.12, "4X ROT box 4"],
    rot8_1: ["front", 503.04, 284.88, 559.68, 320.88, "8X ROT box 1"],
    rot8_2: ["front", 559.92, 284.88, 617.52, 320.88, "8X ROT box 2"],
    rot8_3: ["front", 617.76, 284.88, 674.88, 320.88, "8X ROT box 3"],
    rot8_4: ["front", 675.12, 284.88, 731.52, 320.88, "8X ROT box 4"],
    stretchStart: ["front", 106.32, 331.68, 162.72, 367.2, "Stretch: start up"],
    stretch1: ["front", 277.2, 331.68, 333.6, 366.96, "Stretch: 1st break"],
    stretchLunch: ["front", 446.4, 331.44, 502.8, 366.96, "Stretch: lunch"],
    stretch2: ["front", 617.76, 331.2, 675.36, 366.96, "Stretch: 2nd break"],
    pdQuality: ["front", 106.32, 436.8, 162.96, 465.6, "Passdown: quality issues"],
    pdMaint: ["front", 106.32, 480.24 + MAINT_DY, 162.72, 504.72 + MAINT_DY, "Passdown: maintenance issues"],
    mdiHourly: ["front", ...MDI_BOXES.mdiHourly, "MDI board: hourly comments"],
    mdiBtls: ["front", ...MDI_BOXES.mdiBtls, "MDI board: total BTLs"],
    mdiDowntime: ["front", ...MDI_BOXES.mdiDowntime, "MDI board: total downtime"],
    mdiRco: ["front", ...MDI_BOXES.mdiRco, "MDI board: RCO stickers added"],
    pit: ["back", 108.72, 69.6, 165.6, 94.56, "P.I.T. preinspections done"],
    capper: ["back", 108.72, 109.92, 165.36, 135.36, "5-S: capper cabinet"],
    trouble: ["back", 108.48, 150.72, 165.36, 176.16, "Troubleshooting sheet (check or N/A)"],
    washroom: ["back", 108.24, 191.52, 165.12, 216, "Washroom cart checklist"],
    merrill: ["back", 108.48, 231.12, 165.12, 255.84, "Check Merrill filler alignment"],
    hoist: ["back", 449.28, 69.36, 505.68, 94.08, "Hoist inspection done"],
    casePacker: ["back", 449.28, 109.68, 505.44, 135.12, "5-S: case packer cabinet"],
    nextWo: ["back", 449.04, 150.48, 505.44, 175.68, "Check next work order"],
    labelCage: ["back", 449.04, 191.28, 505.2, 215.76, "Check for next label cage"],
    nutsBolts: ["back", 449.04, 230.88, 505.2, 255.84, "Check for loose nuts & bolts"]
  };
  const YES_ROWS = ["In person info share", "Basic cleaning of line", "Discuss C/O prep", "Shift MDI board review mtg", "Remain on line until ##:25"];
  const NO_A_ROWS = ["Bulk bag not hanging", "No vitamins in hopper", "Plastic covering over filler", "Bottles have caps, labels & packed", "Line & utility are cleaned"];
  const NO_B_ROWS = ["Batch record review", "Label cage locked", "Written notes for next shift", "Shift MDI board review mtg", "Remain on line until ##:25"];
  const ROW_Y = [396, 422.64, 449.52, 476.4, 503.28, 529.8];
  ROW_Y.slice(0, 5).forEach((y, i) => {
    CHECKS[`yes${i}`] = ["back", 52.2, y, 108.3, ROW_Y[i + 1], `Yes: ${YES_ROWS[i]}`];
    CHECKS[`noA${i}`] = ["back", 280, y, 336.2, ROW_Y[i + 1], `No: ${NO_A_ROWS[i]}`];
    CHECKS[`noB${i}`] = ["back", 505.1, y, 562, ROW_Y[i + 1], `No: ${NO_B_ROWS[i]}`];
  });

  // The comments box on the back: [x0, y0, x1, y1].
  const COMMENTS = [88, 298, 444, 341];

  // Added to the front, in the open space beside "I followed the shift startup
  // timeline": the shift's total bottles, large. [x0, y0, x1, y1]
  const TOTAL_BOX = [398, 142, 735, 201];
  const TOTAL_LABEL = "TOTAL BOTTLES PRODUCED (SHIFT)";
  const TOTAL_SIZE = 32;
  const COMMENT_SIZE = 11;

  const IMAGES = { front: "assets/standard-work-front.png", back: "assets/standard-work-back.png" };
  // totalMode: "total" (typed in the box) or "wo" (added up from woRows,
  // each { wo, bottles } as typed).
  const state = { values: {}, checks: {}, totalMode: "total", woRows: [] };

  const measureCtx = document.createElement("canvas").getContext("2d");
  const widthPt = (s, size) => {
    measureCtx.font = `700 ${size}pt ${SANS}`;
    return measureCtx.measureText(s).width * 0.75; // px to pt
  };
  // A long entry shrinks to fit (on screen and printed), down to 6pt; past
  // that, the printout squeezes it into its room.
  const fitSize = (s, size, room) => (s ? Math.max(6, Math.min(size, size * room / Math.max(1, widthPt(s, size)))) : size);
  const text = (s, x, base, size, anchor, room) =>
    `<text x="${x.toFixed(2)}" y="${base.toFixed(2)}" font-size="${size.toFixed(2)}" text-anchor="${anchor}"`
    + `${room && widthPt(s, size) > room ? ` textLength="${room.toFixed(2)}" lengthAdjust="spacingAndGlyphs"` : ""}>${escapeHtml(s)}</text>`;
  // Room for an entry, in pt: its box less the box's padding (none on the "##" boxes).
  const fieldRoom = id => TEXT_FIELDS[id][2] - TEXT_FIELDS[id][1] - (COVERS[id] ? 0 : 4);
  const TOTAL_ROOM = TOTAL_BOX[2] - TOTAL_BOX[0] - 16;
  // "Add up by work order": the work orders listed on the left of the box,
  // small, and the total on the right, large.
  // The list is a small table: WORK ORDER and BOTTLES (right-aligned), under
  // a header and a rule; the total's caption says how many work orders it
  // adds up.
  const TOTAL_SPLIT = 572;
  const TOTAL_ROOM_WO = TOTAL_BOX[2] - TOTAL_SPLIT - 10;
  const WO_LIST = [TOTAL_BOX[0] + 6, TOTAL_BOX[1] + 15, TOTAL_SPLIT - 7, TOTAL_BOX[3] - 2.5];
  // Column x positions: WO left-aligned, bottles right-aligned.
  const WO_COLS = { wo: WO_LIST[0], bottles: WO_LIST[2] };
  const WO_TOTAL_BASE = TOTAL_BOX[1] + 41;

  // A tick drawn as a path (no font needed), or "N/A", inside a box.
  function checkMark(id) {
    const [, x0, y0, x1, y1] = CHECKS[id];
    const v = state.checks[id];
    if (!v) return "";
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.min(x1 - x0, y1 - y0) * 0.36;
    if (v === "na") return text("N/A", cx, cy + 5, 14, "middle");
    return `<path d="M${(cx - s).toFixed(2)} ${(cy + s * 0.05).toFixed(2)} L${(cx - s * 0.3).toFixed(2)} ${(cy + s * 0.7).toFixed(2)} L${(cx + s * 1.05).toFixed(2)} ${(cy - s * 0.8).toFixed(2)}"`
      + ` fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  // Comments wrap within their box, shrinking if they don't fit its lines.
  // The lines `s` wraps to at one size (first line `indent` shorter).
  function commentLinesAt(s, box, size, indent = 0) {
    const room = box[2] - box[0] - 4;
    const lines = [];
    for (const para of s.split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        const lineRoom = lines.length ? room : room - indent;
        if (line && widthPt(next, size) > lineRoom) { lines.push(line); line = word; } else line = next;
      }
      lines.push(line);
    }
    return lines;
  }

  // Comments wrap within their box, shrinking if they don't fit its lines.
  function commentLines(s, box = COMMENTS, maxSize = COMMENT_SIZE) {
    for (let size = maxSize; ; size -= 0.5) {
      const lines = commentLinesAt(s, box, size);
      if (lines.length * size * 1.2 <= box[3] - box[1] || size <= 6) return { size, lines };
    }
  }

  // Everything written onto one side (the printout; on screen only the ticks,
  // since the rest are inputs).
  function valuesSvg(side, printed) {
    const v = id => String(state.values[id] ?? "").trim();
    let out = Object.keys(CHECKS).filter(id => CHECKS[id][0] === side).map(checkMark).join("");
    if (side === "front") out += notesSvg(printed) + woListSvg();
    if (!printed) return out;
    for (const [id, [s, x0, x1, base, size]] of Object.entries(TEXT_FIELDS)) {
      if (s !== side || !v(id)) continue;
      if (COVERS[id]) {
        const [cx0, cy0, cx1, cy1] = COVERS[id];
        out += `<rect x="${cx0}" y="${cy0}" width="${(cx1 - cx0).toFixed(2)}" height="${(cy1 - cy0).toFixed(2)}" fill="#fff"/>`;
      }
      const fit = fitSize(v(id), size, fieldRoom(id));
      out += text(v(id), (x0 + x1) / 2, base - 1.5, fit, "middle", fieldRoom(id));
    }
    if (side === "front" && v("totalBottles") && state.totalMode !== "wo") {
      const [x0, y0, x1, y1] = TOTAL_BOX;
      out += text(v("totalBottles"), (x0 + x1) / 2, (y0 + y1) / 2 + 15, fitSize(v("totalBottles"), TOTAL_SIZE, TOTAL_ROOM), "middle", TOTAL_ROOM);
    }
    if (side === "back" && v("comments")) {
      const { size, lines } = commentLines(v("comments"));
      lines.forEach((line, i) => { if (line) out += text(line, COMMENTS[0] + 2, COMMENTS[1] + size * (1.2 * i + 1), size, "start", COMMENTS[2] - COMMENTS[0] - 4); });
    }
    return out;
  }

  // The Passdown comments: "Comments:" sized and placed for the entry (on
  // screen too, under the typing box), the entry itself when printed, and
  // two light lines to write on when the box is empty.
  function notesSvg(printed) {
    let out = "";
    for (const [id, box] of Object.entries(NOTES)) {
      const [x0, y0, x1] = box;
      const value = String(state.values[id] ?? "").trim();
      const fit = value ? noteLayout(value, box) : { size: NOTE_BLANK, labelSize: noteLabelSize(NOTE_BLANK), indent: noteIndent(NOTE_BLANK), bases: noteBases(y0, NOTE_BLANK, 1), lines: [] };
      out += `<text x="${x0 + 3}" y="${fit.bases[0].toFixed(2)}" font-size="${fit.labelSize.toFixed(2)}" font-weight="400" font-style="italic" fill="#333">${NOTE_LABEL}</text>`;
      if (!value) {
        const rows = [noteFirst(y0, NOTE_BLANK), noteFirst(y0, NOTE_BLANK) + 12];
        out += rows.map((b, i) => `<line x1="${(i ? x0 + 4 : x0 + 3 + fit.indent).toFixed(2)}" x2="${(x1 - 4).toFixed(2)}"
          y1="${(b + 1.5).toFixed(2)}" y2="${(b + 1.5).toFixed(2)}" stroke="#b5b5b5" stroke-width="0.5"/>`).join("");
        continue;
      }
      if (!printed) continue;
      fit.lines.forEach((line, i) => {
        const left = i ? x0 + 3 : x0 + 3 + fit.indent;
        if (line) out += text(line, left, fit.bases[i], fit.size, "start", x1 - 3 - left);
      });
    }
    return out;
  }

  // Bottles typed for a work order: "11,862" or "11862" (null if not a number).
  const parseBottles = s => {
    const t = String(s ?? "").replace(/[,\s]/g, "");
    return t !== "" && Number.isFinite(Number(t)) && Number(t) >= 0 ? Number(t) : null;
  };
  const fmtBottles = n => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const woRowsFilled = () => state.woRows.filter(r => String(r.wo).trim() || parseBottles(r.bottles) !== null);

  // In "add up by work order" mode (on screen and printed): the work orders
  // as a small table on the left, smaller the more there are (past five, the
  // last line says how many more), and on the right the total with how many
  // work orders it adds up.
  function woListSvg() {
    if (state.totalMode !== "wo") return "";
    const rows = woRowsFilled();
    const [x0, y0, x1, y1] = WO_LIST;
    const [bx0, by0, bx1, by1] = TOTAL_BOX;
    const sum = rows.reduce((t, r) => t + (parseBottles(r.bottles) ?? 0), 0);
    const grey = 'fill="#555"';
    let out = `<line x1="${TOTAL_SPLIT}" x2="${TOTAL_SPLIT}" y1="${by0 + 6}" y2="${by1 - 4}" stroke="#b5b5b5" stroke-width="0.6"/>`;
    // The total, and what it adds up.
    const totalText = rows.length ? fmtBottles(sum) : "";
    if (totalText) {
      const cx = (TOTAL_SPLIT + bx1) / 2;
      out += text(totalText, cx, WO_TOTAL_BASE, fitSize(totalText, TOTAL_SIZE, TOTAL_ROOM_WO), "middle", TOTAL_ROOM_WO);
      out += `<text x="${cx.toFixed(2)}" y="${(by1 - 5).toFixed(2)}" font-size="7" font-weight="400" font-style="italic" text-anchor="middle" ${grey}>`
        + `bottles from ${rows.length} work order${rows.length === 1 ? "" : "s"}</text>`;
    }
    // Header and rule.
    const head = y0 + 5;
    const hdr = (label, x, anchor) => `<text x="${x.toFixed(2)}" y="${head.toFixed(2)}" font-size="5.6" font-weight="700" letter-spacing="0.3" text-anchor="${anchor}" ${grey}>${label}</text>`;
    out += hdr("WORK ORDER", WO_COLS.wo, "start") + hdr("BOTTLES", WO_COLS.bottles, "end");
    out += `<line x1="${x0}" x2="${x1}" y1="${(head + 2).toFixed(2)}" y2="${(head + 2).toFixed(2)}" stroke="#777" stroke-width="0.5"/>`;
    if (!rows.length) {
      return out + `<text x="${x0}" y="${(head + 11).toFixed(2)}" font-size="7" font-weight="400" font-style="italic" ${grey}>Add work orders above the sheet</text>`;
    }
    const shown = rows.length > 5 ? [...rows.slice(0, 4), { more: rows.length - 4 }] : rows;
    const top = head + 3;
    const step = Math.min(10.5, (y1 - top) / shown.length);
    const size = Math.max(5.2, Math.min(8.5, step / 1.22));
    shown.forEach((r, i) => {
      const base = top + step * i + (step + size * 0.7) / 2;
      if (i > 0) out += `<line x1="${x0}" x2="${x1}" y1="${(top + step * i).toFixed(2)}" y2="${(top + step * i).toFixed(2)}" stroke="#d0d0d0" stroke-width="0.4" stroke-dasharray="1 1.2"/>`;
      if (r.more) {
        out += `<text x="${x0}" y="${base.toFixed(2)}" font-size="${size.toFixed(2)}" font-weight="400" font-style="italic" ${grey}>+ ${r.more} more work orders</text>`;
        return;
      }
      const wo = String(r.wo ?? "").trim();
      const n = parseBottles(r.bottles);
      const half = (x1 - x0) / 2;
      out += text(wo || "—", WO_COLS.wo, base, size, "start", half - 4);
      out += text(n === null ? "—" : fmtBottles(n), WO_COLS.bottles, base, size, "end", half - 4);
    });
    return out;
  }

  // The total-bottles box's outline and label, drawn on the front.
  function totalBoxSvg() {
    const [x0, y0, x1, y1] = TOTAL_BOX;
    return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="#000" stroke-width="1"/>
      <text x="${x0 + 5}" y="${y0 + 11}" font-family='${SANS}' font-size="8.5" font-weight="700">${TOTAL_LABEL}</text>`;
  }

  // How a Passdown comment fits its box: the largest size (NOTE_MAX down to
  // NOTE_MIN) at which it wraps into lines that fit, "Comments:" written
  // before the first line at a matching size. Past NOTE_MIN, the last line
  // that fits takes the rest, squeezed into its width when printed.
  const noteLabelSize = size => Math.min(7.5, Math.max(5, size * 0.8));
  const noteIndent = size => widthPt(NOTE_LABEL, noteLabelSize(size)) * 0.92 + 4;
  // Lines are wrapped a little short of the box (NOTE_SLACK), so the typing box
  // on screen, scaled to the window, breaks them in the same places.
  const NOTE_SLACK = 0.94;
  const noteWrap = (s, [x0, y0, x1, y1], size) =>
    commentLinesAt(s, [x0, y0, x0 + (x1 - x0 - 2) * NOTE_SLACK, y1], size, noteIndent(size) / NOTE_SLACK);
  const noteFirst = (y0, size) => y0 + 2.5 + size * 0.82;
  const noteBases = (y0, size, count) => Array.from({ length: count }, (_, i) => noteFirst(y0, size) + i * size * NOTE_LINE);
  const noteFits = ([, y0, , y1], size, count) => noteFirst(y0, size) + (count - 1) * size * NOTE_LINE + size * 0.22 <= y1 - 1.5;
  function noteLayout(s, box) {
    let size = NOTE_MAX;
    let lines = [];
    for (; size >= NOTE_MIN; size -= 0.25) {
      lines = noteWrap(s, box, size);
      if (noteFits(box, size, lines.length)) break;
    }
    if (size < NOTE_MIN) {
      size = NOTE_MIN;
      lines = noteWrap(s, box, size);
      let room = 1;
      while (noteFits(box, size, room + 1)) room++;
      lines = [...lines.slice(0, room - 1), lines.slice(room - 1).join(" ")];
    }
    const squeezed = size === NOTE_MIN && !noteFits(box, size, noteWrap(s, box, size).length);
    return { size, lines, squeezed, labelSize: noteLabelSize(size), indent: noteIndent(size), bases: noteBases(box[1], size, lines.length) };
  }

  // The Maintenance row moved down (whited out where it was, drawn again
  // MAINT_DY lower), and the two comment boxes, framed like the form's own.
  function passdownSvg() {
    const [x0, y0, x1, y1] = MAINT_FROM;
    const w = x1 - x0, h = y1 - y0;
    return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fff"/>
      <svg x="${x0}" y="${y0 + MAINT_DY}" width="${w}" height="${h}" viewBox="${x0} ${y0} ${w} ${h}" preserveAspectRatio="none">
        <image href="${IMAGES.front}" x="0" y="0" width="792" height="612" preserveAspectRatio="none"/>
      </svg>`
      + Object.values(NOTES).map(([bx0, by0, bx1, by1]) =>
        `<rect x="${bx0}" y="${by0}" width="${bx1 - bx0}" height="${by1 - by0}" fill="none" stroke="#7d7d7d" stroke-width="0.6"/>`).join("");
  }

  // A piece of the front scan, drawn again at (x, y), scaled by `scale`.
  const scanPiece = ([x0, y0, x1, y1], x, y, scale = 1, clip = "", clipId = "") =>
    `<svg x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${((x1 - x0) * scale).toFixed(2)}" height="${((y1 - y0) * scale).toFixed(2)}"
      viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="none">${clip}
      <image href="${IMAGES.front}" x="0" y="0" width="792" height="612" preserveAspectRatio="none"${clipId ? ` clip-path="url(#${clipId})"` : ""}/>
    </svg>`;

  // `copy` keeps the clip's id apart for the screen sheet and the printed copy.
  function mdiSvg(copy) {
    const [rx, ry, rrx, rry] = TARGET_RING;
    const [ax, ay, aw, ah] = TARGET_ARROW;
    const clipId = `swTargetClip-${copy}`;
    const clip = `<defs><clipPath id="${clipId}" clipPathUnits="userSpaceOnUse">
        <ellipse cx="${rx}" cy="${ry}" rx="${rrx}" ry="${rry}"/><rect x="${ax}" y="${ay}" width="${aw}" height="${ah}"/></clipPath></defs>`;
    // White out the target and the right column, then draw them again moved.
    return `<rect x="565" y="411" width="48" height="26" fill="#fff"/>
      <rect x="555" y="436" width="146" height="81" fill="#fff"/>
      ${scanPiece([619.5, 436, 700.5, 506.5], 619.5 + MDI_DX, 436)}
      ${scanPiece([574, 469.5, 604, 475.5], 574 + MDI_DX, 469.5)}
      ${scanPiece([574, 508.5, 604, 515], 574 + MDI_DX, 508.5)}
      ${scanPiece(TARGET_FROM, TARGET_AT[0], TARGET_AT[1], TARGET_SCALE, clip, clipId)}`
      + Object.values(MDI_BOXES).map(([x0, y0, x1, y1]) =>
        `<rect x="${x0}" y="${y0}" width="${(x1 - x0).toFixed(2)}" height="${(y1 - y0).toFixed(2)}" fill="none" stroke="#3a3a3a" stroke-width="0.75"/>`).join("");
  }

  function sideSvg(side, copy) {
    return `<svg class="br-svg" viewBox="0 0 792 612" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <image href="${IMAGES[side]}" x="0" y="0" width="792" height="612" preserveAspectRatio="none"/>
      ${side === "front" ? totalBoxSvg() + passdownSvg() + mdiSvg(copy) : ""}
      <g class="sw-values" fill="#000" font-family='${SANS}' font-weight="700"></g>
    </svg>`;
  }

  function inputsHtml(side) {
    const at = (x0, y0, x1, y1) => `left:${x0.toFixed(2)}pt;top:${y0.toFixed(2)}pt;width:${(x1 - x0).toFixed(2)}pt;height:${(y1 - y0).toFixed(2)}pt`;
    let out = "";
    for (const [id, [s, x0, x1, base, size, label]] of Object.entries(TEXT_FIELDS)) {
      if (s !== side) continue;
      out += `<input type="text" class="br-input sw-input" data-field="${id}" autocomplete="off" spellcheck="false"
        style="${at(x0, base - size - 3, x1, base + 2)};font-size:${size}pt" aria-label="${escapeHtml(label)}"${DATE_FIELDS.includes(id) ? ' placeholder="MM/DD/YY"' : COVERS[id] ? ' placeholder="##"' : ""}>`;
    }
    for (const [id, [s, x0, y0, x1, y1, label]] of Object.entries(CHECKS)) {
      if (s !== side) continue;
      out += `<button type="button" class="br-choice sw-check" data-check="${id}" style="${at(x0, y0, x1, y1)}"
        title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}" aria-pressed="false"></button>`;
    }
    if (side === "front") {
      const [x0, y0, x1, y1] = TOTAL_BOX;
      out += `<input type="text" class="br-input sw-input sw-total" data-field="totalBottles" autocomplete="off" spellcheck="false" inputmode="numeric"
        style="${at(x0 + 3, y0 + 14, x1 - 3, y1 - 3)};font-size:${TOTAL_SIZE}pt" aria-label="Total bottles produced this shift">`;
      for (const [id, [bx0, by0, bx1, by1, label]] of Object.entries(NOTES)) {
        out += `<textarea class="br-input sw-input sw-comments sw-note" data-field="${id}" spellcheck="true" rows="2"
          style="${at(bx0 + 0.5, by0 + 0.5, bx1 - 0.5, by1 - 0.5)};font-size:${NOTE_BLANK}pt" aria-label="${escapeHtml(label)}"></textarea>`;
      }
    }
    if (side === "back") {
      const [x0, y0, x1, y1] = COMMENTS;
      out += `<textarea class="br-input sw-input sw-comments" data-field="comments" spellcheck="true"
        style="${at(x0, y0, x1, y1)};font-size:${COMMENT_SIZE}pt" aria-label="Comments from you that you think are important"></textarea>`;
    }
    return out;
  }

  const tab = el("swTab");
  const sheets = { front: el("swFront"), back: el("swBack") };
  const copies = { front: el("swPrintFront"), back: el("swPrintBack") };

  // The printed copies are kept up to date as the sheet is filled in, so
  // they're ready (images loaded) whenever printing starts.
  // On screen, long entries shrink the same way as on the printout.
  function sizeInputs() {
    tab.querySelectorAll("input.sw-input").forEach(input => {
      const id = input.dataset.field;
      input.style.fontSize = id === "totalBottles"
        ? `${fitSize(input.value.trim(), TOTAL_SIZE, state.totalMode === "wo" ? TOTAL_ROOM_WO : TOTAL_ROOM).toFixed(2)}pt`
        : `${fitSize(input.value.trim(), TEXT_FIELDS[id][4], fieldRoom(id)).toFixed(2)}pt`;
    });
    tab.querySelectorAll("textarea.sw-comments").forEach(box => {
      const id = box.dataset.field;
      const value = box.value.trim();
      if (NOTES[id]) {
        // Laid out as it prints: same size, line spacing and first-line
        // indent, the first baseline level with "Comments:" (a baseline sits
        // about 0.825em down a 1.15 line).
        const fit = value ? noteLayout(value, NOTES[id]) : { size: NOTE_BLANK, indent: noteIndent(NOTE_BLANK), bases: noteBases(NOTES[id][1], NOTE_BLANK, 1) };
        Object.assign(box.style, {
          fontSize: `${fit.size}pt`,
          lineHeight: String(NOTE_LINE),
          paddingTop: `${Math.max(0, fit.bases[0] - NOTES[id][1] - 0.5 - fit.size * 0.825).toFixed(2)}pt`,
          paddingLeft: "2.5pt",
          paddingRight: "2.5pt",
          paddingBottom: "0",
          textIndent: `${fit.indent.toFixed(2)}pt`
        });
        // Too long to print clearly: it would be squeezed.
        box.classList.toggle("sw-too-long", !!fit.squeezed);
        box.title = fit.squeezed ? "Too long to print clearly: shorten it, or carry on in the comments on the back." : "";
        return;
      }
      box.style.fontSize = `${value ? commentLines(value).size : COMMENT_SIZE}pt`;
    });
  }

  function render() {
    sizeInputs();
    for (const side of ["front", "back"]) {
      copies[side].querySelector(".sw-values").innerHTML = valuesSvg(side, true);
      sheets[side].querySelector(".sw-values").innerHTML = valuesSvg(side, false);
    }
    tab.querySelectorAll(".sw-check").forEach(b => b.setAttribute("aria-pressed", String(!!state.checks[b.dataset.check])));
  }

  function setValue(id, value) {
    state.values[id] = value;
    const input = tab.querySelector(`[data-field="${id}"]`);
    if (input) input.value = value;
  }

  // The Initials blanks follow the Lead Name's initials, unless someone typed
  // something else in them.
  const INITIALS_FIELDS = ["initials1", "initials2"];
  let autoInitials = "";
  function syncInitials() {
    const next = initials(String(state.values.leadName ?? "").trim());
    INITIALS_FIELDS.forEach(id => {
      const now = String(state.values[id] ?? "");
      if (!now || now === autoInitials) setValue(id, next);
    });
    autoInitials = next;
  }

  function setLeadName(name) {
    setValue("leadName", name);
    syncInitials();
  }

  // The lead for this sheet: the signed-in user's lead, else the yield sheet's Created By.
  const knownLead = () => (currentUser && StoredData.leadForUser(currentUser)) || getCreatedBy() || "";

  function fitSheets() {
    const wrap = el("swSheetWrap");
    if (!wrap.clientWidth) return;
    const zoom = String(Math.max(0.55, Math.min(1, wrap.clientWidth / (792 * 96 / 72))));
    Object.values(sheets).forEach(s => { s.style.zoom = zoom; });
  }

  for (const side of ["front", "back"]) {
    sheets[side].innerHTML = sideSvg(side, "screen") + inputsHtml(side);
    copies[side].innerHTML = sideSvg(side, "print");
  }
  new ResizeObserver(fitSheets).observe(el("swSheetWrap"));

  tab.addEventListener("input", e => {
    const id = e.target.dataset.field;
    if (!id) return;
    state.values[id] = e.target.value;
    if (id === "leadName") syncInitials();
    render();
  });
  // An empty Date starts with today's date.
  tab.addEventListener("focusin", e => {
    const id = e.target.dataset.field;
    if (DATE_FIELDS.includes(id) && !e.target.value) {
      setValue(id, formatDateMMDDYY(todayISO()));
      render();
      e.target.select();
    }
  });
  tab.addEventListener("click", e => {
    const btn = e.target.closest(".sw-check");
    if (!btn) return;
    const id = btn.dataset.check;
    const now = state.checks[id];
    state.checks[id] = now === "check" ? "na" : now === "na" ? "" : "check";
    render();
  });

  // Total Bottles Produced: typed in the box, or added up from the work
  // orders listed above the sheet (the box then shows the sum, read-only).
  const totalInput = () => tab.querySelector('[data-field="totalBottles"]');
  function placeTotalInput() {
    const input = totalInput();
    const [x0, , x1] = TOTAL_BOX;
    const left = state.totalMode === "wo" ? TOTAL_SPLIT + 3 : x0 + 3;
    Object.assign(input.style, { left: `${left}pt`, width: `${x1 - 3 - left}pt` });
    input.readOnly = state.totalMode === "wo";
    input.tabIndex = state.totalMode === "wo" ? -1 : 0;
    input.title = state.totalMode === "wo" ? "The work orders listed above the sheet, added up" : "";
    input.classList.toggle("sw-total-sum", state.totalMode === "wo");
  }
  function syncWoTotal() {
    const rows = woRowsFilled();
    const sum = rows.reduce((t, r) => t + (parseBottles(r.bottles) ?? 0), 0);
    el("swWoTotal").textContent = fmtBottles(sum);
    el("swWoCount").textContent = rows.length ? `bottles from ${rows.length} work order${rows.length === 1 ? "" : "s"}` : "bottles";
    if (state.totalMode === "wo") setValue("totalBottles", rows.length ? fmtBottles(sum) : "");
    render();
  }
  function renderWoRows() {
    el("swWoRows").innerHTML = state.woRows.map((r, i) => `
      <div class="sw-wo-row" data-wo-row="${i}">
        <input type="text" data-wo="wo" value="${escapeHtml(r.wo)}" placeholder="e.g. 2685099" inputmode="numeric" autocomplete="off" aria-label="Work order ${i + 1}">
        <input type="text" data-wo="bottles" value="${escapeHtml(r.bottles)}" placeholder="Bottles" inputmode="numeric" autocomplete="off" aria-label="Bottles for work order ${i + 1}">
        <button type="button" class="sw-wo-remove" data-wo-remove="${i}" aria-label="Remove work order ${i + 1}" title="Remove">✕</button>
      </div>`).join("");
    renderSavedChoices();
    syncWoTotal();
  }
  // Recent saved yield sheets (last 3 days by the sheet's date), to add one
  // with its WO and Total Bottles Produced. Only for accounts that see them.
  function renderSavedChoices() {
    const select = el("swWoSaved");
    const can = typeof hasDatabaseAccess === "function" && hasDatabaseAccess();
    const since = todayISO(new Date(Date.now() - 2 * 864e5));
    const recent = can ? loadRecords()
      .filter(r => r.woNumber && (r.dateCreated || "") >= since)
      .sort((a, b) => (b.dateCreated || "").localeCompare(a.dateCreated || "")) : [];
    select.classList.toggle("hidden", !recent.length);
    select.innerHTML = `<option value="">Add a saved yield sheet…</option>` + recent.map(r => {
      const bottles = computeResults(r).totalPackaged;
      return `<option value="${escapeHtml(r.id)}">WO ${escapeHtml(r.woNumber)}${r.fgItem ? ` · FG ${escapeHtml(r.fgItem)}` : ""} · ${fmtBottles(bottles)} btl · ${escapeHtml(formatDateMMDDYY(r.dateCreated))}</option>`;
    }).join("");
  }
  // Adds a work order, or updates its bottles if it's listed already.
  function addWo(wo, bottles) {
    const at = state.woRows.findIndex(r => String(r.wo).trim() === wo);
    if (at >= 0) state.woRows[at].bottles = bottles;
    else {
      const blank = state.woRows.findIndex(r => !String(r.wo).trim() && !String(r.bottles).trim());
      if (blank >= 0) state.woRows[blank] = { wo, bottles };
      else state.woRows.push({ wo, bottles });
    }
    renderWoRows();
  }
  function setTotalMode(mode) {
    state.totalMode = mode;
    document.querySelectorAll("[data-sw-mode]").forEach(b => {
      b.classList.toggle("active", b.dataset.swMode === mode);
      b.setAttribute("aria-checked", String(b.dataset.swMode === mode));
    });
    el("swWoPanel").classList.toggle("hidden", mode !== "wo");
    el("swTotalHint").textContent = mode === "wo"
      ? "List each work order and its bottles; the box on the sheet shows them and their total."
      : "Type the shift's total in the box on the sheet.";
    if (mode === "wo" && !state.woRows.length) state.woRows.push({ wo: "", bottles: "" });
    placeTotalInput();
    if (mode === "wo") renderWoRows();
    else render();
  }
  document.querySelectorAll("[data-sw-mode]").forEach(b => b.addEventListener("click", () => setTotalMode(b.dataset.swMode)));
  el("swWoRows").addEventListener("input", e => {
    const row = e.target.closest("[data-wo-row]");
    if (!row) return;
    state.woRows[Number(row.dataset.woRow)][e.target.dataset.wo] = e.target.value;
    syncWoTotal();
  });
  // Enter in a row's Bottles goes to the next row (adding one at the end).
  el("swWoRows").addEventListener("keydown", e => {
    if (e.key !== "Enter" || !e.target.matches("input")) return;
    e.preventDefault();
    const inputs = [...el("swWoRows").querySelectorAll("input")];
    const next = inputs[inputs.indexOf(e.target) + 1];
    if (next) next.focus();
    else {
      state.woRows.push({ wo: "", bottles: "" });
      renderWoRows();
      el("swWoRows").querySelector(".sw-wo-row:last-child input").focus();
    }
  });
  el("swWoRows").addEventListener("click", e => {
    const b = e.target.closest("[data-wo-remove]");
    if (!b) return;
    state.woRows.splice(Number(b.dataset.woRemove), 1);
    if (!state.woRows.length) state.woRows.push({ wo: "", bottles: "" });
    renderWoRows();
  });
  el("swWoAddBtn").addEventListener("click", () => {
    state.woRows.push({ wo: "", bottles: "" });
    renderWoRows();
    el("swWoRows").querySelector(".sw-wo-row:last-child input").focus();
  });
  el("swWoSaved").addEventListener("change", e => {
    const rec = loadRecords().find(r => r.id === e.target.value);
    e.target.value = "";
    if (!rec) return;
    const bottles = computeResults(rec).totalPackaged;
    addWo(String(rec.woNumber).trim(), fmtBottles(bottles));
    showMsg("swMsg", `Added WO ${rec.woNumber}: ${fmtBottles(bottles)} bottles.`);
  });

  el("swFillBtn").addEventListener("click", () => {
    const lead = getCreatedBy() || knownLead();
    const wo = el("woNumber").value.trim();
    const vj = String(el("videoJetCount").value ?? "").trim();
    const filled = [];
    if (lead) { setLeadName(lead); filled.push(`Lead Name ${lead}`); }
    if (!state.values.date) { setValue("date", formatDateMMDDYY(todayISO())); filled.push("today's date"); }
    if (wo) { setValue("wo1", wo); filled.push(`WO1 ${wo}`); }
    if (wo && vj) { setValue("count1", vj); filled.push(`Video Jet count ${vj}`); }
    const bottles = Number(el("totalPackaged").value);
    if (state.totalMode === "wo" && bottles > 0 && wo) {
      addWo(wo, fmtBottles(bottles));
      filled.push(`WO ${wo}'s ${fmtBottles(bottles)} bottles in the work order list`);
    } else if (state.totalMode !== "wo" && bottles > 0 && !String(state.values.totalBottles ?? "").trim()) {
      setValue("totalBottles", bottles.toLocaleString("en-US"));
      filled.push(`total bottles ${bottles.toLocaleString("en-US")}`);
    }
    render();
    showMsg("swMsg", filled.length ? `Filled ${filled.join(", ")}.` : "Nothing to fill from the Yield Sheet yet.", filled.length > 0);
  });

  // Empties the form (Clear, and before loading a Print Tray form).
  function reset() {
    tab.querySelectorAll("[data-field]").forEach(i => { i.value = ""; });
    state.values = {};
    state.checks = {};
    state.woRows = state.totalMode === "wo" ? [{ wo: "", bottles: "" }] : [];
    autoInitials = "";
    if (state.totalMode === "wo") renderWoRows();
  }

  el("swClearBtn").addEventListener("click", () => {
    reset();
    render();
    el("swMsg").textContent = "";
  });

  el("swPrintBtn").addEventListener("click", () => window.print());

  // Printing from this tab (the button, Ctrl+P or the browser menu) prints
  // both sides instead of the yield sheet.
  window.addEventListener("beforeprint", () => {
    if (!tab.classList.contains("hidden")) document.body.dataset.print = "standardWork";
  });
  onViewShown("swTab", () => {
    renderSavedChoices();
    // A blank sheet starts with the lead (and so their initials) filled in;
    // never a Print Tray form, which is only signed with Sign all.
    const trayForm = typeof EndOfShift !== "undefined" && EndOfShift.editingTab() === "swTab";
    if (!trayForm && !String(state.values.leadName ?? "").trim() && knownLead()) {
      setLeadName(knownLead());
      render();
    }
    requestAnimationFrame(fitSheets);
  });

  // The form's whole content (with the boxes ticked and how Total Bottles
  // Produced is filled in), for its draft and the Print Tray, and putting one
  // back: load() replaces what's on the form.
  const collect = () => ({ values: { ...state.values }, checks: { ...state.checks }, totalMode: state.totalMode,
    woRows: state.woRows.map(r => ({ ...r })), autoInitials });
  function apply(d) {
    Object.entries(d?.values ?? {}).forEach(([id, v]) => setValue(id, String(v ?? "")));
    state.checks = Object.fromEntries(Object.entries(d?.checks ?? {}).filter(([, v]) => v === "check" || v === "na"));
    autoInitials = String(d?.autoInitials ?? "");
    state.woRows = (Array.isArray(d?.woRows) ? d.woRows : []).map(r => ({ wo: String(r?.wo ?? ""), bottles: String(r?.bottles ?? "") }));
    setTotalMode(d?.totalMode === "wo" ? "wo" : "total");
  }
  function load(d) {
    reset();
    apply(d);
    render();
  }
  // Sign all on the Print Tray: the initials in both Initials boxes, and the date.
  const signData = (d, initials, date) => ({ ...d, autoInitials: "",
    values: { ...(d?.values ?? {}), initials1: initials, initials2: initials, date } });
  // A Print Tray row's one line, e.g. "Quality ✓ Caps loose · Maintenance N/A".
  function traySummary(d) {
    const mark = (check, note, name) => {
      const c = d?.checks?.[check];
      const text = String(d?.values?.[note] ?? "").replace(/\s+/g, " ").trim();
      return c === "check" ? `${name} ✓${text ? ` ${text}` : ""}` : c === "na" ? `${name} N/A` : text ? `${name}: ${text}` : "";
    };
    return [mark("pdQuality", "pdQualityNote", "Quality"), mark("pdMaint", "pdMaintNote", "Maintenance")].filter(Boolean).join(" · ");
  }

  // What's typed is kept as a draft (see keepFormDraft).
  const draft = keepFormDraft("standardWork", "swTab", collect);
  if (draft) apply(draft);

  render();
  renderSavedChoices();
  // For the Print Tray: anything typed or ticked besides the lead and their
  // initials (filled in on opening), or work orders listed.
  const hasEntries = () => formHasEntries(state.values, ["leadName", "initials1", "initials2"])
    || Object.values(state.checks).some(Boolean) || woRowsFilled().length > 0;
  return { state, CHECKS, TEXT_FIELDS, NOTES, setTotalMode, hasEntries, collect, load, signData, traySummary };
})();
