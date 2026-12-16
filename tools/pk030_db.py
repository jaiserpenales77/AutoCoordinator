#!/usr/bin/env python3
"""Adds entries to the Packaging Lead Hub's Stored Data, the way a Lead would.

Signs in as the account in PK030_USERNAME / PK030_PASSWORD (Firebase Auth,
username@pk030.local), reads pk030/storedData, adds only the entries that
aren't stored yet (add never changes or removes one), writes one Activity Log
entry per entry added, then reads the data back to confirm. Standard library
only.

  python3 tools/pk030_db.py show fgItems            # or bulkItems / lineRates / cottonItems / desiccantItems / allergenItems
  python3 tools/pk030_db.py add entries.json --dry-run
  python3 tools/pk030_db.py add entries.json
  python3 tools/pk030_db.py tray forms.json --dry-run   # the read-back; nothing saved
  python3 tools/pk030_db.py tray forms.json             # into the account's Print Tray
  python3 tools/pk030_db.py tray-list                   # what's in it (30 days)
  python3 tools/pk030_db.py remove desiccantItems HL000360 --dry-run   # cotton / desiccant / allergen only

entries.json uses the app's Stored Data export format (any part may be left
out):
  {"fgItems":   [{"item": "2676", "count": 180}],
   "items":     [{"item": "BU001565", "pieceWt": 1781}],
   "lineRates": [{"line": "10", "fgItem": "2676", "fullHour": 3000,
                  "lunch": 1500, "break": null}],
   "cotton":    [{"item": "2741", "cotton": "Yes"}],
   "desiccant": [{"item": "1717", "desiccant": "Yes"}],
   "allergen":  [{"item": "1717", "allergen": "M"}]}
(Cotton, desiccant and allergen need an Admin or Owner account: the
database refuses them from a Lead. An allergen needs its code.)

forms.json (the Print Tray: forms filled in from what the lead says; a list,
or {"forms": [...]}, or one form):
  {"form": "bulkCalc", "bulkItem": "BU001565", "bags": [42, 38.5, {"kg": 12.3, "tare": "Blue Tote"}]}
      Each bag's weight in kg (tare: Grey Tote unless "tare" says otherwise,
      for the form or a bag: Big Blue Pallet, Small Blue Pallet, Grey Tote,
      Blue Tote). The piece weight is Stored Data's; for an item without one,
      "pieceWt" (mg) as the lead gives it, else it stops and says to ask.
  {"form": "standardWork", "quality": "Caps loose on line 10", "maintenance": "none"}
      An issue's text ticks its box with the text as the comment; "none" (or
      left out) marks it N/A.
  {"form": "unplanned", "line": "10", "reason": "Short on bottles",
   "items": [{"part": "BTL123", "qty": 2000, "perContainer": 250}]}
      Part No., Total Qty. Required and Qty per Container for each component
      (the form works out the containers); the line and the reason go in
      Comments. Optional "type": "Unplanned Issue" or "Unplanned Issue to
      Work Order".
The read-back (--dry-run) runs the forms' own math; read it to the lead and
save only once they confirm. Nothing is ever signed here: initials and dates
go on with the hub's Sign all button.

The password and the sign-in token are never printed. For testing against the
Firestore emulator, set PK030_EMULATOR=host:port (and PK030_PROJECT); sign-in
is then skipped.
"""
import json
import math
import os
import random
import re
import string
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import base64

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMAIN = "pk030.local"
EMULATOR = os.environ.get("PK030_EMULATOR", "")
PROJECT = os.environ.get("PK030_PROJECT", "demo-pk030" if EMULATOR else "jde-schedule-database")
DB = f"projects/{PROJECT}/databases/(default)"
BASE = (f"http://{EMULATOR}" if EMULATOR else "https://firestore.googleapis.com") + f"/v1/{DB}/documents"

# Field: (label for messages, Activity Log action, unit).
FIELDS = {"fgItems": ("FG items", "Added an FG item", ""),
          "bulkItems": ("bulk items", "Added a bulk item", " mg"),
          "lineRates": ("line rates", "Added a line rate", ""),
          "cottonItems": ("cotton", "Added cotton", ""),
          "desiccantItems": ("desiccant", "Added desiccant", ""),
          "allergenItems": ("allergen", "Added allergen", "")}


class Fail(Exception):
    pass


def http(method, url, body=None, token=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    # The emulator is local; real calls go through the environment's proxy.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({})) if EMULATOR else urllib.request.build_opener()
    try:
        with opener.open(req, timeout=30) as res:
            return json.loads(res.read() or b"{}")
    except urllib.error.HTTPError as err:
        try:
            msg = json.loads(err.read()).get("error", {})
            msg = msg.get("message") if isinstance(msg, dict) else msg
        except Exception:
            msg = err.reason
        raise Fail(f"{method} {url.split('?')[0].split('/v1/')[-1]} failed: {err.code} {msg}") from None
    except urllib.error.URLError as err:
        raise Fail(f"Can't reach {urllib.parse.urlparse(url).netloc}: {err.reason}. "
                   "The environment's network policy may need to allow it.") from None


def api_key():
    text = open(os.path.join(ROOT, "cloud-sync.js"), encoding="utf-8").read()
    match = re.search(r'apiKey:\s*"([^"]+)"', text)
    if not match:
        raise Fail("Couldn't find the web API key in cloud-sync.js.")
    return match.group(1)


def sign_in():
    """Returns (token, uid, username)."""
    username = os.environ.get("PK030_USERNAME", "").strip().lower()
    password = os.environ.get("PK030_PASSWORD", "")
    if not username or (not password and not EMULATOR):
        raise Fail("Set PK030_USERNAME and PK030_PASSWORD in the environment settings "
                   "(a new session picks them up).")
    if EMULATOR:
        uid = "u-" + username
        claims = {"iss": f"https://securetoken.google.com/{PROJECT}", "aud": PROJECT, "sub": uid,
                  "user_id": uid, "email": f"{username}@{DOMAIN}", "iat": int(time.time()),
                  "exp": int(time.time()) + 3600, "auth_time": int(time.time()),
                  "firebase": {"sign_in_provider": "password", "identities": {}}}
        enc = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
        return f"{enc({'alg': 'none', 'typ': 'JWT'})}.{enc(claims)}.", uid, username
    try:
        res = http("POST", "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + api_key(),
                   {"email": f"{username}@{DOMAIN}", "password": password, "returnSecureToken": True})
    except Fail as err:
        if "INVALID_LOGIN_CREDENTIALS" in str(err) or "INVALID_PASSWORD" in str(err) or "EMAIL_NOT_FOUND" in str(err):
            raise Fail(f"Sign-in refused for {username}: wrong username or password.") from None
        raise
    return res["idToken"], res["localId"], username


# --- Firestore values

def decode(v):
    if "mapValue" in v:
        return {k: decode(x) for k, x in v["mapValue"].get("fields", {}).items()}
    if "arrayValue" in v:
        return [decode(x) for x in v["arrayValue"].get("values", [])]
    if "timestampValue" in v:
        return v["timestampValue"]
    if "integerValue" in v:
        return int(v["integerValue"])
    if "doubleValue" in v:
        return float(v["doubleValue"])
    if "nullValue" in v:
        return None
    if "stringValue" in v:
        return v["stringValue"]
    if "booleanValue" in v:
        return v["booleanValue"]
    return v


def encode(x):
    if x is None:
        return {"nullValue": None}
    if isinstance(x, bool):
        return {"booleanValue": x}
    if isinstance(x, int) or (isinstance(x, float) and x.is_integer()):
        return {"integerValue": str(int(x))}
    if isinstance(x, float):
        return {"doubleValue": x}
    if isinstance(x, dict):
        return {"mapValue": {"fields": {k: encode(v) for k, v in x.items()}}}
    if isinstance(x, (list, tuple)):
        return {"arrayValue": {"values": [encode(v) for v in x]}}
    return {"stringValue": str(x)}


def field_path(field, key):
    return f"{field}.`" + key.replace("\\", "\\\\").replace("`", "\\`") + "`"


def read_stored(token):
    try:
        doc = http("GET", f"{BASE}/pk030/storedData", token=token)
    except Fail as err:
        if " 404 " in str(err):
            return {}
        raise
    return {k: decode(v) for k, v in doc.get("fields", {}).items()}


# --- Entries (normalised the way the app does)

def number(v, what, allow_none=False, allow_zero=False):
    if v is None or v == "":
        if allow_none:
            return None
        raise Fail(f"{what} is missing.")
    try:
        n = float(v)
    except (TypeError, ValueError):
        raise Fail(f"{what} isn't a number: {v!r}") from None
    if n != n or n in (float("inf"), float("-inf")) or n < 0 or (n == 0 and not allow_zero):
        raise Fail(f"{what} must be {'0 or more' if allow_zero else 'more than 0'}: {v!r}")
    return int(n) if n.is_integer() else n


def norm_item(s):
    return str(s or "").strip().upper()


def norm_line(s):
    return " ".join(str(s or "").split()).upper()


def wanted_entries(data):
    """{field: {key: value}} from an export-format file."""
    out = {f: {} for f in FIELDS}
    for i in data.get("fgItems", []):
        key = norm_item(i.get("item"))
        if not key:
            raise Fail(f"FG item without a name: {i}")
        out["fgItems"][key] = number(i.get("count"), f"Count for {key}")
    for i in data.get("items", data.get("bulkItems", [])):
        key = norm_item(i.get("item"))
        if not key:
            raise Fail(f"Bulk item without a name: {i}")
        out["bulkItems"][key] = number(i.get("pieceWt"), f"Piece weight for {key}")
    for r in data.get("lineRates", []):
        line, fg = norm_line(r.get("line")), norm_item(r.get("fgItem"))
        if not line or not fg or "|" in line + fg:
            raise Fail(f"Line rate needs a line and an FG item, without '|': {r}")
        key = f"{line}|{fg}"
        out["lineRates"][key] = {"fullHour": number(r.get("fullHour"), f"Full Hour for {key}", allow_zero=True),
                                 "lunch": number(r.get("lunch"), f"Lunch for {key}", True, True),
                                 "break": number(r.get("break"), f"Break for {key}", True, True)}
    for i in data.get("cotton", []):
        key = norm_item(i.get("item"))
        cotton = " ".join(str(i.get("cotton") or "").split()) or "Yes"
        if not key:
            raise Fail(f"Cotton without an FG item: {i}")
        if cotton.upper() in ("N", "NO", "0", "-", "FALSE", "NONE"):
            raise Fail(f"Cotton for {key} says none ({cotton!r}): leave the item out instead.")
        out["cottonItems"][key] = cotton[:40]
    for i in data.get("desiccant", []):
        key = norm_item(i.get("item"))
        desiccant = " ".join(str(i.get("desiccant") or "").split()) or "Yes"
        if not key:
            raise Fail(f"Desiccant without an FG item: {i}")
        if desiccant.upper() in ("N", "NO", "0", "-", "FALSE", "NONE"):
            raise Fail(f"Desiccant for {key} says none ({desiccant!r}): leave the item out instead.")
        out["desiccantItems"][key] = desiccant[:40]
    for i in data.get("allergen", []):
        key = norm_item(i.get("item"))
        allergen = " ".join(str(i.get("allergen") or "").split()).upper()
        if not key:
            raise Fail(f"Allergen without an FG item: {i}")
        if not allergen or allergen in ("N", "NO", "0", "-", "FALSE", "NONE"):
            raise Fail(f"Allergen for {key} is empty or none ({allergen!r}): leave the item out instead.")
        out["allergenItems"][key] = allergen[:40]
    return out


def fmt(n):
    if n is None:
        return "—"
    return f"{n:,}" if isinstance(n, int) else f"{n:,.3f}".rstrip("0").rstrip(".")


def describe(field, key, value):
    """The Activity Log detail, as the app writes it."""
    if field == "lineRates":
        line, fg = key.split("|", 1)
        return (f"Line {line}, FG {fg}: full hour {fmt(value['fullHour'])}, "
                f"lunch {fmt(value['lunch'])}, break {fmt(value['break'])}")
    return f"{key}: {value}{FIELDS[field][2]}"


def same(a, b):
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    if isinstance(a, str) or isinstance(b, str):
        return str(a).strip().upper() == str(b).strip().upper()
    return a == b if a is None or b is None else float(a) == float(b)


# --- Commands

def show(field):
    if field not in FIELDS:
        raise Fail(f"Pick one of: {', '.join(FIELDS)}")
    token, _, username = sign_in()
    print(json.dumps(read_stored(token).get(field, {}), indent=2, sort_keys=True, ensure_ascii=False))
    print(f"(read as {username})", file=sys.stderr)


def add(path, dry_run):
    with open(path, encoding="utf-8") as f:
        wanted = wanted_entries(json.load(f))
    token, uid, username = sign_in()
    stored = read_stored(token)
    plan = {f: {"add": {}, "same": [], "differs": {}} for f in FIELDS}
    for field, entries in wanted.items():
        have = stored.get(field, {})
        for key, value in entries.items():
            if key not in have:
                plan[field]["add"][key] = value
            elif same(have[key], value):
                plan[field]["same"].append(key)
            else:
                plan[field]["differs"][key] = (have[key], value)

    adds = [(f, k, v) for f in FIELDS for k, v in plan[f]["add"].items()]
    if adds and not dry_run:
        mask = "&".join("updateMask.fieldPaths=" + urllib.parse.quote(field_path(f, k)) for f, k, _ in adds)
        fields = {}
        for f, k, v in adds:
            fields.setdefault(f, {})[k] = v
        try:
            http("PATCH", f"{BASE}/pk030/storedData?{mask}",
                 {"fields": {f: encode(entries) for f, entries in fields.items()}}, token)
        except Fail as err:
            if " 403 " in str(err):
                raise Fail(f"The database refused the change for {username}: the account must be a Lead "
                           "(or Admin/Owner) in the app's Admin tab (cotton, desiccant and allergen: an Admin or Owner), and someone may "
                           "have stored one of these in the meantime. Nothing was changed.") from None
            raise
        # One Activity Log entry per entry added, timed by the server.
        writes = []
        for f, k, v in adds:
            doc_id = "".join(random.choices(string.ascii_letters + string.digits, k=20))
            writes.append({"update": {"name": f"{DB}/documents/pk030-activity/{doc_id}",
                                      "fields": {"uid": encode(uid), "username": encode(username),
                                                 "action": encode(FIELDS[f][1]),
                                                 "detail": encode(describe(f, k, v)[:300])}},
                           "currentDocument": {"exists": False},
                           "updateTransforms": [{"fieldPath": "at", "setToServerValue": "REQUEST_TIME"}]})
        try:
            for i in range(0, len(writes), 400):
                http("POST", f"{BASE}:commit", {"writes": writes[i:i + 400]}, token)
        except Fail as err:
            print(f"Warning: added the entries, but couldn't write the Activity Log: {err}", file=sys.stderr)
        after = read_stored(token)
        missing = [k for f, k, v in adds if not same(after.get(f, {}).get(k), v)]
        if missing:
            raise Fail(f"Read back after saving, these aren't as expected: {', '.join(missing)}")

    print(f"{'DRY RUN (nothing saved)' if dry_run else 'Saved'} as {username}:")
    for field, p in plan.items():
        if not (p["add"] or p["same"] or p["differs"]):
            continue
        label = FIELDS[field][0]
        print(f"\n{label[0].upper() + label[1:]}:")
        for key, value in p["add"].items():
            print(f"  {'would add' if dry_run else 'added'}    {describe(field, key, value)}")
        for key in p["same"]:
            print(f"  already stored (same)  {key}")
        for key, (have, value) in p["differs"].items():
            print(f"  NOT CHANGED, stored value differs  {key}: stored {have}, file {value}")
    print(f"\n{len(adds)} to add, {sum(len(p['same']) for p in plan.values())} already stored, "
          f"{sum(len(p['differs']) for p in plan.values())} stored with a different value (left alone).")


# --- Print Tray

TRAY = "pk030-print-tray"
TRAY_DAYS = 30
TRAY_NAMES = {"bulkCalc": "Bulk Calculations", "standardWork": "Standard Work", "unplanned": "Unplanned Issues"}
# The Bulk Calculator's tares, in its order (the form stores the index).
TARES = [("Big Blue Pallet", 23.9), ("Small Blue Pallet", 18.5), ("Grey Tote", 17.5), ("Blue Tote", 16.9)]
DEFAULT_TARE = 2
UP_TYPES = ["Unplanned Issue", "Unplanned Issue to Work Order"]
UP_ROWS = 10
NONE_WORDS = ("", "NONE", "NO", "NA", "N/A", "N.A.", "NOTHING", "NO ISSUES", "-")


def js_round(x):
    """Math.round, as the hub's forms use it."""
    return math.floor(x + 0.5)


def typed(n):
    """A number as it would be typed in a box: 42, 38.5."""
    return str(int(n)) if float(n).is_integer() else repr(float(n))


def fmt_qty(n):
    """The Unplanned Issue form's numbers: 2,000 / 2,000.5 (at most 3 decimals)."""
    n = round(float(n), 3)
    return f"{int(n):,}" if n.is_integer() else f"{n:,.3f}".rstrip("0").rstrip(".")


def num(v, what, allow_none=False):
    """number(), taking "2,000" as typed."""
    return number(v.replace(",", "").strip() if isinstance(v, str) else v, what, allow_none)


def tare_index(name, where):
    if name is None or str(name).strip() == "":
        return DEFAULT_TARE
    key = " ".join(str(name).lower().replace("gray", "grey").split())
    for i, (tname, _) in enumerate(TARES):
        if key in (tname.lower(), tname.lower().replace(" pallet", "").replace(" tote", "")):
            return i
    raise Fail(f"{where}: unknown tare {name!r}. Pick one of: {', '.join(t for t, _ in TARES)}.")


def calc_bulk(bag, tare_kg, piece_wt):
    """The Bulk Calculator's math for one bulk: (net kg, grams, TH, rounded TH)."""
    net = bag - tare_kg
    grams = js_round(net * 1000)
    th = grams / piece_wt
    return net, grams, th, js_round(th)


def wrap(text, width):
    lines, line = [], ""
    for word in text.split():
        if line and len(line) + 1 + len(word) > width:
            lines.append(line)
            line = word
        else:
            line = f"{line} {word}".strip()
    if line:
        lines.append(line)
    return lines


def tray_forms(spec):
    if isinstance(spec, dict) and "forms" in spec:
        spec = spec["forms"]
    if isinstance(spec, dict):
        spec = [spec]
    if not isinstance(spec, list) or not spec:
        raise Fail("The file has no forms.")
    return spec


def build_tray(spec, stored_bulk):
    """[(form, data, read-back lines, summary)] for each form in the file,
    with the data as the hub's form stores it. stored_bulk: Stored Data's
    bulk items (item -> piece weight mg)."""
    out = []
    for n, f in enumerate(tray_forms(spec), 1):
        if not isinstance(f, dict):
            raise Fail(f"Form {n} isn't an object: {f!r}")
        form = f.get("form")
        if form not in TRAY_NAMES:
            raise Fail(f"Form {n}: \"form\" must be one of {', '.join(TRAY_NAMES)} (got {form!r}).")
        where = f"Form {n} ({TRAY_NAMES[form]})"
        if form == "bulkCalc":
            item = norm_item(f.get("bulkItem") or f.get("item"))
            if not item:
                raise Fail(f"{where}: which bulk item?")
            stored = {norm_item(k): v for k, v in (stored_bulk or {}).items()}
            given = num(f.get("pieceWt"), f"{where}: piece weight", allow_none=True)
            if item in stored:
                piece_wt, from_item = float(stored[item]), item
                source = "from Stored Data"
                if given is not None and float(given) != piece_wt:
                    source += f"; not the {fmt(given)} mg given"
            elif given is not None:
                piece_wt, from_item, source = float(given), None, "given (not in Stored Data)"
            else:
                raise Fail(f"NEED_PIECE_WEIGHT {item}: Stored Data has no piece weight for {item}. "
                           "Ask for it (mg), then add \"pieceWt\" to the form.")
            if not piece_wt > 0:
                raise Fail(f"{where}: the piece weight must be more than 0.")
            bags = f.get("bags")
            if not isinstance(bags, list) or not bags:
                raise Fail(f"{where}: no bag weights.")
            form_tare = tare_index(f.get("tare"), where)
            bulks, lines, total = [], [], 0
            for i, b in enumerate(bags, 1):
                kg = b.get("kg", b.get("weight")) if isinstance(b, dict) else b
                kg = num(kg, f"{where}: bag {i}'s weight")
                t = tare_index(b.get("tare"), f"{where}, bag {i}") if isinstance(b, dict) and b.get("tare") else form_tare
                tname, tkg = TARES[t]
                if kg < tkg:
                    raise Fail(f"{where}: bag {i} ({fmt(kg)} kg) weighs less than the {tname} tare ({tkg} kg). Check the weight or the tare.")
                net, grams, th, rounded = calc_bulk(float(kg), tkg, piece_wt)
                total += rounded
                bulks.append({"bag": typed(kg), "tare": str(t)})
                lines.append(f"  Bag {i}: {fmt(kg)} kg on {tname} ({tkg} kg), net {net:.1f} kg, {fmt(rounded)} TH")
            pw = int(piece_wt) if piece_wt.is_integer() else piece_wt
            data = {"item": item, "pieceWt": typed(piece_wt), "fromItem": from_item, "bulks": bulks,
                    "signInitials": "", "signDate": ""}
            head = f"Bulk Calculations: {item}, piece weight {fmt(pw)} mg ({source})"
            lines = [head, *lines, f"  Total: {total:,} TH from {len(bulks)} bag{'s' if len(bulks) != 1 else ''}"]
            summary = f"{item} · {len(bulks)} bag{'s' if len(bulks) != 1 else ''} · {total:,} TH"
        elif form == "standardWork":
            values, checks, lines, parts = {}, {}, ["Standard Work:"], []
            for key, check, note, label in (("quality", "pdQuality", "pdQualityNote", "Quality"),
                                            ("maintenance", "pdMaint", "pdMaintNote", "Maintenance")):
                raw = f.get(key, f.get("mechanical") if key == "maintenance" else None)
                text = " ".join(str(raw or "").split())
                if text.upper() in NONE_WORDS:
                    checks[check] = "na"
                    lines.append(f"  {label} issues: none, marked N/A")
                    parts.append(f"{label} N/A")
                else:
                    if len(text) > 200:
                        raise Fail(f"{where}: the {label.lower()} comment is too long for its box ({len(text)} characters, 200 at most).")
                    checks[check] = "check"
                    values[note] = text
                    lines.append(f"  {label} issues: ticked, comment \"{text}\"")
                    parts.append(f"{label} ✓ {text}")
            data = {"values": values, "checks": checks, "totalMode": "total", "woRows": [], "autoInitials": ""}
            summary = " · ".join(parts)
        else:
            line = " ".join(str(f.get("line") or "").split())
            reason = " ".join(str(f.get("reason") or f.get("comment") or "").split())
            if not line:
                raise Fail(f"{where}: which line?")
            if not reason:
                raise Fail(f"{where}: what's the reason (for the comments)?")
            comments = wrap(reason, 95)
            if len(comments) > 3:
                raise Fail(f"{where}: the reason is too long for the 3 comment lines ({len(reason)} characters, about 280 at most).")
            items = f.get("items")
            if items is None and f.get("part"):
                items = [{k: f.get(k) for k in ("part", "qty", "perContainer")}]
            if not isinstance(items, list) or not items:
                raise Fail(f"{where}: which component (part number, how many, how many per case)?")
            if len(items) > UP_ROWS:
                raise Fail(f"{where}: the form has {UP_ROWS} lines; {len(items)} components given.")
            kind = " ".join(str(f.get("type") or "").split())
            if kind and kind not in UP_TYPES:
                raise Fail(f"{where}: type must be one of {UP_TYPES} (or left out).")
            values, auto = {"commentLine": line}, []
            lines = [f"Unplanned Issue: line {line}" + (f", {kind}" if kind else "")]
            parts = []
            for r, it in enumerate(items):
                if not isinstance(it, dict):
                    raise Fail(f"{where}: component {r + 1} isn't an object: {it!r}")
                part = norm_item(it.get("part"))
                if not part:
                    raise Fail(f"{where}: component {r + 1} has no part number.")
                qty = num(it.get("qty"), f"{where}: {part}'s total quantity required")
                per = num(it.get("perContainer"), f"{where}: {part}'s quantity per container (case)")
                containers = math.ceil(qty / per - 1e-9)
                actual = containers * per
                values.update({f"r{r}_part": part, f"r{r}_totalQty": fmt_qty(qty), f"r{r}_qtyPerContainer": fmt_qty(per),
                               f"r{r}_containers": fmt_qty(containers), f"r{r}_actualQty": fmt_qty(actual)})
                auto += [f"r{r}_containers", f"r{r}_actualQty"]
                lines.append(f"  {part}: {fmt_qty(qty)} needed, {fmt_qty(per)} per container: "
                             f"{fmt_qty(containers)} container{'s' if containers != 1 else ''}, {fmt_qty(actual)} in all")
                parts.append(f"{part}: {fmt_qty(qty)}")
            for i, text in enumerate(comments):
                values[f"comment{i}"] = text
            lines.append(f"  Comments: \"{reason}\"")
            data = {"values": values, "type": kind, "auto": auto}
            summary = " · ".join([f"Line {line}", *parts])
        out.append((form, data, lines, summary))
    return out


def random_id():
    return "".join(random.choices(string.ascii_letters + string.digits, k=20))


def tray(path, dry_run):
    with open(path, encoding="utf-8") as f:
        spec = json.load(f)
    token, uid, username = sign_in()
    try:
        stored = read_stored(token)
    except Fail as err:
        if " 403 " in str(err):
            raise Fail(f"The database refused {username}: the Print Tray needs a Lead (or Admin/Owner) account. "
                       "Nothing was saved.") from None
        raise
    built = build_tray(spec, stored.get("bulkItems", {}))
    print(f"{'READ-BACK (nothing saved yet)' if dry_run else 'Saved to the Print Tray'} for {username}:\n")
    for _, _, lines, _ in built:
        print("\n".join(lines) + "\n")
    if dry_run:
        print("Read this back. Once it's confirmed, run the same command without --dry-run.")
        return
    writes, ids = [], []
    for form, data, _, summary in built:
        doc_id = random_id()
        ids.append((doc_id, form, data))
        writes.append({"update": {"name": f"{DB}/documents/{TRAY}/{doc_id}",
                                  "fields": {"uid": encode(uid), "username": encode(username), "form": encode(form),
                                             "data": encode(data), "source": encode("claude"),
                                             "printedAt": encode(None), "printCount": encode(0), "signed": encode(None)}},
                       "currentDocument": {"exists": False},
                       "updateTransforms": [{"fieldPath": "createdAt", "setToServerValue": "REQUEST_TIME"}]})
    try:
        http("POST", f"{BASE}:commit", {"writes": writes}, token)
    except Fail as err:
        if " 403 " in str(err):
            raise Fail(f"The database refused the Print Tray for {username}: the account must be a Lead (or "
                       "Admin/Owner), and the Firestore rules with the Print Tray part must be published. "
                       "Nothing was saved.") from None
        raise
    log = []
    for (doc_id, form, _), (_, _, _, summary) in zip(ids, built):
        log.append({"update": {"name": f"{DB}/documents/pk030-activity/{random_id()}",
                               "fields": {"uid": encode(uid), "username": encode(username),
                                          "action": encode("Added to the Print Tray"),
                                          "detail": encode(f"{TRAY_NAMES[form]}: {summary}"[:300])}},
                    "currentDocument": {"exists": False},
                    "updateTransforms": [{"fieldPath": "at", "setToServerValue": "REQUEST_TIME"}]})
    try:
        http("POST", f"{BASE}:commit", {"writes": log}, token)
    except Fail as err:
        print(f"Warning: saved, but couldn't write the Activity Log: {err}", file=sys.stderr)
    for doc_id, form, data in ids:
        doc = http("GET", f"{BASE}/{TRAY}/{doc_id}", token=token)
        back = {k: decode(v) for k, v in doc.get("fields", {}).items()}
        if back.get("data") != data or back.get("form") != form:
            raise Fail(f"Read back after saving, {TRAY_NAMES[form]} ({doc_id}) isn't as expected.")
    print(f"Read back: {len(ids)} form{'s' if len(ids) != 1 else ''} in the Print Tray, unsigned, not printed.")


def tray_list():
    token, uid, username = sign_in()
    query = {"structuredQuery": {"from": [{"collectionId": TRAY}],
                                 "where": {"fieldFilter": {"field": {"fieldPath": "uid"}, "op": "EQUAL",
                                                           "value": encode(uid)}}}}
    rows = http("POST", f"{BASE}:runQuery", query, token)
    docs = [r["document"] for r in rows if "document" in r]
    entries = sorted(({k: decode(v) for k, v in d.get("fields", {}).items()} | {"id": d["name"].rsplit("/", 1)[-1]}
                      for d in docs), key=lambda e: str(e.get("createdAt", "")))
    print(f"Print Tray for {username}: {len(entries)} form{'s' if len(entries) != 1 else ''}")
    for e in entries:
        mark = "printed" if e.get("printedAt") else "new"
        if e.get("signed"):
            mark += f", signed {e['signed'].get('initials', '')}"
        print(f"  {str(e.get('createdAt', ''))[:16].replace('T', ' ')} UTC  {TRAY_NAMES.get(e.get('form'), e.get('form'))} ({mark})")


# The lists an entry can be taken off: the cotton, desiccant and allergen
# flags (Admin or Owner). Items, bulk items and line rates stay add-only.
REMOVABLE = {"cottonItems": "Removed cotton", "desiccantItems": "Removed desiccant",
             "allergenItems": "Removed allergen"}


def remove(field, item, dry_run):
    """Takes one item off a flag list, logs it, and reads it back."""
    if field not in REMOVABLE:
        raise Fail(f"Only these can be removed from: {', '.join(REMOVABLE)}")
    key = norm_item(item)
    token, uid, username = sign_in()
    have = read_stored(token).get(field, {})
    label = FIELDS[field][0]
    if key not in have:
        print(f"{key} isn't on the {label} list. Nothing changed.")
        return
    old = have[key]
    if dry_run:
        print(f"DRY RUN (nothing saved): would remove {key} ({old}) from the {label} list.")
        return
    # A field in the mask but not in the body is deleted.
    try:
        http("PATCH", f"{BASE}/pk030/storedData?updateMask.fieldPaths=" + urllib.parse.quote(field_path(field, key)),
             {"fields": {}}, token)
    except Fail as err:
        if " 403 " in str(err):
            raise Fail(f"The database refused the change for {username}: removing needs an Admin or Owner "
                       "account. Nothing was changed.") from None
        raise
    doc_id = "".join(random.choices(string.ascii_letters + string.digits, k=20))
    try:
        http("POST", f"{BASE}:commit", {"writes": [{
            "update": {"name": f"{DB}/documents/pk030-activity/{doc_id}",
                       "fields": {"uid": encode(uid), "username": encode(username),
                                  "action": encode(REMOVABLE[field]),
                                  "detail": encode(f"{key} (was {old})"[:300])}},
            "currentDocument": {"exists": False},
            "updateTransforms": [{"fieldPath": "at", "setToServerValue": "REQUEST_TIME"}]}]}, token)
    except Fail as err:
        print(f"Warning: removed it, but couldn't write the Activity Log: {err}", file=sys.stderr)
    if key in read_stored(token).get(field, {}):
        raise Fail(f"Read back after saving, {key} is still on the {label} list.")
    print(f"Removed {key} ({old}) from the {label} list as {username}; read back: not listed.")


def main(argv):
    try:
        if len(argv) >= 2 and argv[0] == "show":
            show(argv[1])
        elif len(argv) >= 2 and argv[0] == "add":
            add(argv[1], "--dry-run" in argv[2:])
        elif len(argv) >= 2 and argv[0] == "tray":
            tray(argv[1], "--dry-run" in argv[2:])
        elif argv[:1] == ["tray-list"]:
            tray_list()
        elif len(argv) >= 3 and argv[0] == "remove":
            remove(argv[1], argv[2], "--dry-run" in argv[3:])
        else:
            print(__doc__.strip())
            return 2
    except Fail as err:
        print(f"Error: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
