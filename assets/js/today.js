'use strict';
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

// The eight tones as they are called in Greek churches.
const TONES = ['α΄', 'β΄', 'γ΄', 'δ΄', 'πλ. α΄', 'πλ. β΄', 'βαρύς', 'πλ. δ΄'];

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
    const done = await fetch('api/export?' + query.join('&')).then(answer => answer.ok, () => false);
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
  $('fast').replaceChildren(explain(fast(d.fast), 'fast', d), d.why ? ` · ${fast(d.why)}` : '');
  $('tone').replaceChildren(...(d.tone ? [explain(t(`Tone ${d.tone} of 8`, `Ήχος ${TONES[d.tone - 1]}`), 'tone')] : []));
  const read = d.readings ? [[t('Apostle', 'Απόστολος'), d.readings.epistle, 'apostle'], [t('Gospel', 'Ευαγγέλιο'), d.readings.gospel, 'gospel']].filter(r => r[1].length) : [];
  $('readings').replaceChildren(...read.map(([what, list, key]) => {
    const row = el('div');
    row.append(explain(what, key), ': ');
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
  // The long fast being kept, or the next one. Press it to see its first day.
  if (d.longFast) {
    const f = d.longFast, name = fast(f.name), running = f.in <= 0;
    const line = el('div', `${name[0].toUpperCase()}${name.slice(1)} · ` + (running ? t(`day ${1 - f.in} of ${f.length}`, `ημέρα ${1 - f.in} από ${f.length}`) : days(f.in)), 'jump');
    const span = f.length === 1 ? `${short(f.from)} · ${t('1 day', '1 ημέρα')}` : `${short(f.from)} – ${short(f.to)} · ${t(`${f.length} days`, `${f.length} ημέρες`)}`;
    line.onclick = () => { offset += f.in; load(); };
    ahead.push(el('div', '', 'gap'), line, el('div', span, 'dim'));
  }
  $('ahead').replaceChildren(...ahead);
}

async function load() {
  const at = new Date(); at.setHours(12, 0, 0, 0); at.setDate(at.getDate() + offset);
  const d = await get('api/day?date=' + iso(at));
  shown = d;
  if (offset === 0) today = d;
  draw();
}
