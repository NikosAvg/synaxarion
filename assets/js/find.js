'use strict';
// Type a saint, a feast or a name and get the day it comes next.
let feastList = [], findTurn = 0, finding;
const bare = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');

function hit(label, date, inDays) {
  const row = el('button', '', 'hit');
  row.append(el('span', label), el('span', `${full(date)} · ${days(inDays)}`, 'dim'));
  row.onclick = () => {
    const today_ = new Date(); today_.setHours(12, 0, 0, 0);
    offset = Math.round((new Date(date + 'T12:00') - today_) / 864e5);
    closeFinder(); load();
  };
  return row;
}

async function findDay() {
  const turn = ++findTurn, text = $('finder-q').value.trim(), want = bare(text);
  if (want.length < 2) {
    $('finder-hits').replaceChildren();
    return;
  }
  // A feast is found by its Greek or its English name, a name day by its Greek name.
  const feasts = feastList.filter(f => bare(f.name).includes(want) || bare(FEASTS[f.name] || '').includes(want));
  const names = await get(`api/find?date=${iso(new Date())}&name=${encodeURIComponent(text)}`).catch(() => []);
  if (turn !== findTurn) return;
  const rows = feasts.map(f => hit(feast(f.name), f.date, f.in))
    .concat(names.map(n => hit(`${t('Name day', 'Ονομαστική εορτή')}: ${n.name}`, n.date, n.in)));
  $('finder-hits').replaceChildren(...(rows.length ? rows : [el('div', t('Nothing found. Most saints are found by their Greek name.', 'Δεν βρέθηκε κάτι.'), 'dim')]));
}

function closeFinder() { findTurn++; clearTimeout(finding); $('finder').hidden = true; }
$('find-open').onclick = async () => {
  $('find-open').blur(); $('finder').hidden = false; $('finder-q').value = ''; $('finder-hits').replaceChildren(); $('finder-q').focus();
  feastList = await get('api/feasts?date=' + iso(new Date()));
  findDay();
};
$('finder-q').oninput = () => { clearTimeout(finding); finding = setTimeout(findDay, 200); };
$('finder-q').onkeydown = e => { if (e.key === 'Enter') $('finder-hits').querySelector('.hit')?.click(); };
$('finder-close').onclick = closeFinder;
$('finder').onclick = e => { if (e.target === $('finder')) closeFinder(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('finder').hidden) closeFinder(); });
