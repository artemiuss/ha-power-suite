# HA Power Suite

**How long could your home run if the grid went down right now?**

I built these five open-source tools for Home Assistant to answer that question, find the appliances using the most power and decide what can wait until the grid returns.

[**Try the battery calculator**](https://artemiuss.github.io/ha-power-suite/) · [Choose a tool](#choose-a-tool) · [See the dashboards](#what-it-looks-like) · [Get started](#get-started)

[![Battery Forecast demo with a 76% charge and a 720 W load](docs/assets/preview.png)](https://artemiuss.github.io/ha-power-suite/)

The demo starts with a 14.4 kWh battery at 76% charge, a 10% reserve and a loss factor of 1.07. At 720 W you have about **12 h 20 min**. At 1,440 W that falls to **6 h 10 min**. Move the sliders to see how the estimate changes. The calculation assumes a steady load and no incoming power.

### Try the other four tools

The [catalog](https://artemiuss.github.io/ha-power-suite/#demos) also has a small demo for each of the other tools.

| Demo | What you can try |
| --- | --- |
| [Plug Monitoring](https://artemiuss.github.io/ha-power-suite/#demo-plug) | Switch between live power, 24 hours and 7 days. Change the office reading to see the ranking and the high-use warning respond |
| [Grid Load Manager](https://artemiuss.github.io/ha-power-suite/#demo-grid) | Set a deadline, charge and running loads to see the power budget and what to turn off first |
| [Power-Aware Updates](https://artemiuss.github.io/ha-power-suite/#demo-updates) | Change grid stability, charge, backup age and appliance use to see which checks block an update |
| [BatteryTray](https://artemiuss.github.io/ha-power-suite/#demo-tray) | Cut the grid, drain the battery or drop the reading to see the icon and alerts change |

The demos are simplified models with sample data. They run in your browser, never connect to Home Assistant and cannot control a device.

## Choose a tool

Each project has its own installation guide, tests, releases and checksums. Install just the parts you need.

| I want to… | Project and setup | What I need |
| --- | --- | --- |
| Estimate remaining runtime and time to full charge, compare ±20% load, track forecast accuracy and review seven days of outages | [Battery Forecast](https://github.com/artemiuss/ha-battery-forecast#readme) · [Release](https://github.com/artemiuss/ha-battery-forecast/releases/latest) | A dashboard and inverter readings for charge, reserve, battery power, grid status and house load |
| See live watts by appliance, the top energy users, unusually high use and estimated standby power | [Plug Monitoring](https://github.com/artemiuss/ha-plug-monitoring#readme) · [Release](https://github.com/artemiuss/ha-plug-monitoring/releases/latest) | Whole-home power and smart plugs with W and cumulative kWh sensors |
| See which loads to turn off so the battery lasts until a chosen time, or disconnect selected loads by priority during an outage | [Grid Load Manager](https://github.com/artemiuss/ha-grid-load-manager#readme) · [Release](https://github.com/artemiuss/ha-grid-load-manager/releases/latest) | A dashboard card with a time-only helper and plug meters. For automation, a blueprint, a controllable switch, helpers and grid sensors |
| Wait for stable power before an update | [Power-Aware Updates](https://github.com/artemiuss/ha-power-aware-updates#readme) · [Release](https://github.com/artemiuss/ha-power-aware-updates/releases/latest) | A blueprint, an update entity and power and backup checks |
| See battery status and outage alerts on my PC | [BatteryTray](https://github.com/artemiuss/ha-battery-tray#readme) · [Release](https://github.com/artemiuss/ha-battery-tray/releases/latest) | Windows, .NET Framework 4.8 and access to your Home Assistant server |

### Adding another smart plug

Already paired a plug with Home Assistant? Use the [optional CLI or Codex skill](https://github.com/artemiuss/ha-plug-monitoring/blob/main/docs/registration.md) to find its W and cumulative kWh sensors. Preview the change before adding it to your monitoring card or both Sankey dashboards. The tool backs up the dashboards and leaves device controls and schedules alone.

## What it looks like

| Battery Forecast | Plug Monitoring |
| --- | --- |
| ![Backup time and charging estimate](docs/assets/battery-forecast-dark.png) | ![Breakdown by appliance](docs/assets/plug-monitoring-dark.png) |

| Grid Load Manager | Power-Aware Updates |
| --- | --- |
| ![Backup planning card with a deadline and suggested loads to turn off](docs/assets/grid-load-manager.png) | ![Example update checks](docs/assets/power-aware-updates.png) |

**BatteryTray** shows grid status, charge and optional time estimates in the Windows notification area.

![Three examples of the tray indicator](docs/assets/battery-tray.png)

All screenshots use sample readings. The public calculator and demos run in your browser without connecting to Home Assistant.

## Get started

1. **Start with visibility.** Install a dashboard card through Marketplace or HACS, or follow the manual steps in its repository. Confirm the sensor units and compare readings with the inverter or plug. Both card releases include a local setup page for YAML examples.
2. **Decide what can wait.** For example, if Plug Monitoring shows a large load, try subtracting it from the house load in the calculator. Compare the new estimate with the time you need. The demo uses fixed battery parameters.
3. **Test automation rules.** Import the relevant blueprint and use **Check only** before enabling actions. Each rule has its own settings. Automatic load restoration starts disabled. The one-shot autonomy rule only previews until you permit a switch-off. Update rules start in notification mode.
4. **Add desktop alerts if useful.** Verify the Windows download against its release checksum. BatteryTray is unsigned. Keep your Home Assistant token private.

The dashboard cards and Windows app read your Home Assistant sensors independently. Enabling a chart does not create any device controls or update schedules.

## Installation checks

[Verify downloaded files locally](docs/diagnostics.md) · [Clean installation tests](tests/README.md) · [Check the latest run](https://github.com/artemiuss/ha-power-suite/actions/workflows/install.yml)

The offline checker compares your files with the release checksums. It needs no Home Assistant token. The test suite also starts a clean Home Assistant instance and exercises plug registration and rollback on sample dashboards.

## Development and support

Report issues in the affected project's repository. Include the version, expected result and a minimal example with synthetic identifiers. Report vulnerabilities privately through that project's Security tab.

This repository hosts the [catalog](https://artemiuss.github.io/ha-power-suite/) and its browser tests. To work on the site locally, run the following commands from the repository root.

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install --only-shell chromium
node tests/site.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[MIT license](LICENSE) · [Report a site vulnerability privately](https://github.com/artemiuss/ha-power-suite/security/advisories/new)

Independent community project unaffiliated with the Home Assistant project.
