// Decides whether a device gets the live instrument, and at what quality. Anything doubtful keeps the still image.
export type Tier = 'full' | 'lite';
export function chooseTier(): Tier | null {
  const q = new URLSearchParams(location.search).get('scene');
  if (q === 'off') return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && q !== 'full' && q !== 'lite') return null;
  const conn = (navigator as any).connection;
  if (conn?.saveData) return null;
  try { const c = document.createElement('canvas'); if (!c.getContext('webgl2')) return null; } catch { return null; }
  if (q === 'full' || q === 'lite') return q;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4, mem = (navigator as any).deviceMemory || 8;
  return coarse || cores <= 4 || mem <= 4 ? 'lite' : 'full';
}
