"""Exercise packaged assets on an empty, loopback-only Home Assistant Core."""

import asyncio
import itertools
import json
import os
from pathlib import Path
import re
import shutil
import socket
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from aiohttp import ClientSession
from homeassistant import bootstrap, config, loader
from homeassistant.auth.const import GROUP_ID_ADMIN
from homeassistant.const import EVENT_CALL_SERVICE
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util.yaml import load_yaml

RELEASES = Path(sys.argv[1]).resolve()
PLUG = RELEASES / "ha-plug-monitoring"
FORECAST = RELEASES / "ha-battery-forecast"
CHECK_ONLY = {
    "check_only": True,
    "grid": "binary_sensor.inverter_grid",
    "connection": "binary_sensor.connected",
    "voltage": "sensor.voltage",
}
REQUEST = "input_boolean.autonomy_request"
BLUEPRINTS = {
    "grid_load.yaml": (
        "ha-grid-load-manager",
        {
            **CHECK_ONLY,
            "load": "switch.test_load",
            "pending": "input_boolean.pending",
            "enabled": "input_boolean.enabled",
        },
    ),
    "power_updates.yaml": (
        "ha-power-aware-updates",
        {
            **CHECK_ONLY,
            "upgrade": "update.example",
            "backup_time": "sensor.last_backup",
            "manager": "sensor.manager",
            "battery": "sensor.inverter_battery",
        },
    ),
    # Live switch-off permission is left at its default (off), so this only previews.
    "autonomy.yaml": (
        "ha-grid-load-manager",
        {
            "target": "input_datetime.grid_autonomy_target",
            "battery": "sensor.inverter_battery",
            "reserve": "number.inverter_battery_shutdown_soc",
            "house": "sensor.inverter_load_power",
            "capacity": 14400,
            "grid": "binary_sensor.inverter_grid",
            "connection": "binary_sensor.connected",
            "load": "switch.desk_outlet",
            "meter": "sensor.desk_power",
            "request": REQUEST,
        },
    ),
}


def prepare(root, port):
    www = root / "www"
    www.mkdir()
    for repo in [PLUG, FORECAST]:
        shutil.copy(repo / (repo.name + ".js"), www)
    packages = root / "packages"
    packages.mkdir()
    shutil.copy(FORECAST / "battery_forecast.yaml", packages)
    folder = root / "blueprints/automation/artemiuss"
    folder.mkdir(parents=True)
    automations = []
    for filename, (repo, inputs) in BLUEPRINTS.items():
        shutil.copy(RELEASES / repo / filename, folder)
        automations.append(
            {
                "id": filename[:-5],
                "alias": filename[:-5],
                "use_blueprint": {
                    "path": "artemiuss/" + filename,
                    "input": inputs,
                },
            }
        )
    (root / "configuration.yaml").write_text(
        json.dumps(
            {
                "homeassistant": {
                    "name": "Test",
                    "time_zone": "UTC",
                    "unit_system": "metric",
                    "latitude": 0,
                    "longitude": 0,
                    "elevation": 0,
                    "currency": "USD",
                    "packages": {
                        "battery_forecast": load_yaml(
                            str(packages / "battery_forecast.yaml")
                        )
                    },
                },
                "http": {"server_host": "127.0.0.1", "server_port": port},
                "frontend": {},
                "recorder": {},
                "automation": automations,
            }
        )
    )
    with ZipFile(PLUG / "ha-register-plug.zip") as archive:
        (root / "register.cjs").write_bytes(
            archive.read("ha-register-plug/scripts/register.cjs")
        )


async def sensors(hass):
    from homeassistant.config_entries import ConfigEntry, SOURCE_IGNORE
    from types import MappingProxyType

    entry = ConfigEntry(
        version=1,
        minor_version=1,
        domain="template",
        title="Fixture",
        data={},
        options={},
        source=SOURCE_IGNORE,
        unique_id="fixture",
        subentries_data=[],
        discovery_keys=MappingProxyType({}),
    )
    await hass.config_entries.async_add(entry)
    devices = dr.async_get(hass)
    registry = er.async_get(hass)
    for prefix in ["shellyplug_test", "desk", "relay_socket"]:
        device = devices.async_get_or_create(
            config_entry_id=entry.entry_id,
            identifiers={("template", prefix)},
            name=prefix,
        )
        for suffix, value, attrs in [
            ("power", "25", {"unit_of_measurement": "W", "device_class": "power"}),
            (
                "energy",
                "3",
                {"unit_of_measurement": "kWh", "state_class": "total_increasing"},
            ),
            (
                "energy_returned",
                "0",
                {"unit_of_measurement": "kWh", "state_class": "total"},
            ),
            ("outlet", "on", {"device_class": "outlet"}),
        ]:
            domain = "switch" if suffix == "outlet" else "sensor"
            uid = prefix + "_" + suffix
            entity = registry.async_get_or_create(
                domain,
                "template",
                uid,
                suggested_object_id=uid,
                device_id=device.id,
                config_entry=entry,
            )
            hass.states.async_set(entity.entity_id, value, attrs)
    hass.states.async_set("binary_sensor.inverter_grid", "on")
    for name, value, unit in [
        ("sensor.inverter_battery", 76, "%"),
        ("number.inverter_battery_shutdown_soc", 10, "%"),
        ("sensor.inverter_battery_power", -3800, "W"),
        ("sensor.inverter_load_power", 720, "W"),
    ]:
        hass.states.async_set(name, str(value), {"unit_of_measurement": unit})
    await hass.async_block_till_done()
    assert hass.states.is_state("sensor.inverter_battery_time_to_full", "61"), (
        hass.states.get("sensor.inverter_battery_time_to_full")
    )


async def exercise(root, call, origin, token):
    def view(card):
        return {"views": [{"title": "Demo", "cards": [card]}]}

    custom = view(
        {
            "type": "custom:ha-plug-monitoring",
            "total": "sensor.inverter_load_power",
            "plugs": [
                {
                    "name": "Desk",
                    "power": "sensor.desk_power",
                    "energy": "sensor.desk_energy",
                }
            ],
        }
    )
    dashboards = {
        "plug-live": view(load_yaml(str(PLUG / "power.yaml"))),
        "plug-history": view(load_yaml(str(PLUG / "energy.yaml"))),
        "plug-template": view(load_yaml(str(PLUG / "discover.yaml"))),
        "plug-card": custom,
    }
    for path, data in dashboards.items():
        await call("lovelace/dashboards/create", url_path=path, title=path)
        await call("lovelace/config/save", url_path=path, config=data)

    async def cli(*args, failure=False):
        proc = await asyncio.create_subprocess_exec(
            "node",
            str(root / "register.cjs"),
            "--allow-http",
            *args,
            env={"PATH": os.environ["PATH"], "HA_TOKEN": token, "HA_URL": origin},
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        out, err = await proc.communicate()
        assert (proc.returncode != 0) == failure, (out, err)
        return (out + err).decode()

    async def read(path):
        return await call("lovelace/config", url_path=path, force=True)

    for name, paths, flags, prefix in [
        ("card", ["plug-card"], ["--card", "plug-card"], "relay_socket"),
        (
            "static",
            ["plug-live", "plug-history"],
            ["--live", "plug-live", "--history", "plug-history"],
            "desk",
        ),
        (
            "template",
            ["plug-template", "plug-history"],
            ["--live", "plug-template", "--history", "plug-history"],
            "shellyplug_test",
        ),
    ]:
        backup = str(root / (name + ".json"))
        base = [await read(p) for p in paths]
        args = [*flags, "--power", f"sensor.{prefix}_power", "--name", "Test socket"]
        preview = await cli(*args)
        assert f"sensor.{prefix}_energy" in preview
        assert "_energy_returned" not in preview
        code = re.search(r"--apply ([0-9a-f]+)", preview)[1]
        assert base == [await read(p) for p in paths]
        assert "stale" in await cli(
            *args, "--apply", "old", "--backup", backup, failure=True
        )
        assert not Path(backup).exists()
        assert "verified" in await cli(*args, "--apply", code, "--backup", backup)
        after = [await read(p) for p in paths]
        assert all(a != b for a, b in zip(base, after, strict=True))
        assert f"sensor.{prefix}_power" in str(after[0])
        assert f"sensor.{prefix}_energy" in str(after[-1])
        assert "No writes" in await cli(*args)
        assert [await read(p) for p in paths] == after
        restore = [*flags, "--restore", backup]
        code = re.search(r"--apply ([0-9a-f]+)", await cli(*restore))[1]
        assert "verified" in await cli(
            *restore, "--apply", code, "--backup", backup + ".undo"
        )
        assert [await read(p) for p in paths] == base
        print("PASS preview, stale confirmation, apply, repeat and restore", name)


async def test(hass, root, origin):
    for domain in (
        "http",
        "frontend",
        "api",
        "websocket_api",
        "lovelace",
        "automation",
        "recorder",
    ):
        assert domain in hass.config.components, domain
    await sensors(hass)
    for entity in (
        "automation.grid_load",
        "automation.power_updates",
        "automation.autonomy",
        "automation.record_grid_transitions",
    ):
        assert hass.states.is_state(entity, "on"), entity
    print("PASS loaded check-only and preview automations and battery package")
    user = await hass.auth.async_create_system_user(
        "Fixture", group_ids=[GROUP_ID_ADMIN], local_only=True
    )
    calls = []

    @callback
    def record(event):
        data = event.data
        calls.append((data["domain"], data["service"], data.get("service_data", {})))

    hass.states.async_set(REQUEST, "off")
    await hass.async_block_till_done()
    unsubscribe = hass.bus.async_listen(EVENT_CALL_SERVICE, record)
    hass.states.async_set(REQUEST, "on", context=Context(user_id=user.id))
    await hass.async_block_till_done()
    unsubscribe()
    assert [call[:2] for call in calls] == [("persistent_notification", "create")], calls
    assert "No switch command sent" in calls[0][2]["message"], calls
    assert hass.states.is_state("switch.desk_outlet", "on")
    print("PASS autonomy request previews without a switch command")
    refresh = await hass.auth.async_create_refresh_token(user)
    token = hass.auth.async_create_access_token(refresh)
    async with (
        ClientSession() as session,
        session.ws_connect(origin + "/api/websocket") as ws,
    ):
        assert (await ws.receive_json())["type"] == "auth_required"
        await ws.send_json({"type": "auth", "access_token": token})
        assert (await ws.receive_json())["type"] == "auth_ok"
        seq = itertools.count(1)

        async def call(kind, **fields):
            await ws.send_json({"type": kind, "id": next(seq), **fields})
            response = await ws.receive_json()
            assert response.get("success"), (kind, response.get("error"))
            return response["result"]

        for repo in [PLUG, FORECAST]:
            path = "/local/" + repo.name + ".js"
            await call("lovelace/resources/create", url=path, res_type="module")
            async with session.get(origin + path) as res:
                assert res.status == 200, res.status
                assert await res.read() == (repo / (repo.name + ".js")).read_bytes()
        assert len(await call("lovelace/resources")) == 2
        print("PASS both JS resources")
        tray = RELEASES / "ha-battery-tray/settings.example.ini"
        settings = dict(
            line.split("=", 1)
            for line in tray.read_text().splitlines()
            if line and not line.startswith("#")
        )
        template = "|".join(
            "{{ states('" + settings[key] + "') }}"
            for key in ("grid", "soc", "runtime", "charge", "power", "status")
        )
        async with session.post(
            origin + "/api/template",
            json={"template": template},
            headers={"Authorization": "Bearer " + token},
        ) as response:
            assert response.status == 200
            grid, soc, runtime, charge, watts, status = (
                (await response.text()).strip().split("|")
            )
            assert (grid, soc, charge, watts) == ("on", "76", "61", "-3800")
        print("PASS BatteryTray example against HA template API")
        await exercise(root, call, origin, token)


async def main(root):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    prepare(root, port)
    hass = HomeAssistant(str(root))
    loader.async_setup(hass)
    hass.config.skip_pip = True
    try:
        cfg = await config.async_hass_config_yaml(hass)
        assert await bootstrap.async_from_config_dict(cfg, hass)
        await hass.async_start()
        await hass.async_block_till_done()
        await test(hass, root, f"http://127.0.0.1:{port}")
    finally:
        await hass.async_stop(force=True)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable test assertions")
    with TemporaryDirectory() as directory:
        asyncio.run(main(Path(directory)))
