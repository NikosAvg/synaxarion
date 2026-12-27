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
  $('passage-versions').hidden = false;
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
