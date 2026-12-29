#!/usr/bin/env python3
"""Stamps index.html's style and script links with each file's content hash.

GitHub Pages lets browsers keep a file for 10 minutes, so right after an
update a page could run new scripts with the old style.css (a new form then
printed with the yield sheet). With `style.css?v=<hash>`, a changed file has
a new address and is always downloaded; unchanged ones stay cached.

Run after changing style.css or any script, before committing:
    python3 tools/stamp_assets.py
"""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
LINK = re.compile(r'(<(?:link rel="stylesheet" href|script src)=")([\w./-]+\.(?:css|js))(?:\?v=\w*)?"')


def stamped(match):
    name = match.group(2)
    digest = hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:10]
    return f'{match.group(1)}{name}?v={digest}"'


if __name__ == "__main__":
    old = INDEX.read_bytes().decode("utf-8")
    new, count = LINK.subn(stamped, old)
    if new != old:
        INDEX.write_bytes(new.encode("utf-8"))
    print(f"{count} files stamped{'' if new != old else ' (no change)'}")
