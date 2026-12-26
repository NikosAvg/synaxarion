'use strict';
// Celebrating near me: the churches around home whose name matches today.
let home = null, choosing = false, looking = null;
try { home = JSON.parse(localStorage.getItem('home')); } catch (e) {}
const RANGE = 25; // km
const km = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0]*Math.PI/180)) * 111.2;
const desktop = location.protocol === 'synax:' || location.hostname === 'synax.localhost';
const directions = c => {
  const at = `${c.lat.toFixed(6)},${c.lon.toFixed(6)}`;
  if (desktop) get('api/directions?at=' + at);
  else window.open(`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=17/${c.lat}/${c.lon}`, '_blank', 'noopener');
};
// The OpenStreetMap editor at a church, to add a name or set something right.
const improve = c => {
  if (desktop) get(`api/directions?at=${c.lat.toFixed(6)},${c.lon.toFixed(6)}&edit`);
  else window.open(`https://www.openstreetmap.org/edit?editor=id#map=19/${c.lat}/${c.lon}`, '_blank', 'noopener');
};
// What you have told the app about a church: that it is your parish, or its
// real feast day, which then replaces the guess from its name.
// A church's name: the one you gave it, or else the map's, in the language of
// the app where the map has it.
const churchName = c => marks[markKey(c)]?.mine || t(c.en || c.name, /\p{Script=Greek}/u.test(c.name) ? c.name : c.en || c.name);
// The name written there, when it is not the one shown.
const localName = c => [c.local, c.name].find(n => n && n !== churchName(c)) || '';
const titled = c => churchName(c) || t('no name on the map', 'χωρίς όνομα στον χάρτη');
let marks = {};
try { marks = JSON.parse(localStorage.getItem('marks')) || {}; } catch (e) {}
const markKey = c => `${c.lat.toFixed(5)},${c.lon.toFixed(5)}`;
const dayMonth = date => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
// Feasts that move with Pascha, kept as "P+39": days after it.
const MOVING = [[-8, 'Lazarus Saturday', 'Σάββατο του Λαζάρου'], [-7, 'Palm Sunday', 'Κυριακή των Βαΐων'], [5, 'Life-giving Spring', 'Ζωοδόχου Πηγής'],
  [7, 'Thomas Sunday', 'Κυριακή του Θωμά'], [14, 'Myrrh-bearers', 'Των Μυροφόρων'], [21, 'the Paralytic', 'Του Παραλύτου'], [28, 'the Samaritan woman', 'Της Σαμαρείτιδος'],
  [35, 'the Blind man', 'Του Τυφλού'], [39, 'Ascension', 'Της Αναλήψεως'], [49, 'Pentecost', 'Της Πεντηκοστής'], [50, 'Holy Spirit', 'Του Αγίου Πνεύματος'], [56, 'All Saints', 'Των Αγίων Πάντων']];
// "DD/MM" of a feast in a given year.
function feastOn(feast, year) {
  if (!feast.startsWith('P')) return feast;
  const d = (19*(year % 19) + 15) % 30, e = (2*(year % 4) + 4*(year % 7) - d + 34) % 7;
  const date = new Date(year, Math.floor((d + e + 114)/31) - 1, (d + e + 114) % 31 + 1 + 13 + Number(feast.slice(1)));
  return dayMonth(iso(date));
}
function isLit(c) {
  const feast = marks[markKey(c)]?.feast;
  if (feast) return today != null && feastOn(feast, +today.date.slice(0, 4)) === dayMonth(today.date);
  const name = plain(marks[markKey(c)]?.mine || c.name);
  return (today?.stems || []).some(s => name.includes(s));
}
function mark(c, change) {
  const key = markKey(c), now = { name:c.name, en:c.en, local:c.local, lat:c.lat, lon:c.lon, monastery:!!c.monastery, ...marks[key], ...change };
  if (now.parish || now.feast || now.visited || now.mine || now.wish) marks[key] = now; else delete marks[key];
  try { localStorage.setItem('marks', JSON.stringify(marks)); } catch (e) {}
  paint(); select(c, isLit(c)); near(); visits();
}
function learn(list) {
  let news = false;
  for (const c of list) {
    // A mark made on a double of this church, since merged into it.
    for (const [lat, lon] of c.also || []) {
      const old = markKey({ lat, lon });
      if (!marks[old]) continue;
      marks[markKey(c)] = { ...marks[old], ...marks[markKey(c)], lat:c.lat, lon:c.lon };
      delete marks[old]; news = true;
    }
    const m = marks[markKey(c)];
    if (!m || (m.en === c.en && m.local === c.local && m.name === c.name) || (!c.name && !c.en && !c.local)) continue;
    Object.assign(m, { name:c.name, en:c.en, local:c.local }); news = true;
  }
  if (!news) return;
  try { localStorage.setItem('marks', JSON.stringify(marks)); } catch (e) {}
  visits();
}
// Where you want to go, nearest home first, and where you have been, latest first.
function visits() {
  if ($('visits').hidden) return;
  const far = m => home ? km(home, [m.lat, m.lon]) : 0;
  const row = (m, note) => {
    const line = el('div', '', 'row'), who = el('span', titled(m));
    if (localName(m)) who.append(el('div', localName(m), 'dim'));
    line.append(who, el('span', note, 'dim'));
    line.onclick = () => { Object.assign(view, { lat:m.lat, lon:m.lon, zoom:Math.max(view.zoom, 30) }); select(m, isLit(m)); moved(); };
    return line;
  };
  const wished = Object.values(marks).filter(m => m.wish).sort((a, b) => far(a) - far(b));
  const been = Object.values(marks).filter(m => m.visited).sort((a, b) => b.visited.localeCompare(a.visited));
  const monasteries = been.filter(m => m.monastery).length;
  const note = been.length ? t(`Churches: ${been.length - monasteries} · Monasteries: ${monasteries}`, `Ναοί: ${been.length - monasteries} · Μοναστήρια: ${monasteries}`)
    : t('None yet. Press a church on the map, then "I have been here".', 'Κανένα ακόμη. Πατήστε έναν ναό στον χάρτη και μετά «Προσκύνησα εδώ».');
  const ahead = wished.length ? [el('h2', t('WANT TO VISIT', 'ΘΕΛΩ ΝΑ ΠΑΩ')), ...wished.map(m => row(m, home ? `${far(m) < 10 ? far(m).toFixed(1) : Math.round(far(m))} ${t('km', 'χλμ')}` : ''))] : [];
  $('visits').replaceChildren(...ahead, el('h2', t('VISITED', 'ΠΡΟΣΚΥΝΗΜΑΤΑ')), el('div', note, 'dim'),
    ...been.map(m => row(m, m.visited.split('-').reverse().join('/'))));
}
// The button and date for one church.
function visited(c) {
  const box = el('div'), when = marks[markKey(c)]?.visited;
  const been = el('button', t('I HAVE BEEN HERE', 'ΠΡΟΣΚΥΝΗΣΑ ΕΔΩ'), when ? 'wide on' : 'wide');
  // Having been there, it is no longer one to go to.
  been.onclick = () => mark(c, when ? { visited:'' } : { visited:iso(new Date()), wish:false });
  const wished = marks[markKey(c)]?.wish;
  const wish = el('button', t('I WANT TO VISIT', 'ΘΕΛΩ ΝΑ ΠΑΩ'), wished ? 'wide on' : 'wide');
  wish.onclick = () => mark(c, { wish:!wished });
  box.append(wish, been);
  if (when) {
    const date = el('input'); date.type = 'date'; date.value = when; date.max = iso(new Date());
    date.onchange = () => { if (date.value) mark(c, { visited:date.value }); };
    date.className = 'wide'; box.append(date);
  }
  return box;
}
// A name of your own, for a church the map leaves without one.
function naming(c) {
  const box = el('div'), mine = marks[markKey(c)]?.mine || '';
  if (!mine && (c.name || c.en || c.local)) return box;
  const name = el('input'); name.value = mine; name.maxLength = 80; name.placeholder = t('its name', 'το όνομά του');   const save = el('button', t('SAVE', 'ΟΚ'));
  save.onclick = () => mark(c, { mine:name.value.trim() });
  name.onkeydown = e => { if (e.key === 'Enter') save.click(); };
  const row = el('div', '', 'pair'); row.append(name, save);
  box.append(row);
  if (mine) box.append(el('div', t('your name for it', 'το όνομα που δώσατε'), 'dim'));
  return box;
}
// The parish ring, and a date to set right.
function marking(c) {
  const box = el('div'), known = marks[markKey(c)] || {};
  const parish = el('button', t('MY PARISH', 'Η ΕΝΟΡΙΑ ΜΟΥ'), known.parish ? 'wide on' : 'wide');
  parish.onclick = () => mark(c, { parish:!known.parish });
  const moves = known.feast?.startsWith('P');
  const date = el('input'); date.value = moves ? '' : known.feast || ''; date.placeholder = t('feast DD/MM', 'γιορτή ΗΗ/ΜΜ');
  const save = el('button', t('SAVE', 'ΟΚ'));
  save.onclick = () => {
    const m = date.value.trim().match(/^(\d{1,2})\/(\d{1,2})$/);
    if (date.value.trim() && !(m && m[1] >= 1 && m[1] <= 31 && m[2] >= 1 && m[2] <= 12)) { date.style.borderColor = '#ff3da8'; return; }
    mark(c, { feast:m ? `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}` : '' });
  };
  date.onkeydown = e => { if (e.key === 'Enter') save.click(); };
  const row = el('div', '', 'pair'); row.append(date, save);
  const list = el('select');
  list.append(new Option(t('or moves with Pascha…', 'ή κινητή γιορτή…'), ''), ...MOVING.map(([n, en, el]) => new Option(t(en, el), `P${n < 0 ? '' : '+'}${n}`)));
  list.value = moves ? known.feast : '';
  list.onchange = () => mark(c, { feast:list.value });
  list.className = 'wide';
  box.append(parish, row, list);
  if (moves) {
    // This year's date, or next year's once it has passed.
    const now = new Date(), ahead = y => `${y}-${feastOn(known.feast, y).split('/').reverse().join('-')}`;
    const next = ahead(now.getFullYear()) >= iso(now) ? ahead(now.getFullYear()) : ahead(now.getFullYear() + 1);
    const when = `${next.slice(8)}/${next.slice(5, 7)}/${next.slice(0, 4)}`;
    box.append(el('div', t(`Next: ${when}`, `Επόμενη: ${when}`), 'dim'));
  }
  return box;
}

// The church whose less used choices are open.
let moreFor = '';
function select(c, lit) {
  $('picked').hidden = false;
  const go = el('button', t('DIRECTIONS', 'ΟΔΗΓΙΕΣ'), 'wide'); go.onclick = () => directions(c);
  const open = moreFor === markKey(c);
  const more = el('button', t('MORE', 'ΠΕΡΙΣΣΟΤΕΡΑ') + (open ? ' ▴' : ' ▾'), 'wide quiet');
  more.setAttribute('aria-expanded', open);
  more.onclick = () => { moreFor = open ? '' : markKey(c); select(c, lit); };
  const rest = [];
  if (open) {
    const fix = el('button', t('EDIT ON OPENSTREETMAP', 'ΔΙΟΡΘΩΣΗ ΣΤΟ OPENSTREETMAP'), 'wide'); fix.onclick = () => improve(c);
    rest.push(marking(c), fix);
  }
  const lines = [el('h2', c.monastery ? t('MONASTERY', 'ΜΟΝΑΣΤΗΡΙ') : t('CHURCH', 'ΝΑΟΣ')), el('div', titled(c))];
  if (localName(c)) lines.push(el('div', localName(c), 'dim'));
  if (lit) lines.push(el('div', t('celebrating today', 'γιορτάζει σήμερα'), 'dim'));
  $('picked').replaceChildren(...lines, naming(c), go, visited(c), more, ...rest);
}
function chooseHome() {
  choosing = true; clearTimeout(looking);
  $('near').replaceChildren(el('h2', t('WHERE IS HOME?', 'ΠΟΥ ΜΕΝΕΤΕ;')), el('div', t('Press on the map where you live. Zoom in first to be exact. It stays on this computer.', 'Πατήστε στον χάρτη εκεί που μένετε. Ζουμάρετε πρώτα για ακρίβεια. Μένει σε αυτόν τον υπολογιστή.')));
}
async function near() {
  clearTimeout(looking);
  if ($('near').hidden || !home) return;
  const [lat, lon] = home;
  const found = await get(`api/churches?area=${[lat - .23, lon - .3, lat + .23, lon + .3].map(v => v.toFixed(3)).join(',')}`)
    .catch(() => ({ error: 'Could not load the map data.' }));
  if ($('near').hidden || choosing || home[0] !== lat || home[1] !== lon) return;
  const all = (found.list || [])
    .map(c => ({ c, d: km(home, [c.lat, c.lon]), lit: isLit(c) }))
    .filter(x => x.d <= RANGE).sort((a, b) => a.d - b.d);
  const lit = all.filter(x => x.lit);
  const list = lit.length ? lit.slice(0, 12) : all.filter(x => churchName(x.c)).slice(0, 5);
  const note = found.pending ? t('Looking around you…', 'Αναζήτηση γύρω σας…')
    : found.error && !all.length ? trouble(found.error)
    : lit.length ? t(`${lit.length} within ${RANGE} km`, `${lit.length} σε ακτίνα ${RANGE} χλμ`)
    : all.length ? t(`No church within ${RANGE} km has a name matching today. The closest:`, `Κανένας ναός σε ακτίνα ${RANGE} χλμ δεν έχει όνομα που ταιριάζει σήμερα. Οι πιο κοντινοί:`)
    : t(`No churches found within ${RANGE} km.`, `Δεν βρέθηκαν ναοί σε ακτίνα ${RANGE} χλμ.`);
  const change = el('button', t('CHANGE HOME', 'ΑΛΛΑΓΗ ΣΠΙΤΙΟΥ')); change.onclick = chooseHome;
  $('near').replaceChildren(el('h2', t('CELEBRATING NEAR YOU', 'ΓΙΟΡΤΑΖΟΥΝ ΚΟΝΤΑ ΣΑΣ')), el('div', note, 'dim'), ...list.map(({ c, d, lit }) => {
    const row = el('div', '', 'row');
    row.append(el('span', titled(c), lit ? 'lit' : ''), el('span', `${d < 10 ? d.toFixed(1) : Math.round(d)} ${t('km', 'χλμ')}`, 'dim'));
    row.onclick = () => { Object.assign(view, { lat:c.lat, lon:c.lon, zoom:Math.max(view.zoom, 30) }); select(c, lit); moved(); };
    return row;
  }), change);
  if (found.pending || found.error) looking = setTimeout(near, found.error ? 61000 : 2000);
}
// The places to jump to, folded away until asked for.
function spots(open) {
  $('spots').hidden = !open; $('places').setAttribute('aria-expanded', open);
  $('places').textContent = t('PLACES', 'ΜΕΡΗ') + (open ? ' ▴' : ' ▾');
  if (!open) return;
  // The panels below would be covered.
  $('near').hidden = $('visits').hidden = true; choosing = false; clearTimeout(looking);
  $('nearby').classList.remove('on'); $('seen').classList.remove('on');
}
$('places').onclick = () => spots($('spots').hidden);

$('nearby').onclick = () => {
  spots(false);
  const open = $('near').hidden;
  $('visits').hidden = true; $('seen').classList.remove('on');
  $('near').hidden = !open; choosing = false; clearTimeout(looking);
  $('nearby').classList.toggle('on', open);
  if (!open) return;
  if (home) { $('near').replaceChildren(el('h2', t('CELEBRATING NEAR YOU', 'ΓΙΟΡΤΑΖΟΥΝ ΚΟΝΤΑ ΣΑΣ')), el('div', t('Looking around you…', 'Αναζήτηση γύρω σας…'), 'dim')); near(); }
  else chooseHome();
};

$('seen').onclick = () => {
  spots(false);
  const open = $('visits').hidden;
  $('near').hidden = true; choosing = false; clearTimeout(looking); $('nearby').classList.remove('on');
  $('visits').hidden = !open; $('seen').classList.toggle('on', open);
  visits();
};

let drag = null;
canvas.onpointerdown = e => { drag = { x:e.clientX, y:e.clientY, lat:view.lat, lon:view.lon, far:false }; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 4) drag.far = true;
  view.lat = Math.max(-80, Math.min(80, drag.lat + dy/scale())); view.lon = drag.lon - dx/(scale()*.78); paint();
};
canvas.onpointerup = e => {
  if (drag && !drag.far && choosing) {
    home = inverse(e.clientX, e.clientY); choosing = false;
    try { localStorage.setItem('home', JSON.stringify(home)); } catch (e) {}
    $('near').replaceChildren(el('h2', t('CELEBRATING NEAR YOU', 'ΓΙΟΡΤΑΖΟΥΝ ΚΟΝΤΑ ΣΑΣ')), el('div', t('Looking around you…', 'Αναζήτηση γύρω σας…'), 'dim'));
    paint(); near();
  } else if (drag && !drag.far) {
    picked = hits.filter(h => Math.hypot(h.x - e.clientX, h.y - e.clientY) < 12).pop();
    $('picked').hidden = !picked;
    if (picked) select(picked.c, picked.lit);
    else {
      // A numbered circle opens up: go there and closer.
      const group = groups.find(o => Math.hypot(o.x - e.clientX, o.y - e.clientY) <= o.r + 2);
      if (group) { Object.assign(view, { lat:group.lat, lon:group.lon, zoom:Math.min(CLOSEST, view.zoom*3) }); moved(); }
    }
  } else moved();
  drag = null;
};
// Changes the zoom, keeping what is under (x, y) where it is.
function zoomAt(x, y, zoom) {
  const [lat, lon] = inverse(x, y);
  view.zoom = Math.max(.5, Math.min(CLOSEST, zoom));
  const [lat2, lon2] = inverse(x, y);
  view.lat += lat - lat2; view.lon += lon - lon2; moved();
}
// A pinch arrives as a wheel with Ctrl in some browsers, and as a gesture in the Mac app.
canvas.onwheel = e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, view.zoom * Math.exp(-e.deltaY*(e.ctrlKey ? .012 : .0015))); };
let pinched = 1;
canvas.addEventListener('gesturestart', e => { e.preventDefault(); pinched = view.zoom; });
canvas.addEventListener('gesturechange', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, pinched * e.scale); });
canvas.ondblclick = e => { if (!choosing) zoomAt(e.clientX, e.clientY, view.zoom * (e.shiftKey ? .5 : 2)); };
$('closer').onclick = () => zoomAt(innerWidth/2, innerHeight/2, view.zoom * 2);
$('farther').onclick = () => zoomAt(innerWidth/2, innerHeight/2, view.zoom / 2);
for (const b of document.querySelectorAll('[data-v]')) b.onclick = () => { const [lat, lon, zoom] = b.dataset.v.split(',').map(Number); Object.assign(view, { lat, lon, zoom }); spots(false); moved(); };
