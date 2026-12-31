# Example power dashboard

A ready dashboard with four tabs for a home with a battery, an inverter and smart plugs. Copy it, replace the entity IDs and remove what you do not need.

[**electricity.yaml**](electricity.yaml) is the whole dashboard. All names, readings and outages in the screenshots are simulated. They do not come from a real home.

## The four tabs

### Now

How long will the battery last, what should I turn off, and what is using power?

| PC | Phone |
| --- | --- |
| <img src="screenshots/now-desktop.png" alt="Now tab on a PC: battery forecast, autonomy plan, power flow and plugs" width="620"> | <img src="screenshots/now-phone.png" alt="Now tab on a phone" width="190"> |

When the grid fails, the forecast card shows the remaining time and when power is planned back:

<img src="screenshots/now-grid-off-desktop.png" alt="Now tab on a PC during an outage" width="820">

### Outages

When was the grid off, for how long, and is it a good time to install updates?

| PC | Phone |
| --- | --- |
| <img src="screenshots/outages-desktop.png" alt="Outages tab on a PC: seven days of outages and update readiness" width="620"> | <img src="screenshots/outages-phone.png" alt="Outages tab on a phone" width="190"> |

### Usage

Where did the energy go? Choose a day, week or month at the top. Both charts follow it.

| PC | Phone |
| --- | --- |
| <img src="screenshots/usage-desktop.png" alt="Usage tab on a PC: energy by plug, power and battery charge" width="620"> | <img src="screenshots/usage-phone.png" alt="Usage tab on a phone" width="190"> |

### Plugs

Which plugs are on, and which ones turn off when the grid fails?

| PC | Phone |
| --- | --- |
| <img src="screenshots/plugs-desktop.png" alt="Plugs tab on a PC: a switch and an outage rule for each plug" width="620"> | <img src="screenshots/plugs-phone.png" alt="Plugs tab on a phone" width="190"> |

## Safety

**The outage rules cut real power.** So do the switches on the Plugs tab.

- Never add equipment that must not lose power, such as medical devices, alarms, a fridge, a freezer or your network.
- In this example the fridge and the network have no outage rule, and their switches ask for confirmation.
- Test each rule with **Check only** first, then with a load that is safe to interrupt.
- Check what each plug does after it loses power itself. In a Shelly plug, set the power-on state to restore the last state. Otherwise a short drop can leave a fridge off.
- Automatic restart after an outage is off by default. Turn it on only for equipment that is safe to start unattended.

Runtime is an estimate and an outage schedule is not a guarantee.

## Cards to install

Install these through HACS or the Home Assistant Marketplace, then reload the browser.

| Card | Used on |
| --- | --- |
| [Battery Forecast](https://github.com/artemiuss/ha-battery-forecast), which also contains the Grid Outages card | Now, Outages |
| [Plug Monitoring](https://github.com/artemiuss/ha-plug-monitoring) | Now |
| [Power Flow Card Plus](https://github.com/flixlix/power-flow-card-plus) | Now |
| [Sankey Chart](https://github.com/MindFreeze/ha-sankey-chart) | Usage |
| [Energy Custom Graph](https://github.com/Thyraz/energy-custom-graph). Add this address to HACS as a custom repository | Usage |

The **Battery autonomy** and **Updates** cards need no download. They are the [Grid Load Manager](https://github.com/artemiuss/ha-grid-load-manager) and [Power-Aware Updates](https://github.com/artemiuss/ha-power-aware-updates) cards, already included in the YAML.

## Entities to replace

Replace every ID with your own. Match whole IDs, because `sensor.inverter_battery` is also the start of `sensor.inverter_battery_power`.

| Example ID | What it must be |
| --- | --- |
| `binary_sensor.inverter_grid` | On while grid power is present |
| `binary_sensor.inverter_connection` | On while the inverter is connected |
| `sensor.inverter_battery` | Battery charge in % |
| `number.inverter_battery_shutdown_soc` | Reserve in % at which the inverter shuts down |
| `sensor.inverter_battery_power` | Battery power in W, negative while charging |
| `sensor.inverter_load_power` | House load in W |
| `sensor.inverter_total_load_consumption` | House energy meter in kWh that only grows |
| `sensor.grid_power` | Grid power in W, positive when you take power from the grid |
| `sensor.solar_power` | Solar power in W |
| `sensor.inverter_grid_frequency` | Grid frequency in Hz, 0 without grid power |
| `sensor.inverter_grid_l1_voltage` | Grid voltage in V |
| `sensor.backup_backup_manager_state`, `sensor.backup_last_successful_automatic_backup` | Sensors of the built-in Backup integration |
| `sensor.outage_schedule_electricity` | Electricity sensor of the Yasno Outages integration |
| `switch.plug_kitchen` and the other plugs | The plug switch |
| `sensor.plug_kitchen_power` | Plug power in W |
| `sensor.plug_kitchen_energy` | Plug energy meter in kWh that only grows |

Also set `capacity_wh` to your battery capacity. It appears twice, in the forecast card and in the autonomy card. The example uses 14,400 Wh.

### Helpers to create

Create them in **Settings → Devices & services → Helpers**.

| Helper | Type |
| --- | --- |
| `input_datetime.grid_autonomy_target` | Date and/or time, **Time** only |
| `input_select.inverter_runtime_avg_window` | Dropdown with the options `5 min`, `15 min`, `30 min` and `60 min` |
| `input_boolean.grid_rule_kitchen` and one for each other plug with a rule | Toggle, off at the start |

## Install

1. Install the cards above and create the helpers.
2. Go to **Settings → Dashboards → Add dashboard** and choose **New dashboard from scratch**.
3. Open the new dashboard, select the pencil, then the three dots and **Raw configuration editor**.
4. Replace everything there with the contents of [electricity.yaml](electricity.yaml).
5. Replace the entity IDs, names and capacity. Save.
6. Compare the readings with your inverter and plugs before you rely on them.

To add or remove a plug, change it in five places: the plug list on **Now**, the `loads` list in the autonomy card, `nodes` and `links` on **Usage**, and the tiles on **Plugs**. Only put loads you can do without in `loads`.

## What each optional part needs

| Part | Needs | Without it |
| --- | --- | --- |
| Outage schedule | [Yasno Outages](https://github.com/denysdovhan/ha-yasno-outages), for Ukraine | Remove `outage_schedule` |
| Averaging buttons | The dropdown helper | Remove `window_entity` |
| Longest outages on record | A grid frequency sensor with long-term statistics | Remove `grid_frequency` |
| Solar in the power flow | A solar power sensor | Remove the `solar` block |
| Updates card | The Backup integration with automatic backups, and grid voltage. For scheduled updates also the [Power-Aware Updates](https://github.com/artemiuss/ha-power-aware-updates#install) blueprint | Remove the card |
| **Cut in outage** toggles | The [Grid Load Manager](https://github.com/artemiuss/ha-grid-load-manager#install-the-per-load-priority-rule) blueprint, with one automation for each plug. Select the toggle under **Participate in grid rules**. Each rule also needs its own toggle for a pending restart | Remove the toggles. On their own they do nothing |
| Usage tab | Long-term statistics for the energy meters and the power sensors | Remove the tab |

The outage chart shows only the history that Home Assistant has kept. A new installation starts empty.
