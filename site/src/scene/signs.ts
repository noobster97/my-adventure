// Shop signs, painted on canvases with lettering picked for each trade. The fonts load only with the 3D street.
import * as THREE from 'three';
import { night } from './kit';
import shrikhand from '@fontsource/shrikhand/files/shrikhand-latin-400-normal.woff2?url';
import bungee from '@fontsource/bungee/files/bungee-latin-400-normal.woff2?url';
import berkshire from '@fontsource/berkshire-swash/files/berkshire-swash-latin-400-normal.woff2?url';
import dmserif from '@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2?url';
import abril from '@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2?url';
import rubik from '@fontsource/rubik-mono-one/files/rubik-mono-one-latin-400-normal.woff2?url';

const FACES: Record<string, string> = { Shrikhand: shrikhand, Bungee: bungee, Berkshire: berkshire, 'DM Serif': dmserif, Abril: abril, 'Rubik Mono': rubik };
export const loadFonts = () => Promise.all([
  ...Object.entries(FACES).map(async ([n, u]) => { try { document.fonts.add(await new FontFace(n, `url(${u})`).load()); } catch { /* the fallback font is fine */ } }),
  document.fonts.load('900 40px "Overpass Variable"').catch(() => {}),
]);

export interface SignSpec { text: string; sub?: string; font: string; weight?: number; bg: string; fg: string; edge?: string; subFg?: string; letters?: string[]; shadow?: string }
const PX = 190; // canvas pixels per metre of sign
export function drawSign(cv: HTMLCanvasElement, w: number, h: number, s: SignSpec) {
  const W = (cv.width = Math.round(w * PX)), H = (cv.height = Math.round(h * PX)), c = cv.getContext('2d')!;
  c.fillStyle = s.bg; c.fillRect(0, 0, W, H);
  if (s.edge) { c.strokeStyle = s.edge; c.lineWidth = H * 0.045; c.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14); }
  const main = s.sub ? H * 0.52 : H * 0.62, font = (px: number) => `${s.weight ?? 400} ${px}px "${s.font}", "Overpass Variable", sans-serif`;
  c.font = font(main); const room = W - H * 0.5, wide = c.measureText(s.text).width, px = Math.min(main, (main * room) / wide);
  c.font = font(px); c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  const m = c.measureText(s.text), cy = s.sub ? H * 0.42 : H * 0.5, y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  if (s.letters) { // one colour per letter
    c.textAlign = 'left'; let x = W / 2 - m.width / 2, i = 0;
    for (const ch of s.text) { c.fillStyle = s.letters[ch === ' ' ? 0 : i++ % s.letters.length]; c.fillText(ch, x, y); x += c.measureText(ch).width; }
    c.textAlign = 'center';
  } else {
    if (s.shadow) { c.fillStyle = s.shadow; c.fillText(s.text, W / 2 + px * 0.05, y + px * 0.05); }
    c.fillStyle = s.fg; c.fillText(s.text, W / 2, y);
  }
  if (s.sub) { c.fillStyle = s.subFg ?? s.fg; c.font = `700 ${H * 0.17}px "Overpass Variable", sans-serif`; c.fillText(s.sub, W / 2, H * 0.845); }
}
function signMaterial(cv: HTMLCanvasElement) {
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: '#fff' });
  mat.onBeforeCompile = (s) => { s.uniforms.uNight = night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = texture2D(emissiveMap, vEmissiveMapUv).rgb * (0.12 + 0.8 * uNight);'); };
  return mat;
}
export interface Sign { mesh: THREE.Mesh; set(s: SignSpec): void }
export function makeSign(w: number, h: number, spec: SignSpec, d = 0.16): Sign {
  const cv = document.createElement('canvas'); drawSign(cv, w, h, spec);
  const face = signMaterial(cv), side = new THREE.MeshLambertMaterial({ color: spec.edge ?? spec.bg });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, face, face]);
  mesh.castShadow = true;
  return { mesh, set(s) { drawSign(cv, w, h, s); face.map!.dispose(); face.map!.needsUpdate = true; side.color.set(s.edge ?? s.bg); } };
}
/** A tall sign that sticks out from the wall, letters stacked, readable from both ends of the street. */
export function makeBlade(text: string, bg: string, fg: string, font = 'Overpass Variable', weight = 900) {
  const w = 0.72, h = Math.min(3, 0.34 + text.length * 0.44), cv = document.createElement('canvas'), W = (cv.width = Math.round(w * PX)), H = (cv.height = Math.round(h * PX)), c = cv.getContext('2d')!;
  c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(9, 9, W - 18, H - 18);
  const step = (H - 40) / text.length; c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${Math.min(step * 0.98, W * 0.74)}px "${font}", sans-serif`;
  [...text].forEach((ch, i) => c.fillText(ch, W / 2, 24 + step * (i + 0.5)));
  const face = signMaterial(cv), side = new THREE.MeshLambertMaterial({ color: bg });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, w), [face, face, side, side, side, side]); mesh.castShadow = true; return mesh;
}
