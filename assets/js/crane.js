/* SATCON hero crane: steer the trolley, lower the slab panel onto the tower.
   Pendulum physics on the load; attract-mode demo when idle. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const GROUND = 780, FLOOR_H = 44, BX = 600, BW = 200, CENTER = BX + BW / 2;
  const MIN_X = 620, MAX_X = 975, START_FLOORS = 4, MAX_FLOORS = 10, TOL = 46;

  function init(root) {
    const scene = root.querySelector('.scene');
    if (!scene) return null;
    const svg = scene.querySelector('.scene-svg');
    const trolley = svg.querySelector('.trolley');
    const ropes = svg.querySelectorAll('.rope');
    const hook = svg.querySelector('.hook');
    const load = svg.querySelector('.load');
    const panel = svg.querySelector('.panel');
    const floorsG = svg.querySelector('.bld-floors');
    const scafG = svg.querySelector('.bld-scaf');
    const target = svg.querySelector('.bld-target');
    const status = scene.querySelector('.console-status');
    const floorsOut = scene.querySelector('.floors');
    const hint = scene.querySelector('.hint');
    const dropBtn = scene.querySelector('[data-crane="drop"]');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let floors = START_FLOORS;
    let x = 900, vx = 0, tx = 900, L = 130, tL = 130;
    let theta = 0, omega = 0;
    let phase = 'idle'; // idle | lowering | landing | raising | topped
    let running = false, visible = true, raf = 0, last = 0;
    let lastInput = performance.now(), demo = !reduce;
    let hold = 0;

    const topY = () => GROUND - floors * FLOOR_H;
    const landL = () => topY() - 222 - 68;
    const restL = () => Math.max(36, Math.min(130, landL() - 70));

    function el(tag, attrs) { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; }

    function drawBuilding(fresh) {
      floorsG.textContent = '';
      scafG.textContent = '';
      for (let i = 0; i < floors; i++) {
        const y = GROUND - (i + 1) * FLOOR_H;
        const g = el('g', { class: 'floor' + (fresh && i === floors - 1 ? ' new' : '') });
        g.appendChild(el('rect', { x: BX, y, width: BW, height: FLOOR_H, fill: i % 2 ? '#172a4a' : '#1a2e52' }));
        for (let w = 0; w < 4; w++) {
          const lit = (i * 7 + w * 3) % 5 === 0;
          g.appendChild(el('rect', { x: BX + 18 + w * 46, y: y + 12, width: 28, height: 20, fill: lit ? '#f26b21' : '#0b1730', opacity: lit ? .85 : 1 }));
        }
        g.appendChild(el('rect', { x: BX - 4, y: y - 2, width: BW + 8, height: 6, fill: '#c9d3dd' }));
        floorsG.appendChild(g);
      }
      // scaffold on the left face
      const h = floors * FLOOR_H + 26, top = GROUND - h;
      scafG.appendChild(el('path', { d: `M${BX - 30} ${GROUND}V${top}M${BX - 6} ${GROUND}V${top}`, stroke: '#e9edf1', 'stroke-width': 3 }));
      let d = '';
      for (let y = GROUND - 22; y >= top; y -= 22) d += `M${BX - 30} ${y}H${BX - 6}`;
      scafG.appendChild(el('path', { d, stroke: '#e9edf1', 'stroke-width': 2, opacity: .8 }));
      let b = '';
      for (let y = GROUND; y - 22 >= top; y -= 44) b += `M${BX - 30} ${y}L${BX - 6} ${y - 22}M${BX - 6} ${y - 22}L${BX - 30} ${y - 44}`;
      scafG.appendChild(el('path', { d: b, stroke: '#f26b21', 'stroke-width': 1.5, opacity: .7 }));
      for (let y = GROUND - 22; y >= top; y -= 44) {
        scafG.appendChild(el('rect', { x: BX - 34, y: y - 3, width: 8, height: 6, fill: '#f26b21' }));
        scafG.appendChild(el('rect', { x: BX - 10, y: y - 3, width: 8, height: 6, fill: '#f26b21' }));
      }
      target.setAttribute('y', topY() - 8);
      floorsOut && (floorsOut.textContent = floors);
      if (fresh) {
        const nf = floorsG.lastChild;
        nf.animate?.([{ opacity: .2, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }

    function setStatus(t) { if (status) status.textContent = t; }

    function render() {
      trolley.setAttribute('transform', `translate(${x.toFixed(2)} 222)`);
      load.setAttribute('transform', `rotate(${(theta * 57.3).toFixed(2)})`);
      // ropes swing with the load
      const sx = Math.sin(theta) * L;
      hook.setAttribute('transform', `translate(${(sx).toFixed(2)} ${(12 + Math.cos(theta) * L).toFixed(2)})`);
      ropes.forEach((r, i) => { r.setAttribute('x2', (sx + (i ? 4 : -4)).toFixed(2)); r.setAttribute('y2', (12 + Math.cos(theta) * L).toFixed(2)); });
      scene.classList.toggle('is-aligned', Math.abs(x - CENTER) < TOL && phase === 'idle');
      if (hint && phase === 'idle') hint.textContent = Math.abs(x - CENTER) < TOL ? 'Aligned — lower it!' : 'Line up over the tower';
    }

    function step(now) {
      raf = 0;
      const dt = Math.min(0.033, (now - (last || now)) / 1000) || 0.016;
      last = now;
      // attract mode
      if (demo && phase === 'idle' && now - lastInput > 3500 && !document.querySelector('.loader')) {
        tx = CENTER;
        if (Math.abs(x - CENTER) < 3 && Math.abs(vx) < 8) drop(true);
      }
      if (phase === 'lowering' || phase === 'landing') tx = CENTER;
      tx = Math.max(MIN_X, Math.min(MAX_X, tx));
      // trolley: critically damped spring
      const k = 18, c = 2 * Math.sqrt(k);
      const ax = k * (tx - x) - c * vx;
      vx += ax * dt; x += vx * dt;
      // rope length
      const speed = phase === 'lowering' ? 180 : 140;
      if (Math.abs(tL - L) > 0.5) L += Math.sign(tL - L) * Math.min(Math.abs(tL - L), speed * dt);
      else L = tL;
      // pendulum (pixels → scaled gravity)
      const g = 900, len = Math.max(40, L + 50);
      const alpha = (-g / len) * Math.sin(theta) - (ax / len) * Math.cos(theta) - 1.8 * omega;
      omega += alpha * dt; theta += omega * dt;
      theta = Math.max(-0.5, Math.min(0.5, theta));

      if (phase === 'lowering' && Math.abs(L - tL) < 0.6 && Math.abs(x - CENTER) < 2) land();
      if (phase === 'raising' && Math.abs(L - tL) < 0.6) { phase = 'idle'; panel.style.opacity = 1; panel.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); dropBtn && (dropBtn.disabled = false); setStatus('Ready'); }
      render();
      const settled = phase === 'idle' && Math.abs(tx - x) < 0.3 && Math.abs(vx) < 0.3 && Math.abs(omega) < 0.002 && Math.abs(theta) < 0.002 && !demo;
      if (running && visible && !settled) raf = requestAnimationFrame(step);
    }
    function kick() { if (!raf && running) { last = 0; raf = requestAnimationFrame(step); } }

    function drop(auto) {
      if (phase !== 'idle') return;
      if (!auto) { lastInput = performance.now(); demo = false; }
      if (Math.abs(x - CENTER) > TOL) {
        setStatus('Not aligned');
        if (hint) hint.textContent = x > CENTER ? 'Move left, over the tower ←' : 'Move right, over the tower →';
        omega += 0.6;
        kick();
        return;
      }
      phase = 'lowering';
      tL = landL();
      dropBtn && (dropBtn.disabled = true);
      setStatus('Lowering…');
      kick();
    }
    function land() {
      phase = 'landing';
      panel.style.opacity = 0;
      floors += 1;
      drawBuilding(true);
      if (floors >= MAX_FLOORS) {
        setStatus('Topped out!');
        if (hint) hint.textContent = 'Tower complete — resetting';
        phase = 'topped';
        setTimeout(() => {
          floors = START_FLOORS; drawBuilding(false);
          phase = 'raising'; tL = restL(); kick();
        }, 2200);
      } else {
        setStatus('Placed ✓');
        setTimeout(() => { phase = 'raising'; tL = restL(); kick(); }, 380);
      }
    }

    // ---- input
    const toSvgX = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()).x : x; };
    const user = () => { lastInput = performance.now(); demo = false; };
    const onMove = e => {
      if (e.target.closest('.console')) return;
      if (e.pointerType === 'mouse' || e.buttons) { user(); tx = toSvgX(e); kick(); }
    };
    const onDown = e => {
      if (e.target.closest('.console') || e.target.closest('a')) return;
      user(); tx = toSvgX(e); kick();
      if (e.pointerType === 'mouse') { setTimeout(() => drop(), 0); }
    };
    const startHold = dir => { user(); clearInterval(hold); const f = () => { tx = Math.max(MIN_X, Math.min(MAX_X, (phase === 'idle' ? tx : x) + dir * 22)); kick(); }; f(); hold = setInterval(f, 60); };
    const stopHold = () => clearInterval(hold);
    const btns = scene.querySelectorAll('[data-crane]');
    const handlers = [];
    btns.forEach(b => {
      const a = b.dataset.crane;
      if (a === 'drop') { const h = () => drop(); b.addEventListener('click', h); handlers.push([b, 'click', h]); return; }
      const dir = a === 'left' ? -1 : 1;
      const d = e => { e.preventDefault(); startHold(dir); };
      b.addEventListener('pointerdown', d); handlers.push([b, 'pointerdown', d]);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => { b.addEventListener(t, stopHold); handlers.push([b, t, stopHold]); });
      const kd = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); user(); tx = Math.max(MIN_X, Math.min(MAX_X, tx + dir * 60)); kick(); } };
      b.addEventListener('keydown', kd); handlers.push([b, 'keydown', kd]);
    });
    const keys = e => {
      if (!visible || /input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (!scene.contains(document.activeElement)) return;
        user(); tx += e.key === 'ArrowLeft' ? -50 : 50; kick();
      }
    };
    scene.addEventListener('pointermove', onMove);
    scene.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', keys);

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }, { threshold: 0.05 });
    io.observe(scene);

    drawBuilding(false);
    L = tL = restL();
    render();
    running = true;
    if (!reduce) { setTimeout(() => { tx = 820; kick(); }, 900); }

    return function destroy() {
      running = false; cancelAnimationFrame(raf); io.disconnect(); clearInterval(hold);
      scene.removeEventListener('pointermove', onMove); scene.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', keys);
      handlers.forEach(([n, t, h]) => n.removeEventListener(t, h));
    };
  }

  window.SatconCrane = { init };
})();
