// SATCON static site build: src/pages + src/partials → repo root.
// Usage: node build.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { drawings, mark, badge } from './src/draw.mjs';

const root = new URL('.', import.meta.url).pathname;
const src = join(root, 'src');
const site = JSON.parse(readFileSync(join(src, 'site.json'), 'utf8'));
const partial = n => readFileSync(join(src, 'partials', n + '.html'), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const work = JSON.parse(readFileSync(join(src, 'work.json'), 'utf8'));
const workImg = (w, sizes, eager) => `<img ${w.w < 500 ? `style="max-width:${w.w}px" ` : ''}src="assets/img/work/${w.id}-800.webp" srcset="assets/img/work/${w.id}-800.webp ${Math.min(800, w.w)}w, assets/img/work/${w.id}-1600.webp ${w.big}w" sizes="${sizes}" width="${w.w}" height="${w.h}" ${eager ? '' : 'loading="lazy" '}decoding="async" alt="${esc(w.title + ' — ' + w.desc)}">`;
function workGrid() {
  return work.map((w, i) => `
  <figure class="wk reveal${w.w < 500 ? ' wk-small' : ''}" data-cat="${w.cat}">
    <button type="button" class="wk-hit" data-work="${i}" data-full="assets/img/work/${w.id}-1600.webp" data-title="${esc(w.title)}" data-desc="${esc(w.desc)}" data-cat-label="${esc(w.catLabel)}" data-cursor="View" aria-label="Open photo: ${esc(w.title)}">${workImg(w, '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw', i < 3)}<span class="wk-zoom" aria-hidden="true"></span></button>
    <figcaption><span class="mono">${String(i + 1).padStart(2, '0')} · ${w.catLabel}</span><b>${w.title}</b></figcaption>
  </figure>`).join('');
}
const clients = JSON.parse(readFileSync(join(src, 'clients.json'), 'utf8'));
function clientRow(list, dir) {
  const items = list.map(c => `<li>${esc(c)}</li>`).join('');
  return `<div class="cl-row cl-${dir}"><ul class="cl-track">${items}</ul><ul class="cl-track" aria-hidden="true">${items}</ul></div>`;
}
function clientMarquee() {
  const half = Math.ceil(clients.length / 2);
  return clientRow(clients.slice(0, half), 'l') + clientRow(clients.slice(half), 'r');
}
const clientLogos = JSON.parse(readFileSync(join(src, 'client-logos.json'), 'utf8'));
function clientLogoWall() {
  return `<ul class="lw">${clientLogos.map(c => `<li class="lw-tile reveal" title="${esc(c.name)}"><img src="assets/img/clients/${c.logo}" width="${c.w}" height="${c.h}" alt="${esc(c.name)}" loading="lazy" decoding="async"></li>`).join('')}</ul>`;
}
function clientList() {
  const sorted = [...clients].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  return sorted.map((c, i) => `<li class="reveal"><span class="mono">${String(i + 1).padStart(2, '0')}</span>${esc(c)}</li>`).join('');
}
function workStrip() {
  return ['pier-cap-formwork', 'segment-mould', 'column-formwork', 'wall-formwork-props', 'shipyard-bow', 'building-staging'].map(id => {
    const w = work.find(x => x.id === id);
    return `<a class="wks-item" href="gallery.html" data-cursor="Gallery">${workImg(w, '(max-width: 700px) 80vw, 34vw')}<span class="wks-cap"><span class="mono">${w.catLabel}</span>${w.title}</span></a>`;
  }).join('');
}

const addressText = `${site.hqName}, ${site.addressLine1}, ${site.addressLine2}, ${site.city}, ${site.state} ${site.pin}, ${site.country}`;

function productCards() {
  return site.products.map((p, i) => `
  <article class="pcard reveal" data-cat="${p.cat}" data-name="${esc((p.name + ' ' + p.tagline + ' ' + p.uses.join(' ')).toLowerCase())}" id="${p.id}">
    <button class="pcard-hit" type="button" data-product="${p.id}" data-cursor="Details" aria-label="View details: ${esc(p.name)}"></button>
    <div class="pcard-top"><span class="mono">${String(i + 1).padStart(2, '0')} · ${p.catLabel}</span><span class="pcard-plus" aria-hidden="true"></span></div>
    <div class="pcard-art">${drawings[p.draw]()}</div>
    <h3 class="pcard-title">${p.name}</h3>
    <p class="pcard-tag">${p.tagline}</p>
    <ul class="chips">${p.uses.map(u => `<li>${u}</li>`).join('')}</ul>
  </article>`).join('');
}

function productBento() {
  const pick = ['cuplock', 'props', 'hframe', 'plates', 'column', 'staging'];
  return pick.map((id, i) => {
    const p = site.products.find(x => x.id === id);
    return `<a class="bento-tile b${i + 1} reveal" href="products.html#${p.id}" data-cursor="View">
      <span class="mono">${p.catLabel}</span>
      <div class="bento-art">${drawings[p.draw]()}</div>
      <h3>${p.name}</h3>
      <p>${p.tagline}</p>
      <span class="bento-arrow" aria-hidden="true">↗</span>
    </a>`;
  }).join('');
}

function productData() {
  const data = site.products.map(p => ({ ...p, svg: drawings[p.draw]() }));
  return `<script type="application/json" id="product-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function render(tpl, page) {
  let out = tpl;
  // partials (recursively)
  for (let i = 0; i < 4; i++) out = out.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => partial(n));
  // conditionals on site keys
  out = out.replace(/\{\{#if (\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, k, body) => (site[k] ? body : ''));
  out = out.replace(/\{\{#unless (\w+)\}\}([\s\S]*?)\{\{\/unless\}\}/g, (_, k, body) => (site[k] ? '' : body));
  const tokens = {
    'mark': mark(),
    'mark:plain': mark({ bg: false }),
    'badge': badge('dark'),
    'badge:light': badge('light'),
    'products:cards': productCards(),
    'products:bento': productBento(),
    'products:data': productData(),
    'products:options': site.products.map(p => `<option value="${esc(p.name)}">${p.name}</option>`).join(''),
    'address': addressText,
    'clients:marquee': clientMarquee(),
    'clients:list': clientList(),
    'clients:count': String(clients.length),
    'clients:logos': clientLogoWall(),
    'work:grid': workGrid(),
    'work:strip': workStrip(),
    'work:count': String(work.length),
    'year': String(new Date().getFullYear()),
    'config': `<script>window.SATCON=${JSON.stringify({ phone: site.phone, phoneHref: site.phoneHref, whatsapp: site.whatsapp, email: site.email, formEndpoint: site.formEndpoint, replyPromise: site.replyPromise })}</script>`,
    'schema': JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.legalName,
      alternateName: site.brand,
      url: site.siteUrl,
      logo: site.siteUrl + '/assets/img/satcon-logo.svg',
      foundingDate: site.incorporatedISO,
      telephone: site.landline,
      faxNumber: site.fax,
      email: site.email,
      contactPoint: [{ '@type': 'ContactPoint', contactType: 'sales', name: site.contactPerson, telephone: site.phone, email: site.email2 || site.email, areaServed: 'IN', availableLanguage: ['en', 'hi', 'mr'] }],
      address: { '@type': 'PostalAddress', streetAddress: `${site.hqName}, ${site.addressLine1}, ${site.addressLine2}`, addressLocality: site.city, addressRegion: site.state, postalCode: site.pin, addressCountry: 'IN' },
      identifier: { '@type': 'PropertyValue', propertyID: 'CIN', value: site.cin },
      image: site.siteUrl + '/assets/img/photos/satcon-house-768.webp',
      description: 'Manufacturer of scaffolding, shuttering and formwork systems in Pune, India. Brand established 2007.'
    })
  };
  out = out.replace(/\{\{draw:(\w+)\}\}/g, (_, d) => drawings[d]());
  out = out.replace(/\{\{page\.(\w+)\}\}/g, (_, k) => esc(page[k] ?? ''));
  out = out.replace(/\{\{([\w:]+)\}\}/g, (m, k) => (k in tokens ? tokens[k] : k in site ? esc(site[k]) : m));
  // nav current state
  out = out.replace(/data-nav="([\w-]+)"/g, (_, n) => (n === page.nav ? 'aria-current="page"' : ''));
  return out;
}

const pages = readdirSync(join(src, 'pages')).filter(f => f.endsWith('.html'));
const urls = [];
for (const f of pages) {
  const raw = readFileSync(join(src, 'pages', f), 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\n?/);
  const page = m ? JSON.parse(m[1]) : {};
  page.file = f;
  page.canonical = site.siteUrl + '/' + (f === 'index.html' ? '' : f);
  const body = raw.slice(m ? m[0].length : 0);
  const html = render(partial('layout').replace('{{body}}', body), page);
  // version tag on CSS/JS links so phones fetch the new file after each update
  const stamped = html.replace(/(href|src)="(assets\/(?:css|js|vendor)\/[^"?]+\.(?:css|js))"/g, (_, a, u) => `${a}="${u}?v=${createHash('md5').update(readFileSync(join(root, u))).digest('hex').slice(0, 8)}"`);
  writeFileSync(join(root, f), stamped);
  if (!page.noindex) urls.push(page.canonical);
  console.log('built', f);
}

writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(root, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl}/sitemap.xml\n`);
if (!existsSync(join(root, '.nojekyll'))) writeFileSync(join(root, '.nojekyll'), '');
