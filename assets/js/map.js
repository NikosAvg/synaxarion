'use strict';
// Lumen Grid.
const canvas = $('map');
let g = canvas.getContext('2d');
// Draws an icon somewhere other than the map.
const icon = (context, draw) => { const map = g; g = context; draw(); g = map; };
const view = { lat:38.4, lon:23.9, zoom:1 };
let countries = [], land = [], churches = [], coast = [], shore = [], hits = [], groups = [], picked = null, timer = null;
const CLOSEST = 800; // about a metre to a pixel
const scale = () => Math.min(innerWidth/13, innerHeight/8.5) * view.zoom;
const project = (lon, lat) => [innerWidth/2 + (lon - view.lon)*scale()*.78, innerHeight/2 - (lat - view.lat)*scale()];
const inverse = (x, y) => [view.lat - (y - innerHeight/2)/scale(), view.lon + (x - innerWidth/2)/(scale()*.78)];

// A domed church with its cross, and for a monastery the same dome rising
// behind a battlemented wall with a gate. `s` is half the width.
function church(x, y, s, color) {
  g.fillStyle = g.strokeStyle = color; g.lineWidth = Math.max(1, s*.2);
  g.beginPath(); g.rect(x - s*.75, y, s*1.5, s); g.arc(x, y, s*.6, Math.PI, 0); g.fill();
  g.beginPath(); g.moveTo(x, y - s*.55); g.lineTo(x, y - s*1.5); g.moveTo(x - s*.35, y - s*1.15); g.lineTo(x + s*.35, y - s*1.15); g.stroke();
}
function monastery(x, y, s, color) {
  church(x, y - s*.35, s*.8, color);
  g.beginPath(); g.moveTo(x - s*1.3, y + s);
  for (const [dx, dy] of [[-1.3,-.1],[-.9,-.1],[-.9,.2],[-.55,.2],[-.55,-.1],[-.2,-.1],[-.2,.2],[.2,.2],[.2,-.1],[.55,-.1],[.55,.2],[.9,.2],[.9,-.1],[1.3,-.1],[1.3,1]]) g.lineTo(x + s*dx, y + s*dy);
  g.fill();
  g.fillStyle = '#06060f'; g.beginPath(); g.rect(x - s*.25, y + s*.6, s*.5, s*.42); g.arc(x, y + s*.6, s*.25, Math.PI, 0); g.fill();
}

// Churches that would cover each other become one circle with their number.
// Close in there is room, and two on the same spot must still be reachable.
const APART = 40;
function gather(list) {
  if (view.zoom >= 200) return list.map(({ c }) => ({ c, many: 1 }));
  const cells = new Map(), found = [];
  for (const { c } of list) {
    const [x, y] = project(c.lon, c.lat), i = Math.floor(x/APART), j = Math.floor(y/APART);
    let home = null;
    for (let a = i - 1; a <= i + 1 && !home; a++) for (let b = j - 1; b <= j + 1 && !home; b++)
      home = cells.get(`${a},${b}`)?.find(o => Math.hypot(o.x - x, o.y - y) < APART);
    if (home) { home.many++; home.lat += c.lat; home.lon += c.lon; home.monastery &&= !!c.monastery; continue; }
    const group = { c, x, y, many: 1, lat: c.lat, lon: c.lon, monastery: !!c.monastery };
    const key = `${i},${j}`;
    cells.has(key) ? cells.get(key).push(group) : cells.set(key, [group]);
    found.push(group);
  }
  return found;
}
function bubble(group) {
  const [x, y] = project(group.lon/group.many, group.lat/group.many);
  const r = Math.min(17, 8 + Math.log2(group.many)*1.6);
  g.fillStyle = ink.sea; g.strokeStyle = group.monastery ? ink.abbey : ink.lamp; g.lineWidth = 1.5;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = g.strokeStyle; g.font = '600 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(group.many, x, y + .5);
  groups.push({ x, y, r, lat: group.lat/group.many, lon: group.lon/group.many });
}

// Close in, each church is named under its icon. Today's and your own come
// first, then monasteries; a name that would cover an icon or another is left out.
const NAMED = 60;
function captions() {
  if (view.zoom < NAMED) return;
  g.font = '12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = ink.land;
  const taken = hits.map(h => ({ x: h.x, y: h.y, half: 11, high: 11 }));
  for (const bubble of groups) taken.push({ x: bubble.x, y: bubble.y, half: bubble.r, high: bubble.r });
  const rank = ({ c, lit }) => lit ? 0 : marks[markKey(c)] ? 1 : c.monastery ? 2 : 3;
  for (const hit of [...hits].sort((a, b) => rank(a) - rank(b))) {
    let name = churchName(hit.c);
    if (!name) continue;
    if (name.length > 36) name = name.slice(0, 35).trim() + '…';
    const x = hit.x, y = hit.y + 22, half = g.measureText(name).width/2 + 4;
    if (taken.some(o => Math.abs(o.x - x) < o.half + half && Math.abs(o.y - y) < o.high + 8)) continue;
    taken.push({ x, y, half, high: 8 });
    g.fillStyle = hit.lit ? ink.gold : ink.text;
    g.strokeText(name, x, y); g.fillText(name, x, y);
  }
}

// Country names, the more important first; one that would run into another is left out.
function names() {
  g.font = '600 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '2px';
  g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = ink.land; g.fillStyle = ink.text;
  const taken = [];
  for (const [lon, lat, en, el] of countries) {
    const [x, y] = project(lon, lat);
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
    const name = capitals(t(en, el)), half = g.measureText(name).width/2 + 6;
    if (taken.some(o => Math.abs(o.x - x) < o.half + half && Math.abs(o.y - y) < 18)) continue;
    taken.push({ x, y, half });
    g.globalAlpha = .7; g.strokeText(name, x, y); g.fillText(name, x, y);
  }
  g.globalAlpha = 1; g.letterSpacing = '0px';
}

// A line of a round length, to judge distances by.
function ruler() {
  // Pixels to a metre, across the middle of the view.
  const px = scale()*.78 / (111200*Math.cos(view.lat*Math.PI/180));
  const step = 10 ** Math.floor(Math.log10(130/px));
  const metres = [5, 2, 1].map(n => n*step).find(v => v*px <= 130);
  const wide = metres*px, x = (innerWidth - wide)/2, y = innerHeight - 22;
  const label = metres < 1000 ? `${metres} ${t('m', 'μ')}` : `${metres/1000} ${t('km', 'χλμ')}`;
  const line = () => { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x, y); g.lineTo(x + wide, y); g.lineTo(x + wide, y - 5); g.stroke(); };
  g.font = '12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineJoin = 'round';
  g.strokeStyle = ink.land; g.lineWidth = 4; line(); g.strokeText(label, x + wide/2, y - 4);
  g.strokeStyle = g.fillStyle = ink.text; g.lineWidth = 1.5; line(); g.fillText(label, x + wide/2, y - 4);
}

// Greek capitals are written without accents.
const capitals = text => text.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toUpperCase();

function paint() {
  if ($('lumen').hidden) return;
  const r = devicePixelRatio || 1;
  canvas.width = innerWidth*r; canvas.height = innerHeight*r; g.setTransform(r, 0, 0, r, 0, 0);
  g.fillStyle = ink.sea; g.fillRect(0, 0, innerWidth, innerHeight);
  g.lineWidth = 1;
  // Up close the real coastline replaces the rough bundled map.
  const real = view.zoom >= 4 && coast.length > 0;
  for (const shape of real ? [] : land) {
    g.beginPath(); shape.p.forEach(([lon, lat], i) => { const [x, y] = project(lon, lat); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.fillStyle = ink.land; g.fill(); g.strokeStyle = ink.shore; g.stroke();
  }
  if (real && shore.length) {
    // All rings as one shape, so that lagoons stay water.
    g.beginPath();
    for (const ring of shore) { ring.forEach(([lon, lat], i) => { const [x, y] = project(lon, lat); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
    g.fillStyle = ink.land; g.fill();
  }
  if (real) {
    g.strokeStyle = ink.coast; g.lineWidth = 1.5;
    for (const line of coast) {
      g.beginPath(); line.forEach(([lon, lat], i) => { const [x, y] = project(lon, lat); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    }
  }
  names();
  hits = []; groups = [];
  const near = churches.filter(c => { const [x, y] = project(c.lon, c.lat); return x > -60 && y > -60 && x < innerWidth + 60 && y < innerHeight + 60; })
    .map(c => ({ c, lit: isLit(c) }));
  // Today's churches and your own are always drawn one by one, on top.
  const own = ({ c, lit }) => lit || marks[markKey(c)]?.parish || marks[markKey(c)]?.visited || marks[markKey(c)]?.wish;
  const single = near.filter(own).sort((a, b) => a.lit - b.lit);
  const crowd = gather(near.filter(n => !own(n)));
  for (const group of crowd) if (group.many > 1) bubble(group);
  for (const { c, lit } of [...crowd.filter(o => o.many === 1).map(o => ({ c: o.c, lit: false })), ...single]) {
    const [x, y] = project(c.lon, c.lat);
    g.shadowColor = ink.gold; g.shadowBlur = lit ? 18 : 0;
    // Smaller in the wide view, where they crowd together.
    const size = Math.max(3.5, Math.min(8, 3 + view.zoom*.35)) * (lit ? 1.35 : 1);
    (c.monastery ? monastery : church)(x, y, size, lit ? ink.gold : c.monastery ? ink.abbey : ink.lamp);
    if (marks[markKey(c)]?.parish) {
      g.shadowBlur = 0; g.strokeStyle = ink.mark; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, size*2.1, 0, 7); g.stroke();
    }
    if (marks[markKey(c)]?.visited) {
      // A tick beside the roof.
      g.shadowBlur = 0; g.strokeStyle = ink.gold; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x + size*.8, y - size*.9); g.lineTo(x + size*1.3, y - size*.4); g.lineTo(x + size*2.2, y - size*1.6); g.stroke();
    }
    if (marks[markKey(c)]?.wish) {
      // A small flag beside the roof.
      g.shadowBlur = 0; g.strokeStyle = g.fillStyle = ink.mark; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x - size*1.5, y); g.lineTo(x - size*1.5, y - size*1.9); g.stroke();
      g.beginPath(); g.moveTo(x - size*1.5, y - size*1.9); g.lineTo(x - size*2.6, y - size*1.5); g.lineTo(x - size*1.5, y - size*1.1); g.fill();
    }
    hits.push({ x, y, c, lit });
  }
  g.shadowBlur = 0;
  captions();
  if (home) {
    const [x, y] = project(home[1], home[0]);
    g.strokeStyle = ink.mark; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke();
    g.beginPath(); g.arc(x, y, 2, 0, 7); g.stroke();
  }
  ruler();
}

let mapTurn = 0;
async function ask() {
  clearTimeout(timer);
  if ($('lumen').hidden) return;
  const turn = ++mapTurn;
  const [n, w] = inverse(0, 0), [s, e] = inverse(innerWidth, innerHeight);
  const found = await get(`api/churches?area=${[s, w, n, e].map(v => v.toFixed(3)).join(',')}`)
    .catch(() => ({ error: 'Could not load the map data.' }));
  if (turn !== mapTurn) return; // the map has moved on since
  if (found.list) { learn(found.list); churches = found.list; coast = found.coast || []; shore = found.land || []; }
  $('loading').hidden = !found.pending;
  $('status').textContent = found.wide ? t('Zoom in to light the churches.', 'Ζουμάρετε για να ανάψουν οι ναοί.')
    : found.error && found.list ? t(`${found.list.length} shown from saved data`, `${found.list.length} από τα αποθηκευμένα`)
    : found.error ? trouble(found.error)
    : found.pending ? t('Loading this area…', 'Φόρτωση της περιοχής…')
    : `${found.list.length} ${found.near ? t('churches and monasteries', 'ναοί και μοναστήρια') : t('monasteries · zoom in for churches', 'μοναστήρια · ζουμάρετε για ναούς')}`;
  paint();
  if (found.pending || found.error) timer = setTimeout(ask, found.error ? 61000 : 2000);
}
let wait = null;
// Shows the loader as soon as the map moves; an answer for the old place is dropped.
const moved = () => { mapTurn++; clearTimeout(timer); $('loading').hidden = false; paint(); clearTimeout(wait); wait = setTimeout(ask, 700); };

// Finding a church by name, nearest to the middle of the view first.
let typing = null, sought = 0;
async function search() {
  const turn = ++sought, text = $('q').value.trim();
  const found = text ? await get('api/search?q=' + encodeURIComponent(text)).catch(() => []) : [];
  if (turn !== sought) return;
  const here = [view.lat, view.lon];
  // The names you gave are kept here, not in the map data.
  const words = plain(text).split(/\s+/).filter(Boolean);
  const named = words.join('').length < 3 ? [] : Object.values(marks).filter(o => o.mine && words.every(w => plain(o.mine).includes(w)));
  const known = new Set(named.map(markKey));
  const all = [...named, ...found.filter(c => !known.has(markKey(c)))];
  const list = all.map(c => ({ c, d: km(here, [c.lat, c.lon]) })).sort((a, b) => a.d - b.d).slice(0, 12);
  $('hits').hidden = text.length < 3;
  $('hits').replaceChildren(...list.map(({ c, d }) => {
    const row = el('div', '', 'row');
    row.append(el('span', churchName(c)), el('span', `${d < 10 ? d.toFixed(1) : Math.round(d)} ${t('km', 'χλμ')}`, 'dim'));
    row.onclick = () => {
      $('hits').hidden = true; $('q').blur();
      Object.assign(view, { lat:c.lat, lon:c.lon, zoom:Math.max(view.zoom, 30) });
      select(c, isLit(c));
      churches = [c, ...churches.filter(o => o.lat !== c.lat || o.lon !== c.lon)];
      moved();
    };
    return row;
  }));
  if (!list.length) $('hits').append(el('div', t('Nothing in the areas loaded so far. Visit the area on the map first.', 'Τίποτα στις περιοχές που έχουν φορτωθεί. Δείτε πρώτα την περιοχή στον χάρτη.'), 'dim'));
  else $('hits').append(el('div', t(`${all.length} found`, `${all.length} βρέθηκαν`), 'dim'));
}
$('q').oninput = () => { clearTimeout(typing); typing = setTimeout(search, 300); };
$('q').onfocus = () => { $('picked').hidden = true; if ($('q').value.trim()) search(); };
$('q').onkeydown = e => {
  if (e.key === 'Enter') $('hits').querySelector('.row')?.click();
  if (e.key === 'Escape') { $('q').value = ''; $('hits').hidden = true; $('q').blur(); }
};
canvas.addEventListener('pointerdown', () => { $('hits').hidden = true; $('q').blur(); });

// A copy of every church in Greece, for search and near me without waiting.
async function greece(start) {
  const s = await get('api/greece' + (start ? '?download=1' : '')).catch(() => null);
  if (!s) return;
  $('all').textContent = s.busy ? t('DOWNLOADING…', 'ΓΙΝΕΤΑΙ ΛΗΨΗ…') : s.count ? t('UPDATE GREECE', 'ΕΝΗΜΕΡΩΣΗ ΕΛΛΑΔΑΣ') : t('DOWNLOAD ALL OF GREECE', 'ΛΗΨΗ ΟΛΗΣ ΤΗΣ ΕΛΛΑΔΑΣ');
  $('all').disabled = s.busy;
  $('all-note').textContent = s.error ? trouble(s.error)
    : s.busy ? t('This can take a few minutes.', 'Μπορεί να πάρει μερικά λεπτά.')
    : s.count ? t(`${s.count} churches saved on this computer`, `${s.count} ναοί αποθηκευμένοι στον υπολογιστή`) : '';
  // Once Greece is saved, the button waits under the map key.
  settled = !!s.count && !s.busy && !s.error;
  tidy();
  if (s.busy) setTimeout(greece, 3000);
  else if (start === undefined && s.count) ask();
}
$('all').onclick = () => greece(true);
let settled = false;
const tidy = () => { $('saved').hidden = settled && $('key').hidden; };
$('keys').onclick = () => {
  const open = $('key').hidden;
  $('key').hidden = !open; tidy();
  $('keys').setAttribute('aria-expanded', open);
  $('keys').textContent = t('MAP KEY', 'ΥΠΟΜΝΗΜΑ') + (open ? ' ▴' : ' ▾');
};
