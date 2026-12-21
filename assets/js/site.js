/* SATCON site core: smooth scroll, preloader, reveals, pinned scenes, cursor, in-place page swaps. */
(function () {
  const d = document, html = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  // traffic source, kept for the enquiry
  try {
    if (!sessionStorage.getItem('satcon-src')) {
      const p = new URLSearchParams(location.search);
      const src = p.get('utm_source') ? [p.get('utm_source'), p.get('utm_medium'), p.get('utm_campaign')].filter(Boolean).join(' / ') : (d.referrer && !d.referrer.includes(location.host) ? new URL(d.referrer).hostname : 'direct');
      sessionStorage.setItem('satcon-src', src);
    }
  } catch (e) {}

  // ---------- smooth scroll ----------
  let lenis = null;
  if (!reduce && window.Lenis && fine) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
    window.SatconLenis = lenis;
    if (hasGsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const r = t => { lenis.raf(t); requestAnimationFrame(r); }; requestAnimationFrame(r); }
  }
  window.SatconScrollTo = (el, offset = -90) => {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset, duration: 1.2 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + offset, behavior: reduce ? 'auto' : 'smooth' });
  };

  // ---------- header / menu / mobile bar ----------
  const hdr = d.querySelector('.hdr');
  const mbar = d.querySelector('.mbar');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    hdr.classList.toggle('is-solid', y > 30);
    if (!d.body.classList.contains('menu-open')) hdr.classList.toggle('is-hidden', y > 300 && y > lastY + 2);
    if (y < lastY - 2) hdr.classList.remove('is-hidden');
    mbar && mbar.classList.toggle('is-on', y > innerHeight * 0.6 && !html.classList.contains('swapping'));
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = d.querySelector('.burger'), menu = d.getElementById('menu');
  const setMenu = open => {
    d.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !open);
    if (open) { lenis?.stop(); html.style.overflow = 'hidden'; } else { lenis?.start(); html.style.overflow = ''; }
  };
  let kbd = false;
  addEventListener('keydown', e => { if (e.key === 'Tab') kbd = true; if (e.key === 'Escape' && d.body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  addEventListener('pointerdown', () => (kbd = false));
  burger.addEventListener('click', () => { const o = !d.body.classList.contains('menu-open'); setMenu(o); if (o && kbd) menu.querySelector('a').focus(); });

  // ---------- cursor + magnetic ----------
  const cur = d.querySelector('.cursor');
  if (fine && !reduce && cur) {
    const lab = cur.querySelector('.cursor-label');
    let cx = -100, cy = -100, x = -100, y = -100;
    addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; html.classList.add('has-cursor'); }, { passive: true });
    d.addEventListener('pointerleave', () => html.classList.remove('has-cursor'));
    const loop = () => { x += (cx - x) * 0.22; y += (cy - y) * 0.22; cur.style.transform = `translate(${x}px, ${y}px)`; requestAnimationFrame(loop); };
    loop();
    d.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      if (t) { lab.textContent = t.dataset.cursor; cur.classList.add('is-label'); } else cur.classList.remove('is-label');
    });
  }
  function magnetic(root) {
    if (!fine || reduce) return;
    root.querySelectorAll('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`; });
      b.addEventListener('pointerleave', () => (b.style.transform = ''));
    });
  }

  // ---------- text splitting ----------
  function splitWords(el, cls) {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = d.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(d.createTextNode(' '));
            else { const s = d.createElement('span'); s.className = cls; s.style.setProperty('--wi', i++); s.textContent = p; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }

  // ---------- per-page init ----------
  let destroyers = [];
  const held = [];
  function initPage(root) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px 12% 0px', threshold: 0.01 });
    destroyers.push(() => io.disconnect());

    const holding = !!d.querySelector('.loader') && !html.classList.contains('seen') && !reduce && hasGsap;
    root.querySelectorAll('.split').forEach(el => {
      splitWords(el, 'w');
      if (holding && el.closest('.hero, .phero')) held.push(el); else io.observe(el);
    });
    // stagger siblings
    root.querySelectorAll('.reveal').forEach(el => {
      const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
      el.style.setProperty('--ri', Math.min(sibs.indexOf(el), 6));
      io.observe(el);
    });
    d.querySelectorAll('.ftr .split').forEach(el => { splitWords(el, 'w'); io.observe(el); });

    // counters
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target, to = +el.dataset.to, from = el.hasAttribute('data-plain') ? Math.max(0, to - 40) : 0;
      if (reduce) return;
      const t0 = performance.now(), dur = 1400;
      const tick = t => { const p = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); el.textContent = v; if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: 0.4 });
    root.querySelectorAll('.count').forEach(c => cio.observe(c));
    destroyers.push(() => cio.disconnect());

    // ranges
    root.querySelectorAll('input[type=range]').forEach(r => { window.SatconTools?.fillRange(r); r.addEventListener('input', () => window.SatconTools?.fillRange(r)); });

    // stack card index
    root.querySelectorAll('.stack-card').forEach((c, i) => c.style.setProperty('--si', i));

    magnetic(root);
    magnetic(d.querySelector('.ftr'));
    window.SatconTools?.init(root);
    const killCrane = window.SatconCrane?.init(root);
    if (killCrane) destroyers.push(killCrane);

    if (hasGsap) scrollScenes(root);
    else root.querySelectorAll('.timeline').forEach(t => t.classList.add('tl-static'));
    footerScene();
  }

  function scrollScenes(root) {
    const mm = gsap.matchMedia();
    destroyers.push(() => mm.revert());

    // statement lights up word by word
    root.querySelectorAll('.statement').forEach(st => {
      splitWords(st, 'sw');
      if (reduce) { st.querySelectorAll('.sw').forEach(w => w.classList.add('lit')); return; }
      const words = [...st.querySelectorAll('.sw')];
      const trig = ScrollTrigger.create({
        trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true,
        onUpdate: s => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle('lit', i < n)); }
      });
      destroyers.push(() => trig.kill());
    });

    // assemble tower
    const as = root.querySelector('.assemble');
    if (as && !reduce) {
      as.classList.add('is-armed');
      const steps = [...as.querySelectorAll('.steps li')];
      const meter = as.querySelector('.assemble-meter b'), pct = as.querySelector('.pct');
      const build = pin => {
        const tl = gsap.timeline({
          defaults: { ease: 'power2.out', duration: 1 },
          scrollTrigger: {
            trigger: as, start: pin ? 'top top' : 'top 65%', end: pin ? '+=220%' : 'bottom 60%', scrub: 0.6, pin: pin ? as.querySelector('.assemble-pin') : false, anticipatePin: 1,
            onUpdate: s => {
              const k = Math.min(5, Math.floor(s.progress * 6.2));
              steps.forEach((li, i) => li.classList.toggle('is-on', i === k));
              meter.style.width = (s.progress * 100).toFixed(1) + '%';
              pct.textContent = Math.round(s.progress * 100) + '%';
            }
          }
        });
        tl.to(as.querySelector('.s1'), { opacity: 1 })
          .fromTo(as.querySelectorAll('.s1 path'), { y: 20 }, { y: 0 }, '<')
          .set(as.querySelector('.s2'), { opacity: 1 })
          .fromTo(as.querySelectorAll('.s2 .grow'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1 })
          .set(as.querySelector('.s3'), { opacity: 1 })
          .fromTo(as.querySelector('.s3 .grow-h'), { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1 })
          .fromTo(as.querySelectorAll('.s3 .nodes rect'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, stagger: 0.04, ease: 'back.out(3)' }, '-=.4')
          .to(as.querySelector('.s4'), { opacity: 1 })
          .fromTo(as.querySelector('.s4 path'), { strokeDashoffset: 300 }, { strokeDashoffset: 0 }, '<')
          .to(as.querySelector('.s5'), { opacity: 1 })
          .fromTo(as.querySelectorAll('.s5 .deck rect'), { y: -60, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12 }, '<')
          .to(as.querySelector('.s6'), { opacity: 1 })
          .fromTo(as.querySelector('.s6 .slab'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1 }, '<')
          .to({}, { duration: 0.4 });
        return () => tl.scrollTrigger && tl.scrollTrigger.kill();
      };
      mm.add('(min-width: 901px)', () => build(true));
      mm.add('(max-width: 900px)', () => build(false));
    }

    // stacking cards shrink as the next arrives
    if (!reduce) {
      const cards = [...root.querySelectorAll('.stack-card')];
      cards.slice(0, -1).forEach((c, i) => {
        const tw = gsap.to(c, { scale: 0.94, ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 30%', scrub: true } });
        destroyers.push(() => { tw.scrollTrigger?.kill(); tw.kill(); });
      });
    }

    // horizontal timeline with crane trolley
    const tlSec = root.querySelector('.timeline');
    if (tlSec) {
      if (reduce) tlSec.classList.add('tl-static');
      else {
        const track = tlSec.querySelector('.tl-track'), trolley = tlSec.querySelector('.tl-trolley');
        const dist = () => Math.max(0, track.scrollWidth - innerWidth);
        const tw = gsap.timeline({
          scrollTrigger: { trigger: tlSec, pin: tlSec.querySelector('.tl-pin'), start: 'top top', end: () => '+=' + dist(), scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
        });
        tw.to(track, { x: () => -dist(), ease: 'none' }, 0)
          .to(trolley, { x: () => innerWidth - trolley.offsetWidth - parseFloat(getComputedStyle(trolley).left) * 2, ease: 'none' }, 0);
        destroyers.push(() => { tw.scrollTrigger?.kill(); tw.kill(); gsap.set([track, trolley], { clearProps: 'all' }); });
      }
    }

    // parallax hero grid
    root.querySelectorAll('.phero .h1, .ahero-year').forEach(el => {
      if (reduce) return;
      const tw = gsap.to(el, { yPercent: el.classList.contains('ahero-year') ? -20 : 12, ease: 'none', scrollTrigger: { trigger: el.closest('.phero'), start: 'top top', end: 'bottom top', scrub: true } });
      destroyers.push(() => { tw.scrollTrigger?.kill(); tw.kill(); });
    });

    // photo parallax inside their frames
    root.querySelectorAll('.place-img img').forEach(img => {
      if (reduce) return;
      const tw = gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      destroyers.push(() => { tw.scrollTrigger?.kill(); tw.kill(); gsap.set(img, { clearProps: 'all' }); });
    });

    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  // footer: letters hoisted in, trolley tracks scroll
  function footerScene() {
    const mark = d.querySelector('.ftr-mark');
    if (!mark) return;
    mark.classList.remove('is-in');
    mark.querySelectorAll('.ftr-word span').forEach((s, i) => s.style.setProperty('--wi', i));
    const io = new IntersectionObserver(([e]) => mark.classList.toggle('is-in', e.isIntersecting), { threshold: 0.25 });
    io.observe(mark);
    destroyers.push(() => io.disconnect());
    const trolley = mark.querySelector('.ftr-trolley');
    if (hasGsap && !reduce) {
      const st = ScrollTrigger.create({ trigger: d.querySelector('.ftr'), start: 'top bottom', end: 'bottom bottom', scrub: true, onUpdate: s => trolley.style.setProperty('--tx', (120 + s.progress * 420).toFixed(1) + 'px') });
      destroyers.push(() => st.kill());
    }
  }

  function destroyPage() { destroyers.forEach(f => { try { f(); } catch (e) {} }); destroyers = []; }

  // ---------- preloader ----------
  function intro() {
    const loader = d.querySelector('.loader');
    if (html.classList.contains('seen') || !loader || !hasGsap) { loader && loader.remove(); return Promise.resolve(); }
    try { sessionStorage.setItem('satcon-intro', '1'); } catch (e) {}
    if (reduce) { loader.remove(); return Promise.resolve(); }
    return new Promise(res => {
      const tl = gsap.timeline({ onComplete: () => { loader.remove(); res(); } });
      const bd = loader.querySelector('.loader-badge');
      tl.fromTo(bd, { opacity: 0, scale: 0.6, rotate: -120 }, { opacity: 1, scale: 1, rotate: 0, duration: 1.1, ease: 'expo.out' })
        .fromTo(bd.querySelectorAll('.rose'), { rotate: -200, transformOrigin: '50% 50%' }, { rotate: 0, duration: 1.2, ease: 'power3.out' }, '<')
        .fromTo(loader.querySelectorAll('.loader-word, .loader-meta'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5 }, '-=.7')
        .to(loader.querySelector('.loader-bar i'), { width: '100%', duration: 0.8, ease: 'power1.inOut' }, '-=.4')
        .to(loader.querySelector('.loader-cable'), { height: '50vh', duration: 0.5, ease: 'power2.out' }, '-=.3')
        .to(loader.querySelector('.loader-cable'), { height: 0, duration: 0.9, ease: 'power3.in' })
        .to(loader, { yPercent: -100, duration: 0.9, ease: 'power3.in' }, '<');
    });
  }

  // ---------- in-place page swaps ----------
  const curtain = d.querySelector('.curtain');
  if (hasGsap && curtain) gsap.set(curtain, { yPercent: -101 });
  const swap = d.getElementById('swap');
  let busy = false;
  const isLocalPage = a => {
    if (!a || a.target || a.hasAttribute('download')) return false;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return false;
    if (!/(\.html|\/)$/.test(u.pathname)) return false;
    if (u.pathname === location.pathname && u.search === location.search) return false; // same page (maybe hash)
    return true;
  };
  function setNav(nav) {
    d.querySelectorAll('.nav a, .menu-nav a').forEach(a => {
      const n = a.getAttribute('href').replace('.html', '').replace('index', 'home');
      if (n === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    d.body.dataset.page = nav;
  }
  async function go(url, push) {
    if (busy) return;
    busy = true;
    const u = new URL(url, location.href);
    const label = (d.querySelector(`.nav a[href="${u.pathname.split('/').pop() || 'index.html'}"]`)?.textContent) || 'SATCON';
    curtain.querySelector('b').textContent = label;
    html.classList.add('swapping');
    mbar?.classList.remove('is-on');
    try {
      const fetching = fetch(u.href, { credentials: 'same-origin' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
      await new Promise(r => gsap.fromTo(curtain, { yPercent: -101 }, { yPercent: 0, duration: 0.6, ease: 'power3.inOut', onComplete: r }));
      const text = await fetching;
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const nm = doc.querySelector('#main');
      if (!nm) throw new Error('no main');
      if (d.body.classList.contains('menu-open')) setMenu(false);
      destroyPage();
      swap.innerHTML = '';
      swap.appendChild(d.importNode(nm, true));
      d.title = doc.title;
      const desc = doc.querySelector('meta[name=description]');
      desc && d.querySelector('meta[name=description]')?.setAttribute('content', desc.content);
      d.querySelector('link[rel=canonical]')?.setAttribute('href', doc.querySelector('link[rel=canonical]')?.href || '');
      if (push) history.pushState({ swap: 1 }, '', u.href);
      setNav(nm.dataset.pagenav);
      lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
      initPage(swap);
      if (u.hash) { const t = d.getElementById(u.hash.slice(1)); if (t) setTimeout(() => window.SatconScrollTo(t), 650); }
      await new Promise(r => gsap.to(curtain, { yPercent: -101, duration: 0.7, ease: 'power3.inOut', delay: 0.1, onComplete: r }));
      swap.querySelector('h1')?.setAttribute('tabindex', '-1');
      if (kbd) swap.querySelector('h1')?.focus({ preventScroll: true });
    } catch (e) {
      location.href = u.href;
      return;
    } finally {
      html.classList.remove('swapping');
      busy = false;
      onScroll();
    }
  }
  if (hasGsap && !reduce && window.fetch && window.DOMParser && history.pushState) {
    history.replaceState({ swap: 1 }, '');
    d.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (a && a.getAttribute('href').startsWith('#')) {
        const t = d.getElementById(a.getAttribute('href').slice(1));
        if (t) { e.preventDefault(); window.SatconScrollTo(t); if (d.body.classList.contains('menu-open')) setMenu(false); }
        return;
      }
      if (!isLocalPage(a)) {
        // same page with hash
        if (a && new URL(a.href, location.href).pathname === location.pathname && a.hash) {
          const t = d.getElementById(a.hash.slice(1));
          if (t) { e.preventDefault(); if (d.body.classList.contains('menu-open')) setMenu(false); window.SatconScrollTo(t); }
        } else if (a && new URL(a.href, location.href).pathname === location.pathname && d.body.classList.contains('menu-open')) { e.preventDefault(); setMenu(false); }
        return;
      }
      e.preventDefault();
      go(a.href, true);
    });
    addEventListener('popstate', e => { if (e.state && e.state.swap) go(location.href, false); });
  }

  // ---------- boot ----------
  const boot = () => {
    initPage(swap);
    intro().then(() => { held.forEach(el => el.classList.add('is-in')); held.length = 0; hasGsap && ScrollTrigger.refresh(); });
    addEventListener('load', () => hasGsap && ScrollTrigger.refresh());
    d.fonts?.ready.then(() => hasGsap && ScrollTrigger.refresh());
  };
  boot();
})();
