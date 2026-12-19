// Decides whether a device gets the live instrument, and at what quality. Anything doubtful keeps the still image.
export type Tier = 'full' | 'lite';
export function chooseTier(): Tier | null {
  const q = new URLSearchParams(location.search).get('scene');
  if (q === 'off') return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && q !== 'full' && q !== 'lite') return null;
  const conn = (navigator as any).connection;
  if (conn?.saveData) return null;
  let renderer = '';
  try {
    const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info'); renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { return null; }
  if (q === 'full' || q === 'lite') return q;
  // No GPU (3D drawn on the processor): keep the still image, the page stays fast.
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return null;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4, mem = (navigator as any).deviceMemory || 8;
  return coarse || cores <= 4 || mem <= 4 ? 'lite' : 'full';
}
