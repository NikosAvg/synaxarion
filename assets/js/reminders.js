'use strict';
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
setInterval(remind, 10 * 60000);
