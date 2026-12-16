/* Real-time interactive physics canvases for Project Sputnik-S (Parts I–IV) */
(function () {
  'use strict';

  // 1. LIVE ORBITAL SHELL & PROTON WIND-TUNNEL CANVAS (Part I)
  const cShell = document.getElementById('sp-lab-shell');
  if (cShell) {
    const cv = cShell.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const inpH = cShell.querySelector('input[name="alt"]');
    const outH = cShell.querySelector('output[data-for="alt"]');
    const rDose = cShell.querySelector('[data-read="dose"]');
    const r3yr = cShell.querySelector('[data-read="d3yr"]');
    const rConj = cShell.querySelector('[data-read="conj"]');
    const rBstar = cShell.querySelector('[data-read="regime"]');
    let t = 0;

    function protonDose(h) {
      if (h <= 550) return 0.3 + 1.2 * Math.max(0, (h - 300) / 250);
      return 1.5 * Math.exp(3.888 * Math.pow((h - 550) / 1450, 1.15)) * Math.exp(-Math.pow(Math.max(0, (h - 2350) / 900), 2));
    }

    function draw() {
      t += 0.012;
      const h = Number(inpH.value);
      outH.textContent = h + ' km';
      const dose = protonDose(h);
      rDose.textContent = dose.toFixed(1) + ' krad/yr';
      r3yr.textContent = (dose * 3).toFixed(1) + ' krad';
      const nearStarlink = Math.abs(h - 500) < 120 ? '~420 / day' : (Math.abs(h - 1150) < 120 ? '~28 / day' : '< 0.2 / day');
      rConj.textContent = nearStarlink;
      rBstar.textContent = h > 1100 ? 'SRP-dominated (BSTAR < 0)' : 'Drag-dominated (BSTAR > 0)';

      const W = cv.width, H = cv.height;
      ctx.fillStyle = '#0e1117'; ctx.fillRect(0, 0, W, H);
      const cx = W * 0.5, cy = H * 0.52, Re = 90;

      // Inner Van Allen proton belt glow (1,400–2,600 km)
      const g = ctx.createRadialGradient(cx, cy, Re + 42, cx, cy, Re + 115);
      g.addColorStop(0, 'rgba(192,50,33,0)');
      g.addColorStop(0.55, 'rgba(192,50,33,0.28)');
      g.addColorStop(1, 'rgba(192,50,33,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, Re + 115, 0, Math.PI * 2); ctx.fill();

      // Earth
      ctx.beginPath(); ctx.arc(cx, cy, Re, 0, Math.PI * 2);
      ctx.fillStyle = '#1b2638'; ctx.fill();
      ctx.strokeStyle = '#6ea0f5'; ctx.lineWidth = 1.2; ctx.stroke();

      // Reference real shells (Starlink 473 km, Guowang 1156 km, Cosmos 2553 1997 km)
      const shells = [
        { km: 473, col: 'rgba(110,160,245,0.65)', n: 42, lbl: 'Starlink (11,145)' },
        { km: 1156, col: 'rgba(227,167,79,0.6)', n: 16, lbl: 'Guowang/Qianfan (532)' },
      ];
      shells.forEach((sh, si) => {
        const r = Re + (sh.km / 2400) * 105;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = sh.col; ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
        for (let i = 0; i < sh.n; i++) {
          const a = t * (si === 0 ? 1.4 : 0.9) + (i / sh.n) * Math.PI * 2;
          ctx.fillStyle = sh.col;
          ctx.fillRect(cx + r * Math.cos(a) - 1.3, cy + r * Math.sin(a) - 1.3, 2.6, 2.6);
        }
      });

      // User-selected target satellite
      const rt = Re + (h / 2400) * 105;
      ctx.beginPath(); ctx.arc(cx, cy, rt, 0, Math.PI * 2);
      ctx.strokeStyle = '#e86f5c'; ctx.lineWidth = 1.8; ctx.stroke();
      const tx = cx + rt * Math.cos(t * 0.7), ty = cy + rt * Math.sin(t * 0.7);
      ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e86f5c'; ctx.fill();

      ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = '#eceae4'; ctx.textAlign = 'left';
      ctx.fillText('● TARGET ORBIT (' + h + ' km)', 20, 28);
      ctx.fillStyle = '#6ea0f5'; ctx.fillText('● STARLINK CORE (473 km)', 20, 46);
      ctx.fillStyle = '#e3a74f'; ctx.fillText('● GUOWANG / QIANFAN (1,156 km)', 20, 64);
      ctx.fillStyle = 'rgba(232,111,92,0.85)'; ctx.fillText('▒ AP-8 INNER PROTON CORE (1,400–2,600 km)', 20, 82);
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  // 2. LIVE 2D CMOS FOCAL-PLANE SALT-NOISE & DESPIKING LAB (Part II)
  const cCmos = document.getElementById('sp-lab-cmos');
  if (cCmos) {
    const cv = cCmos.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const inpD = cCmos.querySelector('input[name="dist"]');
    const outD = cCmos.querySelector('output[data-for="dist"]');
    const rHits = cCmos.querySelector('[data-read="hits"]');
    const rSnr = cCmos.querySelector('[data-read="snr"]');
    const rN5 = cCmos.querySelector('[data-read="n5"]');
    let srcMode = 'reactor', filtMode = 'qa';

    cCmos.querySelectorAll('[data-src]').forEach(b => b.addEventListener('click', () => {
      srcMode = b.dataset.src;
      cCmos.querySelectorAll('[data-src]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    }));
    cCmos.querySelectorAll('[data-filt]').forEach(b => b.addEventListener('click', () => {
      filtMode = b.dataset.filt;
      cCmos.querySelectorAll('[data-filt]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    }));

    let frame = 0;
    function drawCmos() {
      frame += 1;
      const dist = Number(inpD.value);
      outD.textContent = dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m';
      const sRate = srcMode === 'reactor' ? 3.0e15 : 1.0e6;
      const fRet = filtMode === 'raw' ? 1.0 : (filtMode === 'qa' ? 0.35 : 0.03);
      const sig = (sRate / (4 * Math.PI * Math.pow(dist * 100, 2))) * 4.0 * 0.05 * 0.004 * fRet;
      const bg = 0.60 * fRet;
      const snr100 = (100 * sig) / Math.sqrt(Math.max(1e-18, 100 * (bg + sig)));
      const n5 = (25 * (bg + sig)) / Math.max(1e-30, sig * sig);

      rHits.textContent = sig >= 0.01 ? sig.toFixed(2) : sig.toExponential(1);
      rSnr.textContent = snr100 >= 0.1 ? snr100.toFixed(1) + 'σ' : snr100.toExponential(1) + 'σ';
      rN5.textContent = n5 < 1e5 ? n5.toFixed(1) : n5.toExponential(1);

      if (frame % 6 === 1) {
        const W = cv.width, H = cv.height;
        ctx.fillStyle = '#0c0f15'; ctx.fillRect(0, 0, W, H);
        // Subtle sensor read-noise floor
        for (let i = 0; i < 420; i++) {
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
        }
        // Background cosmic rays
        const nBg = Math.max(1, Math.round(6 * fRet));
        for (let i = 0; i < nBg; i++) {
          ctx.fillStyle = '#6ea0f5';
          ctx.fillRect(Math.random() * W, Math.random() * H, 3, 3);
        }
        // Signal salt hits (visually scaled for clarity)
        const nSig = Math.min(260, Math.round(sig * 12));
        for (let i = 0; i < nSig; i++) {
          ctx.fillStyle = filtMode === 'qa' ? '#e3a74f' : '#e86f5c';
          ctx.fillRect(Math.random() * W, Math.random() * H, 3.5, 3.5);
        }
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#eceae4';
        ctx.fillText('LIVE 50 ms CMOS FRAME · ' + (srcMode === 'reactor' ? '50 kW REACTOR' : 'COLD PAYLOAD') + ' @ ' + outD.textContent, 16, 24);
        ctx.fillStyle = '#6ea0f5'; ctx.fillText('■ COSMIC-RAY BG', 16, H - 14);
        ctx.fillStyle = filtMode === 'qa' ? '#e3a74f' : '#e86f5c';
        ctx.fillText(filtMode === 'qa' ? '■ RECOVERED QA BITMASK HITS' : '■ SIGNAL SALT SPIKES', 155, H - 14);
      }
      requestAnimationFrame(drawCmos);
    }
    requestAnimationFrame(drawCmos);
  }

  // 3. LIVE EULER POLHODE TUMBLE & OPTICAL GLINT LAB (Part II)
  const cPol = document.getElementById('sp-lab-polhode');
  if (cPol) {
    const cv = cPol.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const inpI = cPol.querySelector('input[name="iratio"]');
    const outI = cPol.querySelector('output[data-for="iratio"]');
    const rBeat = cPol.querySelector('[data-read="beat"]');
    const rClass = cPol.querySelector('[data-read="cls"]');
    let phase = 0;

    function drawPol() {
      phase += 0.045;
      const ir = Number(inpI.value) / 100.0; // 0.30 to 0.85
      outI.textContent = ir.toFixed(2);
      const beatRatio = 1.0 - ir;
      rBeat.textContent = beatRatio.toFixed(2) + ' × ω_spin';
      rClass.textContent = ir < 0.48 ? 'Dense High-Z Core' : (ir < 0.68 ? 'Standard Bus' : 'Hollow R&D Testbed');

      const W = cv.width, H = cv.height;
      ctx.fillStyle = '#0e1117'; ctx.fillRect(0, 0, W, H);

      // Left: rotating 3D bus projection
      const cx = W * 0.22, cy = H * 0.52;
      const spin = phase;
      const nut = phase * beatRatio * 0.85;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(nut) * 0.55);
      const wBus = 54 * Math.cos(spin);
      ctx.strokeStyle = '#6ea0f5'; ctx.lineWidth = 1.8;
      ctx.strokeRect(-Math.abs(wBus) / 2 - 12, -26, Math.abs(wBus) + 24, 52);
      // Solar wings
      ctx.strokeStyle = '#989ea9'; ctx.lineWidth = 1.2;
      ctx.strokeRect(-Math.abs(wBus) / 2 - 64, -10, 52, 20);
      ctx.strokeRect(Math.abs(wBus) / 2 + 12, -10, 52, 20);
      // Core density indicator
      ctx.beginPath(); ctx.arc(0, 0, 18 * (1.05 - ir), 0, Math.PI * 2);
      ctx.fillStyle = ir < 0.48 ? 'rgba(232,111,92,0.85)' : 'rgba(110,160,245,0.35)'; ctx.fill();
      ctx.restore();

      // Right: live optical glint trace
      const gx = W * 0.44, gw = W * 0.52, gy = 40, gh = H - 72;
      ctx.strokeStyle = 'rgba(236,234,228,0.16)'; ctx.strokeRect(gx, gy, gw, gh);
      ctx.beginPath();
      for (let i = 0; i < 240; i++) {
        const s = phase - (240 - i) * 0.08;
        const env = 0.55 + 0.45 * Math.cos(s * beatRatio);
        const glint = Math.abs(Math.cos(s)) * env;
        const x = gx + (i / 240) * gw;
        const y = gy + gh - glint * (gh - 20) - 10;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ir < 0.48 ? '#e86f5c' : '#6ea0f5'; ctx.lineWidth = 1.8; ctx.stroke();

      ctx.font = '10.5px "JetBrains Mono", monospace'; ctx.fillStyle = '#eceae4';
      ctx.fillText('SIMULATED MMT-9 OPTICAL GLINT CURVE', gx + 10, gy + 18);
      ctx.fillText('TORQUE-FREE POLHODE', 24, 26);
      requestAnimationFrame(drawPol);
    }
    requestAnimationFrame(drawPol);
  }

  // 4. LIVE ECLIPSE THERMAL & SATNOGS DRIFT LAB (Part III)
  const cEcl = document.getElementById('sp-lab-eclipse');
  if (cEcl) {
    const cv = cEcl.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const inpM = cEcl.querySelector('input[name="ch2b"]');
    const inpP = cEcl.querySelector('input[name="pwr"]');
    const outM = cEcl.querySelector('output[data-for="ch2b"]');
    const outP = cEcl.querySelector('output[data-for="pwr"]');
    const rTex = cEcl.querySelector('[data-read="texit"]');
    const rDel = cEcl.querySelector('[data-read="delta"]');

    function renderEclipse() {
      const mCh2 = Number(inpM.value);
      const pInt = Number(inpP.value);
      outM.textContent = mCh2 + ' kg';
      outP.textContent = pInt + ' W';

      const eps = 0.80, sig = 5.670374e-8, A = 12.0;
      const cTh = (900 + 2.3 * mCh2) * 1000.0;
      const cAl = 900e3;
      const t0 = pInt > 1000 ? 335 : 300;

      function sim(C) {
        let T = t0;
        const pts = [T];
        for (let step = 0; step < 70; step++) {
          T += ((pInt - eps * sig * A * Math.pow(T, 4)) / C) * 30.0;
          pts.push(T);
        }
        return pts;
      }
      const ptsMod = sim(cTh);
      const ptsAl = sim(cAl);
      rTex.textContent = ptsMod[ptsMod.length - 1].toFixed(1) + ' K';
      rDel.textContent = '+' + (ptsMod[ptsMod.length - 1] - ptsAl[ptsAl.length - 1]).toFixed(1) + ' K';

      const W = cv.width, H = cv.height;
      ctx.fillStyle = '#0e1117'; ctx.fillRect(0, 0, W, H);
      const px = 64, py = 36, pw = W - 96, ph = H - 76;
      ctx.strokeStyle = 'rgba(236,234,228,0.18)'; ctx.strokeRect(px, py, pw, ph);

      const tMin = Math.min(...ptsAl) - 3, tMax = t0 + 2;
      function plotLine(pts, col, dash) {
        ctx.beginPath(); ctx.setLineDash(dash || []);
        pts.forEach((T, i) => {
          const x = px + (i / 70) * pw;
          const y = py + ph - ((T - tMin) / Math.max(1, tMax - tMin)) * ph;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke(); ctx.setLineDash([]);
      }
      plotLine(ptsAl, '#6ea0f5', [5, 4]);
      plotLine(ptsMod, '#67c29c', []);

      ctx.font = '10.5px "JetBrains Mono", monospace'; ctx.fillStyle = '#eceae4';
      ctx.fillText('35-MIN ECLIPSE COOLING ODE (2,000 km)', px + 10, py + 18);
      ctx.fillStyle = '#67c29c'; ctx.fillText('━ WITH ' + mCh2 + ' kg CH₂-B', px + 10, py + 36);
      ctx.fillStyle = '#6ea0f5'; ctx.fillText('┅ BARE METAL AL BUS', px + 170, py + 36);
    }
    inpM.addEventListener('input', renderEclipse);
    inpP.addEventListener('input', renderEclipse);
    renderEclipse();
  }
})();
