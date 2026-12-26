'use strict';
// The countdown ends at midnight, when Pascha begins. In Holy Week the days are
// listed one by one.
const HOLY = [['Palm Sunday','Κυριακή των Βαΐων'], ['Holy Monday','Μεγάλη Δευτέρα'], ['Holy Tuesday','Μεγάλη Τρίτη'], ['Holy Wednesday','Μεγάλη Τετάρτη'],
  ['Holy Thursday','Μεγάλη Πέμπτη'], ['Good Friday','Μεγάλη Παρασκευή'], ['Holy Saturday','Μεγάλο Σάββατο']];
function drawEaster(now = new Date()) {
  if (!today) return;
  if (today.season === 'pascha') {
    $('count').replaceChildren(el('div', t('Christ is risen!', 'Χριστός Ανέστη!'), 'risen'));
    $('holy').replaceChildren();
    return;
  }
  const pascha = new Date(today.pascha.date + 'T00:00');
  const left = Math.max(0, Math.floor((pascha - now)/1000));
  const units = [[Math.floor(left/86400), t('days', 'ημέρες')], [Math.floor(left/3600) % 24, t('hours', 'ώρες')], [Math.floor(left/60) % 60, t('min', 'λεπτά')], [left % 60, t('sec', 'δευτ.')]];
  $('count').replaceChildren(...units.map(([n, unit]) => { const box = el('div'); box.append(el('b', String(n).padStart(2, '0')), el('small', unit)); return box; }));
  const ahead = today.pascha.in; // Palm Sunday is seven days before
  $('holy').replaceChildren(...(ahead >= 1 && ahead <= 7 ? HOLY : []).map((day, i) => {
    const row = el('div', '', 'row' + (i === 7 - ahead ? ' now' : i < 7 - ahead ? ' past' : ''));
    const date = new Date(pascha); date.setDate(date.getDate() - 7 + i);
    row.append(el('span', t(...day)), el('span', short(iso(date)), 'dim'));
    return row;
  }));
}
setInterval(() => { if (!$('today').hidden) drawEaster(); }, 1000);

// Byzantine time, as kept on Mount Athos: the day begins at sunset, which is
// twelve o'clock on the dial.
const ATHOS = [40.26, 24.22];
/// Sunset on a date at a place, by the usual sunrise equation (about a minute).
function sunsetOf(date, [lat, lon]) {
  const rad = Math.PI/180;
  const n = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)/864e5 + 2440587.5 - 2451545);
  const noon = n - lon/360;
  const M = ((357.5291 + .98560028*noon) % 360) * rad;
  const C = 1.9148*Math.sin(M) + .02*Math.sin(2*M) + .0003*Math.sin(3*M);
  const L = ((M/rad + C + 282.9372) % 360) * rad;
  const transit = 2451545 + noon + .0053*Math.sin(M) - .0069*Math.sin(2*L);
  const tilt = Math.asin(Math.sin(L)*Math.sin(23.44*rad));
  const angle = Math.acos((Math.sin(-.833*rad) - Math.sin(lat*rad)*Math.sin(tilt)) / (Math.cos(lat*rad)*Math.cos(tilt))) / rad;
  return new Date((transit + angle/360 - 2440587.5) * 864e5);
}
function byzantine(now, place) {
  let from = sunsetOf(now, place);
  if (now < from) { const before = new Date(now); before.setDate(now.getDate() - 1); from = sunsetOf(before, place); }
  const minutes = Math.floor((now - from)/60000);
  return { hours: Math.floor(minutes/60), minutes: minutes % 60 };
}
const clock = t => t.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
function drawDial() {
  if ($('today').hidden) return;
  let place = null;
  try { place = JSON.parse(localStorage.getItem('home')); } catch (e) {}
  const now = new Date(), { hours, minutes } = byzantine(now, place || ATHOS);
  const spoke = (turn, inner, outer, width, cls = '') => {
    const a = turn*2*Math.PI;
    return shape('line', { x1:inner*Math.sin(a), y1:-inner*Math.cos(a), x2:outer*Math.sin(a), y2:-outer*Math.cos(a), 'stroke-width':width, class:cls });
  };
  const face = [shape('circle', { r:104 }), shape('circle', { r:70 })];
  ['ΙΒ','Α','Β','Γ','Δ','Ε','ΣΤ','Ζ','Η','Θ','Ι','ΙΑ'].forEach((numeral, i) => {
    const a = i/12*2*Math.PI;
    face.push(shape('text', { x:87*Math.sin(a), y:-87*Math.cos(a) }, numeral));
  });
  $('dial').replaceChildren(...face, spoke((hours % 12 + minutes/60)/12, 0, 46, 5), spoke(minutes/60, 0, 66, 2.5, 'minute'));
  $('byz').textContent = `${hours}:${String(minutes).padStart(2, '0')}`;
  const where = place ? t('at home', 'στο σπίτι σας') : t('on Mount Athos', 'στο Άγιον Όρος');
  $('sunset').textContent = t(`hours since sunset ${where} · today it sets at ${clock(sunsetOf(now, place || ATHOS))}`, `ώρες από τη δύση ${where} · σήμερα δύει στις ${clock(sunsetOf(now, place || ATHOS))}`);
}
