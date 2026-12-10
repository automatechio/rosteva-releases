/* Optional presentation-only progressive enhancement. No app.js overrides. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = document.querySelectorAll('.section-header, .feature-row, .feature-card, .founder-card, .trial-card, .faq-item, .final-cta-card');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('v-enter');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.15 });
  items.forEach((item) => observer.observe(item));
})();
/* Keep the floating support button off visible interactive content on mobile. */
(() => {
  const floating = document.querySelector('.floating-wa');
  if (!floating) return;
  const narrow = window.matchMedia('(max-width: 900px)');
  let pending = false;
  const update = () => {
    pending = false;
    if (!narrow.matches || floating.matches(':focus-within')) { floating.classList.remove('is-obstructing'); return; }
    const r = floating.querySelector('.wa-circle').getBoundingClientRect();
    if (!r.width) return;
    const candidates = document.querySelectorAll('main a, main button, main summary, main video, footer a');
    const overlap = Array.from(candidates).some(el => {
      const b = el.getBoundingClientRect();
      return b.width && b.height && b.left < r.right + 4 && b.right > r.left - 4 && b.top < r.bottom + 4 && b.bottom > r.top - 4;
    });
    floating.classList.toggle('is-obstructing', overlap);
  };
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  document.addEventListener('click', schedule, true);
  floating.addEventListener('focusout', schedule);
  if ('requestIdleCallback' in window) {
    requestIdleCallback(schedule, { timeout: 600 });
  } else {
    setTimeout(schedule, 120);
  }
})();
