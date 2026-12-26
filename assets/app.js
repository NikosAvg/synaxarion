'use strict';
const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
// English or Greek. Changing it reloads the page, so every text is drawn anew.
let lang = navigator.language.startsWith('el') ? 'el' : 'en';
try { lang = localStorage.getItem('lang') || lang; } catch (e) {}
const greek = lang === 'el';
const t = (en, el) => greek ? el : en;
document.documentElement.lang = lang;
if (greek) {
  for (const node of document.querySelectorAll('[data-el]')) node.textContent = node.dataset.el;
  for (const node of document.querySelectorAll('[data-el-placeholder]')) node.placeholder = node.dataset.elPlaceholder;
}
const WEEKDAYS = greek ? ['Κυριακή','Δευτέρα','Τρίτη','Τετάρτη','Πέμπτη','Παρασκευή','Σάββατο'] : ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// The engine names feasts in Greek and the fasts in English.
const FEASTS = {
  'Περιτομή του Χριστού · Αγίου Βασιλείου':'Circumcision of Christ · Saint Basil', 'Άγια Θεοφάνεια':'Theophany', 'Τριών Ιεραρχών':'The Three Hierarchs',
  'Υπαπαντή του Κυρίου':'Presentation of the Lord', 'Ευαγγελισμός της Θεοτόκου':'Annunciation', 'Αγίων Κωνσταντίνου και Ελένης':'Saints Constantine and Helen',
  'Γενέσιον του Προδρόμου':'Nativity of the Forerunner', 'Αγίων Πέτρου και Παύλου':'Saints Peter and Paul', 'Προφήτη Ηλία':'Prophet Elijah',
  'Μεταμόρφωση του Σωτήρος':'Transfiguration', 'Κοίμηση της Θεοτόκου':'Dormition of the Theotokos', 'Αποτομή του Προδρόμου':'Beheading of the Forerunner',
  'Γενέθλιον της Θεοτόκου':'Nativity of the Theotokos', 'Ύψωση του Τιμίου Σταυρού':'Exaltation of the Holy Cross', 'Αγίου Δημητρίου':'Saint Demetrius',
  'Σύναξη των Αρχαγγέλων':'Synaxis of the Archangels', 'Εισόδια της Θεοτόκου':'Entry of the Theotokos', 'Αγίου Ανδρέα':'Saint Andrew',
  'Αγίου Νικολάου':'Saint Nicholas', 'Αγίου Σπυρίδωνα':'Saint Spyridon', 'Αγίου Διονυσίου':'Saint Dionysius', 'Χριστούγεννα':'Christmas',
  'Σύναξη της Θεοτόκου':'Synaxis of the Theotokos', 'Αγίου Στεφάνου':'Saint Stephen', 'Καθαρά Δευτέρα':'Clean Monday',
  'Κυριακή της Ορθοδοξίας':'Sunday of Orthodoxy', 'Κυριακή των Βαΐων':'Palm Sunday', 'Μεγάλη Παρασκευή':'Good Friday', 'Άγιον Πάσχα':'Holy Pascha',
  'Ζωοδόχου Πηγής':'Life-giving Spring', 'Ανάληψη του Κυρίου':'Ascension', 'Πεντηκοστή':'Pentecost', 'Αγίου Πνεύματος':'Holy Spirit',
  'Αγίων Πάντων':'All Saints', 'Αγίου Γεωργίου':'Saint George',
};
const FASTS = {
  'No fast':'Κατάλυση εις πάντα', 'Fish allowed':'Κατάλυση ιχθύος', 'Oil and wine allowed':'Κατάλυση οίνου και ελαίου', 'Fast':'Νηστεία',
  'Strict fast, no oil':'Αυστηρή νηστεία, χωρίς λάδι', 'Dairy, eggs and fish, no meat':'Τυρί, αυγά και ψάρι, όχι κρέας',
  'the twelve days of Christmas':'Δωδεκαήμερο', 'week of the Publican and the Pharisee':'εβδομάδα Τελώνου και Φαρισαίου', 'Bright Week':'Διακαινήσιμος Εβδομάδα',
  'week after Pentecost':'εβδομάδα μετά την Πεντηκοστή', 'eve of Theophany':'παραμονή των Θεοφανείων', 'Theophany':'Θεοφάνεια', 'cheesefare week':'εβδομάδα της Τυρινής',
  'Palm Sunday':'Κυριακή των Βαΐων', 'Annunciation':'Ευαγγελισμός', 'Holy Saturday':'Μεγάλο Σάββατο', 'Holy Thursday':'Μεγάλη Πέμπτη', 'Holy Week':'Μεγάλη Εβδομάδα',
  'Great Lent':'Μεγάλη Τεσσαρακοστή', 'beheading of the Forerunner':'Αποτομή του Προδρόμου', 'Exaltation of the Cross':'Ύψωση του Σταυρού',
  'Transfiguration':'Μεταμόρφωση', 'Dormition fast':'νηστεία του Δεκαπενταύγουστου', "Apostles' fast":'νηστεία των Αποστόλων', 'Nativity fast':'νηστεία των Χριστουγέννων',
  'feast on a fasting day':'γιορτή σε ημέρα νηστείας', 'Wednesday':'Τετάρτη', 'Friday':'Παρασκευή',
};
const feast = name => greek ? name : FEASTS[name] || name;
const fast = name => greek ? FASTS[name] || name : name;
// "1 Timothy 6:11-16" with the book's name in Greek.
const BOOKS = { Matthew:'Ματθαίου', Mark:'Μάρκου', Luke:'Λουκά', John:'Ιωάννου', Acts:'Πράξεις', Romans:'Προς Ρωμαίους',
  '1 Corinthians':'Προς Κορινθίους Α΄', '2 Corinthians':'Προς Κορινθίους Β΄', Galatians:'Προς Γαλάτας', Ephesians:'Προς Εφεσίους',
  Philippians:'Προς Φιλιππησίους', Colossians:'Προς Κολοσσαείς', '1 Thessalonians':'Προς Θεσσαλονικείς Α΄', '2 Thessalonians':'Προς Θεσσαλονικείς Β΄',
  '1 Timothy':'Προς Τιμόθεον Α΄', '2 Timothy':'Προς Τιμόθεον Β΄', Titus:'Προς Τίτον', Philemon:'Προς Φιλήμονα', Hebrews:'Προς Εβραίους',
  James:'Ιακώβου', '1 Peter':'Πέτρου Α΄', '2 Peter':'Πέτρου Β΄', '1 John':'Ιωάννου Α΄', '2 John':'Ιωάννου Β΄', '3 John':'Ιωάννου Γ΄', Jude:'Ιούδα' };
const passage = c => greek ? c.replace(/^(.*?) (?=\d)/, (all, book) => `${BOOKS[book] || book} `) : c;
// The window with the words of a reading.
async function openPassage(what, citation) {
  const found = await get('api/passage?c=' + encodeURIComponent(citation)).catch(() => null);
  // The original Greek, Vamvas or English, as chosen last time.
  let version = greek ? 'el' : 'en';
  try { version = localStorage.getItem('version') || version; } catch (e) {}
  const show = () => {
    $('passage-title').textContent = `${what}: ${passage(citation)}`;
    for (const b of $('passage-versions').children) b.classList.toggle('on', b.dataset.version === version);
    const body = [];
    let para = el('p'), chapter = null;
    for (const v of found?.verses || []) {
      if (!v[version]) continue;
      if (v.gap) { body.push(para, el('p', '…', 'dim')); para = el('p'); chapter = null; }
      para.append(el('sup', v.chapter === chapter ? v.verse : `${v.chapter}:${v.verse}`), v[version] + ' ');
      chapter = v.chapter;
    }
    body.push(para);
    if (!found?.verses) body.splice(0, body.length, el('p', t('The text of this reading is not available.', 'Το κείμενο δεν είναι διαθέσιμο.')));
    $('passage-text').replaceChildren(...body);
    $('passage-source').textContent = {
      el: t('Original Greek: Byzantine Textform', 'Βυζαντινό κείμενο (Robinson–Pierpont)'),
      vamvas: t('Translation of Neophytos Vamvas, 1850, in katharevousa', 'Μετάφραση Νεοφύτου Βάμβα, 1850, στην καθαρεύουσα'),
      en: t('World English Bible', 'Αγγλικά: World English Bible') }[version];
  };
  for (const b of $('passage-versions').children) b.onclick = () => {
    version = b.dataset.version;
    try { localStorage.setItem('version', version); } catch (e) {}
    show();
    $('passage-text').scrollTop = 0;
  };
  show();
  $('passage').hidden = false;
  $('passage-text').scrollTop = 0;
  $('passage-close').focus();
}
const closePassage = () => { $('passage').hidden = true; };
// Messages from the engine when the map server fails.
const trouble = e => !greek ? e
  : e.includes('busy') ? 'ο διακομιστής χαρτών είναι απασχολημένος, δοκιμάστε σε λίγο'
  : e.startsWith('could not') || e.startsWith('Could not') ? 'δεν ήταν δυνατή η σύνδεση'
  : 'ο διακομιστής χαρτών δεν απάντησε σωστά';
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const long = s => new Date(s + 'T12:00').toLocaleDateString(t('en-GB', 'el-GR'), { day:'numeric', month:'long', year:'numeric' });
const short = s => new Date(s + 'T12:00').toLocaleDateString(t('en-GB', 'el-GR'), { day:'numeric', month:'short' });
const days = n => n === 0 ? t('today', 'σήμερα') : n === 1 ? t('tomorrow', 'αύριο') : t(`in ${n} days`, `σε ${n} ημέρες`);
const get = async url => (await fetch(url)).json();

let offset = 0, today = null, shown = null, people = [];
try { people = JSON.parse(localStorage.getItem('people')) || []; } catch (e) {}
const keep = () => { try { localStorage.setItem('people', JSON.stringify(people)); } catch (e) {} };
const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
const mine = name => people.some(p => plain(p) === plain(name));

function chips(group) {
  const box = el('div');
  for (const n of group) box.append(el('span', n, mine(n) ? 'name mine' : 'name'));
  return box;
}

// One chip for each group of names, your own people first and then the groups
// with the most forms. Press a chip to see the other forms.
function drawNames(groups) {
  const forms = el('div'); forms.id = 'forms';
  const short_ = groups.filter(g => g.length < 60).sort((a, b) => b.some(mine) - a.some(mine) || b.length - a.length);
  const main = short_.map(g => {
    const yours = g.find(mine);
    if (g.length === 1) return el('span', g[0], yours ? 'name mine' : 'name');
    const chip = el('button', yours || g[0], yours ? 'name mine' : 'name');
    chip.append(el('small', `+${g.length - 1}`));
    chip.onclick = () => {
      const open = !chip.classList.contains('open');
      for (const other of $('names').querySelectorAll('.open')) other.classList.remove('open');
      chip.classList.toggle('open', open);
      forms.replaceChildren(...(open ? [chips(g)] : []));
    };
    return chip;
  });
  const long_ = groups.filter(g => g.length >= 60).map(g => {
    const more = el('details'); more.append(el('summary', t(`${g.length} names with no saint's day of their own`, `${g.length} ονόματα χωρίς δική τους γιορτή`)), chips(g)); more.open = g.some(mine);
    return more;
  });
  $('names').replaceChildren(...main, forms, ...long_);
}

// Today's feast and fast for the menu bar.
function tellMenuBar(d) {
  if (!desktop) return;
  const lines = { feast:d.feasts.map(feast).join(' · ') || `${WEEKDAYS[d.weekday]}, ${short(d.date)}`,
    fast:d.why ? `${fast(d.fast)} · ${fast(d.why)}` : fast(d.fast), open:t('Open Synaxarion', 'Άνοιγμα'), quit:t('Quit', 'Έξοδος') };
  get('api/tray?' + Object.entries(lines).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')).catch(() => {});
}

$('passage-close').onclick = closePassage;
$('passage').onclick = e => { if (e.target === $('passage')) closePassage(); };
addEventListener('keydown', e => { if (e.key === 'Escape') closePassage(); });

// Your people's name days and your parish's feast, as a calendar file.
$('export').onclick = async () => {
  const say = text => { $('export-note').textContent = text; $('export-note').hidden = false; };
  const parish = Object.values(marks).find(m => m.parish && m.feast);
  if (!people.length && !parish) { say(t('Add a name to My people first.', 'Προσθέστε πρώτα ένα όνομα.')); return; }
  const query = [`date=${iso(new Date())}`, `lang=${greek ? 'el' : 'en'}`, ...people.map(p => `name=${encodeURIComponent(p)}`)];
  if (parish) query.push(`church=${encodeURIComponent(churchName(parish) || '')}`, `feast=${encodeURIComponent(parish.feast)}`);
  if (desktop) {
    const done = await get('api/export?' + query.join('&')).then(() => true, () => false);
    say(done ? t('Saved to Downloads and opened in your calendar app.', 'Αποθηκεύτηκε στις Λήψεις και άνοιξε στο ημερολόγιο.') : t('Could not save the file.', 'Δεν ήταν δυνατή η αποθήκευση.'));
  } else {
    const link = el('a'); link.href = 'api/calendar?' + query.join('&'); link.download = 'Synaxarion.ics'; link.click();
    say(t('Calendar file downloaded.', 'Το αρχείο κατέβηκε.'));
  }
};

// Desktop only: open in the menu bar when the computer starts.
async function atLogin(change) {
  if (!desktop) return;
  const state = await get('api/autostart' + (change === undefined ? '' : `?set=${change ? 1 : 0}`)).catch(() => null);
  if (!state || state.on === undefined) return;
  $('login').hidden = false;
  $('login').textContent = state.on ? t('START AT LOGIN: ON', 'ΕΚΚΙΝΗΣΗ ΜΕ ΤΟΝ ΥΠΟΛΟΓΙΣΤΗ: ΝΑΙ') : t('START AT LOGIN: OFF', 'ΕΚΚΙΝΗΣΗ ΜΕ ΤΟΝ ΥΠΟΛΟΓΙΣΤΗ: ΟΧΙ');
  $('login').classList.toggle('on', state.on);
  $('login').onclick = () => atLogin(!state.on);
}

function draw() {
  const d = shown;
  if (offset === 0) tellMenuBar(d);
  document.body.dataset.season = d.season;
  readColours();
  if (!$('lumen').hidden) paint();
  drawEaster();
  $('date').textContent = `${WEEKDAYS[d.weekday]}, ${long(d.date)}`;
  $('feasts').textContent = d.feasts.map(feast).join(' · ');
  $('fast').textContent = d.why ? `${fast(d.fast)} · ${fast(d.why)}` : fast(d.fast);
  $('tone').textContent = d.tone ? t(`Tone ${d.tone} of 8`, `Ήχος ${d.tone} από 8`) : '';
  const read = d.readings ? [[t('Apostle', 'Απόστολος'), d.readings.epistle], [t('Gospel', 'Ευαγγέλιο'), d.readings.gospel]].filter(r => r[1].length) : [];
  $('readings').replaceChildren(...read.map(([what, list]) => {
    const row = el('div', `${what}: `);
    list.forEach((c, i) => {
      const link = el('button', passage(c), 'cite');
      link.onclick = () => openPassage(what, c);
      row.append(i ? ' · ' : '', link);
    });
    return row;
  }));
  $('readings').hidden = !read.length;
  drawNames(d.names);
  if (!d.names.length) $('names').append(el('span', t('none listed', 'καμία'), 'dim'));
  $('week').replaceChildren(...d.week.map(w => {
    const row = el('div', '', 'row');
    const what = [...w.feasts.map(feast), w.names.slice(0, 4).join(', ')].filter(Boolean).join(' · ');
    row.title = what; // the whole line, if it was cut short
    row.append(el('span', `${WEEKDAYS[w.weekday].slice(0, 3)} ${short(w.date)}`), el('span', what), el('span', fast(w.fast), 'dim'));
    return row;
  }));
  // Press it to see that day, and Pascha's colours.
  const easter = el('div', `${t('Pascha', 'Πάσχα')}: ${long(d.pascha.date)} · ${days(d.pascha.in)}`, 'jump');
  easter.onclick = () => { offset += d.pascha.in; load(); };
  const ahead = [easter];
  if (d.next) ahead.unshift(el('div', `${feast(d.next.name)} · ${days(d.next.in)}`));
  $('ahead').replaceChildren(...ahead);
}

async function load() {
  const at = new Date(); at.setHours(12, 0, 0, 0); at.setDate(at.getDate() + offset);
  const d = await get('api/day?date=' + iso(at));
  shown = d;
  if (offset === 0) today = d;
  draw();
}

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

// Memorials for your own departed. Names and dates stay on this computer.
let departed = [];
try { departed = JSON.parse(localStorage.getItem('departed')) || []; } catch (e) {}
const openDead = new Set();
const keepDead = () => { try { localStorage.setItem('departed', JSON.stringify(departed)); } catch (e) {} };
const memorialName = m => m.kind === 'year' ? (m.years === 1 ? t('1 year', '1 χρόνος') : t(`${m.years} years`, `${m.years} χρόνια`))
  : { '3d':t('3rd day', 'Τριήμερο'), '9d':t('9th day', 'Εννιάμερο'), '40d':t('40 days', '40 ημέρες'),
    '3m':t('3 months', '3 μήνες'), '6m':t('6 months', '6 μήνες'), '9m':t('9 months', '9 μήνες') }[m.kind];
const SOULS = { meatfare:['before Meatfare', 'της Απόκρεω'], theodore:['of Saint Theodore', 'του Αγίου Θεοδώρου'], pentecost:['before Pentecost', 'της Πεντηκοστής'] };
const full = s => new Date(s + 'T12:00').toLocaleDateString(t('en-GB', 'el-GR'), { weekday:'short', day:'numeric', month:'short', year:'numeric' });
const memorials = death => get(`api/memorials?today=${iso(new Date())}` + (death ? `&death=${death}` : ''));
let deadTurn = 0;
async function listDead() {
  const turn = ++deadTurn, now = iso(new Date());
  const all = await Promise.all(departed.map(p => memorials(p.date)));
  const { souls } = await memorials();
  if (turn !== deadTurn) return;
  $('dead').replaceChildren(...departed.map((person, i) => {
    const box = el('div'), head = el('div', '', 'row'), drop = el('button', '×');
    const list = all[i].list || [], next = list.find(m => m.date >= now);
    const who = el('span', person.name, 'jump');
    who.onclick = () => { openDead.has(person) ? openDead.delete(person) : openDead.add(person); listDead(); };
    drop.onclick = () => {
      if (!confirm(t(`Remove ${person.name}?`, `Να αφαιρεθεί: ${person.name};`))) return;
      departed = departed.filter(p => p !== person); keepDead(); listDead();
    };
    head.append(who, el('span', next ? `${memorialName(next)} · ${short(next.date)}` : '', 'dim'), drop);
    box.append(head);
    if (openDead.has(person)) {
      for (const m of list) {
        const item = el('div', '', m.date < now ? 'dim' : '');
        item.style.margin = '6px 0';
        item.append(el('div', `${memorialName(m)}: ${full(m.date)}`));
        // The third and ninth day are kept on the day itself.
        if (!['3d', '9d'].includes(m.kind)) item.append(el('div', `${t('Weekend', 'Σαββατοκύριακο')}: ${full(m.saturday)} · ${full(m.sunday)}`, 'dim'));
        if (m.barred) item.append(el('div', t('No memorial on this date.', 'Αυτή την ημέρα δεν τελείται μνημόσυνο.'), 'dim'));
        box.append(item);
      }
      box.append(el('div', t('The weekend is the last Saturday and Sunday on or before the date that allow a memorial. Your priest sets the day; your parish feast may also move it.',
        'Το Σαββατοκύριακο είναι το τελευταίο Σάββατο και η τελευταία Κυριακή, έως την ημερομηνία, που επιτρέπουν μνημόσυνο. Την ημέρα την ορίζει ο ιερέας σας· και η πανήγυρη της ενορίας μπορεί να τη μεταθέσει.'), 'dim'));
    }
    return box;
  }));
  $('souls').replaceChildren(el('div', t('Soul Saturdays:', 'Ψυχοσάββατα:')), ...souls.map(s => el('div', `${full(s.date)} · ${t(...SOULS[s.which])}`)));
}
$('dead-date').max = iso(new Date());
$('dead-add').onclick = () => {
  const name = $('dead-name').value.trim(), date = $('dead-date').value;
  const bad = !name ? $('dead-name') : !date || date > iso(new Date()) || date < '1924-01-01' ? $('dead-date') : null;
  if (bad) { bad.focus(); return; }
  const person = { name, date };
  departed.push(person); openDead.add(person); keepDead();
  $('dead-name').value = ''; $('dead-date').value = ''; listDead();
};
listDead();

// The daily prayers. Their text is Greek in either language of the app.
let services = null;
function pray(which) {
  for (const b of document.querySelectorAll('[data-s]')) b.classList.toggle('on', b.dataset.s === which);
  $('prayers-text').replaceChildren(...services[which].map(part => {
    const box = el('div'), note = t(part.en || '', part.el || '');
    if (note) box.append(el('div', note, 'dim'));
    box.append(el('p', part.text));
    return box;
  }));
  $('prayers-text').scrollTop = 0;
}
$('pray-open').onclick = async () => {
  services ||= await get('prayers.json').catch(() => null);
  if (!services) return;
  const hour = new Date().getHours();
  $('prayers').hidden = false; $('pray-open').blur();
  pray(hour >= 4 && hour < 15 ? 'morning' : hour >= 15 && hour < 21 ? 'evening' : 'compline');
};
for (const b of document.querySelectorAll('[data-s]')) b.onclick = () => pray(b.dataset.s);
$('prayers-close').onclick = () => { $('prayers').hidden = true; };
$('prayers').onclick = e => { if (e.target === $('prayers')) $('prayers').hidden = true; };
addEventListener('keydown', e => { if (e.key === 'Escape') $('prayers').hidden = true; });

async function listPeople() {
  const rows = [];
  for (const name of people) {
    const [first] = await get(`api/find?date=${iso(new Date())}&name=${encodeURIComponent(name)}`);
    rows.push({ name, first });
  }
  rows.sort((a, b) => (a.first?.in ?? 999) - (b.first?.in ?? 999));
  $('people').replaceChildren(...rows.map(({ name, first }) => {
    const row = el('div', '', 'row'), drop = el('button', '×');
    drop.onclick = () => { people = people.filter(p => p !== name); keep(); listPeople(); draw(); };
    row.append(el('span', name), el('span', first ? `${short(first.date)} · ${days(first.in)}` : t('not found', 'δεν βρέθηκε'), 'dim'), drop);
    return row;
  }));
}

let asked = 0;
$('person').oninput = async () => {
  const mineNow = ++asked, text = $('person').value;
  const found = text.trim().length < 2 ? [] : await get(`api/find?date=${iso(new Date())}&name=${encodeURIComponent(text)}`);
  if (mineNow !== asked) return;
  $('found').replaceChildren(...found.map(f => {
    const row = el('div', '', 'row'), add = el('button', '+');
    add.onclick = () => { if (!mine(f.name)) people.push(f.name); keep(); $('person').value = ''; $('found').replaceChildren(); listPeople(); draw(); };
    row.append(el('span', f.name), el('span', `${short(f.date)} · ${days(f.in)}`, 'dim'), add);
    return row;
  }));
};
$('prev').onclick = () => { offset--; load(); };
$('next').onclick = () => { offset++; load(); };
$('now').onclick = () => { offset = 0; load(); };

// Lumen Grid.
const canvas = $('map');
let g = canvas.getContext('2d');
// Draws an icon somewhere other than the map.
const icon = (context, draw) => { const map = g; g = context; draw(); g = map; };
const view = { lat:38.4, lon:23.9, zoom:1 };
let countries = [], land = [], churches = [], coast = [], shore = [], hits = [], picked = null, timer = null;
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
  hits = [];
  const marked = churches.map(c => ({ c, lit: isLit(c) })).sort((a, b) => a.lit - b.lit);
  for (const { c, lit } of marked) {
    const [x, y] = project(c.lon, c.lat);
    if (x < -20 || y < -20 || x > innerWidth + 20 || y > innerHeight + 20) continue;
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
    hits.push({ x, y, c, lit });
  }
  g.shadowBlur = 0;
  if (home) {
    const [x, y] = project(home[1], home[0]);
    g.strokeStyle = ink.mark; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke();
    g.beginPath(); g.arc(x, y, 2, 0, 7); g.stroke();
  }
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
  const list = found.map(c => ({ c, d: km(here, [c.lat, c.lon]) })).sort((a, b) => a.d - b.d).slice(0, 12);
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
  else $('hits').append(el('div', t(`${found.length} found in loaded areas`, `${found.length} στις φορτωμένες περιοχές`), 'dim'));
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
  if (s.busy) setTimeout(greece, 3000);
  else if (start === undefined && s.count) ask();
}
$('all').onclick = () => greece(true);
greece(false);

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
// What you have told the app about a church: that it is your parish, or its
// real feast day, which then replaces the guess from its name.
// A church's name in the language of the app, where the map has it.
const churchName = c => t(c.en || c.name, /\p{Script=Greek}/u.test(c.name) ? c.name : c.en || c.name);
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
  return (today?.stems || []).some(s => plain(c.name).includes(s));
}
function mark(c, change) {
  const key = markKey(c), now = { name:c.name, en:c.en, local:c.local, lat:c.lat, lon:c.lon, monastery:!!c.monastery, ...marks[key], ...change };
  if (now.parish || now.feast || now.visited) marks[key] = now; else delete marks[key];
  try { localStorage.setItem('marks', JSON.stringify(marks)); } catch (e) {}
  paint(); select(c, isLit(c)); near(); visits();
}
function learn(list) {
  let news = false;
  for (const c of list) {
    const m = marks[markKey(c)];
    if (!m || (m.en === c.en && m.local === c.local && m.name === c.name) || (!c.en && !c.local)) continue;
    Object.assign(m, { name:c.name, en:c.en, local:c.local }); news = true;
  }
  if (!news) return;
  try { localStorage.setItem('marks', JSON.stringify(marks)); } catch (e) {}
  visits();
}
// Where you have been, the latest visit first.
function visits() {
  if ($('visits').hidden) return;
  const all = Object.values(marks).filter(m => m.visited).sort((a, b) => b.visited.localeCompare(a.visited));
  const monasteries = all.filter(m => m.monastery).length;
  const note = all.length ? t(`Churches: ${all.length - monasteries} · Monasteries: ${monasteries}`, `Ναοί: ${all.length - monasteries} · Μοναστήρια: ${monasteries}`)
    : t('None yet. Press a church on the map, then "I have been here".', 'Κανένα ακόμη. Πατήστε έναν ναό στον χάρτη και μετά «Προσκύνησα εδώ».');
  $('visits').replaceChildren(el('h2', t('VISITED', 'ΠΡΟΣΚΥΝΗΜΑΤΑ')), el('div', note, 'dim'), ...all.map(c => {
    const row = el('div', '', 'row');
    const who = el('span', titled(c));
    if (localName(c)) who.append(el('div', localName(c), 'dim'));
    row.append(who, el('span', c.visited.split('-').reverse().join('/'), 'dim'));
    row.onclick = () => { Object.assign(view, { lat:c.lat, lon:c.lon, zoom:Math.max(view.zoom, 30) }); select(c, isLit(c)); moved(); };
    return row;
  }));
}
// The button and date for one church.
function visited(c) {
  const box = el('div'), when = marks[markKey(c)]?.visited;
  const been = el('button', t('I HAVE BEEN HERE', 'ΠΡΟΣΚΥΝΗΣΑ ΕΔΩ'), when ? 'on' : '');
  been.onclick = () => mark(c, { visited:when ? '' : iso(new Date()) });
  box.style.marginTop = '8px'; box.append(been);
  if (when) {
    const date = el('input'); date.type = 'date'; date.value = when; date.max = iso(new Date());
    date.onchange = () => { if (date.value) mark(c, { visited:date.value }); };
    date.style.marginTop = '8px'; box.append(el('br'), date);
  }
  return box;
}
// The parish ring, and a date to set right.
function marking(c) {
  const box = el('div'), known = marks[markKey(c)] || {};
  const parish = el('button', t('MY PARISH', 'Η ΕΝΟΡΙΑ ΜΟΥ'), known.parish ? 'on' : '');
  parish.onclick = () => mark(c, { parish:!known.parish });
  const moves = known.feast?.startsWith('P');
  const date = el('input'); date.value = moves ? '' : known.feast || ''; date.placeholder = t('feast DD/MM', 'γιορτή ΗΗ/ΜΜ'); date.style.width = '130px';
  const save = el('button', t('SAVE', 'ΟΚ'));
  save.onclick = () => {
    const m = date.value.trim().match(/^(\d{1,2})\/(\d{1,2})$/);
    if (date.value.trim() && !(m && m[1] >= 1 && m[1] <= 31 && m[2] >= 1 && m[2] <= 12)) { date.style.borderColor = '#ff3da8'; return; }
    mark(c, { feast:m ? `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}` : '' });
  };
  date.onkeydown = e => { if (e.key === 'Enter') save.click(); };
  const row = el('div'); row.style.marginTop = '8px'; row.append(date, ' ', save);
  const list = el('select');
  list.append(new Option(t('or moves with Pascha…', 'ή κινητή γιορτή…'), ''), ...MOVING.map(([n, en, el]) => new Option(t(en, el), `P${n < 0 ? '' : '+'}${n}`)));
  list.value = moves ? known.feast : '';
  list.onchange = () => mark(c, { feast:list.value });
  list.style.cssText = 'margin-top:8px;width:100%';
  box.style.marginTop = '8px'; box.append(parish, row, list);
  if (moves) {
    // This year's date, or next year's once it has passed.
    const now = new Date(), ahead = y => `${y}-${feastOn(known.feast, y).split('/').reverse().join('-')}`;
    const next = ahead(now.getFullYear()) >= iso(now) ? ahead(now.getFullYear()) : ahead(now.getFullYear() + 1);
    const when = `${next.slice(8)}/${next.slice(5, 7)}/${next.slice(0, 4)}`;
    box.append(el('div', t(`Next: ${when}`, `Επόμενη: ${when}`), 'dim'));
  }
  return box;
}

function select(c, lit) {
  $('picked').hidden = false;
  const go = el('button', t('DIRECTIONS', 'ΟΔΗΓΙΕΣ')); go.onclick = () => directions(c);
  $('picked').replaceChildren(el('h2', c.monastery ? t('MONASTERY', 'ΜΟΝΑΣΤΗΡΙ') : t('CHURCH', 'ΝΑΟΣ')), el('div', titled(c)), el('div', localName(c), 'dim'), el('div', lit ? t('celebrating today', 'γιορτάζει σήμερα') : '', 'dim'), go, marking(c), visited(c));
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
  const list = lit.length ? lit.slice(0, 12) : all.filter(x => x.c.name).slice(0, 5);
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
$('nearby').onclick = () => {
  const open = $('near').hidden;
  $('visits').hidden = true; $('seen').classList.remove('on');
  $('near').hidden = !open; choosing = false; clearTimeout(looking);
  $('nearby').classList.toggle('on', open);
  if (!open) return;
  if (home) { $('near').replaceChildren(el('h2', t('CELEBRATING NEAR YOU', 'ΓΙΟΡΤΑΖΟΥΝ ΚΟΝΤΑ ΣΑΣ')), el('div', t('Looking around you…', 'Αναζήτηση γύρω σας…'), 'dim')); near(); }
  else chooseHome();
};

$('seen').onclick = () => {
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
  } else moved();
  drag = null;
};
canvas.onwheel = e => {
  e.preventDefault();
  const [lat, lon] = inverse(e.clientX, e.clientY);
  view.zoom = Math.max(.5, Math.min(60, view.zoom * Math.exp(-e.deltaY*.0015)));
  const [lat2, lon2] = inverse(e.clientX, e.clientY);
  view.lat += lat - lat2; view.lon += lon - lon2; moved();
};
for (const b of document.querySelectorAll('[data-v]')) b.onclick = () => { const [lat, lon, zoom] = b.dataset.v.split(',').map(Number); Object.assign(view, { lat, lon, zoom }); moved(); };

// The living map: every lamp flickers, and churches celebrating today send out
// slow gold pulses. Drawn on its own layer so the map itself stays still.
const glow = $('glow'), halo = glow.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const lamp = rgb => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), fade = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, `rgba(${rgb},.55)`); fade.addColorStop(.4, `rgba(${rgb},.18)`); fade.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = fade; x.fillRect(0, 0, 64, 64);
  return c;
};
const warm = lamp('255,190,90'), gold = lamp('255,207,107');
let drawn = 0;
function live(now) {
  requestAnimationFrame(live);
  if ($('lumen').hidden || document.hidden || now - drawn < 33) return; // about 30 frames a second
  drawn = now;
  const r = devicePixelRatio || 1;
  if (glow.width !== innerWidth*r || glow.height !== innerHeight*r) { glow.width = innerWidth*r; glow.height = innerHeight*r; }
  halo.setTransform(r, 0, 0, r, 0, 0); halo.clearRect(0, 0, innerWidth, innerHeight);
  halo.globalCompositeOperation = ink.blend;
  const t = still.matches ? 0 : now/1000, base = Math.max(14, Math.min(34, 12 + view.zoom*1.2));
  let pulses = 0;
  // A crowded view keeps its lamps to a limit; lit churches come last in `hits`.
  for (const { x, y, c, lit } of hits.slice(-1500)) {
    const seed = c.lat*9173 + c.lon*7919;
    const flicker = .75 + .18*Math.sin(t*7 + seed) + .07*Math.sin(t*17.3 + seed*3);
    const size = base * (lit ? 1.8 : 1) * (.9 + .1*flicker);
    halo.globalAlpha = lit ? flicker : flicker*.55;
    halo.drawImage(lit ? gold : warm, x - size/2, y - size/2, size, size);
    if (!lit || still.matches || pulses++ >= 120) continue;
    for (const offset of [0, .5]) {
      const p = (t/3.2 + offset + seed%1) % 1;
      halo.globalAlpha = (1 - p)*.7; halo.strokeStyle = ink.gold; halo.lineWidth = 1.5;
      halo.beginPath(); halo.arc(x, y, 8 + p*38, 0, 7); halo.stroke();
    }
  }
  halo.globalAlpha = 1;
}
requestAnimationFrame(live);

// The prayer rope. Only the size, the place on the rope and today's rounds are
// kept, on this computer.
let rope = { size:33, at:0, rounds:0, day:'', sound:false };
try { Object.assign(rope, JSON.parse(localStorage.getItem('rope'))); } catch (e) {}
let audio = null;
function tick(high) {
  if (!rope.sound) return;
  audio ||= new AudioContext(); audio.resume();
  const tone = audio.createOscillator(), level = audio.createGain(), t = audio.currentTime;
  tone.frequency.value = high ? 660 : 190;
  level.gain.setValueAtTime(high ? .2 : .12, t); level.gain.exponentialRampToValueAtTime(.001, t + (high ? 1.6 : .08));
  tone.connect(level).connect(audio.destination); tone.start(t); tone.stop(t + (high ? 1.6 : .08));
}
const shape = (tag, attributes, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};
function drawRope() {
  const day = iso(new Date());
  if (rope.day !== day) Object.assign(rope, { day, rounds:0, at:0 });
  const { size, at } = rope, knot = size === 100 ? 4.4 : size === 50 ? 8.5 : 12;
  const parts = [];
  for (let i = 0; i < size; i++) {
    // A small gap at the bottom, where the cross hangs.
    const angle = Math.PI/2 + .16 + (i + .5) / size * (2*Math.PI - .32);
    parts.push(shape('circle', { cx:160*Math.cos(angle), cy:160*Math.sin(angle), r:knot, class: i < at ? 'done' : i === at ? 'next' : '' }));
  }
  parts.push(shape('path', { d:'M0 160V232M-20 186H20' }),
    shape('text', { x:0, y:12, 'font-size':64 }, at),
    shape('text', { x:0, y:46, 'font-size':15, opacity:.7 }, t(`of ${size}`, `από ${size}`)),
    shape('text', { x:0, y:74, 'font-size':15, opacity:.7 }, t(`rounds today: ${rope.rounds}`, `γύροι σήμερα: ${rope.rounds}`)));
  $('knots').replaceChildren(...parts);
  for (const b of document.querySelectorAll('[data-n]')) b.classList.toggle('on', Number(b.dataset.n) === size);
  $('click').textContent = rope.sound ? t('SOUND ON', 'ΜΕ ΗΧΟ') : t('SOUND OFF', 'ΧΩΡΙΣ ΗΧΟ');
  try { localStorage.setItem('rope', JSON.stringify(rope)); } catch (e) {}
}
function step(by) {
  if (by > 0 && rope.at === rope.size) rope.at = 0;
  const before = rope.at;
  rope.at = Math.max(0, Math.min(rope.size, rope.at + by));
  if (rope.at === before) return;
  if (rope.at === rope.size) { rope.rounds++; tick(true); }
  else { if (before === rope.size) rope.rounds = Math.max(0, rope.rounds - 1); tick(false); }
  drawRope();
}
$('knots').onclick = () => step(1);
for (const b of document.querySelectorAll('[data-n]')) b.onclick = () => { rope.size = Number(b.dataset.n); rope.at = 0; b.blur(); drawRope(); };
$('click').onclick = () => { rope.sound = !rope.sound; $('click').blur(); drawRope(); tick(false); };
$('again').onclick = () => { rope.at = 0; rope.rounds = 0; $('again').blur(); drawRope(); };
addEventListener('keydown', e => {
  if ($('rope').hidden || !['Space', 'Backspace'].includes(e.code)) return;
  e.preventDefault();
  if (!e.repeat) step(e.code === 'Space' ? 1 : -1);
});
// Space must not also press a focused tab.
addEventListener('keyup', e => { if (!$('rope').hidden && e.code === 'Space') e.preventDefault(); });
$('tab-rope').onclick = () => {
  tab(false); $('today').hidden = true; $('rope').hidden = false;
  $('tab-today').classList.remove('on'); $('tab-rope').classList.add('on'); $('tab-rope').blur(); drawRope();
};

function tab(map) {
  $('rope').hidden = true; $('tab-rope').classList.remove('on');
  $('today').hidden = map; $('lumen').hidden = !map;
  $('tab-map').classList.toggle('on', map); $('tab-today').classList.toggle('on', !map);
  if (map) moved();
}
$('tab-today').onclick = () => tab(false);
$('tab-map').onclick = () => tab(true);
addEventListener('resize', paint);
// The same drawings, for the legend.
function legend() {
  for (const [id, draw, color] of [['k-monastery', monastery, ink.abbey], ['k-church', church, ink.lamp]]) {
    const c = $(id), x = c.getContext('2d');
    c.style.cssText = `width:${c.width/2}px;height:${c.height/2}px;vertical-align:middle`;
    x.clearRect(0, 0, c.width, c.height);
    icon(x, () => draw(c.width/2, c.height*.55, 14, color));
  }
}

// The look of the whole app. Seasons still shade it.
const THEMES = { neon:['NEON', 'ΝΕΟΝ'], byzantine:['BYZANTINE', 'ΒΥΖΑΝΤΙΝΟ'], classical:['CLASSICAL', 'ΚΛΑΣΙΚΟ'], medieval:['MEDIEVAL', 'ΜΕΣΑΙΩΝΙΚΟ'] };
let theme = 'neon', ink = {};
try { theme = localStorage.getItem('theme'); } catch (e) {}
if (!THEMES[theme]) theme = 'neon';
function readColours() {
  const css = getComputedStyle(document.body), of = name => css.getPropertyValue(name).trim();
  ink = { text:of('--ink'), sea:of('--sea'), land:of('--land'), shore:of('--shore'), coast:of('--coast'), gold:of('--gold'), lamp:of('--lamp'), abbey:of('--abbey'), mark:of('--mark'),
    // Lamps add light on a dark map, and are painted on a light one.
    blend:theme === 'classical' || theme === 'medieval' ? 'source-over' : 'lighter' };
  // The neon sea follows the season, as the rest of the page does.
  if (theme === 'neon') ink.sea = of('--bg');
}
function dress() {
  document.body.dataset.theme = theme;
  $('theme').textContent = t('THEME', 'ΘΕΜΑ') + ' ▴';
  readColours(); legend();
  if (!$('lumen').hidden) paint();
}
// The list of themes, opened from the corner.
function themeMenu(open) {
  if (open) {
    $('themes').replaceChildren(...Object.keys(THEMES).map(name => {
      const b = el('button', (name === theme ? '✓ ' : '\u2003') + t(...THEMES[name]), name === theme ? 'on' : '');
      b.onclick = () => {
        theme = name;
        try { localStorage.setItem('theme', theme); } catch (e) {}
        themeMenu(false); dress();
      };
      return b;
    }));
  }
  $('themes').hidden = !open;
  $('theme').setAttribute('aria-expanded', open);
}
$('theme').onclick = () => themeMenu($('themes').hidden);
addEventListener('pointerdown', e => { if (!e.target.closest('#theme, #themes')) themeMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') themeMenu(false); });
dress();
get('land.json').then(d => { land = d; paint(); });
get('countries.json').then(d => { countries = d; paint(); });
load().then(listPeople);
atLogin();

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

// Bells and the semantron, made by the computer: no recordings. Each takes the
// audio context and the time to start at.
function strike(audio, t, pitch, loud) {
  // A bell's overtones are not whole multiples; the high ones fade first.
  for (const [ratio, level, length] of [[.5,.5,4.5], [1,1,3.2], [1.19,.6,2.6], [1.5,.4,2], [2,.55,1.6], [2.74,.25,1], [3.76,.15,.6]]) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = pitch * ratio;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud * level * .09, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    tone.connect(gain).connect(audio.destination); tone.start(t); tone.stop(t + length);
  }
}
function knock(audio, t, loud) {
  for (const [pitch, level, length] of [[430,1,.16], [1130,.5,.07], [2350,.2,.03]]) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.type = 'triangle'; tone.frequency.value = pitch;
    gain.gain.setValueAtTime(loud * level * .3, t); gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    tone.connect(gain).connect(audio.destination); tone.start(t); tone.stop(t + length);
  }
}
function bells(audio, t) {
  // Three slow strokes on the great bell, then a peal on three.
  for (let i = 0; i < 3; i++) strike(audio, t + i*1.5, 220, 1);
  [440,554,659,554,440,659,554,659,440].forEach((pitch, i) => strike(audio, t + 4.6 + i*.32, pitch, .65));
}
function semantron(audio, t) {
  // Slow strokes that gather speed, then three to close.
  let at = t, gap = .55;
  for (let i = 0; i < 34; i++) { knock(audio, at, i % 4 === 0 ? 1 : .6); at += gap; gap = Math.max(.11, gap * .91); }
  for (let i = 0; i < 3; i++) knock(audio, at + .5 + i*.6, 1);
}
let speaker = null, sounding = 0;
function wake() { speaker ||= new AudioContext(); speaker.resume(); return speaker; }
function play(sound) {
  const audio = wake();
  if (audio.currentTime < sounding) return; // let the last one finish
  sound(audio, audio.currentTime + .05);
  sounding = audio.currentTime + 7;
}
addEventListener('pointerdown', wake, { once:true });
$('candle').onclick = () => play(bells);
$('ring').onclick = () => { chime.sound = 'bells'; keepChime(); play(bells); };
$('wood').onclick = () => { chime.sound = 'semantron'; keepChime(); play(semantron); };

let chime = { hours:[], sound:'bells', last:'' };
try { Object.assign(chime, JSON.parse(localStorage.getItem('chime'))); } catch (e) {}
function keepChime() {
  try { localStorage.setItem('chime', JSON.stringify(chime)); } catch (e) {}
  $('ring').classList.toggle('on', chime.sound === 'bells'); $('wood').classList.toggle('on', chime.sound === 'semantron');
}
$('hours').replaceChildren(...[6, 7, 9, 12, 18, 21].map(h => {
  const b = el('button', `${String(h).padStart(2, '0')}:00`, chime.hours.includes(h) ? 'on' : '');
  b.style.marginRight = '4px';
  b.onclick = () => { chime.hours = chime.hours.includes(h) ? chime.hours.filter(x => x !== h) : [...chime.hours, h]; b.classList.toggle('on'); keepChime(); wake(); };
  return b;
}));
function onTheHour(now = new Date()) {
  const slot = `${iso(now)} ${now.getHours()}`;
  if (!chime.hours.includes(now.getHours()) || now.getMinutes() > 1 || chime.last === slot) return false;
  chime.last = slot; keepChime();
  play(chime.sound === 'semantron' ? semantron : bells);
  return true;
}
keepChime();
setInterval(onTheHour, 15000);

// Reminders: your people's name days, and the evening before a fast begins.
// They work while the app is open.
let reminding = false, sent = {};
try { reminding = localStorage.getItem('reminding') === 'yes'; sent = JSON.parse(localStorage.getItem('reminded')) || {}; } catch (e) {}
async function notify(title, body) {
  if (desktop) return get(`api/notify?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`);
  if (window.Notification?.permission === 'granted') new Notification(title, { body });
}
async function once(key, day, title, body) {
  if (sent[key] === day) return;
  sent[key] = day;
  try { localStorage.setItem('reminded', JSON.stringify(sent)); } catch (e) {}
  await notify(title, body);
}
async function remind(now = new Date()) {
  if (!reminding) return;
  const day = iso(now), hour = now.getHours();
  if (hour < 9) return;
  const next = new Date(now); next.setDate(now.getDate() + 1);
  for (const name of people) {
    const [first] = await get(`api/find?date=${day}&name=${encodeURIComponent(name)}`);
    if (first?.in === 0) await once('name ' + name, day, t('Name day today', 'Γιορτή σήμερα'), t(`${name} celebrates today.`, `${name}: γιορτάζει σήμερα.`));
    if (first?.in === 1 && hour >= 18) await once('eve ' + name, day, t('Name day tomorrow', 'Γιορτή αύριο'), t(`${name} celebrates tomorrow.`, `${name}: γιορτάζει αύριο.`));
  }
  // Your parish's feast, if you have given its date.
  for (const [key, m] of Object.entries(marks)) {
    if (!m.parish || !m.feast) continue;
    if (feastOn(m.feast, +day.slice(0, 4)) === dayMonth(day)) await once('parish ' + key, day, t('Your parish celebrates today', 'Η ενορία σας γιορτάζει σήμερα'), churchName(m) || '');
    else if (hour >= 18 && feastOn(m.feast, next.getFullYear()) === dayMonth(iso(next))) await once('parish eve ' + key, day, t('Your parish celebrates tomorrow', 'Η ενορία σας γιορτάζει αύριο'), churchName(m) || '');
  }
  for (const person of departed) {
    const { list } = await memorials(person.date);
    for (const m of list || []) {
      if (['3d', '9d'].includes(m.kind)) continue;
      const ahead = Math.round((new Date(m.saturday + 'T12:00') - new Date(day + 'T12:00')) / 864e5);
      if (ahead >= 0 && ahead <= 7) await once(`memorial ${person.name} ${m.saturday}`, 'sent', t('Memorial coming up', 'Πλησιάζει μνημόσυνο'), `${person.name} · ${memorialName(m)} · ${full(m.saturday)}`);
    }
  }
  if (hour < 18) return;
  const [a, b] = await Promise.all([get('api/day?date=' + day), get('api/day?date=' + iso(next))]);
  const strict = d => !['No fast', 'Fish allowed'].includes(d.fast);
  // Only when a fast begins, not on every evening of a long one.
  if (strict(b) && (!strict(a) || a.why !== b.why)) await once('fast', day, t('Fast tomorrow', 'Αύριο νηστεία'), [fast(b.fast), fast(b.why)].filter(Boolean).join(' · '));
}
function drawRemind() {
  $('remind').textContent = reminding ? t('REMINDERS ON', 'ΥΠΕΝΘΥΜΙΣΕΙΣ: ΝΑΙ') : t('REMINDERS OFF', 'ΥΠΕΝΘΥΜΙΣΕΙΣ: ΟΧΙ');
  $('remind').classList.toggle('on', reminding);
  $('remind-note').hidden = !reminding;
  $('remind-note').textContent = t("Name days of your people, memorials, and the evening before a fast. They arrive while the app is open.", 'Γιορτές των δικών σας, μνημόσυνα και την παραμονή μιας νηστείας. Έρχονται όσο η εφαρμογή είναι ανοιχτή.');
}
$('remind').onclick = async () => {
  if (!reminding && !desktop) {
    if (!window.Notification || await Notification.requestPermission() !== 'granted') {
      $('remind-note').hidden = false;
      $('remind-note').textContent = t('Your browser did not allow notifications.', 'Ο περιηγητής δεν επέτρεψε τις ειδοποιήσεις.');
      return;
    }
  }
  reminding = !reminding;
  try { localStorage.setItem('reminding', reminding ? 'yes' : 'no'); } catch (e) {}
  drawRemind();
  if (reminding) { await notify('Synaxarion', t('Reminders are on.', 'Οι υπενθυμίσεις είναι ενεργές.')); remind(); }
};
drawRemind();
remind();
setInterval(remind, 10 * 60000);

// A new day begins while the app is open.
let dayNow = iso(new Date());
setInterval(() => { if (iso(new Date()) !== dayNow) { dayNow = iso(new Date()); offset = 0; load().then(listPeople); listDead(); } }, 60000);

$('lang').textContent = greek ? 'EN' : 'ΕΛ';
$('lang').onclick = () => {
  const tabId = !$('rope').hidden ? 'tab-rope' : !$('lumen').hidden ? 'tab-map' : 'tab-today';
  try { localStorage.setItem('lang', greek ? 'en' : 'el'); localStorage.setItem('resume', JSON.stringify({ tabId, view })); } catch (e) {}
  location.reload();
};
try {
  const resume = JSON.parse(localStorage.getItem('resume'));
  localStorage.removeItem('resume');
  if (resume) { Object.assign(view, resume.view); $(resume.tabId).click(); }
} catch (e) {}
drawDial();
setInterval(drawDial, 5000);
$('tab-today').addEventListener('click', drawDial);
