'use strict';
// Loaded last: everything above is defined by now, so the first drawing and
// the first requests can begin.
listDead();
greece(false);
dress();
get('land.json').then(d => { land = d; paint(); });
get('countries.json').then(d => { countries = d; paint(); });
load().then(listPeople);
atLogin();
remind();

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
