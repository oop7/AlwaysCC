#!/usr/bin/env python3
"""Package the AlwaysCC Firefox extension into build/alwayscc-firefox.xpi."""
import json
import shutil
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
XPI = BUILD / "alwayscc-firefox.xpi"
REQUIRED = ["manifest.json", "content.js", "popup.html", "popup.js"]
ICONS = ["icons/icon-48.png", "icons/icon-96.png"]


def main() -> int:
    print("=" * 51)
    print("    AlwaysCC Extension for Firefox")
    print("=" * 51 + "\n")

    missing = [f for f in REQUIRED if not (ROOT / f).is_file()]
    for f in missing:
        print(f"ERROR: Required file {f} not found.")
    if missing:
        print(f"{len(missing)} required files are missing. Cannot package.")
        return 1

    try:
        manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        print(f"ERROR: manifest.json is invalid: {e}")
        return 1

    if BUILD.exists():
        shutil.rmtree(BUILD)
    BUILD.mkdir()

    files = list(REQUIRED)
    icon_warning = False
    for icon in ICONS:
        if (ROOT / icon).is_file():
            files.append(icon)
        else:
            print(f"WARNING: {icon} not found. Extension will be missing this icon.")
            icon_warning = True

    print(f"Packaging v{manifest.get('version', '?')}...")
    with zipfile.ZipFile(XPI, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(ROOT / f, f)  # forward-slash arcnames, as AMO requires
            print(f"  + {f}")

    print(f"\nCreated: {XPI}")
    if icon_warning:
        print("WARNING: Some icon files were missing. See above.")
    print("""
Install (temporary, for testing):
- Open about:debugging -> This Firefox
- Load Temporary Add-on... -> select the .xpi (or manifest.json)

Permanent install requires signing via addons.mozilla.org
(or `web-ext sign`).""")
    return 0


if __name__ == "__main__":
    sys.exit(main())
