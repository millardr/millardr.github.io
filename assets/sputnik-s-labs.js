/* Project Sputnik-S — DPR-Aware, Mobile-Legible, Reduced-Motion Interactive Graphics
   Focused strictly on evidence quality, uncertainty, historical observations, and inference limits. */
(function () {
  'use strict';

  function prepCanvas(cv, aspectH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxW = Math.max(240, window.innerWidth - 72);
    const cssW = Math.min(maxW, Math.max(240, Math.floor(cv.parentElement.clientWidth - 2)));
    const cssH = Math.round(cssW < 480 ? Math.max(210, cssW * 0.68) : aspectH);
    cv.style.width = '100%';
    cv.style.maxWidth = cssW + 'px';
    cv.style.height = cssH + 'px';
    cv.width = Math.round(cssW * dpr);
    cv.height = Math.round(cssH * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W: cssW, H: cssH };
  }

  // 1. CHAPTER II: CIVILIAN BSTAR CONTROL EXPLORER
  const labBstar = document.getElementById('sp-lab-bstar');
  if (labBstar) {
    const cv = labBstar.querySelector('canvas');
    const inp = labBstar.querySelector('input[name="minalt"]');
    const out = labBstar.querySelector('output[data-for="minalt"]');
    const rN = labBstar.querySelector('[data-read="nciv"]');
    const rNeg = labBstar.querySelector('[data-read="negpct"]');
    const resetBtn = labBstar.querySelector('.sp-reset-btn');
    // Real empirical band summaries from E1 (12,137 CelesTrak civilian spacecraft, 16 Dec 2026)
    const bands = [
      { lo: 400, hi: 600, n: 10960, neg: 11.7, lbl: '400–600 km' },
      { lo: 600, hi: 1000, n: 16, neg: 18.8, lbl: '600–1,000 km' },
      { lo: 1000, hi: 1250, n: 1132, neg: 23.7, lbl: '1,000–1,250 km' },
      { lo: 1250, hi: 1600, n: 27, neg: 22.2, lbl: '1,250–1,600 km' },
      { lo: 1600, hi: 2400, n: 2, neg: 50.0, lbl: '1,600–2,400 km' },
    ];
    function drawBstar() {
      const minA = Number(inp.value);
      out.textContent = minA + ' km+';
      const active = bands.filter(b => b.hi > minA);
      const totN = active.reduce((s, b) => s + b.n, 0);
      const totNeg = active.reduce((s, b) => s + (b.n * b.neg / 100), 0);
      rN.textContent = totN.toLocaleString();
      rNeg.textContent = totN ? (100 * totNeg / totN).toFixed(1) + '%' : '—';

      const { ctx, W, H } = prepCanvas(cv, 260);
      ctx.fillStyle = '#F5F2EA'; ctx.fillRect(0, 0, W, H);
      const padL = 44, padR = 16, padT = 26, padB = 46;
      const pw = W - padL - padR, ph = H - padT - padB;
      const bw = pw / bands.length;
      ctx.font = (W < 460 ? '10px' : '11.5px') + ' Inter, sans-serif';
      bands.forEach((b, i) => {
        const x = padL + i * bw + bw * 0.16;
        const barW = bw * 0.68;
        const bh = (b.neg / 60) * ph;
        const y = padT + ph - bh;
        const isOn = b.hi > minA;
        ctx.fillStyle = isOn ? (b.lo >= 1600 ? '#A33D32' : '#315B78') : '#D7D4CC';
        ctx.fillRect(x, y, barW, bh);
        ctx.fillStyle = '#202226'; ctx.textAlign = 'center';
        ctx.fillText(b.neg.toFixed(0) + '%', x + barW / 2, y - 6);
        ctx.fillStyle = '#62666B';
        ctx.fillText(W < 460 ? b.lbl.split('–')[0] : b.lbl, x + barW / 2, padT + ph + 18);
      });
      ctx.strokeStyle = '#9E9B92'; ctx.beginPath();
      ctx.moveTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();
    }
    inp.addEventListener('input', drawBstar);
    resetBtn.addEventListener('click', () => { inp.value = 1000; drawBstar(); });
    window.addEventListener('resize', drawBstar);
    drawBstar();
  }

  // 2. CHAPTER III: DESPIKING FILTER INFORMATION-LOSS LAB
  const labDespike = document.getElementById('sp-lab-despike');
  if (labDespike) {
    const cv = labDespike.querySelector('canvas');
    const inpD = labDespike.querySelector('input[name="dist"]');
    const inpN = labDespike.querySelector('input[name="nframes"]');
    const outD = labDespike.querySelector('output[data-for="dist"]');
    const outN = labDespike.querySelector('output[data-for="nframes"]');
    const rReact = labDespike.querySelector('[data-read="snr_react"]');
    const rCold = labDespike.querySelector('[data-read="snr_cold"]');
    const resetBtn = labDespike.querySelector('.sp-reset-btn');

    function calcSnr(sRate, distM, nFrames, fRet) {
      const sig = (sRate / (4 * Math.PI * Math.pow(distM * 100, 2))) * 4.0 * 0.05 * 0.004 * fRet;
      const bg = 0.60 * fRet;
      return (nFrames * sig) / Math.sqrt(Math.max(1e-24, nFrames * (bg + sig)));
    }
    function drawDespike() {
      const d = Number(inpD.value), n = Number(inpN.value);
      outD.textContent = d >= 1000 ? (d / 1000).toFixed(1) + ' km' : d + ' m';
      outN.textContent = n.toLocaleString() + ' frames';
      const snrR_raw = calcSnr(3e15, d, n, 1.0);
      const snrR_qa = calcSnr(3e15, d, n, 0.35);
      const snrR_rgb = calcSnr(3e15, d, n, 0.03);
      const snrC = calcSnr(1e6, d, n, 1.0);
      rReact.textContent = snrR_qa.toFixed(1) + 'σ';
      rCold.textContent = snrC.toExponential(1) + 'σ';

      const { ctx, W, H } = prepCanvas(cv, 250);
      ctx.fillStyle = '#F5F2EA'; ctx.fillRect(0, 0, W, H);
      const items = [
        { lbl: '50 kW reactor · Raw L0 (100%)', val: snrR_raw, col: '#315B78' },
        { lbl: '50 kW reactor · L1C QA mask (35%)', val: snrR_qa, col: '#356650' },
        { lbl: '50 kW reactor · 3×3 median RGB (3%)', val: snrR_rgb, col: '#8A6228' },
        { lbl: 'Cold passive payload · Raw L0', val: snrC, col: '#A33D32' },
      ];
      const padL = W < 480 ? 14 : 230, padR = 64, padT = 24, rowH = (H - 44) / items.length;
      const barMaxW = W - padL - padR;
      const logMin = -7, logMax = 3;
      const x5 = padL + ((Math.log10(5) - logMin) / (logMax - logMin)) * barMaxW;
      ctx.strokeStyle = '#202226'; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x5, 16); ctx.lineTo(x5, H - 16); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '11px Inter, sans-serif'; ctx.fillStyle = '#202226'; ctx.textAlign = 'center';
      ctx.fillText('5σ', x5, 12);

      items.forEach((it, i) => {
        const y = padT + i * rowH;
        const lv = Math.max(logMin, Math.min(logMax, Math.log10(Math.max(it.val, 1e-8))));
        const bw = Math.max(4, ((lv - logMin) / (logMax - logMin)) * barMaxW);
        if (W < 480) {
          ctx.textAlign = 'left'; ctx.fillStyle = '#202226'; ctx.fillText(it.lbl, padL, y + 11);
          ctx.fillStyle = it.col; ctx.fillRect(padL, y + 16, bw, 14);
          ctx.fillStyle = '#62666B'; ctx.fillText(it.val >= 0.1 ? it.val.toFixed(1) + 'σ' : it.val.toExponential(0) + 'σ', padL + bw + 6, y + 27);
        } else {
          ctx.textAlign = 'right'; ctx.fillStyle = '#202226'; ctx.fillText(it.lbl, padL - 12, y + 20);
          ctx.fillStyle = it.col; ctx.fillRect(padL, y + 8, bw, 18);
          ctx.textAlign = 'left'; ctx.fillStyle = '#62666B';
          ctx.fillText(it.val >= 0.1 ? it.val.toFixed(1) + 'σ' : it.val.toExponential(0) + 'σ', padL + bw + 8, y + 21);
        }
      });
    }
    inpD.addEventListener('input', drawDespike);
    inpN.addEventListener('input', drawDespike);
    resetBtn.addEventListener('click', () => { inpD.value = 2000; inpN.value = 100; drawDespike(); });
    window.addEventListener('resize', drawDespike);
    drawDespike();
  }

  // 3. CHAPTER V: THE DISHONEST ENSEMBLE LAB
  const labEns = document.getElementById('sp-lab-ensemble');
  if (labEns) {
    const cv = labEns.querySelector('canvas');
    const inpN = labEns.querySelector('input[name="nrep"]');
    const inpInd = labEns.querySelector('input[name="indep"]');
    const outN = labEns.querySelector('output[data-for="nrep"]');
    const outInd = labEns.querySelector('output[data-for="indep"]');
    const rNaive = labEns.querySelector('[data-read="naive"]');
    const rHonest = labEns.querySelector('[data-read="honest"]');
    const resetBtn = labEns.querySelector('.sp-reset-btn');

    function drawEns() {
      const N = Number(inpN.value);
      const ind = Number(inpInd.value) / 100.0;
      outN.textContent = N + ' articles';
      outInd.textContent = Math.round(ind * 100) + '%';
      const p0 = 0.05, o0 = p0 / (1 - p0), lr = 3.0;
      const pNaive = (o0 * Math.pow(lr, N)) / (1 + o0 * Math.pow(lr, N)) * 100;
      const nEff = 1 + ind * (N - 1);
      const pHon = (o0 * Math.pow(lr, nEff)) / (1 + o0 * Math.pow(lr, nEff)) * 100;
      rNaive.textContent = pNaive.toFixed(1) + '%';
      rHonest.textContent = pHon.toFixed(1) + '%';

      const { ctx, W, H } = prepCanvas(cv, 240);
      ctx.fillStyle = '#F5F2EA'; ctx.fillRect(0, 0, W, H);
      const padL = 46, padR = 20, padT = 24, padB = 34;
      const pw = W - padL - padR, ph = H - padT - padB;
      ctx.strokeStyle = '#D7D4CC';
      [0, 50, 100].forEach(pct => {
        const y = padT + ph - (pct / 100) * ph;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
        ctx.font = '11px Inter, sans-serif'; ctx.fillStyle = '#62666B'; ctx.textAlign = 'right';
        ctx.fillText(pct + '%', padL - 6, y + 4);
      });
      function curve(isNaive, col) {
        ctx.beginPath();
        for (let k = 1; k <= 15; k++) {
          const ne = isNaive ? k : 1 + ind * (k - 1);
          const pk = (o0 * Math.pow(lr, ne)) / (1 + o0 * Math.pow(lr, ne)) * 100;
          const x = padL + ((k - 1) / 14) * pw;
          const y = padT + ph - (pk / 100) * ph;
          if (k === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
      }
      curve(true, '#A33D32');
      curve(false, '#315B78');
      const xSel = padL + ((N - 1) / 14) * pw;
      ctx.strokeStyle = '#202226'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(xSel, padT); ctx.lineTo(xSel, padT + ph); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '11px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = '#A33D32'; ctx.fillText('━ Naive independent', padL + 8, padT + 14);
      ctx.fillStyle = '#315B78'; ctx.fillText('━ Provenance-adjusted', padL + 8, padT + 30);
    }
    inpN.addEventListener('input', drawEns);
    inpInd.addEventListener('input', drawEns);
    resetBtn.addEventListener('click', () => { inpN.value = 10; inpInd.value = 0; drawEns(); });
    window.addEventListener('resize', drawEns);
    drawEns();
  }
})();
