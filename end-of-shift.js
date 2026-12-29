// Print Tray tab (file and ids still say end of shift / eos). Two parts:
// - The tray: forms Claude fills in for the lead during the shift
//   (tools/pk030_db.py tray), one per entry in the database, filed by day and
//   kept 30 days. A sub-tab per form (Bulk Calculations, Standard Work,
//   Unplanned Issues) and All. Open loads an entry into the hub's own form
//   (its own math and print), and what's changed there saves back to the
//   entry; the form gets its own draft back afterwards. Print new prints the
//   entries not printed yet (each is then marked printed); Sign all puts the
//   lead's initials (a setting) and today's date on every unprinted one.
//   Nothing is signed any other way.
//   The same three forms typed in the hub itself while signed in (Lead and
//   up) are saved to the account's tray too, from any computer: each filled-in
//   form is one tray form that follows what's typed until its Clear, and
//   printing it from its own form marks it printed.
// - Typed here: the forms typed on this computer. The tab lists the chosen
//   forms (in an order the lead sets, kept on this computer) with whether
//   each has anything in it, and Print All prints the filled-in ones in that
//   order as one print job (empty ones are skipped).
// Printing works from each form's own print copy (the same pages its own
// Print button gives), shown together.
// Uses el, escapeHtml, showMsg, showView, onViewShown, canOpen, logActivity,
// FORM_VIEWS, hasDatabaseAccess, localOnly, currentUser, todayISO,
// formatDateMMDDYY, formDraftRedirect, flushFormDraft, onFormDraftSaved from app.js,
// CloudSync, and each form's module (hasEntries, collect, load, signData,
// traySummary, its print copy).
const EndOfShift = (() => {
  const KEY = "pk030_eos_forms";
  // Each form: its module, its print copy (by id) and anything to build before
  // printing. All eleven forms can be on the tab.
  const FORMS = {
    unplannedTab: { mod: () => UnplannedIssue, copy: "upPrint" },
    bulkReturnTab: { mod: () => BulkReturn, copy: "brPrint" },
    ctTab: { mod: () => ComponentTransfer, copy: "ctPrint" },
    bulkCalcTab: { mod: () => BulkCalc, copy: "calcPrint", build: () => BulkCalc.buildPrint() },
    rotTab: { mod: () => Rotation, copy: "rotPrint" },
    holdTab: { mod: () => HoldTag, copy: "holdPrint" },
    tsTab: { mod: () => Troubleshooting, copy: "tsPrint" },
    dcTab: { mod: () => DefectiveComponent, copy: "dcPrint" },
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

  function renderTyped() {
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
    setCount("typed", n);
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
    renderTyped();
  });
  el("eosAdd").addEventListener("change", e => {
    if (!e.target.value) return;
    list.push(e.target.value);
    save();
    renderTyped();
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

  // ---- The tray

  const TRAY_KEY = "pk030_print_tray";
  const TRAY_DAYS = 30;
  const SUBTAB_KEY = "pk030_tray_tab";
  // The forms Claude fills in: the tray's name for each, its form view and
  // its sub-tab's name.
  const TRAY_FORMS = {
    bulkCalc: { tab: "bulkCalcTab", name: "Bulk Calculations" },
    standardWork: { tab: "swTab", name: "Standard Work" },
    unplanned: { tab: "unplannedTab", name: "Unplanned Issues" }
  };
  const modOf = form => FORMS[TRAY_FORMS[form].tab].mod();
  const validEntry = e => !!e && typeof e === "object" && typeof e.id === "string" && !!TRAY_FORMS[e.form];
  const cutoff = () => Date.now() - TRAY_DAYS * 864e5;

  // This computer's copy of the tray (the database's, for Lead and up).
  let tray = loadTray();
  // Whether the database's tray has come in since the page opened.
  let trayLoaded = false;
  // The tray form each of this computer's own forms is saved to, per account.
  const LINK_PREFIX = "pk030_tray_link:";
  function loadTray() {
    try {
      const entries = JSON.parse(localStorage.getItem(TRAY_KEY));
      if (Array.isArray(entries)) {
        const keep = entries.filter(e => validEntry(e) && !(e.createdAt < cutoff()));
        if (keep.length !== entries.length) localStorage.setItem(TRAY_KEY, JSON.stringify(keep));
        return keep;
      }
    } catch { /* none kept */ }
    return [];
  }
  function saveTray() {
    try { localStorage.setItem(TRAY_KEY, JSON.stringify(tray)); } catch { /* kept for this visit */ }
  }
  // Sign-out, or an account without the shared data.
  function clearTray() {
    tray = [];
    trayLoaded = false;
    try {
      localStorage.removeItem(TRAY_KEY);
      Object.keys(localStorage).filter(k => k.startsWith(LINK_PREFIX)).forEach(k => localStorage.removeItem(k));
    } catch { /* nothing kept */ }
  }
  const entryById = id => tray.find(e => e.id === id);
  // The database's tray, live. Entries past 30 days are deleted.
  function onTray(entries) {
    const keep = [];
    entries.filter(validEntry).forEach(e => {
      if (e.createdAt < cutoff()) CloudSync.deleteTray(e.id); else keep.push(e);
    });
    // The entry open in a form keeps what's been typed since (it's saved
    // shortly).
    if (pending) {
      const e = keep.find(x => x.id === pending.id);
      if (e) e.data = pending.data;
    }
    tray = keep;
    saveTray();
    // The first time: forms already filled in on this computer go to the
    // tray too.
    if (!trayLoaded) {
      trayLoaded = true;
      Object.entries(TRAY_FORMS).forEach(([form, t]) => {
        try { if (modOf(form).hasEntries()) typedSaved(t.tab, modOf(form).collect()); } catch { /* left as it is */ }
      });
    }
    if (!el("eosTab").classList.contains("hidden")) render();
  }
  // Changes one entry here and in the database.
  function updateEntry(e, fields) {
    Object.assign(e, fields);
    saveTray();
    CloudSync.updateTray(e.id, fields);
  }

  // Lead and up (and this computer's own copy without a database) have a tray.
  const trayAvailable = () => localOnly || hasDatabaseAccess();

  // ---- The forms typed in the hub: signed in with the database (Lead and
  // up), a filled-in Bulk Calculations, Standard Work or Unplanned Issue is
  // saved to the account's tray as one tray form, which follows what's typed.
  // Its Clear starts the next one. One taken off the tray stays off until then.
  const sharedTray = () => !localOnly && hasDatabaseAccess() && !!currentUser;
  const TAB_FORM = Object.fromEntries(Object.entries(TRAY_FORMS).map(([form, t]) => [t.tab, form]));
  const linkKey = form => `${LINK_PREFIX}${currentUser}:${form}`;
  function linkOf(form) {
    try { return localStorage.getItem(linkKey(form)) || null; } catch { return null; }
  }
  function setLink(form, id) {
    try {
      if (id) localStorage.setItem(linkKey(form), id); else localStorage.removeItem(linkKey(form));
    } catch { /* for this visit */ }
  }
  function typedSaved(tabId, data) {
    const form = TAB_FORM[tabId];
    // Only once the database's tray is in (this computer's copy may be out
    // of date).
    if (!form || !sharedTray() || !trayLoaded || editing?.tab === tabId) return;
    const mod = modOf(form);
    const id = linkOf(form);
    if (!mod.hasEntries()) {
      if (id) setLink(form, null);
      return;
    }
    if (id) {
      const e = entryById(id);
      // Not in the tray: taken off it (or not come in yet).
      if (!e || canonical(e.data) === canonical(data)) return;
      updateEntry(e, { data });
    } else {
      const newId = CloudSync.addTray(form, data);
      if (!newId) return;
      setLink(form, newId);
      const e = { id: newId, form, data, createdAt: Date.now(), updatedAt: null, printedAt: null, printCount: 0,
        signed: null, source: "hub", username: currentUser };
      tray.push(e);
      saveTray();
      logActivity("Saved to the Print Tray", [TRAY_FORMS[form].name, summaryOf(e)].filter(Boolean).join(": "));
    }
    if (!el("eosTab").classList.contains("hidden")) render();
  }
  onFormDraftSaved(typedSaved);

  // Days and times, as the tray shows them.
  const dayKey = ms => todayISO(new Date(ms));
  function dayLabel(key) {
    const [y, m, d] = key.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const short = `${date.toLocaleDateString("en-US", { weekday: "short" })} ${formatDateMMDDYY(key).slice(0, 5)}`;
    if (key === todayISO()) return `Today · ${short}`;
    if (key === todayISO(new Date(Date.now() - 864e5))) return `Yesterday · ${short}`;
    return short;
  }
  const timeLabel = ms => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const summaryOf = e => {
    try { return modOf(e.form).traySummary(e.data) || ""; } catch { return ""; }
  };

  // The sub-tab shown: All, one form, or Typed here.
  const SUBTABS = ["all", ...Object.keys(TRAY_FORMS), "typed"];
  let subtab = "all";
  try { if (SUBTABS.includes(localStorage.getItem(SUBTAB_KEY))) subtab = localStorage.getItem(SUBTAB_KEY); } catch { /* All */ }
  const currentSub = () => (trayAvailable() ? subtab : "typed");
  function setCount(key, n) {
    const badge = document.querySelector(`[data-tray-count="${key}"]`);
    if (badge) badge.textContent = n ? String(n) : "";
  }

  // In the chosen sub-tab, newest first.
  const inSub = (sub = currentSub()) => tray.filter(e => sub === "all" || e.form === sub)
    .sort((a, b) => b.createdAt - a.createdAt);
  const isNew = e => !e.printedAt;

  function renderTray() {
    const sub = currentSub();
    if (sub === "typed") return;
    const entries = inSub(sub);
    const days = [];
    entries.forEach(e => {
      const key = dayKey(e.createdAt);
      if (days.at(-1)?.key !== key) days.push({ key, entries: [] });
      days.at(-1).entries.push(e);
    });
    el("trayList").innerHTML = days.map(day => `
      <section class="tray-day" data-day="${day.key}">
        <h3 class="tray-day-head">${escapeHtml(dayLabel(day.key))}<span class="muted">${day.entries.length} form${day.entries.length === 1 ? "" : "s"}</span></h3>
        <ul class="tray-items">${day.entries.map(e => {
          const t = TRAY_FORMS[e.form];
          const f = formInfo(t.tab);
          const summary = summaryOf(e);
          const printed = e.printedAt
            ? `<span class="eos-status printed">Printed ${escapeHtml(timeLabel(e.printedAt))}${e.printCount > 1 ? ` ×${e.printCount}` : ""}</span>`
            : `<span class="eos-status new">New</span>`;
          const signed = e.signed?.initials ? `<span class="eos-status signed" title="Signed ${escapeHtml(e.signed.date ?? "")}">Signed ${escapeHtml(e.signed.initials)}</span>` : "";
          return `<li class="tray-row" data-tray="${escapeHtml(e.id)}">
            <span class="eos-icon"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${f.icon}</svg></span>
            <span class="eos-name"><strong>${escapeHtml(t.name)}</strong><small>${escapeHtml([timeLabel(e.createdAt), summary].filter(Boolean).join(" · "))}</small></span>
            <span class="tray-marks">${printed}${signed}</span>
            <span class="eos-tools">
              <button type="button" data-tray-open>Open</button>
              <button type="button" data-tray-print>${e.printedAt ? "Print again" : "Print"}</button>
              <button type="button" class="icon-close" data-tray-remove aria-label="Remove ${escapeHtml(t.name)} (${escapeHtml(timeLabel(e.createdAt))}) from the Print Tray" title="Remove from the tray">✕</button>
            </span>
          </li>`;
        }).join("")}</ul>
      </section>`).join("");
    const name = sub === "all" ? "forms" : TRAY_FORMS[sub].name;
    el("trayNone").textContent = `No ${name} in the tray in the last ${TRAY_DAYS} days. Fill one in here while signed in, or tell Claude which form to fill in and the numbers: it reads them back to you, then the form shows up here.`;
    el("trayNone").classList.toggle("hidden", entries.length > 0);
    const fresh = entries.filter(isNew).length;
    el("trayPrintBtn").textContent = fresh ? `Print new (${fresh})` : "Print new";
    el("trayPrintBtn").disabled = fresh === 0;
    const toSign = tray.filter(e => isNew(e) && !e.signed).length;
    el("traySignBtn").textContent = toSign ? `Sign all (${toSign})` : "Sign all";
    el("traySignBtn").disabled = toSign === 0;
  }

  function render() {
    const available = trayAvailable();
    const sub = currentSub();
    document.querySelectorAll("[data-tray-tab]").forEach(b => {
      const key = b.dataset.trayTab;
      const can = key === "typed" || (available && (key === "all" || canOpen(TRAY_FORMS[key].tab)));
      b.classList.toggle("hidden", !can);
      b.classList.toggle("active", key === sub);
      b.setAttribute("aria-selected", String(key === sub));
    });
    // With only Typed here, no sub-tabs.
    document.querySelector(".tray-tabs").classList.toggle("hidden", !available);
    const typed = sub === "typed";
    el("trayPanel").classList.toggle("hidden", typed);
    el("trayActions").classList.toggle("hidden", typed);
    el("trayIntro").classList.toggle("hidden", typed);
    el("eosPanel").classList.toggle("hidden", !typed);
    el("eosActions").classList.toggle("hidden", !typed);
    el("eosIntro").classList.toggle("hidden", !typed);
    el("trayInitials").value = initialsSetting();
    setCount("all", tray.filter(isNew).length);
    Object.keys(TRAY_FORMS).forEach(form => setCount(form, tray.filter(e => e.form === form && isNew(e)).length));
    renderTyped();
    renderTray();
  }

  document.querySelectorAll("[data-tray-tab]").forEach(b => b.addEventListener("click", () => {
    subtab = b.dataset.trayTab;
    try { localStorage.setItem(SUBTAB_KEY, subtab); } catch { /* for this visit */ }
    el("eosMsg").textContent = "";
    render();
  }));

  // The initials Sign all uses: set once, per account, on this computer.
  const initialsKey = () => `pk030_sign_initials:${currentUser || "local"}`;
  function initialsSetting() {
    try { return localStorage.getItem(initialsKey()) || ""; } catch { return ""; }
  }
  el("trayInitials").addEventListener("input", e => {
    const v = e.target.value.toUpperCase().replace(/[^A-Z.\-]/g, "").slice(0, 6);
    if (v !== e.target.value) e.target.value = v;
    try {
      if (v) localStorage.setItem(initialsKey(), v); else localStorage.removeItem(initialsKey());
    } catch { /* for this visit only */ }
  });

  // Sign all: the initials and today's date on every form not printed yet
  // (and not signed yet). Only ever from this button.
  el("traySignBtn").addEventListener("click", () => {
    const initials = initialsSetting();
    if (!initials) {
      showMsg("eosMsg", "Type your initials first (under the tabs); they're saved for next time.", false);
      el("trayInitials").focus();
      return;
    }
    const entries = tray.filter(e => isNew(e) && !e.signed);
    if (!entries.length) return;
    const date = formatDateMMDDYY(todayISO());
    if (!confirm(`Sign ${entries.length} form${entries.length === 1 ? "" : "s"} with ${initials} and today's date (${date})?`)) return;
    entries.forEach(e => updateEntry(e, {
      data: modOf(e.form).signData(e.data, initials, date),
      signed: { initials, date, at: Date.now() }
    }));
    logActivity("Signed the Print Tray", `${entries.length} form${entries.length === 1 ? "" : "s"} as ${initials}`);
    showMsg("eosMsg", `Signed ${entries.length} form${entries.length === 1 ? "" : "s"} with ${initials} and ${date}.`);
    render();
  });

  el("trayList").addEventListener("click", e => {
    const row = e.target.closest("[data-tray]");
    const entry = row && entryById(row.dataset.tray);
    if (!entry) return;
    if (e.target.closest("[data-tray-open]")) openEntry(entry.id);
    else if (e.target.closest("[data-tray-print]")) printTray([entry.id]);
    else if (e.target.closest("[data-tray-remove]")) {
      if (!confirm(`Remove this ${TRAY_FORMS[entry.form].name} form (${dayLabel(dayKey(entry.createdAt))}, ${timeLabel(entry.createdAt)}) from the Print Tray?`)) return;
      tray = tray.filter(x => x !== entry);
      saveTray();
      CloudSync.deleteTray(entry.id);
      logActivity("Removed from the Print Tray", `${TRAY_FORMS[entry.form].name}${summaryOf(entry) ? `: ${summaryOf(entry)}` : ""}`);
      render();
    }
  });

  // ---- Opening a tray form: the hub's own form shows it, and what's changed
  // there saves back to the entry (shortly after, and when leaving). The
  // form's own draft is put back afterwards.

  let editing = null; // { id, form, tab, stash }
  let pending = null; // { id, data }: typed, not yet sent to the database
  let pendingTimer = null;
  const editingTab = () => editing?.tab ?? null;

  // The same content, whatever order its keys are in.
  const canonical = v => (Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
    : v && typeof v === "object" ? `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`
    : JSON.stringify(v ?? null));
  function saveEdit(data) {
    if (!editing) return;
    const e = entryById(editing.id);
    if (e && canonical(e.data) === canonical(data)) return;
    if (e) {
      e.data = data;
      saveTray();
    }
    pending = { id: editing.id, data };
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(sendPending, 500);
  }
  function sendPending() {
    clearTimeout(pendingTimer);
    pendingTimer = null;
    if (pending && entryById(pending.id)) CloudSync.updateTray(pending.id, { data: pending.data });
    pending = null;
  }
  addEventListener("pagehide", sendPending);

  function openEntry(id) {
    const e = entryById(id);
    if (!e) return;
    endEdit();
    const tab = TRAY_FORMS[e.form].tab;
    const mod = modOf(e.form);
    flushFormDraft(tab);
    editing = { id, form: e.form, tab, stash: mod.collect() };
    mod.load(e.data);
    formDraftRedirect(tab, saveEdit);
    el("trayEditText").innerHTML = `<strong>Print Tray form</strong> · ${escapeHtml(TRAY_FORMS[e.form].name)}, ${escapeHtml(dayLabel(dayKey(e.createdAt)))} ${escapeHtml(timeLabel(e.createdAt))}. Changes save to it; your own ${escapeHtml(formInfo(tab).name)} comes back when you leave.`;
    el(tab).prepend(el("trayEditBar"));
    el("trayEditBar").classList.remove("hidden");
    showView(tab);
    window.scrollTo(0, 0);
  }
  function endEdit() {
    if (!editing) return;
    const { id, tab, form, stash } = editing;
    flushFormDraft(tab);
    sendPending();
    formDraftRedirect(tab, null);
    editing = null;
    // When the tray form opened is this computer's own, the form keeps what
    // was changed in it.
    const own = linkOf(form) === id ? entryById(id)?.data : null;
    modOf(form).load(own ?? stash);
    el("trayEditBar").classList.add("hidden");
  }
  el("trayEditBack").addEventListener("click", () => showView("eosTab"));
  // Leaving the form ends it (before the Print Tray redraws).
  window.addEventListener("viewshown", e => {
    if (editing && e.detail !== editing.tab) endEdit();
  });

  // ---- Printing tray forms: each one's pages, made from its form's own print
  // copy with the entry loaded (the form is then put back as it was).

  let trayPrinting = null; // { ids, marked }: the print job under way
  let editPrinted = false; // the open tray form, printed from its form, marked
  function removeCopies() {
    document.querySelectorAll(".tray-copy").forEach(c => c.remove());
  }
  function makeCopies(ids) {
    removeCopies();
    const made = [];
    ids.forEach((id, n) => {
      const e = entryById(id);
      if (!e) return;
      const f = FORMS[TRAY_FORMS[e.form].tab];
      const mod = f.mod();
      const back = mod.collect();
      mod.load(e.data);
      if (mod.hasEntries()) {
        f.build?.();
        const src = el(f.copy);
        // Its ids (and what refers to them) made unique to this copy.
        let html = src.outerHTML;
        [src, ...src.querySelectorAll("[id]")].map(x => x.id).filter(Boolean).forEach(old => {
          const id2 = `${old}-tray${n}`;
          html = html.split(`id="${old}"`).join(`id="${id2}"`).split(`url(#${old})`).join(`url(#${id2})`).split(`"#${old}"`).join(`"#${id2}"`);
        });
        const t = document.createElement("template");
        t.innerHTML = html;
        const copy = t.content.firstElementChild;
        copy.classList.add("eos-on", "tray-copy");
        document.body.append(copy);
        made.push(id);
      }
      mod.load(back);
    });
    return made;
  }
  // The new ones in the sub-tab shown, oldest first.
  const newIds = () => inSub().filter(isNew).reverse().map(e => e.id);

  function printTray(ids) {
    const made = makeCopies(ids);
    if (!made.length) {
      removeCopies();
      showMsg("eosMsg", "Nothing to print: those forms are empty.", false);
      return;
    }
    trayPrinting = { ids: made, marked: false };
    const skipped = ids.length - made.length;
    showMsg("eosMsg", `Printing ${made.length} form${made.length === 1 ? "" : "s"}.${skipped ? ` Skipped ${skipped} empty.` : ""}`);
    // A moment for the copies' images, then print.
    setTimeout(() => window.print(), 300);
  }
  el("trayPrintBtn").addEventListener("click", () => {
    const ids = newIds();
    if (ids.length) printTray(ids);
  });
  // The browser can't tell whether the print went ahead, so printing marks
  // them printed straight away; the message after it can undo that.
  let lastPrinted = []; // [{ id, printedAt, printCount }] as they were before
  function markPrinted(ids) {
    const at = Date.now();
    lastPrinted = [];
    ids.map(entryById).filter(Boolean).forEach(e => {
      lastPrinted.push({ id: e.id, printedAt: e.printedAt ?? null, printCount: e.printCount || 0 });
      updateEntry(e, { printedAt: at, printCount: (e.printCount || 0) + 1 });
    });
  }
  function afterTrayPrint() {
    const n = lastPrinted.length;
    if (!n) return;
    el("eosMsg").className = "form-msg hint-ok";
    el("eosMsg").innerHTML = `Marked ${n} form${n === 1 ? "" : "s"} printed. `
      + `<button type="button" class="link-btn" id="trayUnprintBtn">Didn't print? Mark ${n === 1 ? "it" : "them"} as before</button>`;
  }
  el("eosMsg").addEventListener("click", e => {
    if (!e.target.closest("#trayUnprintBtn")) return;
    lastPrinted.forEach(({ id, printedAt, printCount }) => {
      const entry = entryById(id);
      if (entry) updateEntry(entry, { printedAt, printCount });
    });
    lastPrinted = [];
    showMsg("eosMsg", "Put back as before printing.");
    render();
  });
  const describe = ids => ids.map(entryById).filter(Boolean)
    .map(e => [TRAY_FORMS[e.form].name, summaryOf(e)].filter(Boolean).join(": ")).join("; ").slice(0, 300);

  // Printing from this tab (the buttons, Ctrl+P or the browser menu): in the
  // tray, the forms chosen (Ctrl+P: the new ones in the sub-tab shown); in
  // Typed here, the filled-in forms. With nothing to print, a note saying so.
  window.addEventListener("beforeprint", () => {
    // A tray form printed from its own form is marked printed too.
    if (editing && !el(editing.tab).classList.contains("hidden")) {
      flushFormDraft(editing.tab);
      const e = entryById(editing.id);
      if (e && !editPrinted && modOf(e.form).hasEntries()) markPrinted([e.id]);
      editPrinted = true;
      return;
    }
    // This computer's own form, printed from its tab: its tray form is marked
    // printed too.
    const ownTab = Object.keys(TAB_FORM).find(t => !el(t).classList.contains("hidden"));
    if (ownTab) {
      if (sharedTray() && !editPrinted) {
        flushFormDraft(ownTab);
        const e = entryById(linkOf(TAB_FORM[ownTab]) ?? "");
        if (e && modOf(e.form).hasEntries()) markPrinted([e.id]);
        editPrinted = true;
      }
      return;
    }
    if (el("eosTab").classList.contains("hidden")) return;
    if (currentSub() !== "typed") {
      if (!trayPrinting) trayPrinting = { ids: makeCopies(newIds()), marked: false };
      const { ids } = trayPrinting;
      if (ids.length) {
        document.body.dataset.print = "endOfShift";
        // Once per print job, however often the browser says it's printing.
        if (!trayPrinting.marked) {
          trayPrinting.marked = true;
          logActivity("Printed the Print Tray", describe(ids));
          markPrinted(ids);
        }
      } else {
        trayPrinting = null;
        document.body.dataset.print = "blocked";
        el("printBlocked").innerHTML = "<h1>Nothing printed</h1><p>There's nothing new in the Print Tray.</p>";
      }
      return;
    }
    if (prepare().length) {
      document.body.dataset.print = "endOfShift";
      logActivity("Printed the Print Tray", summary());
    } else {
      document.body.dataset.print = "blocked";
      el("printBlocked").innerHTML = "<h1>Nothing printed</h1><p>The forms on the Print Tray are empty.</p>";
    }
  });
  window.addEventListener("afterprint", () => {
    editPrinted = false;
    document.querySelectorAll(".eos-on").forEach(c => c.classList.remove("eos-on"));
    removeCopies();
    if (trayPrinting) {
      trayPrinting = null;
      if (!el("eosTab").classList.contains("hidden")) {
        render();
        afterTrayPrint();
      }
    }
  });

  onViewShown("eosTab", render);
  render();
  return { render, summary, FORMS, DEFAULT, TRAY_FORMS, onTray, clearTray, editingTab, openEntry, entries: () => tray };
})();
