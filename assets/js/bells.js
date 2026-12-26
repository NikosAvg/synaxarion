'use strict';
// Bells and the semantron, made by the computer: no recordings. Each takes the
// audio context and the time to start at.
function strike(audio, t, pitch, loud) {
  // A bell's overtones are not whole multiples; the high ones fade first.
  for (const [ratio, level, length] of [[.5,.5,4.5], [1,1,3.2], [1.19,.6,2.6], [1.5,.4,2], [2,.55,1.6], [2.74,.25,1], [3.76,.15,.6]]) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = pitch * ratio;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud * level * .09, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    tone.connect(gain).connect(audio.destination); tone.start(t); tone.stop(t + length);
  }
}
function knock(audio, t, loud) {
  for (const [pitch, level, length] of [[430,1,.16], [1130,.5,.07], [2350,.2,.03]]) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.type = 'triangle'; tone.frequency.value = pitch;
    gain.gain.setValueAtTime(loud * level * .3, t); gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    tone.connect(gain).connect(audio.destination); tone.start(t); tone.stop(t + length);
  }
}
function bells(audio, t) {
  // Three slow strokes on the great bell, then a peal on three.
  for (let i = 0; i < 3; i++) strike(audio, t + i*1.5, 220, 1);
  [440,554,659,554,440,659,554,659,440].forEach((pitch, i) => strike(audio, t + 4.6 + i*.32, pitch, .65));
}
function semantron(audio, t) {
  // Slow strokes that gather speed, then three to close.
  let at = t, gap = .55;
  for (let i = 0; i < 34; i++) { knock(audio, at, i % 4 === 0 ? 1 : .6); at += gap; gap = Math.max(.11, gap * .91); }
  for (let i = 0; i < 3; i++) knock(audio, at + .5 + i*.6, 1);
}
let speaker = null, sounding = 0;
function wake() { speaker ||= new AudioContext(); speaker.resume(); return speaker; }
function play(sound) {
  const audio = wake();
  if (audio.currentTime < sounding) return; // let the last one finish
  sound(audio, audio.currentTime + .05);
  sounding = audio.currentTime + 7;
}
addEventListener('pointerdown', wake, { once:true });
$('candle').onclick = () => play(bells);
$('ring').onclick = () => { chime.sound = 'bells'; keepChime(); play(bells); };
$('wood').onclick = () => { chime.sound = 'semantron'; keepChime(); play(semantron); };

let chime = { hours:[], sound:'bells', last:'' };
try { Object.assign(chime, JSON.parse(localStorage.getItem('chime'))); } catch (e) {}
function keepChime() {
  try { localStorage.setItem('chime', JSON.stringify(chime)); } catch (e) {}
  $('ring').classList.toggle('on', chime.sound === 'bells'); $('wood').classList.toggle('on', chime.sound === 'semantron');
}
$('hours').replaceChildren(...[6, 7, 9, 12, 18, 21].map(h => {
  const b = el('button', `${String(h).padStart(2, '0')}:00`, chime.hours.includes(h) ? 'on' : '');
  b.style.marginRight = '4px';
  b.onclick = () => { chime.hours = chime.hours.includes(h) ? chime.hours.filter(x => x !== h) : [...chime.hours, h]; b.classList.toggle('on'); keepChime(); wake(); };
  return b;
}));
function onTheHour(now = new Date()) {
  const slot = `${iso(now)} ${now.getHours()}`;
  if (!chime.hours.includes(now.getHours()) || now.getMinutes() > 1 || chime.last === slot) return false;
  chime.last = slot; keepChime();
  play(chime.sound === 'semantron' ? semantron : bells);
  return true;
}
keepChime();
setInterval(onTheHour, 15000);
