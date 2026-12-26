'use strict';
// The same drawings, for the legend.
function legend() {
  for (const [id, draw, color] of [['k-monastery', monastery, ink.abbey], ['k-church', church, ink.lamp]]) {
    const c = $(id), x = c.getContext('2d');
    c.style.cssText = `width:${c.width/2}px;height:${c.height/2}px;vertical-align:middle`;
    x.clearRect(0, 0, c.width, c.height);
    icon(x, () => draw(c.width/2, c.height*.55, 14, color));
  }
}

// The look of the whole app. Seasons still shade it.
const THEMES = { neon:['NEON', 'ΝΕΟΝ'], byzantine:['BYZANTINE', 'ΒΥΖΑΝΤΙΝΟ'], classical:['CLASSICAL', 'ΚΛΑΣΙΚΟ'], medieval:['MEDIEVAL', 'ΜΕΣΑΙΩΝΙΚΟ'], vigil:['VIGIL', 'ΑΓΡΥΠΝΙΑ'] };
let theme = 'neon', ink = {};
try { theme = localStorage.getItem('theme'); } catch (e) {}
if (!THEMES[theme]) theme = 'neon';
function readColours() {
  const css = getComputedStyle(document.body), of = name => css.getPropertyValue(name).trim();
  ink = { text:of('--ink'), sea:of('--sea'), land:of('--land'), shore:of('--shore'), coast:of('--coast'), gold:of('--gold'), lamp:of('--lamp'), abbey:of('--abbey'), mark:of('--mark'),
    // Lamps add light on a dark map, and are painted on a light one.
    blend:theme === 'classical' || theme === 'medieval' ? 'source-over' : 'lighter' };
  // The neon sea follows the season, as the rest of the page does.
  if (theme === 'neon') ink.sea = of('--bg');
}
function dress() {
  document.body.dataset.theme = theme;
  $('theme').textContent = t('THEME', 'ΘΕΜΑ') + ' ▾';
  readColours(); legend();
  if (!$('lumen').hidden) paint();
}
// The list of themes, opened under its button.
function themeMenu(open) {
  if (open) {
    $('themes').replaceChildren(...Object.keys(THEMES).map(name => {
      const b = el('button', (name === theme ? '✓ ' : '\u2003') + t(...THEMES[name]), name === theme ? 'on' : '');
      b.onclick = () => {
        theme = name;
        try { localStorage.setItem('theme', theme); } catch (e) {}
        themeMenu(false); dress();
      };
      return b;
    }));
  }
  $('themes').hidden = !open;
  if (open) $('themes').style.left = `${$('theme').getBoundingClientRect().left}px`;
  $('theme').setAttribute('aria-expanded', open);
}
$('theme').onclick = () => themeMenu($('themes').hidden);
addEventListener('pointerdown', e => { if (!e.target.closest('#theme, #themes')) themeMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') themeMenu(false); });
