'use strict';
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
