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
  const state = { values: {}, checks: {} };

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
    if (side === "front") out += notesSvg(printed);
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
    if (side === "front" && v("totalBottles")) {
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
        ? `${fitSize(input.value.trim(), TOTAL_SIZE, TOTAL_ROOM).toFixed(2)}pt`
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
    if (bottles > 0 && !String(state.values.totalBottles ?? "").trim()) {
      setValue("totalBottles", bottles.toLocaleString("en-US"));
      filled.push(`total bottles ${bottles.toLocaleString("en-US")}`);
    }
    render();
    showMsg("swMsg", filled.length ? `Filled ${filled.join(", ")}.` : "Nothing to fill from the Yield Sheet yet.", filled.length > 0);
  });

  el("swClearBtn").addEventListener("click", () => {
    tab.querySelectorAll("[data-field]").forEach(i => { i.value = ""; });
    state.values = {};
    state.checks = {};
    autoInitials = "";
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
    // A blank sheet starts with the lead (and so their initials) filled in.
    if (!String(state.values.leadName ?? "").trim() && knownLead()) {
      setLeadName(knownLead());
      render();
    }
    requestAnimationFrame(fitSheets);
  });

  render();
  return { state, CHECKS, TEXT_FIELDS, NOTES };
})();
