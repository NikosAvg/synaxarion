'use strict';
async function listPeople() {
  const rows = [];
  for (const name of people) {
    const [first] = await get(`api/find?date=${iso(new Date())}&name=${encodeURIComponent(name)}`);
    rows.push({ name, first });
  }
  rows.sort((a, b) => (a.first?.in ?? 999) - (b.first?.in ?? 999));
  $('people').replaceChildren(...rows.map(({ name, first }) => {
    const row = el('div', '', 'row'), drop = el('button', '×');
    // A second press removes, as with memorials.
    drop.onclick = () => {
      if (drop.textContent === '×') {
        drop.textContent = t('REMOVE?', 'ΔΙΑΓΡΑΦΗ;');
        setTimeout(() => { drop.textContent = '×'; }, 4000);
        return;
      }
      people = people.filter(p => p !== name); keep(); listPeople(); draw();
    };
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
