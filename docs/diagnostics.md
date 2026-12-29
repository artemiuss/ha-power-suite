# Installation diagnostics

## Verify a download

Use a separate folder for each project and release. Download its main file and **SHA256SUMS.txt** from the same release. Keep their original filenames. Save [diagnose.py](https://raw.githubusercontent.com/artemiuss/ha-power-suite/main/tools/diagnose.py) locally. It uses Python 3.9 or later with no extra packages.

Run the command for the files you have. Replace the last argument with the download folder. On Windows you can use `py -3` instead of `python3`.

```sh
python3 diagnose.py ha-battery-forecast ./forecast
python3 diagnose.py ha-plug-monitoring ./plugs
python3 diagnose.py ha-grid-load-manager ./loads
python3 diagnose.py ha-power-aware-updates ./updates
python3 diagnose.py ha-battery-tray ./tray
```

The check reads the checksum list and known release filenames only. It runs offline, skips optional files you did not download and rejects symlinks. Add `--complete` to require every current release file. The output contains only the project, public filenames and results. The script never executes downloaded files.

- **OK** means the file matches the supplied list. This does not establish the publisher's identity.
- **CHECKSUM MISMATCH** means the file differs. Check the release version and download a clean copy. Customized YAML files will differ from the original.
- **MISSING** means the main file is absent, a file is a link or the complete download is incomplete.
- **Cannot verify** means the list is missing, invalid or for another project, or access failed.

## Check a running installation

| Project | What to check before filing an issue |
| --- | --- |
| Battery Forecast | Confirm the grid indicator uses on/off, charge and reserve use percent, load is positive W and battery power is negative during charging. Use the editor to review detected sensors. |
| Plug Monitoring | Run [the CLI inventory](https://github.com/artemiuss/ha-plug-monitoring/blob/main/docs/registration.md) without apply flags. Check the power and cumulative energy channels. Report counts only. |
| Grid Load Manager | Enable **Check only** and run the actions. Inspect the notification for missing inputs. Leave restoration disabled during setup. For the one-shot autonomy rule, keep switch-off permission disabled and use **Run actions** to see the eligibility report. |
| Power-Aware Updates | Use **Check only**, review the notification and confirm the selected time, power and backup conditions. |
| BatteryTray | Run **Test connection** in settings. Verify that charge and grid status match Home Assistant. Keep the profile and token private. |

For a browser issue include your browser and Home Assistant versions. Share only the diagnostic summary with synthetic examples. Never attach dashboards, raw CLI tables, addresses, backups, tokens or configuration directories.
