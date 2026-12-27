'use strict';
// "What is this?": a short plain explanation behind the words on the day card.
// Checked against oca.org and orthodoxwiki.org, and Greek church usage.
const NOTES = {
  apostle: () => [t('The Apostle', 'Ο Απόστολος'),
    t('The first of the two readings at the Divine Liturgy. It comes from the Acts of the Apostles or from one of the letters of the New Testament.',
      'Το πρώτο από τα δύο αναγνώσματα της Θείας Λειτουργίας. Προέρχεται από τις Πράξεις των Αποστόλων ή από μια Επιστολή της Καινής Διαθήκης.'),
    t('From Pascha to Pentecost it is taken from Acts, and afterwards mostly from the letters. Great feasts and many saints have their own.',
      'Από το Πάσχα ως την Πεντηκοστή διαβάζονται οι Πράξεις και έπειτα κυρίως οι Επιστολές. Οι μεγάλες γιορτές και πολλοί άγιοι έχουν δικό τους ανάγνωσμα.')],
  gospel: () => [t('The Gospel', 'Το Ευαγγέλιο'),
    t("The second reading at the Divine Liturgy, from one of the four Gospels. It tells of Christ's life and teaching.",
      'Το δεύτερο ανάγνωσμα της Θείας Λειτουργίας, από ένα από τα τέσσερα Ευαγγέλια. Μιλά για τη ζωή και τη διδασκαλία του Χριστού.'),
    t('The cycle begins at Pascha with John, up to Pentecost. Matthew follows, and then Luke from the Monday after the Exaltation of the Cross (14 September). Mark is read on many weekdays late in those two series, and on the weekends of Great Lent.',
      'Ο κύκλος αρχίζει το Πάσχα με το κατά Ιωάννην, ως την Πεντηκοστή. Ακολουθεί το κατά Ματθαίον και, από τη Δευτέρα μετά την Ύψωση του Τιμίου Σταυρού (14 Σεπτεμβρίου), το κατά Λουκάν. Το κατά Μάρκον διαβάζεται πολλές καθημερινές προς το τέλος αυτών των δύο σειρών και τα Σαββατοκύριακα της Μεγάλης Τεσσαρακοστής.'),
    t('On weekdays in Great Lent the full Liturgy is generally not celebrated.', 'Τις καθημερινές της Μεγάλης Τεσσαρακοστής κατά κανόνα δεν τελείται πλήρης Θεία Λειτουργία.')],
  tone: () => [t('The eight tones', 'Οι οκτώ ήχοι'),
    t("Byzantine chant has eight tones. Each week is given one, and many of that week's hymns are sung in it. After eight weeks the round starts again. The count begins on Thomas Sunday, the Sunday after Pascha; Holy Week and Bright Week stand apart.",
      'Η βυζαντινή μουσική έχει οκτώ ήχους. Κάθε εβδομάδα έχει τον δικό της και πολλοί ύμνοι της ψάλλονται σε αυτόν. Μετά τις οκτώ εβδομάδες ο κύκλος ξαναρχίζει. Η αρίθμηση αρχίζει από την Κυριακή του Θωμά· η Μεγάλη και η Διακαινήσιμος Εβδομάδα ξεχωρίζουν.'),
    t('In the chant books, tones 1 to 8 are called Α΄, Β΄, Γ΄, Δ΄, Plagal Α΄, Plagal Β΄, Varys (grave) and Plagal Δ΄. The book of their hymns is the Octoechos.',
      'Στα ψαλτικά βιβλία οι ήχοι 1 έως 8 λέγονται: α΄, β΄, γ΄, δ΄, πλάγιος του α΄, πλάγιος του β΄, βαρύς και πλάγιος του δ΄. Το βιβλίο με τους ύμνους τους είναι η Οκτώηχος.')],
};
const LEVELS = {
  'No fast': ['There is no fast: all foods may be eaten.', 'Δεν υπάρχει νηστεία· επιτρέπονται όλες οι τροφές.'],
  'Fish allowed': ['Fish, oil and wine may be taken, but no meat, dairy or eggs.', 'Επιτρέπονται ψάρι, λάδι και κρασί, όχι όμως κρέας, γαλακτοκομικά και αυγά. «Κατάλυση» σημαίνει χαλάρωση της νηστείας.'],
  'Oil and wine allowed': ['Oil and wine may be taken, but no meat, dairy, eggs or fish.', 'Επιτρέπονται λάδι και κρασί, όχι όμως κρέας, γαλακτοκομικά, αυγά και ψάρι. «Κατάλυση» σημαίνει χαλάρωση της νηστείας.'],
  'Fast': ['No meat, dairy, eggs or fish. The stricter rule also leaves out oil and wine.', 'Όχι κρέας, γαλακτοκομικά, αυγά και ψάρι. Ο αυστηρότερος κανόνας αποκλείει και το λάδι και το κρασί.'],
  'Strict fast, no oil': ['No meat, dairy, eggs, fish, oil or wine.', 'Όχι κρέας, γαλακτοκομικά, αυγά, ψάρι, λάδι και κρασί.'],
  'Dairy, eggs and fish, no meat': ['The week before Great Lent: no meat, but dairy, eggs and fish are eaten, on Wednesday and Friday too.', 'Η εβδομάδα πριν από τη Μεγάλη Τεσσαρακοστή: όχι κρέας, αλλά γαλακτοκομικά, αυγά και ψάρι, και την Τετάρτη και την Παρασκευή.'],
};
NOTES.fast = d => {
  const lines = [fast(d.fast), t(...LEVELS[d.fast])];
  if (['Fish allowed', 'Oil and wine allowed', 'Fast', 'Strict fast, no oil'].includes(d.fast))
    lines.push(t('Seafood without a backbone, such as octopus or shrimp, is usually allowed on fasting days.', 'Τα θαλασσινά χωρίς ραχοκοκαλιά, όπως το χταπόδι και οι γαρίδες, συνήθως επιτρέπονται τις ημέρες νηστείας.'));
  if (['Wednesday', 'Friday', 'feast on a fasting day'].includes(d.why))
    lines.push(t('Wednesday is kept for the betrayal of Christ by Judas, and Friday for the Crucifixion.', 'Την Τετάρτη νηστεύουμε σε ανάμνηση της προδοσίας του Χριστού από τον Ιούδα και την Παρασκευή της Σταύρωσης.'));
  if (d.fast !== 'No fast') lines.push(t('Practice differs a little from place to place. The rules are relaxed for the sick, the elderly, and those pregnant or nursing; your priest can guide you.',
    'Η πράξη διαφέρει λίγο από τόπο σε τόπο. Για ασθενείς, ηλικιωμένους, εγκύους και θηλάζουσες ο κανόνας χαλαρώνει· συμβουλευτείτε τον ιερέα σας.'));
  return lines;
};
// A word that opens its explanation.
function explain(text, key, day) {
  const word = el('button', text, 'explain');
  word.title = t('What is this?', 'Τι είναι αυτό;');
  word.onclick = () => openNote(key, day);
  return word;
}
function openNote(key, day) {
  const [title, ...lines] = NOTES[key](day);
  $('passage-title').textContent = title;
  $('passage-versions').hidden = true;
  $('passage-source').textContent = '';
  $('passage-text').replaceChildren(...lines.map(line => el('p', line)));
  $('passage').hidden = false;
  $('passage-text').scrollTop = 0;
  $('passage-close').focus();
}
