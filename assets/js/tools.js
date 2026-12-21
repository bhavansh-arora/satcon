/* SATCON tools: estimators, product catalogue, system finder, quote list, enquiry forms. */
(function () {
  const C = window.SATCON || {};
  const LS = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const fmt = n => Number(n).toLocaleString('en-IN');
  const qlist = {
    all: () => LS.get('satcon-qlist', []),
    add(name) { const l = qlist.all(); if (!l.includes(name)) { l.push(name); LS.set('satcon-qlist', l); } return l; }
  };
  const fillRange = r => { const p = ((r.value - r.min) / (r.max - r.min)) * 100; r.style.setProperty('--p', p + '%'); };

  // ---------- core quantity maths (indicative) ----------
  function estimate({ L, W, H, sys, plate, sets }) {
    L = Math.max(1, +L || 1); W = Math.max(1, +W || 1); H = Math.max(2, +H || 3); sets = Math.max(1, Math.round(+sets || 1)); plate = +plate || 0.36;
    const A = L * W;
    const system = sys === 'auto' || !sys ? (H <= 3.8 ? 'props' : 'cuplock') : sys;
    const rows = [];
    const plateName = { 0.36: '600 × 600 mm', 0.54: '900 × 600 mm', 0.72: '1200 × 600 mm' }[plate] || '600 × 600 mm';
    let note = '';
    if (system === 'props') {
      const n = Math.ceil((A / 1.44) * 1.1) * sets;
      rows.push(['Adjustable telescopic props', H <= 3.3 ? '2.0 – 3.5 m' : '2.2 – 4.0 m', n]);
      note = H > 4 ? `<b>Heads-up:</b> ${H.toFixed(1)} m is beyond typical prop reach — cuplock staging is the safer choice.` : `<b>Telescopic props</b> on a 1.2 m × 1.2 m grid suit a ${H.toFixed(1)} m soffit.`;
    } else {
      const nx = Math.ceil(L / 1.5) + 1, ny = Math.ceil(W / 1.5) + 1;
      const std = nx * ny;
      const eff = Math.max(0.5, H - 0.6);
      const n3 = Math.floor(eff / 3);
      const rem = eff - n3 * 3;
      const sp = x => Math.ceil(x * 1.1) * sets;
      if (n3) rows.push(['Cuplock vertical', '3.0 m', sp(std * n3)]);
      if (rem > 0.05) rows.push(['Cuplock vertical', (Math.ceil(rem / 0.5) * 0.5).toFixed(1) + ' m', sp(std)]);
      const lifts = Math.max(2, Math.ceil(eff / 2) + 1);
      rows.push(['Cuplock ledger', '1.5 m', sp(lifts * (nx * (ny - 1) + ny * (nx - 1)))]);
      rows.push(['Base jacks', '450 / 600 mm', sp(std)]);
      rows.push(['U-head jacks', '450 / 600 mm', sp(std)]);
      note = `<b>Cuplock staging</b> on 1.5 m bays, ${lifts} ledger lifts for a ${H.toFixed(1)} m soffit.`;
    }
    rows.push(['Shuttering plates', plateName, Math.ceil((A / plate) * 1.05) * sets]);
    return { A, system, rows, note, sets };
  }
  window.SatconEstimate = estimate;

  // ---------- home: mini estimator ----------
  function initMini(root) {
    const box = root.querySelector('[data-mini-est]');
    if (!box) return;
    const r = box.querySelector('input[type=range]');
    const out = box.querySelector('output');
    const link = box.querySelector('[data-mini-link]');
    const set = (k, v) => { const n = box.querySelector(`[data-mini="${k}"]`); if (n) n.textContent = fmt(v); };
    const upd = () => {
      const a = +r.value;
      out.textContent = fmt(a);
      set('props', Math.ceil((a / 1.44) * 1.1));
      set('plates', Math.ceil((a / 0.36) * 1.05));
      set('jacks', Math.ceil((a / 1.44) * 1.1));
      fillRange(r);
      link.href = 'estimator.html?area=' + a;
    };
    r.addEventListener('input', upd); upd();
  }

  // ---------- estimator page ----------
  function initEstimator(root) {
    const f = root.querySelector('[data-est]');
    if (!f) return;
    const bom = root.querySelector('.bom');
    const tbody = bom.querySelector('tbody');
    const hout = f.querySelector('[data-hout]');
    const q = new URLSearchParams(location.search).get('area');
    if (q && +q > 0) { const s = Math.sqrt(+q); f.L.value = Math.round(s * 1.25 * 2) / 2; f.W.value = Math.max(1, Math.round((+q / f.L.value) * 2) / 2); }
    let lastRes = null;
    const upd = () => {
      const res = estimate({ L: f.L.value, W: f.W.value, H: f.H.value, sys: f.sys.value, plate: f.plate.value, sets: f.sets.value });
      hout.textContent = (+f.H.value).toFixed(1);
      fillRange(f.H);
      bom.querySelector('.bom-area').textContent = fmt(Math.round(res.A)) + ' m²' + (res.sets > 1 ? ` × ${res.sets}` : '');
      bom.querySelector('.bom-sys').innerHTML = res.note;
      const old = [...tbody.querySelectorAll('td:last-child')].map(t => t.textContent);
      tbody.innerHTML = res.rows.map(([a, b, n], i) => `<tr class="${old[i] && old[i] !== fmt(n) ? 'flash' : ''}"><td>${a}</td><td>${b}</td><td>${fmt(n)}</td></tr>`).join('');
      lastRes = res;
    };
    f.addEventListener('input', upd);
    f.addEventListener('submit', e => e.preventDefault());
    upd();
    bom.querySelector('[data-bom-use]').addEventListener('click', () => {
      const form = root.querySelector('[data-quote]');
      if (!form || !lastRes) return;
      const text = `Estimator: ${f.L.value} m × ${f.W.value} m slab (${Math.round(lastRes.A)} m²), soffit ${(+f.H.value).toFixed(1)} m, ${lastRes.sets} set(s)\n` + lastRes.rows.map(([a, b, n]) => `• ${a} ${b} — ${fmt(n)}`).join('\n');
      form.bom.value = text;
      const want = lastRes.system === 'props' ? ['Adjustable Telescopic Props'] : ['Cuplock Scaffolding System', 'Base Jacks & U-Head Jacks'];
      want.push('Floor Form & Shuttering Plates');
      form.querySelectorAll('[name=products]').forEach(c => { if (want.includes(c.value)) c.checked = true; });
      form.dispatchEvent(new Event('input'));
      const t = root.querySelector('#quote');
      window.SatconScrollTo ? window.SatconScrollTo(t) : t.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // ---------- products ----------
  function initProducts(root) {
    const grid = root.querySelector('.pgrid');
    if (!grid) return;
    const data = JSON.parse(root.querySelector('#product-data')?.textContent || '[]');
    const byId = Object.fromEntries(data.map(p => [p.id, p]));
    const cards = [...grid.querySelectorAll('.pcard')];
    const tabs = [...root.querySelectorAll('.tab')];
    const search = root.querySelector('[data-search]');
    const empty = root.querySelector('.empty');
    let cat = 'all';
    const apply = () => {
      const s = (search.value || '').trim().toLowerCase();
      let n = 0;
      cards.forEach(c => {
        const ok = (cat === 'all' || c.dataset.cat === cat) && (!s || c.dataset.name.includes(s));
        c.hidden = !ok; if (ok) { n++; c.classList.add('is-in'); }
      });
      empty.hidden = n > 0;
    };
    tabs.forEach(t => t.addEventListener('click', () => {
      cat = t.dataset.filter;
      tabs.forEach(x => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-pressed', x === t); });
      apply();
    }));
    search.addEventListener('input', apply);
    root.querySelector('[data-reset]')?.addEventListener('click', () => { search.value = ''; tabs[0].click(); });

    // quote list badge
    const ql = root.querySelector('.qlist');
    const badge = () => { const n = qlist.all().length; if (!ql) return; ql.hidden = n === 0; ql.querySelector('.qlist-n').textContent = n; };
    badge();
    const addToList = (name, btn) => {
      qlist.add(name); badge();
      ql?.classList.remove('bump'); void ql?.offsetWidth; ql?.classList.add('bump');
      if (btn) { const t = btn.textContent; btn.textContent = 'Added ✓'; setTimeout(() => (btn.textContent = t), 1400); }
    };

    // drawer
    const drawer = root.querySelector('.drawer');
    let current = null, lastFocus = null;
    const open = id => {
      const p = byId[id]; if (!p) return;
      current = p; lastFocus = document.activeElement;
      drawer.querySelector('.dr-cat').textContent = p.catLabel;
      drawer.querySelector('#dr-title').textContent = p.name;
      drawer.querySelector('.dr-art').innerHTML = p.svg;
      drawer.querySelector('.dr-desc').textContent = p.desc;
      drawer.querySelector('.dr-specs').innerHTML = p.specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      drawer.querySelector('.dr-uses').innerHTML = p.uses.map(u => `<li>${u}</li>`).join('');
      drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('locked');
      window.SatconLenis?.stop();
      drawer.querySelector('.drawer-x').focus({ preventScroll: true });
    };
    const close = () => {
      drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('locked');
      window.SatconLenis?.start();
      lastFocus?.focus?.({ preventScroll: true });
    };
    grid.addEventListener('click', e => { const b = e.target.closest('[data-product]'); if (b) open(b.dataset.product); });
    drawer.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
    drawer.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const f = [...drawer.querySelectorAll('button, a[href]')]; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    drawer.querySelector('[data-add]').addEventListener('click', e => current && addToList(current.name, e.currentTarget));
    if (location.hash && byId[location.hash.slice(1)]) setTimeout(() => open(location.hash.slice(1)), 900);

    // finder
    const fd = root.querySelector('[data-finder]');
    if (fd) {
      const pick = () => {
        const w = fd.what.value, h = fd.h.value;
        const map = {
          slab: { low: ['props', 'Quick, economical support for typical floor heights.'], mid: ['cuplock', 'Taller soffits need a braced, modular tower.'], high: ['staging', 'High soffits call for a complete staging arrangement.'] },
          beam: { low: ['hframe', 'Pre-welded frames carry concentrated beam loads.'], mid: ['hframe', 'Stacked frames with U-jacks meet deep beam bottoms.'], high: ['staging', 'Heavy, high loads — we\'ll design the staging with you.'] },
          column: { low: ['column', 'Steel column boxes give true, clean faces.'], mid: ['column', 'Steel column boxes give true, clean faces.'], high: ['column', 'Steel column boxes, with access scaffold for tall pours.'] },
          access: { low: ['hframe', 'Frames stack fast for low-rise façade work.'], mid: ['cuplock', 'Cuplock adapts to façades and corners.'], high: ['cuplock', 'Cuplock towers tie in and climb with the building.'] }
        };
        const [id, why] = map[w][h];
        const p = byId[id];
        fd.querySelector('.finder-name').textContent = p.name;
        fd.querySelector('.finder-why').textContent = why;
        fd.querySelector('.finder-art').innerHTML = p.svg;
        fd.dataset.pick = id;
      };
      fd.addEventListener('change', pick); pick();
      fd.querySelector('[data-finder-add]').addEventListener('click', e => addToList(byId[fd.dataset.pick].name, e.currentTarget));
      fd.querySelector('[data-finder-view]').addEventListener('click', () => open(fd.dataset.pick));
    }
  }

  // ---------- sending ----------
  function source() {
    try { return sessionStorage.getItem('satcon-src') || 'direct'; } catch (e) { return 'direct'; }
  }
  async function send(payload, text) {
    if (C.formEndpoint) {
      try {
        const r = await fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        if (r.ok) return 'sent';
      } catch (e) {}
    }
    if (C.whatsapp) { window.open(`https://wa.me/${C.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); return 'whatsapp'; }
    if (C.email) { location.href = `mailto:${C.email}?subject=${encodeURIComponent('Enquiry — ' + (payload.name || 'website'))}&body=${encodeURIComponent(text)}`; return 'email'; }
    return 'manual';
  }
  const doneMsg = how => ({
    sent: 'Thank you — your enquiry has reached our team. ' + (C.replyPromise || ''),
    whatsapp: 'WhatsApp has opened with your enquiry filled in — just press send.',
    email: 'Your email app has opened with the enquiry filled in — just press send.',
    manual: `Call us on ${C.phone} and we'll take it from here — or copy the summary below to share it on WhatsApp or email.`
  })[how];

  // ---------- quote form ----------
  function initQuote(root) {
    const f = root.querySelector('[data-quote]');
    if (!f) return;
    const steps = [...f.querySelectorAll('.q-step')];
    const prog = [...f.querySelectorAll('.q-prog li')];
    let i = 0;
    const save = () => {
      const d = {};
      [...f.elements].forEach(el => {
        if (!el.name) return;
        if (el.type === 'checkbox') { (d[el.name] = d[el.name] || []); if (el.checked) d[el.name].push(el.value); }
        else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; }
        else d[el.name] = el.value;
      });
      LS.set('satcon-quote', d); return d;
    };
    const restore = () => {
      const d = LS.get('satcon-quote', {});
      const list = qlist.all();
      [...f.elements].forEach(el => {
        if (!el.name) return;
        if (el.type === 'checkbox') el.checked = (d[el.name] || []).includes(el.value) || list.includes(el.value);
        else if (el.type === 'radio') el.checked = d[el.name] === el.value;
        else if (d[el.name] != null && el.type !== 'submit') el.value = d[el.name];
      });
    };
    restore();
    f.addEventListener('input', save);
    f.addEventListener('change', save);
    const go = n => {
      i = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach((s, k) => { s.hidden = k !== i; s.classList.toggle('is-on', k === i); });
      prog.forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.toggle('is-done', k < i); });
      const top = f.getBoundingClientRect().top;
      if (top < 60) (window.SatconScrollTo ? window.SatconScrollTo(f, -100) : f.scrollIntoView());
      steps[i].querySelector('input, textarea')?.focus({ preventScroll: true });
    };
    f.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => go(i + 1)));
    f.querySelectorAll('[data-prev]').forEach(b => b.addEventListener('click', () => go(i - 1)));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = f.querySelector('.q-err');
      const d = save();
      const okPhone = (d.phone || '').replace(/\D/g, '').length >= 8;
      if (!d.name?.trim() || !okPhone) { err.hidden = false; (!d.name?.trim() ? f.name : f.phone).focus(); return; }
      err.hidden = true;
      const tag = d.when === 'This week' ? 'Hot' : d.when === 'Within a month' ? 'Warm' : 'Nurture';
      const text = [
        `New quote request — SATCON website [${tag}]`,
        `Name: ${d.name}${d.company ? ' (' + d.company + ')' : ''}`,
        `Mobile: ${d.phone}${d.email ? ' · ' + d.email : ''}`,
        `Products: ${(d.products || []).join(', ') || 'Not specified'}`,
        d.bom ? `Quantities:\n${d.bom}` : '',
        `Project: ${d.ptype || '—'} · Site: ${d.site || '—'} · Needed: ${d.when || '—'}`,
        d.msg ? `Notes: ${d.msg}` : '',
        `Source: ${source()}`
      ].filter(Boolean).join('\n');
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      const how = await send({ ...d, tag, source: source(), type: 'quote' }, text);
      btn.disabled = false;
      steps.forEach(s => (s.hidden = true));
      f.querySelector('.q-prog').hidden = true;
      const done = f.querySelector('.q-done');
      done.hidden = false;
      done.querySelector('.q-done-msg').textContent = doneMsg(how);
      done.querySelector('.q-summary').textContent = text;
      done.querySelector('[data-copy]').onclick = async ev => { try { await navigator.clipboard.writeText(text); ev.target.textContent = 'Copied ✓'; } catch (x) { ev.target.textContent = 'Select & copy above'; } };
      if (how !== 'manual') { LS.set('satcon-quote', {}); LS.set('satcon-qlist', []); }
    });
    if (location.hash === '#quote' && qlist.all().length) f.dispatchEvent(new Event('input'));
  }

  // ---------- contact quick form ----------
  function initContact(root) {
    const f = root.querySelector('[data-contact]');
    if (!f) return;
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = f.querySelector('.q-err');
      const d = Object.fromEntries(new FormData(f));
      if (!d.name.trim() || d.phone.replace(/\D/g, '').length < 8) { err.hidden = false; return; }
      err.hidden = true;
      const text = `Website enquiry — SATCON\nName: ${d.name}\nMobile: ${d.phone}\nInterested in: ${d.product || '—'}\nMessage: ${d.msg || '—'}\nSource: ${source()}`;
      const how = await send({ ...d, type: 'contact', source: source() }, text);
      const done = f.querySelector('.c-done');
      done.hidden = false; done.textContent = doneMsg(how);
    });
  }

  /* ---------- work gallery: filters + lightbox ---------- */
  function initGallery(root) {
    const g = root.querySelector('[data-gallery]');
    if (!g) return;
    const items = [...g.querySelectorAll('.wk')];
    const tabs = [...g.querySelectorAll('[data-gfilter]')];
    tabs.forEach(t => t.addEventListener('click', () => {
      const f = t.dataset.gfilter;
      tabs.forEach(x => { const on = x === t; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
      items.forEach(it => { const show = f === 'all' || it.dataset.cat === f; it.hidden = !show; if (show) it.classList.add('is-in'); });
      window.ScrollTrigger && ScrollTrigger.refresh();
    }));

    const lb = g.querySelector('.lb');
    if (!lb || typeof lb.showModal !== 'function') return;
    const img = lb.querySelector('.lb-img');
    let list = [], idx = 0, opener = null;
    const show = i => {
      idx = (i + list.length) % list.length;
      const b = list[idx];
      img.classList.remove('is-on');
      img.onload = () => img.classList.add('is-on');
      img.src = b.dataset.full; img.alt = b.querySelector('img').alt;
      if (img.complete) img.classList.add('is-on');
      lb.querySelector('.lb-meta').textContent = b.dataset.catLabel;
      lb.querySelector('.lb-title').textContent = b.dataset.title;
      lb.querySelector('.lb-desc').textContent = b.dataset.desc;
      lb.querySelector('.lb-count').textContent = `${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
      // warm the next photo
      const n = list[(idx + 1) % list.length]; if (n) { const pre = new Image(); pre.src = n.dataset.full; }
    };
    const close = () => lb.close();
    lb.addEventListener('close', () => { window.SatconLenis?.start(); document.documentElement.classList.remove('lb-open'); opener?.focus({ preventScroll: true }); });
    g.querySelectorAll('.wk-hit').forEach(b => b.addEventListener('click', () => {
      list = [...g.querySelectorAll('.wk:not([hidden]) .wk-hit')];
      opener = b;
      window.SatconLenis?.stop(); document.documentElement.classList.add('lb-open');
      lb.showModal(); show(list.indexOf(b));
    }));
    lb.addEventListener('click', e => {
      const a = e.target.closest('[data-lb]')?.dataset.lb;
      if (a === 'prev') show(idx - 1); else if (a === 'next') show(idx + 1); else if (a === 'close' || e.target === lb || e.target.classList.contains('lb-stage')) close();
    });
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    });
    let x0 = null;
    lb.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    lb.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
  }

  /* ---------- drag-to-scroll strips (mouse only; touch scrolls natively) ---------- */
  function initDrag(root) {
    root.querySelectorAll('[data-drag]').forEach(el => {
      let down = false, sx = 0, sl = 0, moved = false;
      el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; });
      addEventListener('pointerup', () => { down = false; el.classList.remove('is-drag'); });
      el.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; el.classList.add('is-drag'); } el.scrollLeft = sl - dx; });
      el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      el.addEventListener('dragstart', e => e.preventDefault());
    });
  }

  window.SatconTools = {
    init(root) { [initMini, initEstimator, initProducts, initQuote, initContact, initGallery, initDrag].forEach(fn => { try { fn(root); } catch (e) { console.error(e); } }); },
    fillRange
  };
})();
