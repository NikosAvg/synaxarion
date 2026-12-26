'use strict';
// The living map: every lamp flickers, and churches celebrating today send out
// slow gold pulses. Drawn on its own layer so the map itself stays still.
const glow = $('glow'), halo = glow.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const lamp = rgb => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), fade = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, `rgba(${rgb},.55)`); fade.addColorStop(.4, `rgba(${rgb},.18)`); fade.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = fade; x.fillRect(0, 0, 64, 64);
  return c;
};
const warm = lamp('255,190,90'), gold = lamp('255,207,107');
let drawn = 0;
function live(now) {
  requestAnimationFrame(live);
  if ($('lumen').hidden || document.hidden || now - drawn < 33) return; // about 30 frames a second
  drawn = now;
  const r = devicePixelRatio || 1;
  if (glow.width !== innerWidth*r || glow.height !== innerHeight*r) { glow.width = innerWidth*r; glow.height = innerHeight*r; }
  halo.setTransform(r, 0, 0, r, 0, 0); halo.clearRect(0, 0, innerWidth, innerHeight);
  halo.globalCompositeOperation = ink.blend;
  const t = still.matches ? 0 : now/1000, base = Math.max(14, Math.min(34, 12 + view.zoom*1.2));
  let pulses = 0;
  // A crowded view keeps its lamps to a limit; lit churches come last in `hits`.
  for (const { x, y, c, lit } of hits.slice(-1500)) {
    const seed = c.lat*9173 + c.lon*7919;
    const flicker = .75 + .18*Math.sin(t*7 + seed) + .07*Math.sin(t*17.3 + seed*3);
    const size = base * (lit ? 1.8 : 1) * (.9 + .1*flicker);
    halo.globalAlpha = lit ? flicker : flicker*.55;
    halo.drawImage(lit ? gold : warm, x - size/2, y - size/2, size, size);
    if (!lit || still.matches || pulses++ >= 120) continue;
    for (const offset of [0, .5]) {
      const p = (t/3.2 + offset + seed%1) % 1;
      halo.globalAlpha = (1 - p)*.7; halo.strokeStyle = ink.gold; halo.lineWidth = 1.5;
      halo.beginPath(); halo.arc(x, y, 8 + p*38, 0, 7); halo.stroke();
    }
  }
  halo.globalAlpha = 1;
}
requestAnimationFrame(live);
