// Tiny loader (no three.js here): picks a tier, then loads the scene only when the figure is near the viewport.
import { chooseTier } from './capability';
export function bootScenes() {
  const figs = document.querySelectorAll<HTMLElement>('figure[data-scene="ready"]');
  if (!figs.length) return;
  const tier = chooseTier(); if (!tier) return;
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue; io.unobserve(en.target);
      const fig = en.target as HTMLElement; fig.dataset.scene = 'loading';
      const go = () => import('./stage').then((m) => m.mountStage(fig, tier)).catch((err) => { fig.dataset.scene = 'failed'; if (import.meta.env.DEV) console.warn('Scene failed, keeping the still image.', err); });
      // Start after the page has settled so the 3D never competes with first paint.
      'requestIdleCallback' in window ? (window as any).requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300);
    }
  }, { rootMargin: '200px' });
  figs.forEach((f) => io.observe(f));
}
