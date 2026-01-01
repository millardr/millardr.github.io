/* Propulsion & Flight-Vehicle MDO — buttery-smooth supersonic Mach-envelope hero,
   topbar scrollspy, interactive fidelity ladder, interactive drag/propulsion lab,
   and real 150-sample Pareto frontier explorer. Zero dependencies. */
(() => {
  'use strict';

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  /* ---------------- 0. Topbar Section Nav Active State (Click + Scrollspy) ---------------- */
  const navLinks = [...document.querySelectorAll('html.mdo .topbar.productbar nav a[href*="#"]')];
  if (navLinks.length) {
    const setActiveHash = (hash) => {
      navLinks.forEach((a) => {
        const aHash = '#' + (a.getAttribute('href').split('#')[1] || '');
        if (aHash === hash) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    };
    navLinks.forEach((a) => {
      a.addEventListener('click', () => {
        const h = '#' + (a.getAttribute('href').split('#')[1] || '');
        if (h.length > 1) setActiveHash(h);
      });
    });
    const targets = navLinks
      .map((a) => {
        const id = a.getAttribute('href').split('#')[1];
        return id ? document.getElementById(id) : null;
      })
      .filter(Boolean);
    if ('IntersectionObserver' in window && targets.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) setActiveHash('#' + e.target.id);
          });
        },
        { rootMargin: '-18% 0px -70% 0px' }
      );
      targets.forEach((el) => io.observe(el));
    }
  }

  /* ---------------- 1. Hero Interactive Supersonic Shock-Envelope Canvas ---------------- */
  const hero = document.querySelector('html.mdo .hero');
  const heroCanvas = document.querySelector('html.mdo .hero canvas.field');
  if (hero && heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    const elMach = document.querySelector('[data-mdo-hud="mach"]');
    const elMu = document.querySelector('[data-mdo-hud="mu"]');
    const elT0 = document.querySelector('[data-mdo-hud="t0"]');
    const elEta = document.querySelector('[data-mdo-hud="eta"]');

    let w = 0, h = 0, dpr = 1;
    let pointerMach = null;
    let smoothMach = 2.25;

    const resize = () => {
      const r = heroCanvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      heroCanvas.width = Math.round(w * dpr);
      heroCanvas.height = Math.round(h * dpr);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const frac = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
      pointerMach = 1.55 + frac * 1.35;
    });
    hero.addEventListener('pointerleave', () => {
      pointerMach = null;
    });

    const tStart = performance.now();
    const drawHero = (now) => {
      const dt = (now - tStart) / 1000;
      const targetM = pointerMach !== null
        ? pointerMach
        : reduced ? 2.25 : 2.20 + 0.38 * Math.sin(dt * 0.42);
      smoothMach += (targetM - smoothMach) * 0.08;

      const M = smoothMach;
      const mu = Math.asin(1 / M);
      const tRatio = 1 + 0.2 * M * M;
      const etaR = 1 - 0.075 * Math.pow(Math.max(0, M - 1), 1.35);

      if (elMach) elMach.textContent = M.toFixed(2);
      if (elMu) elMu.textContent = (mu * 180 / Math.PI).toFixed(1) + '°';
      if (elT0) elT0.textContent = tRatio.toFixed(2) + '×';
      if (elEta) elEta.textContent = (etaR * 100).toFixed(1) + '%';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const dark = isDark();
      const copper = dark ? 'rgba(249, 115, 22,' : 'rgba(194, 65, 12,';
      const teal = dark ? 'rgba(45, 212, 191,' : 'rgba(15, 118, 110,';
      const ink = dark ? 'rgba(232, 238, 242,' : 'rgba(16, 23, 27,';

      const ax = w * 0.67;
      const ay = h * 0.49;
      const span = w * 0.46;

      // Soft Mach-cone pressure wash
      const dyMain = Math.tan(mu) * span;
      const grad = ctx.createLinearGradient(ax, ay, ax + span * 0.85, ay);
      grad.addColorStop(0, `${copper}${dark ? '0.16' : '0.11'})`);
      grad.addColorStop(0.55, `${teal}${dark ? '0.08' : '0.05'})`);
      grad.addColorStop(1, `${teal}0)`);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + span, ay - dyMain);
      ctx.lineTo(ax + span, ay + dyMain);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Primary oblique bow shock + secondary expansion fan rays
      for (let i = 0; i < 6; i++) {
        const ang = mu + i * 0.085;
        const dy = Math.tan(ang) * span;
        ctx.beginPath();
        ctx.moveTo(ax + i * 7, ay);
        ctx.lineTo(ax + span, ay - dy);
        ctx.moveTo(ax + i * 7, ay);
        ctx.lineTo(ax + span, ay + dy);
        ctx.strokeStyle = i === 0 ? `${copper}0.62)` : `${teal}${(0.24 - i * 0.032).toFixed(2)})`;
        ctx.lineWidth = i === 0 ? 1.9 : 1.0;
        ctx.stroke();
      }

      // Smooth deflected supersonic streamlines
      const phase = reduced ? 0 : (dt * 48) % 30;
      ctx.setLineDash([14, 16]);
      ctx.lineDashOffset = -phase;
      for (let k = -5; k <= 5; k++) {
        if (k === 0) continue;
        const y0 = ay + k * 23;
        const xShock = ax + Math.abs(y0 - ay) / Math.tan(mu);
        ctx.beginPath();
        ctx.moveTo(ax - w * 0.12, y0);
        ctx.lineTo(Math.min(w, xShock), y0);
        if (xShock < w) {
          const deflect = Math.sign(k) * (w - xShock) * 0.14;
          ctx.lineTo(w, y0 + deflect);
        }
        ctx.strokeStyle = `${ink}0.13)`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Von Karman nosecone + cylindrical body + side intakes + cruciform tail fins
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(ax + 26, ay - 9.5, ax + 56, ay - 10.5);
      ctx.lineTo(ax + 148, ay - 10.5);
      ctx.lineTo(ax + 148, ay + 10.5);
      ctx.lineTo(ax + 56, ay + 10.5);
      ctx.quadraticCurveTo(ax + 26, ay + 9.5, ax, ay);
      ctx.fillStyle = `${copper}0.16)`;
      ctx.fill();
      ctx.strokeStyle = `${copper}0.78)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tail fins
      ctx.beginPath();
      ctx.moveTo(ax + 126, ay - 10.5);
      ctx.lineTo(ax + 146, ay - 22);
      ctx.lineTo(ax + 150, ay - 10.5);
      ctx.moveTo(ax + 126, ay + 10.5);
      ctx.lineTo(ax + 146, ay + 22);
      ctx.lineTo(ax + 150, ay + 10.5);
      ctx.strokeStyle = `${copper}0.65)`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Animated supersonic Mach shock diamonds in exhaust wake
      const pulse = reduced ? 0 : Math.sin(dt * 8) * 1.2;
      for (let d = 0; d < 5; d++) {
        const dx = ax + 154 + d * 26;
        const r = Math.max(2, 7.5 - d * 1.15 + pulse * 0.25);
        ctx.beginPath();
        ctx.moveTo(dx, ay);
        ctx.lineTo(dx + 12, ay - r);
        ctx.lineTo(dx + 24, ay);
        ctx.lineTo(dx + 12, ay + r);
        ctx.closePath();
        ctx.fillStyle = `${copper}${(0.16 - d * 0.025).toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = `${copper}${(0.58 - d * 0.1).toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      if (!reduced) requestAnimationFrame(drawHero);
    };
    requestAnimationFrame(drawHero);
    window.addEventListener('themechange', () => drawHero(performance.now()));
  }

  /* ---------------- 2. Interactive Multi-Fidelity Ladder ---------------- */
  const ladder = document.querySelector('[data-mdo-ladder]');
  if (ladder) {
    const tabs = [...ladder.querySelectorAll('[role="tab"]')];
    const panels = [...ladder.querySelectorAll('[role="tabpanel"]')];
    const activate = (idx) => {
      tabs.forEach((t, i) => {
        t.setAttribute('aria-selected', String(i === idx));
        t.tabIndex = i === idx ? 0 : -1;
      });
      panels.forEach((p, i) => { p.hidden = i !== idx; });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(i));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); activate((i + 1) % tabs.length); tabs[(i + 1) % tabs.length].focus(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); const prev = (i - 1 + tabs.length) % tabs.length; activate(prev); tabs[prev].focus(); }
      });
    });
  }

  /* ---------------- 3. Interactive Propulsion & Drag Trade-Space Lab ---------------- */
  const lab = document.querySelector('[data-mdo-lab="propulsion"]');
  if (lab) {
    const ARCHS = {
      boost_sustain: {
        name: 'Boost-Sustain SRM',
        ispBase: 238,
        inletDrag: 0.0,
        minMach: 0.0,
        cruiseMach: 1.55,
        note: 'Single-chamber dual-grain solid motor: zero inlet drag and highest packing efficiency, trading specific impulse for mechanical simplicity and low unit cost.',
      },
      dual_pulse: {
        name: 'Dual-Pulse SRM',
        ispBase: 240,
        inletDrag: 0.0,
        minMach: 0.0,
        cruiseMach: 1.85,
        note: 'Adds an inter-pulse thermal barrier (~6% volume penalty) to re-accelerate after high-altitude glide, preserving terminal kinetic energy.',
      },
      sfrj: {
        name: 'Solid-Fuel Ramjet (SFRJ)',
        ispBase: 760,
        inletDrag: 0.095,
        minMach: 1.75,
        cruiseMach: 2.35,
        note: 'Atmospheric oxygen eliminates carried oxidiser (~3× specific impulse), but an integral booster must first cross Mach 1.75 takeover and side inlets add supersonic cowl drag.',
      },
      lfrj: {
        name: 'Liquid-Fuel Ramjet (LFRJ)',
        ispBase: 980,
        inletDrag: 0.095,
        minMach: 1.70,
        cruiseMach: 2.45,
        note: 'Throttleable hydrocarbon cruise delivers >950 s effective specific impulse across variable altitudes and burn durations, shifting the hard problem to compact atomisation and flameholding.',
      },
      micro_tj: {
        name: 'Micro-Turbojet (Subsonic)',
        ispBase: 2800,
        inletDrag: 0.04,
        minMach: 0.0,
        cruiseMach: 0.82,
        note: 'Order-of-magnitude specific impulse yields >150 km range at low altitude, but subsonic transit time (~600 s) compounds inertial drift and lowers intercept speed.',
      },
    };

    let activeArch = 'lfrj';
    const btns = [...lab.querySelectorAll('[data-arch]')];
    const rMach = lab.querySelector('[name="mach"]');
    const rFn = lab.querySelector('[name="fn"]');
    const rPower = lab.querySelector('[name="power"]');
    const oMach = lab.querySelector('[data-out="mach"]');
    const oFn = lab.querySelector('[data-out="fn"]');
    const oPower = lab.querySelector('[data-out="power"]');

    const outCd0 = lab.querySelector('[data-read="cd0"]');
    const outEta = lab.querySelector('[data-read="eta"]');
    const outIsp = lab.querySelector('[data-read="isp"]');
    const outVavg = lab.querySelector('[data-read="vavg"]');
    const outNote = lab.querySelector('[data-read="note"]');
    const canvas = lab.querySelector('canvas');
    const ctx = canvas.getContext('2d');

    const dragComponents = (M, fn, powerOn, inletDrag) => {
      const m = Math.max(0.15, M);
      const Re = 1.4e7 * m;
      const cfInc = 0.455 / Math.pow(Math.log10(Re), 2.58);
      const cf = cfInc / Math.pow(1 + 0.144 * m * m, 0.65);
      const ff = 1 + 60 / Math.pow(13.3, 3) + 0.0025 * 13.3;
      const cdFric = cf * ff * 48.5;

      const waveSup = (mm) => (1.586 + 1.834 / (mm * mm)) * Math.pow(Math.atan(0.5 / fn), 1.69);
      let cdWave = 0;
      if (m >= 1.15) cdWave = waveSup(m);
      else if (m >= 0.80) {
        const u = (m - 0.80) / 0.35;
        cdWave = 1.18 * waveSup(1.15) * (3 * u * u - 2 * u * u * u);
      }

      const cdBaseOff = m < 0.85 ? 0.12 + 0.13 * m * m : m < 1.15 ? 0.25 - 0.15 * Math.abs(m - 1.0) : 0.25 / m;
      const cdBase = powerOn ? 0.35 * cdBaseOff : cdBaseOff;
      const cdInlet = inletDrag > 0 ? (m > 0.95 ? inletDrag : inletDrag * 0.45) : 0;
      const cdFin = 0.028 + (m >= 1.15 ? 0.014 / Math.sqrt(m * m - 1) : 0.006);
      return { cdFric, cdWave, cdBase, cdInlet, cdFin, total: cdFric + cdWave + cdBase + cdInlet + cdFin };
    };

    const render = () => {
      const a = ARCHS[activeArch];
      const M = parseFloat(rMach.value);
      const fn = parseFloat(rFn.value);
      const pOn = parseInt(rPower.value, 10) === 1;

      oMach.textContent = 'M ' + M.toFixed(2);
      oFn.textContent = fn.toFixed(1);
      oPower.textContent = pOn ? 'Power-On (-65% base)' : 'Coast (Power-Off)';

      const d = dragComponents(M, fn, pOn, a.inletDrag);
      const etaR = M > 1 ? 1 - 0.075 * Math.pow(M - 1, 1.35) : 0.98;
      let effIsp = a.ispBase;
      if (a.minMach > 0) {
        effIsp = M < a.minMach ? 0 : a.ispBase * etaR * clamp(1 - 0.12 * Math.abs(M - 2.3), 0.72, 1.05);
      } else if (activeArch === 'micro_tj') {
        effIsp = M > 0.92 ? 0 : a.ispBase * (1 - 0.22 * M);
      }
      const speedMs = M * 326;

      outCd0.textContent = d.total.toFixed(3);
      outEta.textContent = (etaR * 100).toFixed(1) + '%';
      outIsp.textContent = effIsp > 0 ? Math.round(effIsp) + ' s' : 'Unstart / Off';
      outVavg.textContent = Math.round(speedMs) + ' m/s';
      outNote.textContent = a.note;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(240, rect.width);
      const H = 250;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const dark = isDark();
      const gridC = dark ? 'rgba(232,238,242,0.08)' : 'rgba(16,23,27,0.08)';
      const txtC = dark ? '#94a3b8' : '#5c6870';
      const inkC = dark ? '#e8eef2' : '#10171b';
      const copper = dark ? '#f97316' : '#c2410c';
      const teal = dark ? '#2dd4bf' : '#0f766e';
      const slate = dark ? '#64748b' : '#475569';

      const padL = 46, padR = 18, padT = 22, padB = 34;
      const pw = W - padL - padR;
      const ph = H - padT - padB;
      const mMin = 0.4, mMax = 3.0, yMax = 0.75;
      const sx = (mm) => padL + ((mm - mMin) / (mMax - mMin)) * pw;
      const sy = (y) => padT + ph - (clamp(y, 0, yMax) / yMax) * ph;

      ctx.strokeStyle = gridC;
      ctx.lineWidth = 1;
      for (let g = 0; g <= 3; g++) {
        const yv = g * 0.25;
        ctx.beginPath();
        ctx.moveTo(padL, sy(yv));
        ctx.lineTo(W - padR, sy(yv));
        ctx.stroke();
        ctx.fillStyle = txtC;
        ctx.font = '10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(yv.toFixed(2), padL - 6, sy(yv) + 3.5);
      }
      for (const mTick of [0.5, 1.0, 1.5, 2.0, 2.5, 3.0]) {
        ctx.beginPath();
        ctx.moveTo(sx(mTick), padT);
        ctx.lineTo(sx(mTick), padT + ph);
        ctx.stroke();
        ctx.fillStyle = txtC;
        ctx.textAlign = 'center';
        ctx.fillText('M' + mTick.toFixed(1), sx(mTick), H - 12);
      }

      const pts = [];
      for (let i = 0; i <= 70; i++) {
        const mm = mMin + (mMax - mMin) * (i / 70);
        pts.push({ mm, ...dragComponents(mm, fn, pOn, a.inletDrag) });
      }
      const drawCurve = (fnY, col, width, dash = []) => {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const x = sx(p.mm), y = sy(fnY(p));
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = col;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawCurve((p) => p.cdFric, slate, 1.4, [4, 4]);
      drawCurve((p) => p.cdBase + p.cdInlet, teal, 1.6);
      drawCurve((p) => p.cdWave, '#d97706', 1.6, [6, 3]);
      drawCurve((p) => p.total, copper, 2.5);

      const cx = sx(M);
      ctx.beginPath();
      ctx.moveTo(cx, padT);
      ctx.lineTo(cx, padT + ph);
      ctx.strokeStyle = inkC;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(cx, sy(d.total), 4.5, 0, Math.PI * 2);
      ctx.fillStyle = copper;
      ctx.fill();

      ctx.font = '10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      const leg = [
        ['Total CD0', copper],
        ['Wave', '#d97706'],
        ['Base+Inlet', teal],
        ['Friction', slate],
      ];
      let lx = padL + 6;
      leg.forEach(([label, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(lx, 7, 10, 3);
        ctx.fillStyle = txtC;
        ctx.fillText(label, lx + 14, 12);
        lx += ctx.measureText(label).width + 28;
      });
    };

    btns.forEach((b) => {
      b.addEventListener('click', () => {
        activeArch = b.dataset.arch;
        btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        rMach.value = String(ARCHS[activeArch].cruiseMach);
        render();
      });
    });
    [rMach, rFn, rPower].forEach((el) => el.addEventListener('input', render));
    window.addEventListener('resize', render, { passive: true });
    window.addEventListener('themechange', render);
    render();
  }

  /* ---------------- 4. Real 150-Sample Pareto Trade-Space Plot ---------------- */
  const paretoBox = document.querySelector('[data-mdo-lab="pareto"]');
  if (paretoBox) {
    const canvas = paretoBox.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const viewBtns = [...paretoBox.querySelectorAll('[data-view]')];
    const readEl = paretoBox.querySelector('[data-read="hover"]');
    let mode = 'speed_cost'; // 'speed_cost' | 'speed_range'
    let data = [];
    let hovered = null;

    const FAMILY_META = {
      'Liquid-Fuel Ramjet (JP-10 + Integral Booster)': { short: 'LFRJ', col: '#c2410c', darkCol: '#f97316' },
      'Solid Ducted Rocket (Boron Ramjet)': { short: 'Boron SDR', col: '#0f766e', darkCol: '#2dd4bf' },
      'Solid-Fuel Ramjet (HTPB/PE)': { short: 'SFRJ', col: '#0284c7', darkCol: '#38bdf8' },
      'Boost-Sustain End-Burning Composite SRM': { short: 'Boost-Sustain SRM', col: '#64748b', darkCol: '#94a3b8' },
      'Dual-Pulse Solid Rocket Motor': { short: 'Dual-Pulse SRM', col: '#9333ea', darkCol: '#c084fc' },
      'Expendable Micro-Turbojet + RATO': { short: 'Micro-Turbojet', col: '#ca8a04', darkCol: '#facc15' },
    };

    const paretoFront2D = (pts, getX, getY, minX) => {
      // Maximize Y, and either minimize X (cost) or maximize X (range)
      const sorted = [...pts].sort((a, b) => (minX ? getX(a) - getX(b) : getX(b) - getX(a)));
      const front = [];
      let bestY = -Infinity;
      for (const p of sorted) {
        const y = getY(p);
        if (y > bestY) {
          front.push(p);
          bestY = y;
        }
      }
      return front.sort((a, b) => getX(a) - getX(b));
    };

    let screenPts = [];
    const renderPareto = () => {
      if (!data.length) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(260, rect.width);
      const H = 300;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const dark = isDark();
      const gridC = dark ? 'rgba(232,238,242,0.08)' : 'rgba(16,23,27,0.08)';
      const txtC = dark ? '#94a3b8' : '#5c6870';
      const inkC = dark ? '#e8eef2' : '#10171b';
      const copper = dark ? '#f97316' : '#c2410c';

      const padL = 54, padR = 20, padT = 26, padB = 40;
      const pw = W - padL - padR;
      const ph = H - padT - padB;

      // For speed_cost, filter to supersonic/tactical rounds >= 30 km so we compare like-for-like reach
      const subset = mode === 'speed_cost'
        ? data.filter((p) => p.r >= 30 && p.p !== 'Expendable Micro-Turbojet + RATO')
        : data;

      const xMin = mode === 'speed_cost' ? 0.98 : 0;
      const xMax = mode === 'speed_cost' ? 1.56 : 185;
      const yMin = 80;
      const yMax = 310;
      const getX = (p) => (mode === 'speed_cost' ? p.c : p.r);
      const getY = (p) => p.v;
      const sx = (v) => padL + ((clamp(v, xMin, xMax) - xMin) / (xMax - xMin)) * pw;
      const sy = (v) => padT + ph - ((clamp(v, yMin, yMax) - yMin) / (yMax - yMin)) * ph;

      // Grid & axes
      ctx.strokeStyle = gridC;
      ctx.lineWidth = 1;
      ctx.font = '10.5px "JetBrains Mono", monospace';
      for (const yv of [100, 150, 200, 250, 300]) {
        ctx.beginPath();
        ctx.moveTo(padL, sy(yv));
        ctx.lineTo(W - padR, sy(yv));
        ctx.stroke();
        ctx.fillStyle = txtC;
        ctx.textAlign = 'right';
        ctx.fillText(yv + ' m/s', padL - 7, sy(yv) + 3.5);
      }
      const xTicks = mode === 'speed_cost' ? [1.0, 1.1, 1.2, 1.3, 1.4, 1.5] : [0, 35, 70, 105, 140, 175];
      for (const xv of xTicks) {
        ctx.beginPath();
        ctx.moveTo(sx(xv), padT);
        ctx.lineTo(sx(xv), padT + ph);
        ctx.stroke();
        ctx.fillStyle = txtC;
        ctx.textAlign = 'center';
        ctx.fillText(mode === 'speed_cost' ? xv.toFixed(1) + '×' : xv + ' km', sx(xv), H - 18);
      }
      ctx.fillStyle = txtC;
      ctx.textAlign = 'center';
      ctx.fillText(
        mode === 'speed_cost'
          ? 'Normalized Relative Unit Cost (C / Cmin, rounds ≥ 30 km)'
          : 'Operational Range (km) — All 150 LHS Candidates',
        padL + pw / 2,
        H - 3
      );

      // Compute & draw 2D Pareto frontier
      const front = paretoFront2D(subset, getX, getY, mode === 'speed_cost');
      if (front.length >= 2) {
        ctx.beginPath();
        front.forEach((p, i) => {
          const x = sx(getX(p)), y = sy(getY(p));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = copper;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const frontSet = new Set(front);
      screenPts = [];
      for (const p of subset) {
        const x = sx(getX(p));
        const y = sy(getY(p));
        const meta = FAMILY_META[p.p] || { short: p.p, col: '#64748b', darkCol: '#94a3b8' };
        const col = dark ? meta.darkCol : meta.col;
        const isF = frontSet.has(p);
        const isH = hovered === p;
        const rad = isH ? 7 : isF ? 5.2 : 3.5;

        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = isF || isH ? 0.95 : 0.48;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (isF || isH) {
          ctx.strokeStyle = inkC;
          ctx.lineWidth = isH ? 2 : 1.2;
          ctx.stroke();
        }
        screenPts.push({ p, x, y, meta });
      }

      // Callout on the knee in speed_cost view
      if (mode === 'speed_cost') {
        const knee = front.find((p) => p.p.includes('Liquid-Fuel'));
        if (knee) {
          const kx = sx(getX(knee)), ky = sy(getY(knee));
          ctx.fillStyle = inkC;
          ctx.font = '600 10.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('← LFRJ knee: ' + knee.v + ' m/s @ ' + knee.c.toFixed(2) + '×', kx + 9, ky + 3);
        }
      }

      // Legend
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      let lx = padL;
      Object.values(FAMILY_META).forEach((m) => {
        if (mode === 'speed_cost' && m.short === 'Micro-Turbojet') return;
        ctx.fillStyle = dark ? m.darkCol : m.col;
        ctx.beginPath();
        ctx.arc(lx + 4, 11, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = txtC;
        ctx.fillText(m.short, lx + 11, 14.5);
        lx += ctx.measureText(m.short).width + 24;
      });
    };

    const inspect = (e) => {
      if (!screenPts.length) return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bestD = (window.matchMedia('(pointer: coarse)').matches ? 30 : 18) ** 2;
      for (const sp of screenPts) {
        const d2 = (sp.x - mx) ** 2 + (sp.y - my) ** 2;
        if (d2 < bestD) { bestD = d2; best = sp; }
      }
      hovered = best ? best.p : null;
      if (readEl) {
        readEl.textContent = best
          ? `${best.meta.short} · Ø${best.p.d} mm · Range ${best.p.r} km · Mean speed ${best.p.v} m/s · Peak M ${best.p.m} · Rel. cost ${best.p.c.toFixed(2)}× · 8-rd pod ${best.p.pod} kg`
          : (window.matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Hover') + ' any point on the 150-sample LHS sweep to inspect diameter, range, mean speed, peak Mach, and relative unit cost.';
      }
      renderPareto();
    };
    canvas.addEventListener('pointermove', inspect);
    canvas.addEventListener('pointerdown', inspect);    // a tap selects the nearest point on a touch screen

    viewBtns.forEach((b) => {
      b.addEventListener('click', () => {
        mode = b.dataset.view;
        hovered = null;
        viewBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        renderPareto();
      });
    });

    fetch('../assets/mdo/pareto-sample.json')
      .then((r) => r.json())
      .then((json) => { data = json; renderPareto(); })
      .catch(() => {});
    window.addEventListener('resize', renderPareto, { passive: true });
    window.addEventListener('themechange', renderPareto);
  }
})();
