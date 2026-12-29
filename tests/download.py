"""Download only the release sets pinned by this test suite."""

import hashlib
import json
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
pins = json.loads((HERE / "releases.json").read_text())
for name, pin in pins.items():
    dest = Path(sys.argv[1]).resolve() / name
    dest.mkdir(parents=True, exist_ok=False)
    subprocess.run(
        [
            "gh",
            "release",
            "download",
            pin["version"],
            "-R",
            f"artemiuss/{name}",
            "-D",
            str(dest),
        ],
        check=True,
    )
    manifest = dest / "SHA256SUMS.txt"
    if hashlib.sha256(manifest.read_bytes()).hexdigest() != pin["sha256sums"]:
        raise RuntimeError(f"Checksum manifest changed for {name}")
    subprocess.run(
        [
            sys.executable,
            "-B",
            str(HERE.parent / "tools/diagnose.py"),
            name,
            str(dest),
            "--complete",
        ],
        check=True,
    )
