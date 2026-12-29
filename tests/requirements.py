"""Print optional dependencies pinned by the installed HA Core manifests."""

import json
from pathlib import Path
import homeassistant

components = Path(homeassistant.__file__).parent / "components"
for name in (
    "frontend",
    "network",
    "recorder",
    "map_tiles",
    "file_upload",
    "repairs",
    "system_log",
    "config",
    "http",
    "auth",
    "onboarding",
):
    file = components / name / "manifest.json"
    if file.is_file():
        for requirement in json.loads(file.read_text()).get("requirements", []):
            print(requirement)
