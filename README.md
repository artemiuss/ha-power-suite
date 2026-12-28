# HA Power Suite

[English catalog](https://artemiuss.github.io/ha-power-suite/) · [Каталог на русском](https://artemiuss.github.io/ha-power-suite/ru/)

Five independently released projects for Home Assistant. Each repository has its own installation guide, tests and release checksums.

| Project | Назначение |
| --- | --- |
| [Battery Forecast](https://github.com/artemiuss/ha-battery-forecast) | Прогноз автономной работы и зарядки |
| [Plug Monitoring](https://github.com/artemiuss/ha-plug-monitoring) | Мощность и расход энергии по розеткам |
| [Grid Load Manager](https://github.com/artemiuss/ha-grid-load-manager) | Приоритеты нагрузок при отключении сети |
| [Power-Aware Updates](https://github.com/artemiuss/ha-power-aware-updates) | Расписание обновлений с проверкой питания |
| [BatteryTray](https://github.com/artemiuss/ha-battery-tray) | Индикатор заряда в Windows |

The calculator runs locally with sample readings and assumes a constant load. All screenshots use synthetic data. This independent community project has no affiliation with the Home Assistant project.

Калькулятор работает в браузере и предполагает постоянную нагрузку. Все показания демонстрационные. Сайт не подключается к домашней сети.

## Development

Serve the static site with `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`. Keep both translations in sync. Run the browser checks with Node.js and Chromium.

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install --only-shell chromium
node tests/site.cjs
```

[MIT](LICENSE) · [Report a vulnerability privately / Сообщить об уязвимости](https://github.com/artemiuss/ha-power-suite/security/advisories/new)
