"""Check downloaded HA Power Suite files locally. No credentials or network calls."""

import argparse
import hashlib
from pathlib import Path
import re
import sys

PROJECTS = {
    "ha-battery-forecast": (
        "ha-battery-forecast.js",
        "battery_forecast.yaml",
        "card.yaml",
        "android-widget.jinja",
        "setup.html",
    ),
    "ha-plug-monitoring": (
        "ha-plug-monitoring.js",
        "power.yaml",
        "energy.yaml",
        "discover.yaml",
        "setup.html",
        "ha-register-plug.zip",
    ),
    "ha-battery-tray": ("BatteryTray.exe", "settings.example.ini"),
    "ha-grid-load-manager": (
        "grid_load.yaml",
        "card.yaml",
        "autonomy-card.yaml",
        "autonomy.yaml",
    ),
    "ha-power-aware-updates": ("power_updates.yaml", "card.yaml"),
}


def checksum(path):
    if path.is_symlink() or not path.is_file():
        return None
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(65536), b""):
            digest.update(block)
    return digest.hexdigest()


def diagnose(project, directory, complete=False):
    """Only read expected basenames and emit fixed, shareable labels."""
    names = PROJECTS[project]
    manifest = directory / "SHA256SUMS.txt"
    if (
        manifest.is_symlink()
        or not manifest.is_file()
        or manifest.stat().st_size > 8192
    ):
        raise ValueError
    expected = {}
    for line in manifest.read_text(encoding="ascii").splitlines():
        match = re.fullmatch(r"([a-fA-F0-9]{64}) [ *]([a-zA-Z0-9_.-]+)", line)
        if not match or match[2] not in names or match[2] in expected:
            raise ValueError
        expected[match[2]] = match[1].lower()
    if names[0] not in expected or (complete and set(expected) != set(names)):
        raise ValueError
    result = {}
    for name in names:
        path = directory / name
        if (
            not complete
            and name != names[0]
            and not path.exists()
            and not path.is_symlink()
        ):
            continue
        actual = checksum(path)
        if actual is None:
            result[name] = "MISSING OR NOT A REGULAR FILE"
        elif actual != expected.get(name):
            result[name] = "CHECKSUM MISMATCH"
        else:
            result[name] = "OK"
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", choices=sorted(PROJECTS))
    parser.add_argument("directory", type=Path)
    parser.add_argument(
        "--complete", action="store_true", help="Require the complete release"
    )
    args = parser.parse_args()
    print("HA Power Suite", args.project)
    try:
        results = diagnose(args.project, args.directory, args.complete)
    except (OSError, ValueError):
        print(
            "Cannot verify files. Check folder access, selected project and SHA256SUMS.txt."
        )
        return 2
    for name, status in results.items():
        print(name, status)
    return int(any(v != "OK" for v in results.values()))


if __name__ == "__main__":
    sys.exit(main())
