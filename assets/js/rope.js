'use strict';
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
// A bigger window shows places not yet asked for.
addEventListener('resize', () => { if (!$('lumen').hidden) moved(); });
