/* Orbital Atlas controller: pauses off-screen embedded WebGL/Canvas iframes via
   IntersectionObserver so multiple GPU simulations never consume resources simultaneously. */
(() => {
  'use strict';
  if (typeof IntersectionObserver === 'undefined') return;
  const frames = document.querySelectorAll('.atlas-sim iframe');
  if (!frames.length) return;

  const sendState = (iframe, paused) => {
    try {
      iframe.contentWindow.postMessage({ type: 'sim-pause', paused }, '*');
    } catch (_) {}
  };

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      sendState(entry.target, !entry.isIntersecting);
    }
  }, { rootMargin: '120px 0px', threshold: 0.05 });

  frames.forEach((f) => {
    io.observe(f);
    f.addEventListener('load', () => {
      const r = f.getBoundingClientRect();
      const visible = r.bottom > -120 && r.top < window.innerHeight + 120;
      sendState(f, !visible);
    });
  });
})();

/* Phones: a simulation that captures every swipe is a scroll trap, and a million-point WebGL scene
   should not start by itself on a battery. Figures marked data-gate stay a poster until tapped, and give
   the page back with "Done". Desktop is unchanged. Other figures are not touched. */
(() => {
  'use strict';
  const figs = document.querySelectorAll('.atlas-sim[data-gate]');
  if (!figs.length) return;
  const phone = window.matchMedia('(max-width: 760px), (pointer: coarse)');
  figs.forEach((fig) => {
    const f = fig.querySelector('iframe[data-src]');
    if (!f) return;
    const load = () => { if (!f.getAttribute('src')) f.setAttribute('src', f.dataset.src); };
    if (!phone.matches) { load(); return; }
    const stage = document.createElement('div');
    stage.className = 'sim-stage';
    f.parentNode.insertBefore(stage, f);
    stage.append(f);
    const poster = document.createElement('div');
    poster.className = 'sim-poster';
    const title = fig.querySelector('.atlas-sim-head .t');
    poster.innerHTML = '<span class="k"></span><button type="button" class="sim-start">Tap to run the simulation</button><small>Loads on tap, to spare your battery and data. Drag to turn it; “Done” returns the page to scrolling.</small>';
    poster.querySelector('.k').textContent = title ? title.textContent : '';
    stage.append(poster);
    const done = document.createElement('button');
    done.type = 'button'; done.className = 'sim-done'; done.textContent = 'Done · back to reading'; done.hidden = true;
    stage.after(done);
    fig.classList.add('gated');
    poster.querySelector('button').addEventListener('click', () => {
      load(); fig.classList.remove('gated'); fig.classList.add('live'); poster.hidden = true; done.hidden = false;
    });
    done.addEventListener('click', () => {
      try { f.contentWindow.postMessage({ type: 'sim-pause', paused: true }, '*'); } catch (_) { /* ignore */ }
      fig.classList.add('gated'); fig.classList.remove('live'); done.hidden = true;
      fig.scrollIntoView({ block: 'start', behavior: 'smooth' });
      const again = poster; again.hidden = false;
      again.querySelector('button').textContent = 'Tap to use the simulation again';
    });
  });
})();
