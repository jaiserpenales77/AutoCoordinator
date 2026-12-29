// Defective Component tab: the Defective Component Report Sheet (PE003A),
// taped to the samples when defective components are found during packaging.
// There's no file of the original, only a photo of the printed page, so it's
// redrawn with the paper form's wording and order of boxes, spread out to
// fill a Letter landscape page (the paper form leaves about a third of it
// empty): the logo sits in the title row and the space for the case labels
// takes what's left. In pt from the top-left of the page. On screen the
// blanks are fillable; printing gives the form with the entries written in,
// or the blank form. Entries are bold and centred in their blank, and long
// ones shrink to fit, the same on screen and printed.
// Uses el, escapeHtml, showMsg, todayISO, formatDateMMDDYY, onViewShown,
// formHasEntries, keepFormDraft and StoredData from app.js.
const DefectiveComponent = (() => {
  const ARIAL = `Arial, "Liberation Sans", Helvetica, sans-serif`;
  const [LEFT, RIGHT] = [28, 764];
  // The rows' lines: title | steps | 1-4 | 2-5 | 3-6 | 7 | case labels |
  // coordinator | coordinator's steps.
  const [TITLE, STEPS, ROW1, ROW2, ROW3, DESC, LABELS, COORD, COORD_STEPS, END] =
    [24, 82, 148, 174, 200, 226, 288, 482, 509, 577];
  const WHO = 560; // Name / Date / Time, beside the steps
  const MID = 240; // 1-3 | 4-6
  const LABEL = 12; // the labels' size
  const VALUE = 12; // the entries' size
  const MIN_SIZE = 6;
  const PAD = 3; // pt each side of an entry

  const measureCtx = document.createElement("canvas").getContext("2d");
  // Labels and entries are both bold.
  const widthPt = (s, size) => {
    measureCtx.font = `700 ${size}pt ${ARIAL}`;
    return measureCtx.measureText(s).width * 0.75; // px to pt
  };
  const fmt = n => +n.toFixed(2);

  // The labels in front of (and words behind) the blanks: [text, x, baseline].
  const LABELS_TEXT = [];
  // Fill-in areas: id -> { x0, x1, base, label, kind }. A "line" entry (or
  // "num", a number) is centred on its blank's underline; "multi" fills a box
  // (top, bottom) with wrapped lines, centred across and top to bottom.
  const FIELDS = {};
  // A label and the blank after it, up to x1; `after` is printed behind it.
  function blank(id, text, x, base, x1, aria, { after = "", kind = "line", start = 0 } = {}) {
    LABELS_TEXT.push([text, x, base]);
    let end = x1;
    if (after) {
      end = x1 - widthPt(after, LABEL) - 5;
      LABELS_TEXT.push([after, fmt(end + 5), base]);
    }
    FIELDS[id] = { x0: fmt(start || x + widthPt(text, LABEL) + 5), x1: fmt(end), base, label: aria, kind };
  }
  // The two times' AM / PM, one of them circled: id -> [x of AM, baseline].
  const AMPM = {};
  const ampmWidth = 50;
  function timeBlank(id, text, x, base, x1, aria, start = 0) {
    blank(id, text, x, base, x1 - ampmWidth - 9, aria, { start });
    AMPM[id] = [fmt(x1 - ampmWidth - 3), base, aria];
  }

  const IN = 8; // text starts this far inside its box
  const rowBase = y => y + 17.5;
  blank("name", "Name:", WHO + IN, 101, RIGHT - IN, "Name", { start: WHO + 50 });
  blank("date", "Date:", WHO + IN, 121, RIGHT - IN, "Date", { start: WHO + 50 });
  timeBlank("time", "Time:", WHO + IN, 141, RIGHT - IN, "Time", WHO + 50);
  blank("shift", "1. Shift:", LEFT + IN, rowBase(ROW1), MID - IN, "Shift", { start: LEFT + 74 });
  blank("line", "2. Line #:", LEFT + IN, rowBase(ROW2), MID - IN, "Line #", { start: LEFT + 74 });
  blank("workOrder", "3. W.O. #:", LEFT + IN, rowBase(ROW3), MID - IN, "W.O. #", { start: LEFT + 74 });
  blank("component", "4. Component Name:", MID + IN, rowBase(ROW1), RIGHT - IN, "Component Name");
  blank("defective", "5. Total Defective Component Found on This Shift:", MID + IN, rowBase(ROW2), RIGHT - IN,
    "Total defective component found on this shift, pieces", { after: "pieces", kind: "num" });
  blank("downMinutes", "6. Total Down Time on This Shift Caused by Defective Components:", MID + IN, rowBase(ROW3), RIGHT - IN,
    "Total down time on this shift caused by defective components, minutes", { after: "minutes", kind: "num" });
  blank("description", "7. Defect Description:", LEFT + IN, DESC + 16, RIGHT - IN, "Defect Description", { kind: "multi" });
  Object.assign(FIELDS.description, { top: DESC + 2, bottom: LABELS - 1 });
  LABELS_TEXT.push(["Packaging Coordinator:", LEFT + IN, COORD + 18]);
  blank("coordName", "Name:", 190, COORD + 18, 430, "Packaging Coordinator: Name");
  blank("coordDate", "Date:", 446, COORD + 18, 570, "Packaging Coordinator: Date");
  timeBlank("coordTime", "Time:", 586, COORD + 18, RIGHT - IN, "Packaging Coordinator: Time");
  const REPORT_STEP = "Step 1: Initiate and submit a Problem Report in PLM using the information above and record the Problem Report #";
  FIELDS.problemReport = { x0: 648, x1: RIGHT - IN, base: 539, label: "Problem Report #", kind: "line" };

  // values: the entries; ampm: AM or PM circled for each time.
  const state = { values: {}, ampm: {} };

  const room = id => FIELDS[id].x1 - FIELDS[id].x0 - 2 * PAD;
  // A one-line entry: its size, shrunk to fit its blank down to MIN_SIZE.
  function fitSize(id, s) {
    const width = s ? widthPt(s, VALUE) : 0;
    return width > room(id) ? Math.max(MIN_SIZE, Math.floor((VALUE * room(id) / width) * 4) / 4) : VALUE;
  }
  // The description: its lines, shrinking until they fit the box.
  const LEADING = 1.17;
  function wrapLines(id, s) {
    const { top, bottom } = FIELDS[id];
    for (let size = VALUE; ; size -= 0.5) {
      const lines = [];
      for (const para of s.split("\n")) {
        let line = "";
        for (const word of para.split(/\s+/).filter(Boolean)) {
          const next = line ? `${line} ${word}` : word;
          if (line && widthPt(next, size) > room(id)) { lines.push(line); line = word; } else line = next;
        }
        lines.push(line);
      }
      const fits = lines.length * size * LEADING <= bottom - top - 2 && lines.every(l => widthPt(l, size) <= room(id));
      if (fits || size <= MIN_SIZE) return { size, lines };
    }
  }

  const text = (s, x, y, size, extra = "") => `<text x="${x}" y="${y}" font-size="${size}"${extra}>${escapeHtml(s)}</text>`;
  const bold = ' font-weight="700"';
  const italic = ' font-style="italic"';
  const line = (x0, y0, x1, y1, w = 0.75) => `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#000" stroke-width="${w}"/>`;

  function pageSvg() {
    const steps = (first, base) => text("Follow the below steps to report defective components found during packaging.", LEFT + IN, base, LABEL, bold + italic)
      + first.map((s, i) => text(s, LEFT + IN, base + 14.5 * (i + 1), LABEL, italic)).join("");
    return `<svg class="br-svg" viewBox="0 0 792 612" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g fill="#000" font-family='${ARIAL}'>
        <image href="assets/pharmavite-logo-qs106a.png" x="${LEFT + IN}" y="${TITLE + 4}" width="42.53" height="50"/>
        ${text("Defective Component Report Sheet", LEFT + 66, 64.5, 32, bold)}
        ${steps(["Step 1: Complete this sheet and tape it to defective component samples.",
          "Step 2: Submit this sheet and defective component samples to Packaging Coordinator at the end",
          "of the shift."], 97)}
        ${LABELS_TEXT.map(([s, x, y]) => text(s, x, y, LABEL, bold)).join("")}
        ${Object.keys(AMPM).map(id => ["AM", "PM"].map(s => text(s, fmt(ampmBox(id, s)[0]), AMPM[id][1], LABEL, bold)).join("")
          + text("/", fmt(AMPM[id][0] + ampmWidth / 2), AMPM[id][1], LABEL, `${bold} text-anchor="middle"`)).join("")}
        ${text("Attach All Necessary Manufacturer Case Label(s) Here / Backside of this Sheet", (LEFT + RIGHT) / 2, LABELS + 20, 14, `${bold} text-anchor="middle"`)}
        ${steps([REPORT_STEP,
          "Step 2: Attach pictures of this sheet, Manufacture Case Labels and Defective Samples to the Problem Report",
          "Step 3: Submit this sheet, Manufacturing Case Labels and Defective Samples to the designated Supplier Assurance personnel"], 524.5)}
        ${text("PE003A", LEFT, 592, 11)}
      </g>
      <rect x="${LEFT}" y="${TITLE}" width="${RIGHT - LEFT}" height="${END - TITLE}" fill="none" stroke="#000" stroke-width="1"/>
      ${[STEPS, ROW1, ROW2, ROW3, DESC, LABELS, COORD, COORD_STEPS].map(y => line(LEFT, y, RIGHT, y)).join("")}
      ${line(WHO, STEPS, WHO, ROW1)}${line(MID, ROW1, MID, DESC)}
      ${Object.values(FIELDS).filter(f => f.kind !== "multi").map(f => line(f.x0, f.base + 2.5, f.x1, f.base + 2.5, 0.5)).join("")}
      <g class="dc-marks"></g>
      <g class="dc-values" fill="#000" font-family='${ARIAL}' font-weight="700"></g>
    </svg>`;
  }

  // Where AM and PM are printed: [x from, x to, baseline].
  function ampmBox(id, which) {
    const [x, base] = AMPM[id];
    const w = widthPt(which, LABEL);
    const x0 = which === "AM" ? x : x + ampmWidth - w;
    return [x0, x0 + w, base];
  }
  // The circle round AM or PM, on screen and printed.
  function marksSvg() {
    return Object.keys(AMPM).filter(id => state.ampm[id]).map(id => {
      const [x0, x1, base] = ampmBox(id, state.ampm[id]);
      return `<ellipse cx="${fmt((x0 + x1) / 2)}" cy="${fmt(base - 4.3)}" rx="${fmt((x1 - x0) / 2 + 3)}" ry="8" fill="none" stroke="#000" stroke-width="1.1"/>`;
    }).join("");
  }

  // The entries, written onto the form (printout only; on screen they're inputs).
  function valuesSvg() {
    return Object.entries(FIELDS).map(([id, { x0, x1, base, kind, top, bottom }]) => {
      const s = String(state.values[id] ?? "").trim();
      if (!s) return "";
      const centred = (l, y, size) => text(l, fmt((x0 + x1) / 2), fmt(y), size,
        ` text-anchor="middle"${widthPt(l, size) > room(id) ? ` textLength="${fmt(room(id))}" lengthAdjust="spacingAndGlyphs"` : ""}`);
      if (kind === "multi") {
        const { size, lines } = wrapLines(id, s);
        const first = (top + bottom) / 2 - (lines.length * size * LEADING) / 2;
        return lines.map((l, i) => (l ? centred(l, first + size * (LEADING * (i + 0.5) + 0.36), size) : "")).join("");
      }
      return centred(s, base, fitSize(id, s));
    }).join("");
  }

  // The fillable layer on screen, and AM / PM to click.
  function inputsHtml() {
    return Object.entries(FIELDS).map(([id, { x0, x1, base, label, kind, top, bottom }]) => {
      const [y0, y1] = kind === "multi" ? [top, bottom] : [base - 13, base + 4];
      const style = `left:${x0}pt;width:${fmt(x1 - x0)}pt;top:${fmt(y0)}pt;height:${fmt(y1 - y0)}pt;font-size:${VALUE}pt`;
      const attrs = `class="br-input dc-input${kind === "multi" ? " dc-multi" : ""}" data-field="${id}" autocomplete="off"`
        + ` spellcheck="${kind === "multi"}" style="${style}" aria-label="${escapeHtml(label)}"`;
      const extra = /date/i.test(id) ? ' placeholder="MM/DD/YY"' : id === "line" ? ' list="dcLineList"' : kind === "num" ? ' inputmode="numeric"' : "";
      return kind === "multi" ? `<textarea ${attrs}></textarea>` : `<input type="text" ${attrs}${extra}>`;
    }).join("") + Object.entries(AMPM).map(([id, [, , label]]) => ["AM", "PM"].map(which => {
      const [x0, x1, base] = ampmBox(id, which);
      return `<button type="button" class="br-choice" data-ampm="${id}" data-which="${which}" aria-pressed="false" title="Circle ${which}"
        aria-label="${escapeHtml(label)}: ${which}" style="left:${fmt(x0 - 3)}pt;top:${fmt(base - 12.3)}pt;width:${fmt(x1 - x0 + 6)}pt;height:16pt"></button>`;
    }).join("")).join("") + '<datalist id="dcLineList"></datalist>';
  }

  const tab = el("dcTab");
  const sheet = el("dcSheet");
  const copy = el("dcPrintPage");

  // On screen, long entries shrink the same way as on the printout.
  function sizeInputs() {
    sheet.querySelectorAll(".dc-input").forEach(input => {
      const id = input.dataset.field;
      const s = input.value.trim();
      if (FIELDS[id].kind !== "multi") {
        input.style.fontSize = `${fitSize(id, s)}pt`;
        return;
      }
      // Centred like the printout: the lines' block in the middle of the box.
      const { size, lines } = s ? wrapLines(id, s) : { size: VALUE, lines: [""] };
      input.style.fontSize = `${size}pt`;
      input.style.paddingTop = `${fmt(Math.max(0, (FIELDS[id].bottom - FIELDS[id].top - lines.length * size * LEADING) / 2))}pt`;
    });
  }

  // The printed copy is kept up to date as the form is filled in, so it's
  // ready (logo loaded) whenever printing starts.
  function render() {
    sizeInputs();
    const marks = marksSvg();
    sheet.querySelector(".dc-marks").innerHTML = marks;
    copy.querySelector(".dc-marks").innerHTML = marks;
    copy.querySelector(".dc-values").innerHTML = valuesSvg();
    sheet.querySelectorAll("[data-ampm]").forEach(b =>
      b.setAttribute("aria-pressed", String(state.ampm[b.dataset.ampm] === b.dataset.which)));
  }

  function setValue(id, value) {
    state.values[id] = value;
    const input = sheet.querySelector(`[data-field="${id}"]`);
    if (input) input.value = value;
  }

  // Line # suggests the lines in Stored Data's line rates.
  function refreshLines() {
    el("dcLineList").innerHTML = [...new Set(StoredData.lineRates.all().map(r => r.line))]
      .map(l => `<option value="${escapeHtml(l)}">`).join("");
  }

  // The form keeps the page's proportions and shrinks to fit the panel.
  function fitSheet() {
    const wrap = el("dcSheetWrap");
    if (!wrap.clientWidth) return;
    sheet.style.zoom = String(Math.max(0.55, Math.min(1, wrap.clientWidth / (792 * 96 / 72))));
  }

  sheet.innerHTML = pageSvg() + inputsHtml();
  copy.innerHTML = pageSvg();
  new ResizeObserver(fitSheet).observe(el("dcSheetWrap"));

  tab.addEventListener("input", e => {
    const id = e.target.dataset.field;
    if (!id) return;
    state.values[id] = e.target.value;
    render();
  });
  // A time typed with its AM or PM ("3:20 pm", "3:20p") circles it; an emptied
  // time clears the circle.
  tab.addEventListener("change", e => {
    const id = e.target.dataset.field;
    if (!AMPM[id]) return;
    const typed = /^(.*\d)\s*([ap])\.?\s*(?:m\.?)?$/i.exec(e.target.value.trim());
    if (typed) {
      setValue(id, typed[1]);
      state.ampm[id] = `${typed[2].toUpperCase()}M`;
    } else if (!e.target.value.trim()) delete state.ampm[id];
    render();
  });
  // Clicking AM or PM circles it; clicking it again clears the circle.
  sheet.addEventListener("click", e => {
    const button = e.target.closest("[data-ampm]");
    if (!button) return;
    const { ampm: id, which } = button.dataset;
    if (state.ampm[id] === which) delete state.ampm[id]; else state.ampm[id] = which;
    render();
  });
  // An empty Date starts with today's date and an empty Time with the time now.
  tab.addEventListener("focusin", e => {
    const id = e.target.dataset.field;
    if (!id || e.target.value || !(AMPM[id] || /date/i.test(id))) return;
    if (AMPM[id]) {
      const now = new Date();
      setValue(id, `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`);
      state.ampm[id] = now.getHours() < 12 ? "AM" : "PM";
    } else setValue(id, formatDateMMDDYY(todayISO()));
    render();
    e.target.select();
  });

  el("dcFillBtn").addEventListener("click", () => {
    const wo = el("woNumber").value.trim();
    if (!wo) {
      showMsg("dcMsg", "The Yield Sheet has no W.O. # yet.", false);
      return;
    }
    setValue("workOrder", wo);
    render();
    showMsg("dcMsg", `Filled from the Yield Sheet: W.O. # ${wo}.`);
  });

  el("dcClearBtn").addEventListener("click", () => {
    sheet.querySelectorAll(".dc-input").forEach(i => { i.value = ""; });
    state.values = {};
    state.ampm = {};
    render();
    el("dcMsg").textContent = "";
  });

  el("dcPrintBtn").addEventListener("click", () => window.print());

  // Printing from this tab (the button, Ctrl+P or the browser menu) prints
  // the form instead of the yield sheet.
  window.addEventListener("beforeprint", () => {
    if (!tab.classList.contains("hidden")) document.body.dataset.print = "defectiveComponent";
  });
  onViewShown("dcTab", () => {
    refreshLines();
    requestAnimationFrame(fitSheet);
  });

  // For the Activity Log, e.g. "Line 10, WO 123456, Bottle 250cc: 40 pieces, 15 min down".
  function summary() {
    const v = id => String(state.values[id] ?? "").replace(/\s+/g, " ").trim();
    const what = [v("line") && `Line ${v("line")}`, v("workOrder") && `WO ${v("workOrder")}`, v("component")].filter(Boolean).join(", ");
    const howMuch = [v("defective") && `${v("defective")} pieces`, v("downMinutes") && `${v("downMinutes")} min down`].filter(Boolean).join(", ");
    return [what, howMuch].filter(Boolean).join(": ").slice(0, 200);
  }

  // What's typed is kept as a draft (see keepFormDraft), with AM / PM.
  const draft = keepFormDraft("defectiveComponent", "dcTab", () => state);
  if (draft) {
    Object.entries(draft.values ?? {}).forEach(([id, value]) => { if (FIELDS[id]) setValue(id, String(value ?? "")); });
    Object.keys(AMPM).forEach(id => { if (["AM", "PM"].includes(draft.ampm?.[id])) state.ampm[id] = draft.ampm[id]; });
  }

  render();
  // For the Print Tray: anything typed besides the times (filled in on
  // clicking them).
  const hasEntries = () => formHasEntries(state.values, Object.keys(AMPM));
  return { state, FIELDS, summary, hasEntries };
})();
