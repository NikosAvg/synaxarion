'use strict';
// A whole month at a glance: feasts, fasts and your own people's name days.
const SHORT_FAST = { 'Fish allowed':['fish', 'ψάρι'], 'Oil and wine allowed':['oil and wine', 'λάδι και κρασί'], 'Fast':['fast', 'νηστεία'],
  'Strict fast, no oil':['no oil', 'χωρίς λάδι'], 'Dairy, eggs and fish, no meat':['no meat', 'όχι κρέας'] };
let month = null, monthAsked = 0;
async function showMonth() {
  const turn = ++monthAsked, asking = iso(month);
  const list = await get('api/month?date=' + asking).catch(() => null);
  if (!list || turn !== monthAsked || !month) return;
  const title = month.toLocaleDateString(t('en-GB', 'el-GR'), { month:'long', year:'numeric' });
  $('month-title').textContent = title;
  // The week starts on Monday.
  const heads = [1, 2, 3, 4, 5, 6, 0].map(w => el('div', WEEKDAYS[w].slice(0, 3), 'head'));
  const gap = Array.from({ length:(list[0].weekday + 6) % 7 }, () => el('div'));
  const now = iso(new Date());
  $('month-days').replaceChildren(...heads, ...gap, ...list.map(d => {
    const fish = d.fast === 'Fish allowed' || d.fast === 'Oil and wine allowed';
    const cell = el('button', '', [d.fast === 'No fast' ? '' : fish ? 'eased' : 'fasting', d.date === now ? 'now' : ''].join(' ').trim());
    const yours = [...new Set(d.names.flatMap(g => g.filter(mine)))];
    cell.append(el('b', String(Number(d.date.slice(8)))));
    for (const f of d.feasts) cell.append(el('span', feast(f), 'holy'));
    if (yours.length) cell.append(el('span', yours.join(', '), 'yours'));
    if (SHORT_FAST[d.fast]) cell.append(el('span', t(...SHORT_FAST[d.fast]), 'dim'));
    cell.title = [...d.feasts.map(feast), d.why ? `${fast(d.fast)} · ${fast(d.why)}` : fast(d.fast), yours.join(', ')].filter(Boolean).join('\n');
    cell.onclick = () => {
      const today_ = new Date(); today_.setHours(12, 0, 0, 0);
      offset = Math.round((new Date(d.date + 'T12:00') - today_) / 864e5);
      closeMonth(); load();
    };
    return cell;
  }));
  $('month').hidden = false;
}
function closeMonth() { month = null; monthAsked++; $('month').hidden = true; }
// Kept to the years the calendar answers for.
function turnMonth(by) {
  const to = new Date(month.getFullYear(), month.getMonth() + by, 1, 12);
  if (to.getFullYear() < 1924 || to.getFullYear() > 2098) return;
  month = to; showMonth();
}
$('month-open').onclick = () => {
  const [y, m] = (shown?.date || iso(new Date())).split('-').map(Number);
  month = new Date(y, m - 1, 1, 12); $('month-open').blur(); showMonth();
};
$('month-prev').onclick = () => turnMonth(-1);
$('month-next').onclick = () => turnMonth(1);
$('month-close').onclick = closeMonth;
$('month').onclick = e => { if (e.target === $('month')) closeMonth(); };
addEventListener('keydown', e => {
  if ($('month').hidden) return;
  if (e.key === 'Escape') closeMonth();
  if (e.key === 'ArrowLeft') turnMonth(-1);
  if (e.key === 'ArrowRight') turnMonth(1);
});
