'use strict';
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
    // A second press removes: the desktop window has no confirmation pop-ups.
    drop.onclick = () => {
      if (drop.textContent === '×') {
        drop.textContent = t('REMOVE?', 'ΔΙΑΓΡΑΦΗ;');
        setTimeout(() => { drop.textContent = '×'; }, 4000);
        return;
      }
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
