/* Small explanatory experiments for individual articles. Zero dependencies; each one is a physical idea you can push on.
   data-xlab="swing"    The Inertia Deficit: a grid frequency after a sudden loss, and what inertia buys
   data-xlab="moc"      The nozzle paper: a Method-of-Characteristics nozzle, and what a boundary layer does to it
   data-xlab="poisson"  Orbital Atlas I: a shadow with a bright centre (Babinet, forward scatter)
   data-xlab="breath"   Orbital Atlas II: the shell breathes with the solar cycle
   Everything here is first-principles physics or the author's own model output; limitations are printed beside each one. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, txt) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fmt = (x, d = 1) => (Math.abs(x) >= 1000 ? x.toLocaleString('en-GB', { maximumFractionDigits: 0 }) : x.toFixed(d));


  /* Size an SVG to its real pixel width so a 12 px label is 12 px on a phone as well as on a desktop. */
  function fit(svg, wide, narrow) {
    const w = Math.max(260, Math.round(svg.getBoundingClientRect().width || svg.parentNode.clientWidth || 600));
    const h = Math.round(w * (w < 520 ? narrow : wide));
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    return [w, h];
  }
  function onResize(root, draw) {
    let last = root.clientWidth, t = 0;
    const go = () => { if (Math.abs(root.clientWidth - last) > 1) { last = root.clientWidth; draw(); } };
    if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(t); t = setTimeout(go, 80); }).observe(root);
    else window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(go, 120); });
  }

  function slider(parent, label, min, max, step, value, onInput, show) {
    const wrap = document.createElement('label');
    wrap.className = 'xl-row';
    const out = document.createElement('output');
    const inp = document.createElement('input');
    Object.assign(inp, { type: 'range', min, max, step, value });
    const t = document.createElement('span'); t.textContent = label;
    wrap.append(t, out, inp);
    const upd = () => { out.textContent = show(+inp.value); onInput(+inp.value); };
    inp.addEventListener('input', upd);
    parent.append(wrap);
    out.textContent = show(+inp.value);
    return { inp, set: (v) => { inp.value = v; out.textContent = show(v); } };
  }

  /* ======================================================================== swing */
  function swing(root) {
    const st = { s: 300, h: 4.5, loss: 1.5, dir: -1 };        // system size GW, inertia constant s, event GW, -1 = lose generation, +1 = lose load
    root.innerHTML = '<div class="xl-ui"></div><svg class="xl-svg" viewBox="0 0 600 300" role="img" aria-label="Grid frequency after a sudden loss"></svg><div class="xl-read"></div>';
    const ui = $('.xl-ui', root), svg = $('svg', root), read = $('.xl-read', root);
    const seg = document.createElement('div'); seg.className = 'xl-seg';
    const b1 = Object.assign(document.createElement('button'), { type: 'button', textContent: 'A generator trips' });
    const b2 = Object.assign(document.createElement('button'), { type: 'button', textContent: 'A large load disconnects' });
    seg.append(b1, b2); ui.append(seg);
    const setDir = (d) => { st.dir = d; b1.setAttribute('aria-pressed', d < 0); b2.setAttribute('aria-pressed', d > 0); draw(); };
    b1.onclick = () => setDir(-1); b2.onclick = () => setDir(1);
    slider(ui, 'Size of the synchronous system', 2, 700, 1, st.s, (v) => { st.s = v; draw(); }, (v) => v + ' GW');
    slider(ui, 'Event size', 0.2, 6, 0.1, st.loss, (v) => { st.loss = v; draw(); }, (v) => v.toFixed(1) + ' GW');
    slider(ui, 'Stored kinetic energy (inertia constant H)', 1, 7, 0.1, st.h, (v) => { st.h = v; draw(); }, (v) => v.toFixed(1) + ' s');

    function sim() {
      const f0 = 60, D = 1.0, R = 0.05, Tg = 6, dt = 0.01, T = 20;
      const dP = st.dir * -1 * st.loss / st.s;       // positive = generation shortfall
      let df = 0, pm = 0; const pts = [[0, 0]];
      for (let t = 0; t < T; t += dt) {
        const ddf = (pm - dP - D * df) / (2 * st.h);
        const dpm = (-df / R - pm) / Tg;
        df += ddf * dt; pm += dpm * dt;
        if (Math.round(t / dt) % 10 === 0) pts.push([t + dt, df * f0]);
      }
      return { pts, rocof: dP * f0 / (2 * st.h) * -1 };
    }

    function draw() {
      const { pts, rocof } = sim();
      svg.textContent = '';
      const [W, H] = fit(svg, 0.5, 0.85), L = 52, R = 14, T = 14, B = 38, pw = W - L - R, ph = H - T - B;
      const lim = 2.0;                                   // plot ±2 Hz
      const X = (t) => L + pw * t / 20, Y = (f) => T + ph * (0.5 - clamp(f, -lim, lim) / (2 * lim));
      for (const f of [-2, -1, 0, 1, 2]) {
        svg.append(el('line', { x1: L, x2: L + pw, y1: Y(f), y2: Y(f), class: f === 0 ? 'ax' : 'gr' }));
        svg.append(el('text', { x: L - 8, y: Y(f) + 4, 'text-anchor': 'end', class: 'mu' }, (60 + f).toFixed(0) + ' Hz'));
      }
      for (let t = 0; t <= 20; t += 5) svg.append(el('text', { x: X(t), y: H - 20, 'text-anchor': 'middle', class: 'mu' }, t));
      svg.append(el('text', { x: L + pw / 2, y: H - 4, 'text-anchor': 'middle', class: 'mu' }, 'seconds after the event'));
      svg.append(el('rect', { x: L, y: Y(0.5), width: pw, height: Y(-0.5) - Y(0.5), class: 'band' }));
      svg.append(el('text', { x: L + pw - 6, y: Y(0.5) + 14, 'text-anchor': 'end', class: 'mu' }, 'illustrative ±0.5 Hz band'));
      svg.append(el('polyline', { points: pts.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' '), class: 'ln' }));
      const ext = pts.reduce((a, p) => (Math.abs(p[1]) > Math.abs(a[1]) ? p : a), [0, 0]);
      const out = pts.find((p) => Math.abs(p[1]) >= 0.5);
      svg.append(el('circle', { cx: X(ext[0]), cy: Y(ext[1]), r: 4.5, class: 'dot' }));
      read.innerHTML =
        `<div><span>Initial rate of change</span><b>${Math.abs(rocof).toFixed(2)} Hz/s</b></div>` +
        `<div><span>${st.dir < 0 ? 'Lowest' : 'Highest'} frequency</span><b>${(60 + ext[1]).toFixed(2)} Hz</b></div>` +
        `<div class="${out ? 'acc' : ''}"><span>Outside ±0.5 Hz after</span><b>${out ? out[0].toFixed(1) + ' s' : 'never'}</b></div>`;
    }
    setDir(-1);
    onResize(root, draw);
  }

  /* ========================================================================= moc */
  const GAM = 1.4;
  const nuF = (M) => { const a = Math.sqrt((GAM + 1) / (GAM - 1)), b = Math.sqrt(M * M - 1); return a * Math.atan(b / a) - Math.atan(b); };
  const mOfNu = (v) => { let lo = 1, hi = 10; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (nuF(m) < v) lo = m; else hi = m; } return (lo + hi) / 2; };
  const muF = (M) => Math.asin(1 / M);
  const areaRatio = (M) => (1 / M) * Math.pow((2 / (GAM + 1)) * (1 + (GAM - 1) / 2 * M * M), (GAM + 1) / (2 * (GAM - 1)));

  function mocNozzle(Me, n) {
    const thmax = nuF(Me) / 2, D = thmax / n, P = {};
    for (let k = 1; k <= n; k++) P[0 + ',' + k] = [0, 1, k * D, mOfNu(k * D)];
    for (let k = 1; k <= n; k++) {
      for (let j = 1; j <= k; j++) {
        const th = (k - j) * D, M = mOfNu((k + j) * D);
        const [x1, y1, th1, M1] = P[(j - 1) + ',' + k];
        const m1 = Math.tan(0.5 * ((th1 - muF(M1)) + (th - muF(M))));
        let x, y;
        if (j === k) { x = x1 + (0 - y1) / m1; y = 0; }
        else {
          const [x2, y2, th2, M2] = P[j + ',' + (k - 1)];
          const m2 = Math.tan(0.5 * ((th2 + muF(M2)) + (th + muF(M))));
          x = (y2 - y1 + m1 * x1 - m2 * x2) / (m1 - m2); y = y1 + m1 * (x - x1);
        }
        P[j + ',' + k] = [x, y, th, M];
      }
    }
    const wall = [[0, 1, n * D]]; let xw = 0, yw = 1, tp = n * D;
    for (let j = 1; j <= n; j++) {
      const [x2, y2, th2, M2] = P[j + ',' + n], thw = (n - j) * D;
      const m2 = Math.tan(th2 + muF(M2)), mw = Math.tan(0.5 * (tp + thw));
      const x = (y2 - yw + mw * xw - m2 * x2) / (mw - m2), y = yw + mw * (x - xw);
      wall.push([x, y, thw]); xw = x; yw = y; tp = thw;
    }
    return { P, wall, n, thmax };
  }

  function moc(root) {
    const st = { me: 2.0, n: 14, bl: 0.1 };
    root.innerHTML = '<div class="xl-ui"></div><svg class="xl-svg" viewBox="0 0 640 320" role="img" aria-label="Method of characteristics nozzle with Mach number colouring"></svg><div class="xl-read"></div>';
    const ui = $('.xl-ui', root), svg = $('svg', root), read = $('.xl-read', root);
    slider(ui, 'Exit Mach number', 1.2, 3.0, 0.05, st.me, (v) => { st.me = v; draw(); }, (v) => v.toFixed(2));
    slider(ui, 'Characteristics used', 5, 36, 1, st.n, (v) => { st.n = v; draw(); }, (v) => v);
    slider(ui, 'Wall turned inward by an uncorrected boundary layer', 0, 0.5, 0.01, st.bl, (v) => { st.bl = v; draw(); }, (v) => v.toFixed(2) + '°');
    const heat = (M, Me) => { const t = clamp((M - 1) / (Me - 1), 0, 1); const h = 215 - 190 * t; return `hsl(${h.toFixed(0)} 70% ${(58 - 8 * t).toFixed(0)}%)`; };

    function draw() {
      const { P, wall, n } = mocNozzle(st.me, st.n);
      svg.textContent = '';
      const Lx = wall[wall.length - 1][0], Ye = wall[wall.length - 1][1];
      const [W, H] = fit(svg, 0.5, 0.78), m = 14, sc = Math.min((W - 2 * m) / Lx, (H / 2 - m) / Ye);
      const x0 = m, yc = H / 2, X = (x) => x0 + x * sc, Y = (y) => yc - y * sc;
      // interior: the exit-Mach colour everywhere, with the expansion fan's cells drawn over it
      const inner = wall.map((p) => [p[0], p[1]]).concat(wall.slice().reverse().map((p) => [p[0], -p[1]]));
      svg.append(el('polygon', { points: inner.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' '), fill: heat(st.me, st.me), 'fill-opacity': 0.9 }));
      const poly = (pts, mirror) => pts.map((p) => X(p[0]).toFixed(1) + ',' + Y(mirror ? -p[1] : p[1]).toFixed(1)).join(' ');
      const fill = (pts, M) => { for (const mir of [false, true]) svg.append(el('polygon', { points: poly(pts, mir), fill: heat(M, st.me), 'fill-opacity': 0.85, stroke: heat(M, st.me), 'stroke-width': 0.4 })); };
      // simple strips: between successive C+ lines along each C- line
      for (let k = 1; k <= n; k++) for (let j = 1; j <= k; j++) {
        const p = P[j + ',' + k], q = P[(j - 1) + ',' + k];
        const r = P[j + ',' + Math.min(k + 1, n)];
        if (p && q && r && k < n) fill([q, p, r], (p[3] + q[3] + r[3]) / 3);
      }
      // the wall region beyond the last characteristics: colour by wall Mach
      // characteristics
      for (let k = 1; k <= n; k++) {
        const pts = [[0, 1]]; for (let j = 1; j <= k; j++) pts.push(P[j + ',' + k]);
        for (const mir of [false, true]) svg.append(el('polyline', { points: poly(pts, mir), class: 'ch' }));
      }
      for (let j = 1; j <= n; j++) {
        const pts = []; for (let k = j; k <= n; k++) pts.push(P[j + ',' + k]); pts.push(wall[j]);
        for (const mir of [false, true]) svg.append(el('polyline', { points: poly(pts, mir), class: 'ch' }));
      }
      for (const mir of [false, true]) svg.append(el('polyline', { points: poly(wall, mir), class: 'wl' }));
      svg.append(el('line', { x1: X(0), x2: X(Lx), y1: yc, y2: yc, class: 'ax' }));
      // the misfit wave: a Mach line leaves the wall at 45% of the length and reflects off the axis
      if (st.bl > 0.005) {
        const w = wall[Math.floor(wall.length * 0.45)];
        const Mw = mOfNu(nuF(st.me) * 0.55), thw = w[2], mu = muF(Mw);
        const g = [[w[0], w[1]]];
        let cx = w[0], cy = w[1], s = -1;
        const sl = (sgn) => Math.tan(sgn < 0 ? thw - mu : mu);
        for (let i = 0; i < 4 && cx < Lx; i++) {
          if (s < 0) { const dx = (0 - cy) / sl(-1); cx += dx; cy = 0; }
          else { const dx = (Ye * 0.9 - cy) / sl(1); cx += dx; cy += dx * sl(1); }
          g.push([cx, cy]); s = -s;
        }
        svg.append(el('polyline', { points: g.map((p) => X(Math.min(p[0], Lx)).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' '), class: 'wave' }));
        svg.append(el('circle', { cx: X(w[0]), cy: Y(w[1]), r: 4, class: 'dot' }));
      }
      svg.append(el('text', { x: X(0) + 4, y: Y(1) - 8, class: 'mu' }, 'throat'));
      svg.append(el('text', { x: X(Lx) - 4, y: Y(0) + 16, 'text-anchor': 'end', class: 'mu' }, 'exit plane, M = ' + st.me.toFixed(2)));
      const dM = st.bl * Math.PI / 180 * st.me * (1 + 0.2 * st.me * st.me) / Math.sqrt(st.me * st.me - 1);
      read.innerHTML =
        `<div><span>Exit height ÷ throat height (isentropic ${areaRatio(st.me).toFixed(3)})</span><b>${Ye.toFixed(3)}</b></div>` +
        `<div><span>Length ÷ throat height</span><b>${Lx.toFixed(2)}</b></div>` +
        `<div class="${st.bl > 0 ? 'acc' : ''}"><span>Mach error from ${st.bl.toFixed(2)}° of wall misfit</span><b>${(dM * 1000).toFixed(1)} ×10⁻³</b></div>`;
    }
    draw();
    onResize(root, draw);
  }

  /* ===================================================================== poisson */
  function j0(x) {
    const ax = Math.abs(x);
    if (ax < 8) { const y = x * x; return (57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))))) / (57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))); }
    const z = 8 / ax, y = z * z, xx = ax - 0.785398164;
    const a1 = 1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    const a2 = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)));
    return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * a1 - z * Math.sin(xx) * a2);
  }

  function poisson(root) {
    const st = { n: 3, hole: false };
    root.innerHTML = '<div class="xl-ui"></div><div class="xl-pair"><canvas width="300" height="300" role="img" aria-label="Diffraction pattern behind an obstacle"></canvas><svg class="xl-svg" viewBox="0 0 320 300" role="img" aria-label="Intensity along a radius"></svg></div><div class="xl-read"></div>';
    const ui = $('.xl-ui', root), cv = $('canvas', root), svg = $('svg', root), read = $('.xl-read', root);
    const seg = document.createElement('div'); seg.className = 'xl-seg';
    const b1 = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Opaque disk' });
    const b2 = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Hole of the same size' });
    seg.append(b1, b2); ui.append(seg);
    const setMode = (h) => { st.hole = h; b1.setAttribute('aria-pressed', !h); b2.setAttribute('aria-pressed', h); draw(); };
    b1.onclick = () => setMode(false); b2.onclick = () => setMode(true);
    slider(ui, 'Fresnel number N = a²/(λz): a bigger object, a shorter wavelength, or a nearer screen', 0.3, 10, 0.1, st.n, (v) => { st.n = v; draw(); }, (v) => v.toFixed(1));
    const ctx = cv.getContext('2d');
    const RMAX = 2.0;
    function profile(N, hole) {
      const S = 1600, K = 140, out = new Float64Array(K + 1);
      for (let i = 0; i <= K; i++) {
        const R = RMAX * i / K; let re = 0, im = 0;
        for (let q = 0; q < S; q++) {
          const s = (q + 0.5) / S, ph = Math.PI * N * s * s, w = j0(2 * Math.PI * N * R * s) * s / S;
          re += Math.cos(ph) * w; im += Math.sin(ph) * w;
        }
        // U_ap = -i 2πN e^{iπN R²} (re + i im)
        const c = 2 * Math.PI * N, ur = c * im, ui = -c * re;          // -i*(re+i im) = im - i re
        const ph2 = Math.PI * N * R * R, cr = Math.cos(ph2), ci = Math.sin(ph2);
        const ar = ur * cr - ui * ci, ai = ur * ci + ui * cr;           // aperture field
        // Babinet: disk field = free field (unit amplitude) minus the field of the complementary hole
        const fr = hole ? ar : 1 - ar, fi = hole ? ai : -ai;
        out[i] = fr * fr + fi * fi;
      }
      return out;
    }
    function draw() {
      const prof = profile(st.n, st.hole), K = prof.length - 1;
      const img = ctx.createImageData(300, 300), mx = Math.max(1.6, Math.min(5, Math.max(...prof)));
      for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) {
        const dx = (x - 150) / 150 * RMAX, dy = (y - 150) / 150 * RMAX, r = Math.hypot(dx, dy);
        let v = 0; if (r <= RMAX) { const f = r / RMAX * K, i0 = Math.floor(f), t = f - i0; v = prof[i0] * (1 - t) + (prof[Math.min(K, i0 + 1)]) * t; }
        const u = clamp(v / mx, 0, 1), g = Math.pow(u, 0.62);
        const o = (y * 300 + x) * 4;
        img.data[o] = 12 + 232 * g; img.data[o + 1] = 14 + 188 * g; img.data[o + 2] = 22 + 110 * g * g; img.data[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      // outline of the object
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(150, 150, 150 / RMAX, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      svg.textContent = '';
      const [W, H] = fit(svg, 0.94, 0.8), L = 40, T = 14, B = 34, pw = W - L - 10, ph = H - T - B, ymax = Math.max(1.6, Math.min(5, Math.max(...prof)));
      const X = (R) => L + pw * R / RMAX, Y = (v) => T + ph * (1 - Math.min(v, ymax) / ymax);
      for (const v of [0, 1, 2, 3, 4]) if (v <= ymax) { svg.append(el('line', { x1: L, x2: L + pw, y1: Y(v), y2: Y(v), class: v === 1 ? 'ax' : 'gr' })); svg.append(el('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'mu' }, v)); }
      svg.append(el('line', { x1: X(1), x2: X(1), y1: T, y2: T + ph, class: 'gr dash' }));
      svg.append(el('text', { x: X(1) + 4, y: T + 12, class: 'mu' }, 'edge'));
      svg.append(el('polyline', { points: Array.from(prof, (v, i) => X(RMAX * i / K).toFixed(1) + ',' + Y(v).toFixed(1)).join(' '), class: 'ln' }));
      svg.append(el('text', { x: L + pw / 2, y: H - 8, 'text-anchor': 'middle', class: 'mu' }, 'distance from the axis, in object radii'));
      svg.append(el('text', { x: 4, y: 10, class: 'mu' }, 'intensity ÷ unobstructed'));
      read.innerHTML = `<div class="${st.hole ? '' : 'acc'}"><span>On the axis</span><b>${prof[0].toFixed(2)}×</b></div>` +
        `<div><span>${st.hole ? 'A hole can be anywhere from dark to four times brighter' : 'Behind a perfect disk the centre is exactly as bright as if it were not there'}</span><b>${st.hole ? '0 – 4×' : '1.00×'}</b></div>`;
    }
    setMode(false);
    onResize(root, draw);
  }

  /* ===================================================================== breath */
  function breath(root) {
    const src = root.dataset.src;
    root.innerHTML = '<p class="xl-load">Loading model output…</p>';
    fetch(src).then((r) => r.json()).then((data) => {
      const st = { h: '550', n: 10000 };
      root.innerHTML = '<div class="xl-ui"></div><svg class="xl-svg" viewBox="0 0 640 330" role="img" aria-label="Critical constellation size across the solar cycle"></svg><div class="xl-read"></div>';
      const ui = $('.xl-ui', root), svg = $('svg', root), read = $('.xl-read', root);
      const seg = document.createElement('div'); seg.className = 'xl-seg';
      const bs = Object.keys(data.shells).map((h) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: h + ' km' }); b.onclick = () => { st.h = h; draw(); }; seg.append(b); return [h, b]; });
      ui.append(seg);
      const sl = slider(ui, 'Satellites in the shell', 0, 100, 1, 50, (v) => { st.n = Math.round(Math.pow(10, 3 + v * 0.02)); draw(); }, (v) => fmt(Math.round(Math.pow(10, 3 + v * 0.02)), 0));
      function draw() {
        bs.forEach(([h, b]) => b.setAttribute('aria-pressed', h === st.h));
        const d = data.shells[st.h], ph = d.phases, nc = d.n_crit, mult = d.mult;
        svg.textContent = '';
        const [W, H] = fit(svg, 0.52, 0.9), L = 52, R = 10, T = 16, B = 44, pw = W - L - R, ph_ = H - T - B;
        const lo = Math.log10(1000), hi = Math.log10(120000);
        const X = (t) => L + pw * t / 11, Y = (n) => T + ph_ * (1 - (Math.log10(clamp(n, 1000, 120000)) - lo) / (hi - lo));
        for (const n of [1000, 3000, 10000, 30000, 100000]) { svg.append(el('line', { x1: L, x2: L + pw, y1: Y(n), y2: Y(n), class: 'gr' })); svg.append(el('text', { x: L - 8, y: Y(n) + 4, 'text-anchor': 'end', class: 'mu' }, fmt(n, 0))); }
        for (let t = 0; t <= 11; t += 1) svg.append(el('text', { x: X(t), y: H - 22, 'text-anchor': 'middle', class: 'mu' }, t));
        svg.append(el('text', { x: L + pw / 2, y: H - 6, 'text-anchor': 'middle', class: 'mu' }, 'years into the cycle when the debris is released (0 = solar maximum, 5.5 = minimum)'));
        // supercritical region: where N_crit < N
        const yN = Y(st.n);
        let area = `M${X(ph[0])},${yN}`; ph.forEach((t, i) => { area += ` L${X(t).toFixed(1)},${Math.max(Y(nc[i]), yN).toFixed(1)}`; }); area += ` L${X(ph[ph.length - 1])},${yN} Z`;
        // shade between the curve and the line where the curve lies below the line (supercritical)
        let segs = '', open = false;
        ph.forEach((t, i) => { const below = nc[i] < st.n; if (below && !open) { segs += `M${X(t).toFixed(1)},${yN} `; open = true; } if (below) segs += `L${X(t).toFixed(1)},${Y(nc[i]).toFixed(1)} `; if (!below && open) { segs += `L${X(ph[i - 1]).toFixed(1)},${yN} Z `; open = false; } });
        if (open) segs += `L${X(ph[ph.length - 1]).toFixed(1)},${yN} Z`;
        svg.append(el('path', { d: segs, class: 'warn' }));
        svg.append(el('line', { x1: L, x2: L + pw, y1: yN, y2: yN, class: 'ax' }));
        svg.append(el('text', { x: L + pw - 4, y: yN - 6, 'text-anchor': 'end', class: 'mu' }, 'your shell: ' + fmt(st.n, 0) + ' satellites'));
        svg.append(el('polyline', { points: ph.map((t, i) => X(t).toFixed(1) + ',' + Y(nc[i]).toFixed(1)).join(' '), class: 'ln' }));
        const cm = d.constant_moderate.n_crit;
        svg.append(el('line', { x1: L, x2: L + pw, y1: Y(cm), y2: Y(cm), class: 'gr dash' }));
        svg.append(el('text', { x: L + 6, y: Y(cm) - 6, class: 'mu' }, 'constant mid-cycle density: ' + fmt(cm, 0)));
        const superN = nc.filter((v) => v < st.n).length / nc.length;
        read.innerHTML = `<div class="${superN > 0 ? 'acc' : ''}"><span>Fraction of the cycle that is supercritical</span><b>${Math.round(superN * 100)}%</b></div>` +
          `<div><span>Critical size ranges from</span><b>${fmt(Math.min(...nc), 0)} to ${fmt(Math.max(...nc), 0)}</b></div>` +
          `<div><span>Heavy-chunk residence</span><b>${Math.min(...d.residence_yr).toFixed(1)} – ${Math.max(...d.residence_yr).toFixed(1)} yr</b></div>`;
      }
      draw();
      onResize(root, draw);
    }).catch(() => { root.innerHTML = '<p class="xl-load">The model output could not be loaded.</p>'; });
  }

  const labs = { swing, moc, poisson, breath };
  document.querySelectorAll('[data-xlab]').forEach((r) => { const f = labs[r.dataset.xlab]; if (f) f(r); });
})();
