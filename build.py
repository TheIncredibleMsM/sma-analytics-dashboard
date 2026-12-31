#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
One build of the dashboard.

Run this at the end of every change, never by hand. It does the four things
that have to happen together, in the order they have to happen in:

  1. picks the next version  - 2026-12-29a, then b, then c on the same day
  2. writes the dated snapshot - PASTE-<version>.txt, a frozen copy of the
     master. This is the thing that makes per-build commits possible: a commit
     for an old build can only be reconstructed if a snapshot of it survives.
     Five builds in November went out without one and had to be folded into a
     single commit. That is what this file exists to prevent.
  3. regenerates the seven paste files for Apps Script
  4. prints what to check

The master is "SMA Dashboard.html". Everything else in the folder is derived
from it and is safe to overwrite.

    python3 build.py              bump to the next letter and build
    python3 build.py --same       rebuild without bumping the version
    python3 build.py --check      say what it would do, change nothing
"""

import json, re, shutil, sys, datetime, os

FOLDER  = os.path.dirname(os.path.abspath(__file__))
# The master carries real players, so it lives in private/, which is not
# tracked. The repository publishes Dashboard-sample.html instead.
MASTER  = os.path.join(FOLDER, "private", "SMA Dashboard.html")
if not os.path.exists(MASTER):
    MASTER = os.path.join(FOLDER, "SMA Dashboard.html")
CHUNKS  = 4                       # how many files the plays are split across
LETTERS = "abcdefghijklmnopqrstuvwxyz"


def load():
    s = open(MASTER, encoding="utf-8").read()
    head = "const BASELINE = "
    i = s.index(head) + len(head)
    b, end = json.JSONDecoder().raw_decode(s, i)
    return s, i, end, b


def next_version(current):
    """2026-12-29a -> b on the same day, or <today>a on a new one."""
    today = datetime.date.today().isoformat()
    m = re.match(r"^(\d{4}-\d{2}-\d{2})([a-z])$", current or "")
    if m and m.group(1) == today:
        nxt = LETTERS[LETTERS.index(m.group(2)) + 1]
        return today + nxt
    return today + "a"


def main():
    check = "--check" in sys.argv
    same  = "--same"  in sys.argv

    s, i, end, b = load()
    current = b.get("version", "")
    version = current if same else next_version(current)

    print("master      %s" % os.path.basename(MASTER))
    print("version     %s%s" % (version, "" if version == current else "  (was %s)" % current))
    print("content     %d plays, %d games, %d players"
          % (len(b["lines"]), len(b["games"]), len(b["players"])))

    snap = os.path.join(FOLDER, "PASTE-%s.txt" % version)
    if os.path.exists(snap) and not same:
        print("\nSTOP: %s already exists. Use --same to rebuild it."
              % os.path.basename(snap))
        return 1
    if check:
        print("\n--check: would write %s and the seven paste files."
              % os.path.basename(snap))
        return 0

    # 1. version into the master
    if version != current:
        s = s.replace('"version": "%s"' % current, '"version": "%s"' % version, 1)
        open(MASTER, "w", encoding="utf-8").write(s)
        s, i, end, b = load()

    # 2. the snapshot, before anything else can go wrong
    shutil.copyfile(MASTER, snap)
    print("\nsnapshot    %s" % os.path.basename(snap))

    # 3. the paste files
    lines = b.pop("lines"); games = b.pop("games")
    page = (s[:i - len("const BASELINE = ")] +
            "const BASELINE = Object.assign({}, BL_META, {\n"
            "  games: BL_G,\n"
            "  lines: " + ".concat(".join(["BL_1"] + ["BL_%d" % k for k in range(2, CHUNKS + 1)]) +
            ")" * 0 + "\n});")
    # the concat chain, written plainly so it reads like the file it lands in
    page = (s[:i - len("const BASELINE = ")] +
            "const BASELINE = Object.assign({}, BL_META, {\n  games: BL_G,\n"
            "  lines: BL_1.concat(%s)\n});"
            % ", ".join("BL_%d" % k for k in range(2, CHUNKS + 1)) +
            s[end:])
    open(os.path.join(FOLDER, "PASTE-1-Dashboard.txt"), "w", encoding="utf-8").write(page)

    def wrap(var, obj):
        return "<script>\nvar %s =\n%s;\n</script>\n" % (
            var, json.dumps(obj, ensure_ascii=False, indent=2))

    out = [("PASTE-2-Data1.txt", "BL_META", b), ("PASTE-3-Data2.txt", "BL_G", games)]
    per = (len(lines) + CHUNKS - 1) // CHUNKS
    for k in range(CHUNKS):
        out.append(("PASTE-%d-Data%d.txt" % (4 + k, 3 + k), "BL_%d" % (k + 1),
                    lines[k * per:(k + 1) * per]))

    print("\npaste files")
    biggest = len(page)
    print("  %-22s %8d chars" % ("PASTE-1-Dashboard.txt", len(page)))
    for name, var, obj in out:
        t = wrap(var, obj)
        open(os.path.join(FOLDER, name), "w", encoding="utf-8").write(t)
        biggest = max(biggest, len(t))
        print("  %-22s %8d chars  %s" % (name, len(t), var))

    print("\nlargest file %d chars" % biggest)
    if biggest > 180000:
        print("  WARNING: Apps Script has refused files near this size before.")
        print("  Raise CHUNKS at the top of this script and run again.")

    print("""
next
  1. assemble the seven files and run them through the harness before publishing
  2. paste into Apps Script: PASTE-1 -> Dashboard, PASTE-2 -> Data 1, and so on
     (the numbers are offset by one: PASTE-5 goes into Data 4)
  3. commit, using the snapshot above as the record of this build""")
    return 0


if __name__ == "__main__":
    sys.exit(main())
