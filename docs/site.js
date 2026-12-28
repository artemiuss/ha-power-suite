'use strict';
const ru = document.documentElement.lang === 'ru';
const charge = document.querySelector('#charge');
const load = document.querySelector('#load');
const segments = document.querySelectorAll('.battery i');

function render() {
  const soc = charge.valueAsNumber;
  const watts = load.valueAsNumber;
  const minutes = Math.round(60 * 14400 * Math.max(0, soc - 10) / 100 / (watts * 1.07));
  const time = Math.floor(minutes / 60) + (ru ? ' ч ' : ' h ') + minutes % 60 + (ru ? ' мин' : ' min');
  document.querySelector('#runtime').value = time;
  document.querySelector('#percent').textContent = soc + '%';
  document.querySelector('#watts').textContent = watts + (ru ? ' Вт' : ' W');
  segments.forEach((segment, i) => {
    segment.classList.toggle('filled', i < Math.round(soc * segments.length / 100));
  });
}
charge.addEventListener('input', render);
load.addEventListener('input', render);
render();

const toggle = document.querySelector('button');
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
