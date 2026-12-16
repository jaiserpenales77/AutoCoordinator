// Print Tray tab (file and ids still say end of shift / eos): the forms
// printed when the shift ends. Each form is filled
// in on its own page during the shift; this tab lists the chosen forms (in an
// order the lead sets, kept on this computer) with whether each has anything
// in it, and Print All prints the filled-in ones in that order as one print
// job (empty ones are skipped). Printing works from each form's own print
// copy (the same pages its own Print button gives), shown together.
// Uses el, escapeHtml, showMsg, showView, onViewShown, canOpen, logActivity,
// FORM_VIEWS from app.js and each form's module (hasEntries, its print copy).
const EndOfShift = (() => {
  const KEY = "pk030_eos_forms";
  // Each form: its module, its print copy (by id) and anything to build before
  // printing. All ten forms can be on the tab.
  const FORMS = {
    unplannedTab: { mod: () => UnplannedIssue, copy: "upPrint" },
    bulkReturnTab: { mod: () => BulkReturn, copy: "brPrint" },
    ctTab: { mod: () => ComponentTransfer, copy: "ctPrint" },
    bulkCalcTab: { mod: () => BulkCalc, copy: "calcPrint", build: () => BulkCalc.buildPrint() },
    rotTab: { mod: () => Rotation, copy: "rotPrint" },
    holdTab: { mod: () => HoldTag, copy: "holdPrint" },
    tsTab: { mod: () => Troubleshooting, copy: "tsPrint" },
    swTab: { mod: () => StandardWork, copy: "swPrint" },
    trainingTab: { mod: () => TrainingSignIn, copy: "trPrint" },
    pcTab: { mod: () => PulseCheck, copy: "pcPrint" }
  };
  // To start with: the Production and People forms.
  const DEFAULT = ["unplannedTab", "bulkReturnTab", "ctTab", "bulkCalcTab", "rotTab", "swTab", "trainingTab", "pcTab"];

  const formInfo = id => FORM_VIEWS.find(f => f.id === id);
  let list = load();

  function load() {
    try {
      const ids = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(ids)) return ids.filter(id => FORMS[id]);
    } catch { /* starts with the default list */ }
    return [...DEFAULT];
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* kept for this visit */ }
  }

  // The forms on the tab this account can open, in the tab's order.
  const shown = () => list.filter(id => canOpen(id));
  const filled = id => {
    try { return !!FORMS[id].mod().hasEntries(); } catch { return false; }
  };

  function render() {
    const ids = shown();
    el("eosList").innerHTML = ids.map((id, i) => {
      const f = formInfo(id);
      const has = filled(id);
      return `<li class="eos-row" data-eos="${id}">
        <span class="eos-icon"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${f.icon}</svg></span>
        <span class="eos-name"><strong>${escapeHtml(f.name)}</strong><small>${escapeHtml(f.code)}</small></span>
        <span class="eos-status ${has ? "filled" : "empty"}">${has ? "✓ Filled in" : "Empty · skipped"}</span>
        <span class="eos-tools">
          <button type="button" data-eos-open="${id}">Open</button>
          <button type="button" class="icon-close" data-eos-move="-1" aria-label="Move ${escapeHtml(f.name)} up" title="Move up"${i === 0 ? " disabled" : ""}>↑</button>
          <button type="button" class="icon-close" data-eos-move="1" aria-label="Move ${escapeHtml(f.name)} down" title="Move down"${i === ids.length - 1 ? " disabled" : ""}>↓</button>
          <button type="button" class="icon-close" data-eos-remove aria-label="Take ${escapeHtml(f.name)} off the Print Tray" title="Take off this tab">✕</button>
        </span>
      </li>`;
    }).join("");
    el("eosNone").classList.toggle("hidden", ids.length > 0);
    const others = FORM_VIEWS.filter(f => FORMS[f.id] && !list.includes(f.id) && canOpen(f.id));
    el("eosAdd").classList.toggle("hidden", others.length === 0);
    el("eosAdd").innerHTML = `<option value="">+ Add a form…</option>`
      + others.map(f => `<option value="${f.id}">${escapeHtml(f.name)}</option>`).join("");
    const n = ids.filter(filled).length;
    el("eosPrintBtn").textContent = n ? `Print All (${n} form${n === 1 ? "" : "s"})` : "Print All";
    el("eosPrintBtn").disabled = n === 0;
  }

  el("eosList").addEventListener("click", e => {
    const row = e.target.closest("[data-eos]");
    if (!row) return;
    const id = row.dataset.eos;
    if (e.target.closest("[data-eos-open]")) {
      showView(id);
      window.scrollTo(0, 0);
      return;
    }
    const move = e.target.closest("[data-eos-move]");
    if (move) {
      // Move past the next form this account sees (others keep their places).
      const ids = shown();
      const to = ids[ids.indexOf(id) + Number(move.dataset.eosMove)];
      if (!to) return;
      const a = list.indexOf(id), b = list.indexOf(to);
      [list[a], list[b]] = [list[b], list[a]];
    } else if (e.target.closest("[data-eos-remove]")) {
      list = list.filter(x => x !== id);
    } else return;
    save();
    render();
  });
  el("eosAdd").addEventListener("change", e => {
    if (!e.target.value) return;
    list.push(e.target.value);
    save();
    render();
  });

  // Ready to print: the filled-in forms' print copies shown together, in the
  // tab's order (moved to the end of the page in that order).
  let printing = [];
  function prepare() {
    printing = shown().filter(filled);
    document.querySelectorAll(".eos-on").forEach(c => c.classList.remove("eos-on"));
    printing.forEach(id => {
      FORMS[id].build?.();
      const copy = el(FORMS[id].copy);
      copy.classList.add("eos-on");
      document.body.append(copy);
    });
    return printing;
  }
  const names = ids => ids.map(id => formInfo(id).name);
  // For the Activity Log, e.g. "Unplanned Issue, Rotation Schedule, Standard Work".
  const summary = () => names(printing).join(", ");

  el("eosPrintBtn").addEventListener("click", () => {
    const ids = shown();
    const ready = ids.filter(filled);
    if (!ready.length) {
      showMsg("eosMsg", "Nothing to print yet: the forms on this tab are empty.", false);
      return;
    }
    const skipped = ids.filter(id => !filled(id));
    showMsg("eosMsg", `Printing ${names(ready).join(", ")}.${skipped.length ? ` Skipped (empty): ${names(skipped).join(", ")}.` : ""}`);
    window.print();
  });

  // Printing from this tab (Print All, Ctrl+P or the browser menu) prints the
  // filled-in forms instead of the yield sheet; with none, a note saying so.
  window.addEventListener("beforeprint", () => {
    if (el("eosTab").classList.contains("hidden")) return;
    if (prepare().length) {
      document.body.dataset.print = "endOfShift";
      logActivity("Printed the Print Tray", summary());
    } else {
      document.body.dataset.print = "blocked";
      el("printBlocked").innerHTML = "<h1>Nothing printed</h1><p>The forms on the Print Tray are empty.</p>";
    }
  });
  window.addEventListener("afterprint", () => {
    document.querySelectorAll(".eos-on").forEach(c => c.classList.remove("eos-on"));
  });

  onViewShown("eosTab", render);
  render();
  return { render, summary, FORMS, DEFAULT };
})();
