# Clean installation checks

[CI runs](https://github.com/artemiuss/ha-power-suite/actions/workflows/install.yml) exercise the releases listed in [releases.json](releases.json) after a push, on pull requests, weekly and on demand. The matrix covers Home Assistant Core 2026.11.3 and 2026.12.3.

The Linux jobs download release assets and check the pinned digest of each checksum manifest before verifying the files. Each job creates a fresh configuration in a temporary directory and starts Home Assistant on a random loopback port. The job uses synthetic devices, a disposable local account and the packaged CLI.

- Install both blueprint automations in **Check only** mode and load the battery package.
- Install the one-shot autonomy blueprint with switch-off permission left at its default. Request a check and confirm that it only creates a notification and sends no switch command.
- Register both frontend modules and verify the served bytes.
- Render the released Windows example sensor selection through the template API.
- Test one monitoring card, a pair of static Sankey dashboards and a Shelly discovery template. Reject a stale preview, apply once, repeat without changes, restore the original dashboards and compare their full contents.

The Windows job verifies the release executable before loading its assembly. It checks an empty profile, sample settings and a synthetic tooltip. It never changes startup preferences. Hardware pairing, actual power switching, firmware updates and physical compatibility are outside the scope of these checks.

## Run locally

Use a fresh Python 3.14 virtual environment on Linux with Node.js 22.15+ and GitHub CLI. Start in the repository root. Choose a new download directory outside the working tree. Only run trusted release assets.

```sh
python -B tests/diagnostics.py
python -B tests/download.py /tmp/ha-releases
python -m pip install homeassistant==2026.12.3
python -B tests/requirements.py > /tmp/ha-optional.txt
python -m pip install -r /tmp/ha-optional.txt
python -B tests/install.py /tmp/ha-releases
```

For a new release, verify the artifacts against the upstream build, then update the version and SHA-256 digest of SHA256SUMS.txt together. For a new Windows build also update the executable hash in tray.ps1 and the tag in the workflow.
