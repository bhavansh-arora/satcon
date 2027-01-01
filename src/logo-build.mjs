// Generates the logo files in assets/img and src/brand.json. Needs opentype.js and @fontsource/archivo (npm i opentype.js @fontsource/archivo) — adjust the paths below.
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync } from 'node:fs';
const require = createRequire('/tmp/claude-0/s/521801066226/scratchpad/deps/');
const opentype = require('opentype.js');
const F = w => opentype.parse(readFileSync(`/tmp/claude-0/s/521801066226/scratchpad/deps/node_modules/@fontsource/archivo/files/archivo-latin-${w}-normal.woff`).buffer);
const f800 = F(800), f700 = F(700), f600 = F(600);
// bold serif for the centre S (Liberation Serif Bold, SIL OFL; drawn as a path)
const fSerif = opentype.parse(readFileSync('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf').buffer);
const OUT = '/home/user/satcon/assets/img/';
const NAVY = '#14285A', NAVY_L = '#3E5C9A', ORANGE = '#F26B21';

const gw = (font, g, size) => (g.advanceWidth / font.unitsPerEm) * size;
function line(font, str, x, y, size, track = 0) {
  const gs = font.stringToGlyphs(str); let cx = x, d = '';
  gs.forEach((g, i) => { d += g.getPath(cx, y, size).toPathData(2); cx += gw(font, g, size) + track; });
  return { d, w: cx - x - track };
}
function arc(font, str, size, r, centerDeg, top, track) {
  const gs = font.stringToGlyphs(str);
  const ws = gs.map(g => gw(font, g, size));
  const total = ws.reduce((a, b) => a + b, 0) + track * (gs.length - 1);
  const totDeg = (total / r) * 180 / Math.PI;
  let cum = 0, out = '';
  gs.forEach((g, i) => {
    const w = ws[i];
    const a = top ? centerDeg - totDeg / 2 + ((cum + w / 2) / r) * 180 / Math.PI : centerDeg + totDeg / 2 - ((cum + w / 2) / r) * 180 / Math.PI;
    const p = g.getPath(0, 0, size).toPathData(2);
    if (p) out += `<path transform="rotate(${(top ? a + 90 : a - 90).toFixed(3)}) translate(${(-w / 2).toFixed(2)} ${top ? -r : r})" d="${p}"/>`;
    cum += w + track;
  });
  return out;
}

// compass rose, centred at 0,0
function rose({ light, dark, ring, orange, sColor, knobs = true }) {
  const pt = (len, half, rot, l, d) => `<g transform="rotate(${rot})"><path d="M0 ${-len}L${-half} ${-half}L0 0Z" fill="${l}"/><path d="M0 ${-len}L${half} ${-half}L0 0Z" fill="${d}"/></g>`;
  let s = '';
  [45, 135, 225, 315].forEach(r => (s += pt(84, 9, r, light, dark)));
  s += `<circle r="46" fill="none" stroke="${ring}" stroke-width="5"/>`;
  s += `<circle r="60" fill="none" stroke="${ring}" stroke-width="3"/>`;
  if (knobs) [45, 135, 225, 315].forEach(r => (s += `<g transform="rotate(${r})"><rect x="-3" y="-67" width="6" height="19" rx="3" fill="${ring}"/></g>`));
  [0, 90, 180, 270].forEach(r => (s += pt(132, 15, r, light, dark)));
  s += `<circle r="31" fill="${orange}" stroke="${sColor === '#FFFFFF' ? '#FFFFFF' : 'none'}" stroke-width="3"/>`;
  const sp = fSerif.charToGlyph('S').getPath(0, 0, 50), bb = sp.getBoundingBox();
  s += `<path transform="translate(${(-(bb.x1 + bb.x2) / 2).toFixed(2)} ${(-(bb.y1 + bb.y2) / 2).toFixed(2)})" d="${sp.toPathData(2)}" fill="${sColor}"/>`;
  return s;
}

function badge(theme) {
  const t = {
    light: { bg: '#FFFFFF', light: NAVY_L, dark: NAVY, ring: NAVY, text: NAVY, accent: ORANGE, s: '#FFFFFF', outer: ORANGE },
    dark: { bg: '#0C1A33', light: '#C9D6EE', dark: '#7F9BD0', ring: '#E9EDF1', text: '#FFFFFF', accent: ORANGE, s: '#FFFFFF', outer: ORANGE },
    mono: { bg: '#FFFFFF', light: '#1A1A1A', dark: '#1A1A1A', ring: '#1A1A1A', text: '#1A1A1A', accent: '#1A1A1A', s: '#FFFFFF', outer: '#1A1A1A' }
  }[theme];
  return `<g>
  <circle r="196" fill="${t.bg}"/>
  <circle r="190" fill="none" stroke="${t.outer}" stroke-width="7"/>
  <circle r="146" fill="none" stroke="${t.outer}" stroke-width="2"/>
  <g fill="${t.text}">${arc(f800, 'SATCON', 27, 158, -90, true, 9)}</g>
  <g fill="${t.text}">${arc(f800, 'TO BUILD THE NATION', 24, 178, 90, false, 2.4)}</g>
  <path d="M-168 -8L-160 0L-168 8L-176 0Z M168 -8L176 0L168 8L160 0Z" fill="${t.accent}"/>
  <g class="rose">${rose({ light: t.light, dark: t.dark, ring: t.ring, orange: theme === 'mono' ? '#1A1A1A' : ORANGE, sColor: t.s })}</g>
</g>`;
}
const wrapSvg = (w, h, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>\n`;
const LABEL = 'SATCON — To Build the Nation';

for (const th of ['light', 'dark', 'mono']) {
  const name = th === 'light' ? 'satcon-badge.svg' : `satcon-badge-${th}.svg`;
  writeFileSync(OUT + name, wrapSvg(400, 400, `<g transform="translate(200 200)">${badge(th)}</g>`, LABEL));
}

// horizontal lockup
function lockup(theme) {
  const dark = theme === 'dark';
  const word = line(f800, 'SATCON', 0, 0, 132, 2);
  // tagline tracked out to the wordmark's width
  const raw = line(f700, 'TO BUILD THE NATION', 0, 0, 24, 0);
  const n = 'TO BUILD THE NATION'.length - 1;
  const tag = line(f700, 'TO BUILD THE NATION', 0, 0, 24, (word.w - 8 - raw.w) / n);
  const x0 = 440;
  const W = Math.ceil(x0 + word.w + 40);
  const body = `<g transform="translate(200 200)">${badge(dark ? 'dark' : 'light')}</g>
  <path transform="translate(${x0} 222)" d="${word.d}" fill="${dark ? '#FFFFFF' : NAVY}"/>
  <rect x="${x0 + 4}" y="250" width="${word.w - 8}" height="3" fill="${ORANGE}"/>
  <path transform="translate(${x0 + 4} 294)" d="${tag.d}" fill="${dark ? '#C9D6EE' : NAVY}"/>`;
  return wrapSvg(W, 400, body, LABEL);
}
writeFileSync(OUT + 'satcon-logo.svg', lockup('light'));
writeFileSync(OUT + 'satcon-logo-dark.svg', lockup('dark'));

// emblem only (no ring text) for favicon / header
const emblem = (bg) => `<g transform="translate(200 200)"><circle r="196" fill="${bg}"/><circle r="180" fill="none" stroke="${ORANGE}" stroke-width="16"/><g transform="scale(1.22)">${rose({ light: bg === '#FFFFFF' ? NAVY_L : '#C9D6EE', dark: bg === '#FFFFFF' ? NAVY : '#7F9BD0', ring: bg === '#FFFFFF' ? NAVY : '#E9EDF1', orange: ORANGE, sColor: '#FFFFFF' })}</g></g>`;
writeFileSync(OUT + 'favicon.svg', wrapSvg(400, 400, emblem('#FFFFFF'), 'SATCON'));
writeFileSync(OUT + 'satcon-emblem-dark.svg', wrapSvg(400, 400, emblem('#0C1A33'), 'SATCON'));
// export rose fragment for the site build
writeFileSync('/home/user/satcon/src/brand.json', JSON.stringify({
  badgeLight: badge('light'), badgeDark: badge('dark'),
  roseDark: rose({ light: '#C9D6EE', dark: '#7F9BD0', ring: '#E9EDF1', orange: ORANGE, sColor: '#FFFFFF' }),
  roseLight: rose({ light: NAVY_L, dark: NAVY, ring: NAVY, orange: ORANGE, sColor: '#FFFFFF' })
}));
console.log('ok');

const lk = readFileSync(OUT + 'satcon-logo-dark.svg', 'utf8').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
writeFileSync('/tmp/claude-0/s/521801066226/scratchpad/og.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><rect width="1200" height="630" fill="#0B1730"/><defs><pattern id="g" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#16294A"/></pattern></defs><rect width="1200" height="630" fill="url(#g)"/><g transform="translate(110 130) scale(0.92)">${lk}</g><path d="${line(f700, 'SCAFFOLDING · SHUTTERING · FORMWORK — PUNE · SINCE 2007', 0, 0, 22, 3).d}" transform="translate(110 560)" fill="#F26B21"/></svg>`);
writeFileSync('/tmp/claude-0/s/521801066226/scratchpad/ati.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180"><rect width="180" height="180" fill="#FFFFFF"/><g transform="translate(90 90) scale(0.42)">${badge('light')}</g></svg>`);
