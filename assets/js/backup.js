'use strict';
// Everything you have entered lives only in this app, so it can be saved to one
// file and loaded back.
const BACKED_UP = ['people', 'departed', 'marks', 'rope', 'home', 'chime', 'reminding', 'lang', 'theme', 'version'];
const isText = v => typeof v === 'string';
const isNumber = v => typeof v === 'number' && Number.isFinite(v);
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
// What each entry must look like, so that a wrong file cannot break the app.
const json = test => text => { try { return test(JSON.parse(text)); } catch (e) { return false; } };
const SHAPES = {
  people: json(v => Array.isArray(v) && v.every(isText)),
  departed: json(v => Array.isArray(v) && v.every(p => isObject(p) && isText(p.name) && /^\d{4}-\d\d-\d\d$/.test(p.date))),
  marks: json(v => isObject(v) && Object.values(v).every(m => isObject(m) && isText(m.name) && isNumber(m.lat) && isNumber(m.lon)
    && [m.feast, m.visited, m.mine].every(x => !x || isText(x)))),
  rope: json(v => isObject(v) && [v.size, v.at, v.rounds].every(isNumber)),
  home: json(v => v === null || Array.isArray(v) && v.length === 2 && v.every(isNumber)),
  chime: json(v => isObject(v) && Array.isArray(v.hours)),
  reminding: v => v === 'yes' || v === 'no',
  lang: v => v === 'en' || v === 'el',
  theme: isText,
  version: isText,
};
function backupText() {
  const data = {};
  for (const key of BACKED_UP) {
    try { const value = localStorage.getItem(key); if (value !== null) data[key] = value; } catch (e) {}
  }
  return JSON.stringify({ app:'synaxarion', format:1, saved:iso(new Date()), data }, null, 1);
}
// The file's contents, or null when it is not a backup made by this app.
function readBackup(text) {
  try {
    const file = JSON.parse(text);
    if (file.app !== 'synaxarion' || file.format !== 1 || !/^\d{4}-\d\d-\d\d$/.test(file.saved) || !isObject(file.data)) return null;
    const good = Object.entries(file.data).every(([key, value]) => BACKED_UP.includes(key) && isText(value) && SHAPES[key](value));
    return good ? file : null;
  } catch (e) { return null; }
}
const backupNote = (...parts) => { $('backup-note').replaceChildren(...parts); $('backup-note').hidden = false; };
$('backup').onclick = async () => {
  const text = backupText(), day = iso(new Date());
  if (desktop) {
    try {
      const answer = await fetch(`api/backup?day=${day}&data=${encodeURIComponent(text)}`);
      if (!answer.ok) throw new Error('not saved');
      const { name } = await answer.json();
      backupNote(t(`Saved in Downloads as ${name}`, `Αποθηκεύτηκε στις Λήψεις ως ${name}`));
    } catch (e) { backupNote(t('Could not save the file.', 'Δεν ήταν δυνατή η αποθήκευση.')); }
  } else {
    const link = el('a'); link.href = URL.createObjectURL(new Blob([text], { type:'application/json' }));
    link.download = `Synaxarion-backup-${day}.json`; link.click(); URL.revokeObjectURL(link.href);
    backupNote(t('Backup file downloaded.', 'Το αρχείο κατέβηκε.'));
  }
};
$('restore').onclick = () => { $('restore-file').value = ''; $('restore-file').click(); };
$('restore-file').onchange = async () => {
  const chosen = $('restore-file').files[0];
  if (!chosen) return;
  const file = readBackup(await chosen.text().catch(() => ''));
  if (!file) { backupNote(t('This is not a Synaxarion backup, so nothing was changed.', 'Δεν είναι αντίγραφο του Synaxarion· δεν άλλαξε τίποτα.')); return; }
  const count = key => Object.keys(JSON.parse(file.data[key] || '[]')).length;
  const yes = el('button', t('REPLACE', 'ΑΝΤΙΚΑΤΑΣΤΑΣΗ')), no = el('button', t('CANCEL', 'ΑΚΥΡΟ'));
  no.onclick = () => { $('backup-note').hidden = true; };
  yes.onclick = () => {
    try {
      for (const key of BACKED_UP) key in file.data ? localStorage.setItem(key, file.data[key]) : localStorage.removeItem(key);
    } catch (e) { backupNote(t('Could not restore.', 'Δεν ήταν δυνατή η επαναφορά.')); return; }
    location.reload();
  };
  backupNote(el('div', t(`Backup of ${long(file.saved)}. My people: ${count('people')}, memorials: ${count('departed')}, marked churches: ${count('marks')}. It replaces what is saved now.`,
    `Αντίγραφο της ${long(file.saved)}. Οι δικοί μου: ${count('people')}, μνημόσυνα: ${count('departed')}, σημειωμένοι ναοί: ${count('marks')}. Θα αντικαταστήσει όσα υπάρχουν τώρα.`)), yes, ' ', no);
};
