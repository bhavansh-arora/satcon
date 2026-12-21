// Technical line drawings for products + the SATCON mark. Rendered at build time.
const svg = (body, cls = '') =>
  `<svg class="draw ${cls}" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const node = (x, y) => `<rect class="acc-f" x="${x - 6}" y="${y - 5}" width="12" height="10" rx="2"/>`;
const dim = (x1, y1, x2, y2, label, lx, ly) =>
  `<g class="dim"><path d="M${x1} ${y1}L${x2} ${y2}"/><path d="M${x1} ${y1 - 4}v8M${x2} ${y2 - 4}v8"/><text x="${lx}" y="${ly}">${label}</text></g>`;
const dimV = (x, y1, y2, label) =>
  `<g class="dim"><path d="M${x} ${y1}L${x} ${y2}M${x - 4} ${y1}h8M${x - 4} ${y2}h8"/><text x="${x + 6}" y="${(y1 + y2) / 2 + 3}">${label}</text></g>`;

export const drawings = {
  cuplock: () => svg(`
    <path class="t" d="M60 18V182M140 18V182"/>
    <path d="M60 60H140M60 120H140"/>
    <path class="faint" d="M60 120L140 60" stroke-dasharray="4 5"/>
    ${[60, 120].map(y => node(60, y) + node(140, y)).join('')}
    <path class="faint" d="M54 90h12M134 90h12M54 150h12M134 150h12M54 30h12M134 30h12"/>
    <path d="M52 182h16M132 182h16"/>
    ${dim(60, 194, 140, 194, 'LEDGER', 84, 190)}
    ${dimV(172, 60, 120, '0.5 m ×')}`),
  hframe: () => svg(`
    <g class="faint" transform="translate(16 -12)"><path d="M55 30V176M145 30V176M55 62H145M55 72H145"/></g>
    <path class="t" d="M55 30V184M145 30V184"/>
    <path d="M55 62H145M55 72H145M78 62V72M100 62V72M122 62V72"/>
    <path class="acc" d="M55 184L145 100M55 100L145 184" stroke-dasharray="5 4"/>
    ${node(55, 100)}${node(145, 100)}${node(55, 184)}${node(145, 184)}
    <path d="M55 30v-12M145 30v-12"/>
    ${dimV(178, 30, 184, 'H')}`),
  prop: () => svg(`
    <path d="M70 18H130"/>
    <path class="t" d="M96 20V118M104 20V118"/>
    <path d="M92 112H108V186H92Z"/>
    <path class="acc" d="M86 106H114V116H86Z"/>
    <circle class="acc-f" cx="100" cy="96" r="3"/>
    <path class="faint" d="M100 40v0M100 56v0M100 72v0" stroke-width="5"/>
    <path d="M68 188H132"/>
    ${dimV(150, 20, 186, '2.0 – 4.0 m')}`),
  plate: () => svg(`
    <path class="t" d="M30 70L120 40L176 78L86 108Z"/>
    <path d="M30 70V84L86 122V108M86 122L176 92V78"/>
    <path class="faint" d="M60 60L116 98M90 50L146 88"/>
    <circle class="acc-f" cx="44" cy="80" r="3"/><circle class="acc-f" cx="72" cy="99" r="3"/>
    <circle class="acc-f" cx="110" cy="113" r="3"/><circle class="acc-f" cx="150" cy="100" r="3"/>
    ${dim(30, 150, 120, 150, '600 / 900 / 1200', 40, 144)}`),
  column: () => svg(`
    <path class="t" d="M72 20H128V184H72Z"/>
    <path class="faint" d="M86 20V184M114 20V184"/>
    ${[44, 84, 124, 164].map(y => `<path class="acc" d="M56 ${y}H144M56 ${y + 8}H144"/><path d="M56 ${y - 4}V${y + 12}M144 ${y - 4}V${y + 12}"/>`).join('')}
    ${dim(72, 196, 128, 196, 'A × B', 86, 191)}`),
  staging: () => svg(`
    <path class="t" d="M14 38H186V54H14Z"/>
    <path class="faint" d="M22 46h8M42 46h8M62 46h8M82 46h8M102 46h8M122 46h8M142 46h8M162 46h8"/>
    ${[36, 82, 128, 164].map(x => `<path d="M${x} 54V182"/>`).join('')}
    <path d="M36 100H82M82 140H128M128 100H164"/>
    ${[36, 82, 128, 164].map(x => node(x, 100) + node(x, 140)).join('')}
    <path class="acc" d="M36 140L82 100M128 140L164 100" stroke-dasharray="4 4"/>
    <path d="M28 184h16M74 184h16M120 184h16M156 184h16"/>`),
  jack: () => svg(`
    <path d="M78 18H122M78 18V40M122 18V40"/>
    <path class="t" d="M96 40V176M104 40V176"/>
    <path class="faint" d="${Array.from({ length: 16 }, (_, i) => `M94 ${48 + i * 8}L106 ${44 + i * 8}`).join('')}"/>
    <path class="acc" d="M76 104H124L118 114H82Z"/>
    <path d="M70 180H130"/>
    ${dimV(150, 18, 180, '450 / 600')}`),
  coupler: () => svg(`
    <path class="t" d="M24 92H176M24 108H176"/>
    <path class="t" d="M92 18V182M108 18V182"/>
    <rect class="acc" x="78" y="78" width="44" height="44" rx="6"/>
    <circle class="acc-f" cx="86" cy="86" r="3"/><circle class="acc-f" cx="114" cy="114" r="3"/>
    <path class="faint" d="M122 90l16 -10M78 110l-16 10"/>`)
};

// The SATCON emblem: compass rose with the orange "S" centre (from the company's own logo).
import { readFileSync } from 'node:fs';
const brand = JSON.parse(readFileSync(new URL('./brand.json', import.meta.url), 'utf8'));

export function mark({ cls = 'mark', bg = true } = {}) {
  return `<svg class="${cls}" viewBox="-200 -200 400 400" aria-hidden="true">${bg ? '<circle class="mark-bg" r="196"/><circle class="mark-ring" r="176" pathLength="1"/>' : ''}<g class="mark-rose"><g transform="scale(${bg ? 1.18 : 1.4})">${brand.roseDark}</g></g></svg>`;
}
export function badge(theme = 'dark') {
  return `<svg class="badge-svg" viewBox="-200 -200 400 400" role="img" aria-label="SATCON Engineers Pvt. Ltd. — To Build the Nation">${theme === 'dark' ? brand.badgeDark : brand.badgeLight}</svg>`;
}
