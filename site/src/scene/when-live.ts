// Runs fn once the instrument in this figure is live (and immediately if it already is). Pages use it to send events.
export function whenLive(fig: HTMLElement, fn: () => void) {
  if (fig.dataset.scene === 'live') return fn();
  const mo = new MutationObserver(() => { if (fig.dataset.scene === 'live') { mo.disconnect(); fn(); } });
  mo.observe(fig, { attributes: true, attributeFilter: ['data-scene'] });
}
