"""Exercise offline diagnostics against synthetic folders, including bad manifests."""

from hashlib import sha256
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

script = Path(__file__).resolve().parents[1] / "tools/diagnose.py"


def check(code, message, *args):
    proc = run(
        [executable, "-B", str(script), "ha-battery-tray", str(folder), *args],
        capture_output=True,
        text=True,
    )
    assert proc.returncode == code and message in proc.stdout, proc
    assert (
        not proc.stderr
        and str(folder) not in proc.stdout
        and "private" not in proc.stdout
    )


with TemporaryDirectory() as temp:
    folder = Path(temp)
    manifest = folder / "SHA256SUMS.txt"
    line = sha256(b"test").hexdigest() + " *BatteryTray.exe\n"
    check(2, "Cannot verify")
    manifest.write_text(line)
    check(1, "MISSING")
    (folder / "BatteryTray.exe").write_bytes(b"test")
    check(0, "OK")
    check(2, "Cannot verify", "--complete")
    (folder / "BatteryTray.exe").write_bytes(b"private")
    check(1, "MISMATCH")
    for invalid in (
        line + line,
        line.replace("BatteryTray.exe", "../private"),
        line + "private",
    ):
        manifest.write_text(invalid)
        check(2, "Cannot verify")
print("PASS offline diagnostics and redaction")
