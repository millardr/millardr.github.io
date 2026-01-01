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
