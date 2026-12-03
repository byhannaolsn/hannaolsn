/* Bakom kameran – in-animationer (samma som porträttsidan).
   Element med data-reveal tonar in när de syns. Vid minskad rörelse görs inget. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('has-reveal');

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { threshold: .2 });

  const observe = () => document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe);
  else observe();
})();
