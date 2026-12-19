// Site-wide motion: elements with [data-reveal] ease in when they enter the viewport; [data-count] numbers count up;
// [data-live] gets the "live" class while hovered, focused, or once seen on touch screens. All off under reduced motion.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (!reduce) root.classList.add('motion');
const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue; const el = en.target as HTMLElement; io.unobserve(el);
    el.classList.add('in');
    el.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
    if (matchMedia('(hover: none)').matches) el.querySelectorAll<HTMLElement>('[data-live]').forEach((x, i) => setTimeout(() => x.classList.add('live'), 200 + i * 140));
  }
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => (reduce ? el.classList.add('in') : io.observe(el)));
function countUp(el: HTMLElement) {
  if (reduce || el.dataset.counted) return; el.dataset.counted = '1';
  const end = Number(el.dataset.count), t0 = performance.now(), dur = 900;
  const step = (t: number) => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; el.textContent = Math.round(end * e).toLocaleString('en-MY'); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
document.querySelectorAll<HTMLElement>('[data-live]').forEach((el) => {
  const on = () => el.classList.add('live'), off = () => { if (!matchMedia('(hover: none)').matches) el.classList.remove('live'); };
  el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off); el.addEventListener('focusin', on); el.addEventListener('focusout', off);
});
