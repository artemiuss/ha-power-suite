# HA Power Suite

[Project catalog](https://artemiuss.github.io/ha-power-suite/)

Five independently released projects for Home Assistant. Each repository has its own installation guide, tests and release checksums.

| Project | Purpose |
| --- | --- |
| [Battery Forecast](https://github.com/artemiuss/ha-battery-forecast) | Battery runtime and charge estimates |
| [Plug Monitoring](https://github.com/artemiuss/ha-plug-monitoring) | Live plug power and energy history |
| [Grid Load Manager](https://github.com/artemiuss/ha-grid-load-manager) | Load priorities during power cuts |
| [Power-Aware Updates](https://github.com/artemiuss/ha-power-aware-updates) | Update schedules with grid checks |
| [BatteryTray](https://github.com/artemiuss/ha-battery-tray) | Windows battery indicator |

The calculator runs locally with sample readings and assumes a constant load. All screenshots use synthetic data. This independent community project has no affiliation with the Home Assistant project.

## Development

Serve the static site with `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`. Keep both translations in sync. Run the browser checks with Node.js and Chromium.

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install --only-shell chromium
node tests/site.cjs
```

[MIT](LICENSE) · [Report a vulnerability privately](https://github.com/artemiuss/ha-power-suite/security/advisories/new)
