/* Front page: the Fifth Miss, live. Zero dependencies.
   Two accounts of one empty search. If every pass is an independent chance, belief in "it is there" collapses geometrically.
   If the sensor can be persistently blind (wrong soil, acoustic shadow, bad calibration) belief stops at a floor f/(1+f).
   Even prior odds throughout; this is a toy model, not a sensor specification. */
(() => {
  'use strict';
  const root = document.querySelector('[data-miss]');
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  const state = { n: 5, d: 0.8, f: 0.2 };
  const post = (L) => L / (1 + L);
  const indep = (n, d, f) => post(Math.pow(1 - (1 - f) * d, n));          // each pass: fresh chance (blindness is a per-pass event)
  const blind = (n, d, f) => post(f + (1 - f) * Math.pow(1 - d, n));      // blindness persists across passes
  const pct = (p) => (p < 0.001 ? '<0.1' : (p * 100).toFixed(p < 0.1 ? 1 : 0)) + '%';

  root.innerHTML = `
    <div class="hm-miss-ui">
      <label>Empty passes so far <output data-o="n"></output><input type="range" min="0" max="12" step="1" data-k="n"></label>
      <label>Chance the sensor sees it when it works <output data-o="d"></output><input type="range" min="50" max="99" step="1" data-k="d"></label>
      <label>Chance the sensor is persistently blind <output data-o="f"></output><input type="range" min="0" max="50" step="1" data-k="f"></label>
    </div>
    <svg class="hm-miss-chart" viewBox="0 0 560 330" role="img" aria-label="Belief that the object is present after repeated empty searches, under two models"></svg>
    <div class="hm-miss-read" aria-live="polite">
      <div><span class="k">If every pass is an independent chance</span><b data-r="a"></b></div>
      <div class="acc"><span class="k">If the sensor can be blind on every pass</span><b data-r="b"></b></div>
    </div>`;

  const svg = root.querySelector('svg');
  let W = 560, H = 330, L = 44, R = 150, T = 18, B = 40, pw = 0, ph = 0, X = null, Y = null, narrow = false;
  function layout() {                                   // size the chart to its real pixel width, so labels stay a readable size on a phone
    W = Math.max(260, Math.round(svg.getBoundingClientRect().width || 560));
    narrow = W < 520;
    H = Math.round(W * (narrow ? 0.82 : 0.59));
    R = narrow ? 14 : 150; L = narrow ? 40 : 44; B = 44;
    pw = W - L - R; ph = H - T - B;
    X = (n) => L + pw * n / 12;
    Y = (p) => T + ph * (1 - p / 0.55);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }
  const el = (tag, attrs, txt) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (txt != null) e.textContent = txt;
    return e;
  };

  function draw() {
    const { n, d, f } = state;
    layout();
    svg.textContent = '';
    for (const p of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) {
      svg.append(el('line', { x1: L, x2: L + pw, y1: Y(p), y2: Y(p), class: 'g' }));
      svg.append(el('text', { x: L - 8, y: Y(p) + 4, 'text-anchor': 'end', class: 'm' }, Math.round(p * 100) + '%'));
    }
    for (let i = 0; i <= 12; i += 2) svg.append(el('text', { x: X(i), y: H - 18, 'text-anchor': 'middle', class: 'm' }, i));
    svg.append(el('text', { x: L + pw / 2, y: H - 2, 'text-anchor': 'middle', class: 'm' }, 'consecutive passes that found nothing'));
    const floor = f / (1 + f);
    svg.append(el('line', { x1: L, x2: L + pw, y1: Y(floor), y2: Y(floor), class: 'a dash' }));
    const pts = (fn) => Array.from({ length: 13 }, (_, i) => X(i).toFixed(1) + ',' + Y(fn(i, d, f)).toFixed(1)).join(' ');
    svg.append(el('polyline', { points: pts(indep), class: 'ink line' }));
    svg.append(el('polyline', { points: pts(blind), class: 'a line' }));
    svg.append(el('line', { x1: X(n), x2: X(n), y1: T, y2: T + ph, class: 'mk' }));
    svg.append(el('circle', { cx: X(n), cy: Y(indep(n, d, f)), r: 5.5, class: 'ink dot' }));
    svg.append(el('circle', { cx: X(n), cy: Y(blind(n, d, f)), r: 5.5, class: 'a dot' }));
    if (narrow) {
      svg.append(el('text', { x: L + pw - 2, y: Y(blind(12, d, f)) - 8, 'text-anchor': 'end', class: 'a lab' }, 'Blind on every pass'));
      svg.append(el('text', { x: L + pw - 2, y: Y(indep(12, d, f)) - 10, 'text-anchor': 'end', class: 'ink lab' }, 'Independent chances'));
    } else {
      svg.append(el('text', { x: L + pw + 12, y: Y(blind(12, d, f)) - 2, class: 'a lab' }, 'Blind'));
      svg.append(el('text', { x: L + pw + 12, y: Y(blind(12, d, f)) + 14, class: 'a lab' }, 'on every pass'));
      svg.append(el('text', { x: L + pw + 12, y: Y(indep(12, d, f)) - 18, class: 'ink lab' }, 'Independent'));
      svg.append(el('text', { x: L + pw + 12, y: Y(indep(12, d, f)) - 2, class: 'ink lab' }, 'chances'));
    }
    root.querySelector('[data-r=a]').textContent = pct(indep(n, d, f));
    root.querySelector('[data-r=b]').textContent = pct(blind(n, d, f));
    root.querySelector('[data-o=n]').textContent = n;
    root.querySelector('[data-o=d]').textContent = Math.round(d * 100) + '%';
    root.querySelector('[data-o=f]').textContent = Math.round(f * 100) + '%';
  }

  root.querySelectorAll('input[data-k]').forEach((inp) => {
    const k = inp.dataset.k;
    inp.value = k === 'n' ? state.n : Math.round(state[k] * 100);
    inp.addEventListener('input', () => {
      state[k] = k === 'n' ? +inp.value : +inp.value / 100;
      draw();
    });
  });
  draw();
  let lastW = svg.getBoundingClientRect().width;
  if ('ResizeObserver' in window) new ResizeObserver(() => { const w = svg.getBoundingClientRect().width; if (Math.abs(w - lastW) > 1) { lastW = w; draw(); } }).observe(root);
})();
