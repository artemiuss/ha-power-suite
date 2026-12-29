'use strict';
const charge = document.querySelector('#charge');
const load = document.querySelector('#load');
const segments = document.querySelectorAll('.battery i');

function render() {
  const soc = charge.valueAsNumber;
  const watts = load.valueAsNumber;
  const minutes = Math.round(60 * 14400 * Math.max(0, soc - 10) / 100 / (watts * 1.07));
  const time = Math.floor(minutes / 60) + ' h ' + minutes % 60 + ' min';
  document.querySelector('#runtime').value = time;
  document.querySelector('#percent').textContent = soc + '%';
  document.querySelector('#watts').textContent = watts + ' W';
  segments.forEach((segment, i) => {
    segment.classList.toggle('filled', i < Math.round(soc * segments.length / 100));
  });
}
charge.addEventListener('input', render);
load.addEventListener('input', render);
render();

const toggle = document.querySelector('.heading button');
toggle.hidden = false;
toggle.addEventListener('click', () => {
  const dark = toggle.getAttribute('aria-pressed') === 'false';
  toggle.setAttribute('aria-pressed', String(dark));
  for (const link of document.querySelectorAll('.kind0')) {
    link.href = link.href.replace(/-(dark|light)\.png$/, dark ? '-dark.png' : '-light.png');
    link.querySelector('img').src = link.href;
    link.classList.toggle('dark', dark);
  }
});

// Interactive demos. Every value below is synthetic and stays in this page.
const byId = id => document.getElementById(id);
const checkedValue = name => document.querySelector('input[name="' + name + '"]:checked').value;

// Leave unchanged text alone so live regions only announce real changes.
function setText(id, value) {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function duration(hours) {
  const minutes = Math.round(hours * 60);
  return Math.floor(minutes / 60) + ' h ' + minutes % 60 + ' min';
}

// Same battery as the calculator above: 14.4 kWh, 10% reserve, 1.07 loss factor.
const usableWh = soc => 14400 * Math.max(0, soc - 10) / 100 / 1.07;

function renderPlugs() {
  const view = checkedValue('plug-view');
  const office = byId('plug-office').valueAsNumber;
  const plugs = {
    live: [['Office', 300], ['Kitchen', 180], ['Laundry', 95], ['Studio', 40]],
    day: [['Office', office], ['Kitchen', 2.4], ['Laundry', 1.2], ['Studio', 0.3]],
    week: [['Office', 5.4 + office], ['Kitchen', 16.8], ['Laundry', 8.4], ['Studio', 1.5]]
  }[view].sort((a, b) => b[1] - a[1]);
  const live = view === 'live';
  const total = 721;
  const rows = live
    ? [...plugs, ['Other loads', total - plugs.reduce((sum, plug) => sum + plug[1], 0)]]
    : plugs.slice(0, 3);
  const scale = live ? total : rows[0][1];

  byId('plug-office-control').hidden = live;
  setText('plug-office-value', office.toFixed(2) + ' kWh');
  setText('plug-title', live ? 'Live power · ' + total + ' W' : 'Top energy users');
  byId('plug-list').replaceChildren(...rows.map(([name, value]) => {
    const row = document.createElement('li');
    const bar = element('span', '', 'bar');
    bar.style.setProperty('--size', 100 * value / scale + '%');
    row.append(element('span', name), element('b', live ? value + ' W' : value.toFixed(2) + ' kWh'), bar);
    return row;
  }));

  if (live) {
    setText('plug-status', '106 W outside the plugs');
    setText('plug-detail', 'Whole-home power minus the four monitored plugs.');
  } else if (view === 'week') {
    setText('plug-status', 'Estimated standby · Studio 3.5 W');
    setText('plug-detail', '0.39 kWh over 112 low-load hours.');
  } else {
    // The increase must exceed 0.10 kWh, 50% of the median and three median absolute deviations.
    const median = 0.9;
    const deviation = 0.05;
    const high = office - median > Math.max(0.1, median * 0.5, deviation * 3);
    setText('plug-status', high ? 'Unusually high use · Office' : 'No unusually high use');
    setText('plug-detail', 'Office usually uses 0.90 kWh a day.');
  }
}

function renderGrid() {
  const now = 22 * 60;
  const soc = byId('grid-charge').valueAsNumber;
  const target = byId('grid-target').value;
  const loads = [['Water heater', 600, 'grid-heater'], ['Workshop', 300, 'grid-workshop'], ['Office', 200, 'grid-office']]
    .filter(([, , id]) => byId(id).checked);
  const house = loads.reduce((sum, load) => sum + load[1], 300);
  const energy = usableWh(soc);
  // The card truncates each time to whole minutes before comparing them.
  const lasts = watts => Math.floor(60 * energy / watts) / 60;
  const plan = [];

  setText('grid-charge-value', soc + '%');
  setText('grid-house', house + ' W');
  setText('grid-backup', duration(lasts(house)));

  if (!target) {
    setText('grid-deadline', 'No deadline');
    setText('grid-budget', '–');
    setText('grid-status', 'Choose a time');
    setText('grid-detail', 'The budget depends on when you need the battery to last until.');
  } else {
    const [hour, minute] = target.split(':').map(Number);
    const deadline = hour * 60 + minute;
    // The next occurrence: a deadline equal to the current time means tomorrow.
    const hours = ((deadline - now + 1440) % 1440 || 1440) / 60;
    const budget = Math.floor(energy / hours);
    const excess = house - budget;
    setText('grid-deadline', target + (deadline > now ? ' today' : ' tomorrow') + ' · ' + duration(hours) + ' to go');
    setText('grid-budget', budget + ' W');

    if (!energy) {
      setText('grid-status', '0 W available');
      setText('grid-detail', 'Battery at or below reserve. No backup time above reserve.');
    } else if (budget < 50) {
      setText('grid-status', 'Below the 50 W estimate floor');
      setText('grid-detail', 'This target cannot be verified.');
    } else if (excess <= 0) {
      setText('grid-status', 'The battery should last until ' + target);
      setText('grid-detail', 'No need to turn anything off at this load.');
    } else {
      let saved = 0;
      for (const [name, watts] of loads) {
        if (saved >= excess) break;
        saved += watts;
        plan.push([name, watts + ' W', '+' + duration(lasts(house - saved) - lasts(house))]);
      }
      setText('grid-status', 'Reduce by at least ' + excess + ' W');
      setText('grid-detail', saved >= excess
        ? 'After these changes: ' + duration(lasts(house - saved)) + ' of backup.'
        : 'Still ' + (excess - saved) + ' W over budget with every listed load off.');
    }
  }

  byId('grid-plan').hidden = !plan.length;
  byId('grid-plan').tBodies[0].replaceChildren(...plan.map(cells => {
    const row = document.createElement('tr');
    row.append(...cells.map(cell => element('td', cell)));
    return row;
  }));
}

function renderUpdates() {
  const grid = byId('updates-grid').valueAsNumber;
  const soc = byId('updates-charge').valueAsNumber;
  const backup = byId('updates-backup').valueAsNumber;
  const busy = byId('updates-busy').checked;
  const install = byId('updates-install').checked;
  setText('updates-grid-value', grid + ' min');
  setText('updates-charge-value', soc + '%');
  setText('updates-backup-value', backup + ' h ago');

  const checks = [
    ['Stable power', 'At least 30 min', grid >= 30],
    ['Voltage 232 V', 'Between 190 and 260 V', true],
    ['Battery ' + soc + '%', 'Above 50%', soc > 50],
    ['Backup ' + backup + ' h ago', 'Under 12 h', backup < 12],
    ['Backup manager idle', 'No backup running', true],
    ['Update unchanged for 80 h', 'At least 72 h', true],
    [busy ? 'Appliance running' : 'Plug off for 10 min', 'Off for 5 min', !busy]
  ];
  byId('updates-list').replaceChildren(...checks.map(([name, rule, passed]) => {
    const row = document.createElement('li');
    const label = element('span', name);
    label.append(element('small', rule));
    row.append(label, element('b', passed ? 'OK' : 'Wait', passed ? 'pass' : 'wait'));
    return row;
  }));

  const blocked = checks.filter(check => !check[2]).length;
  if (blocked) {
    setText('updates-status', 'Blocked by ' + blocked + (blocked === 1 ? ' check' : ' checks'));
    setText('updates-detail', 'The update waits. Optional retries read every condition again.');
  } else {
    setText('updates-status', install ? 'Ready · would request the update' : 'Ready · would notify you');
    setText('updates-detail', install
      ? 'A follow-up looks for an unresolved update after 20 minutes.'
      : 'Notification-only is the default. You decide when to install.');
  }
}

const trayThreshold = 20;
const trayBaseline = () => ({grid: checkedValue('tray-grid'), low: byId('tray-charge').valueAsNumber <= trayThreshold});
let tray = trayBaseline();

// The tooltip has little room, so the app uses a shorter format.
function trayDuration(hours) {
  const minutes = Math.round(hours * 60);
  return minutes < 60 ? minutes + 'm' : Math.floor(minutes / 60) + 'h ' + String(minutes % 60).padStart(2, '0') + 'm';
}

function renderTray() {
  const grid = checkedValue('tray-grid');
  const slider = byId('tray-charge');
  const soc = slider.valueAsNumber;
  const missing = grid === 'missing';
  slider.disabled = missing;
  setText('tray-charge-value', missing ? '–' : soc + '%');
  byId('tray-icon').dataset.grid = grid;
  setText('tray-icon', missing ? '?' : String(soc));
  if (missing) {
    setText('tray-line1', 'Inverter data unavailable');
    setText('tray-line2', 'Missing readings never trigger an alert.');
    return;
  }

  const backup = trayDuration(usableWh(soc) / 720);
  setText('tray-line1', (grid === 'on' ? 'Grid on · ' : 'GRID OFF · ') + soc + '%' + (grid === 'on' && soc === 100 ? ' (full)' : ''));
  setText('tray-line2', grid === 'on' ? 'Backup ≈ ' + backup : '≈' + backup + ' left');

  // The first valid reading is the baseline.
  if (tray.grid === 'missing') tray.grid = grid;
  const lost = tray.grid === 'on' && grid === 'off';
  const restored = tray.grid === 'off' && grid === 'on';
  const low = soc <= trayThreshold;
  const alerts = [];
  if (lost) alerts.push('Grid power lost.');
  if (restored) alerts.push('Grid power restored.');
  if (low && (!tray.low || lost)) alerts.push('Low battery.');
  if (alerts.length) {
    setText('tray-alert', alerts.join(' '));
    setText('tray-detail', 'Charge ' + soc + '%.');
  }
  tray.grid = grid;
  // Rearm the low alert only after charging five points above the threshold.
  tray.low = low || (tray.low && soc < trayThreshold + 5);
}

for (const [id, update] of [['plug', renderPlugs], ['grid', renderGrid], ['updates', renderUpdates], ['tray', renderTray]]) {
  byId('demo-' + id).addEventListener('input', update);
  update();
}

// Going back can restore control values without the script state behind them.
window.addEventListener('pageshow', event => {
  if (event.persisted) return;
  tray = trayBaseline();
  for (const update of [render, renderPlugs, renderGrid, renderUpdates, renderTray]) update();
});

const tabs = [...document.querySelectorAll('[role=tab]')];
function selectTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    byId(tab.getAttribute('aria-controls')).hidden = !active;
  }
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const next = {ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1}[event.key];
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    selectTab(target);
    target.focus();
  });
});

const tabForHash = hash => tabs.find(tab => '#' + tab.getAttribute('aria-controls') === hash);
byId('demos').hidden = false;
for (const link of document.querySelectorAll('.try')) {
  link.hidden = false;
  // Reveal the panel first, then let the browser follow the link to it.
  link.addEventListener('click', () => selectTab(tabForHash(link.hash)));
}
function openLinkedDemo() {
  // The section is hidden until this script runs, so scroll to it explicitly.
  if (location.hash === '#demos') byId('demos').scrollIntoView();
  const tab = tabForHash(location.hash);
  if (!tab) return;
  selectTab(tab);
  byId(tab.getAttribute('aria-controls')).scrollIntoView();
}
window.addEventListener('hashchange', openLinkedDemo);
openLinkedDemo();
