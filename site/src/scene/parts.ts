// What an order looks like in the street. Every item on the menu puts something real on the visitor's shop: a website
// is a billboard on the roof, an app is a phone taller than a person, care is the guard's booth. Business systems are
// extra floors (see buildFloor in shops.ts).
import * as THREE from 'three';
import { Kit, shape } from './kit';
import { makeSign } from './signs';

export interface Part { x: number; y: number; z: number; /** Stands on the roof, so it rises with new floors. */ roof?: boolean; make(k: Kit, accent: string, n: number): THREE.Object3D[] | void }
const INK = '#1d2329', lit = (c: string, gi = 0.8) => ({ glow: c, gi });

/** A web page as a rooftop billboard, facing the street. Its feet are at y = 0. */
function page(k: Kit, w: number, h: number, accent: string, y = 0.7, x = 0, z = 0) {
  for (const d of [-1, 1]) { k.box(0.12, y + 0.3, 0.12, x + d * w * 0.34, 0, z - 0.14, INK); k.tube([[x + d * w * 0.34, 0.05, z - 1.3], [x + d * w * 0.34, y + h * 0.5, z - 0.16]], 0.045, INK, { seg: 2 }); }
  k.box(w, h, 0.16, x, y, z, INK); k.box(w - 0.14, h - 0.46, 0.05, x, y + 0.07, z + 0.09, '#ffffff', lit('#ffffff', 0.75)); const t = y + h - 0.2, f = z + 0.1;
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => k.ball(0.065, x - w / 2 + 0.22 + i * 0.2, t, f, c, { d: 1, ...lit(c) })); k.box(w * 0.5, 0.15, 0.03, x + 0.12, t - 0.075, f, '#4a535c', lit('#4a535c'));
  const q = z + 0.13, L = x - w / 2 + 0.24, top = y + h - 0.58, iw = w - 0.48, ih = (h - 0.7) * 0.5;
  k.box(iw, ih, 0.03, x, top - ih, q, accent, lit(accent)); k.box(iw * 0.46, 0.16, 0.03, L + iw * 0.29, top - ih * 0.46, q + 0.02, '#ffffff', lit('#ffffff')); k.box(iw * 0.22, 0.17, 0.03, L + iw * 0.17, top - ih * 0.86, q + 0.02, '#ffd21f', lit('#ffd21f'));
  for (let i = 0; i < 3; i++) { const cw = iw / 3 - 0.09, cx = L + (iw / 3) * (i + 0.5), ch = (h - 0.7) * 0.32; k.box(cw, ch, 0.03, cx, top - ih - ch - 0.13, q, ['#cfe3f2', '#ffe3a8', '#d8efcf'][i], lit(['#cfe3f2', '#ffe3a8', '#d8efcf'][i])); }
}
const slab = (w: number, h: number, r: number) => { const s = new THREE.Shape(), a = w / 2; s.moveTo(-a + r, 0); s.lineTo(a - r, 0); s.absarc(a - r, r, r, -Math.PI / 2, 0, false); s.lineTo(a, h - r); s.absarc(a - r, h - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, h); s.absarc(-a + r, h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, r); s.absarc(-a + r, r, r, Math.PI, Math.PI * 1.5, false); return s; };
function phone(k: Kit, h: number, accent: string, body: string, qr = false) {
  const w = h * 0.5, r = h * 0.075; k.cut(slab(w, h, r), 0.2, 0, 0.03, -0.1, body, { seg: 8 }); k.at(0, h * 0.035, 0, () => k.cut(slab(w * 0.89, h * 0.945, r * 0.75), 0.02, 0, 0.03, 0.095, '#eaf4ff', { seg: 8, ...lit('#eaf4ff', 0.9) }));
  k.box(w * 0.3, h * 0.026, 0.02, 0, h * 0.945, 0.115, body); k.box(w * 0.89, h * 0.16, 0.02, 0, h * 0.77, 0.112, accent, lit(accent)); k.box(w * 0.5, h * 0.035, 0.02, -w * 0.12, h * 0.83, 0.13, '#ffffff', lit('#ffffff'));
  if (qr) { const n = 9, s = (w * 0.68) / n, o = -w * 0.34 + s / 2; k.box(w * 0.78, w * 0.78, 0.02, 0, h * 0.27, 0.112, '#ffffff', lit('#ffffff')); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = (a: number, b: number) => i >= a && i < a + 3 && j >= b && j < b + 3, eye = c(0, 0) || c(0, 6) || c(6, 6); if (eye ? !((i % 6 === 1 || i === 7) && (j % 6 === 1 || j === 7)) : (i * 7 + j * 5 + i * j) % 3 === 0) k.box(s, s, 0.02, o + i * s, h * 0.27 + w * 0.05 + j * s, 0.128, INK); } }
  else ['#e5386d', '#ffb703', '#17a35a', '#1481ba', '#7a5ac8', '#ff7a1a', '#16a3b8', '#c4161c', '#5b7fa6'].forEach((c, i) => k.at((i % 3 - 1) * w * 0.27, h * (0.56 - Math.floor(i / 3) * 0.17), 0, () => k.cut(slab(w * 0.2, w * 0.2, w * 0.045), 0.03, 0, 0, 0.11, c, { seg: 4, ...lit(c) })));
  k.box(w * 0.84, h * 0.1, 0.02, 0, h * 0.06, 0.112, '#ffffff', lit('#ffffff'));
}
/** Pondok pengawal: the guard's booth at the gate. */
function booth(k: Kit, pro: boolean) {
  const G = '#0e7a4b'; k.box(1.5, 0.14, 1.4, 0, 0, 0, '#d9d2c2'); k.box(1.3, 0.95, 1.2, 0, 0.14, 0, '#fffaf0', { foot: 0.15 }); k.box(1.32, 0.16, 1.22, 0, 0.85, 0, G); for (const x of [-0.6, 0.6]) for (const z of [-0.55, 0.55]) k.box(0.1, 1.2, 0.1, x, 1, z, '#fffaf0'); k.box(1.1, 1, 0.05, 0, 1.05, -0.5, '#ffe9b8', lit('#ffd98a', 1));
  k.cone(1.25, 0.62, 0, 2.18, 0, '#b4532f', { seg: 4, ry: Math.PI / 4 }); k.box(1.7, 0.08, 1.6, 0, 2.14, 0, '#fffaf0');
  k.ball(0.16, 0.05, 1.62, -0.1, '#a8704a', { d: 2 }); k.cyl(0.18, 0.16, 0.12, 0.05, 1.7, -0.1, '#1f3a5f', { seg: 14 }); k.box(0.2, 0.03, 0.14, 0.05, 1.7, 0.07, '#1f3a5f'); k.cyl(0.2, 0.22, 0.4, 0.05, 1.05, -0.1, '#7fb0dc', { seg: 12 });
  const S = shape([[0, 0], [0.34, 0.24], [0.4, 0.78], [0, 0.92], [-0.4, 0.78], [-0.34, 0.24]]); k.cut(S, 0.07, 0, 0.08, 0.6, '#17a35a', lit('#17c468', 0.7)); k.box(0.1, 0.34, 0.04, 0.05, 0.36, 0.68, '#ffffff', { rz: -0.7, ...lit('#ffffff') }); k.box(0.1, 0.2, 0.04, -0.16, 0.42, 0.68, '#ffffff', { rz: 0.7, ...lit('#ffffff') });
  if (pro) { k.cyl(0.13, 0.16, 0.22, 0, 2.78, 0, '#2f8bff', { seg: 14, ...lit('#4aa0ff', 1.8) }); for (let i = 0; i < 7; i++) k.box(0.3, 0.1, 0.1, 0.95 + i * 0.3, 0.98, 0.4, i % 2 ? '#ffffff' : '#e3262e', lit(i % 2 ? '#ffffff' : '#e3262e', 0.3)); k.box(0.16, 1.05, 0.16, 0.85, 0, 0.4, '#e3262e'); }
}
const board = (text: string, w: number, h: number, bg: string, fg: string, edge = '#ffffff') => makeSign(w, h, { text, font: 'Overpass Variable', weight: 850, bg, fg, edge }, 0.08).mesh;

const ROOF = { x: 0, y: 1.25, z: -1.1, roof: true }, SIDE = { x: -4.55, y: 0, z: 1.2 }, GATE = { x: -7.3, y: 0, z: 1.3 };
export const PARTS: Record<string, Part> = {
  'web-landing': { ...ROOF, make: (k, a) => page(k, 3.1, 1.9, a) },
  'web-business': { ...ROOF, make: (k, a) => page(k, 4.3, 2.7, a) },
  'web-cms': { ...ROOF, make(k, a) { page(k, 4.5, 2.8, a); k.at(2.15, 0.9, 0.42, () => { k.add(new THREE.CylinderGeometry(0.17, 0.17, 2.3, 6).translate(0, 1.5, 0), 0, 0, 0, '#ffb703', { rz: -0.42, ...lit('#ffb703', 0.4) }); k.add(new THREE.ConeGeometry(0.17, 0.4, 6).rotateX(Math.PI).translate(0, 0.15, 0), 0, 0, 0, '#f3d9ae', { rz: -0.42 }); k.add(new THREE.CylinderGeometry(0.175, 0.175, 0.3, 6).translate(0, 2.78, 0), 0, 0, 0, '#e5386d', { rz: -0.42 }); }); } },
  'mob-pwa': { ...SIDE, make: (k, a) => phone(k, 3.1, a, INK) },
  'mob-app': { ...SIDE, make(k, a) { k.at(0.45, 0, 0.2, () => phone(k, 3.5, a, INK), 0.12); k.at(-1.15, 0, -0.5, () => phone(k, 3, a, '#f4f1ea'), 0.3); } },
  'mob-pro': { ...SIDE, make(k, a) { k.at(0.45, 0, 0.2, () => phone(k, 3.9, a, INK, true), 0.12); k.at(-1.25, 0, -0.5, () => phone(k, 3.2, a, '#f4f1ea'), 0.3); } },
  'care-basic': { ...GATE, make: (k) => booth(k, false) }, 'care-pro': { ...GATE, make: (k) => booth(k, true) },
  'care-hourly': { ...GATE, x: -6.8, make(k) { k.box(1.1, 0.5, 0.5, 0, 0, 0.4, '#e3262e'); k.box(1.14, 0.1, 0.54, 0, 0.5, 0.4, '#b3161d'); k.tube([[-0.25, 0.6, 0.4], [-0.25, 0.78, 0.4], [0.25, 0.78, 0.4], [0.25, 0.6, 0.4]], 0.035, INK, { seg: 14 }); for (const x of [-0.3, 0.3]) k.box(0.08, 3.1, 0.08, x, 0, -0.4, '#c98d4b', { rx: -0.14 }); for (let i = 0; i < 8; i++) k.box(0.6, 0.06, 0.06, 0, 0.3 + i * 0.36, -0.44 - i * 0.05, '#c98d4b'); } },
  'addon-payment': { x: 1.65, y: 0, z: 2.35, make(k) { k.cyl(0.26, 0.3, 0.06, 0, 0, 0, INK, { seg: 20 }); k.cyl(0.035, 0.035, 0.75, 0, 0.05, 0, INK, { seg: 8 }); k.at(0, 0.75, 0, () => { k.cut(slab(0.78, 1.08, 0.08), 0.06, 0, 0, -0.03, '#e5386d', { seg: 5, ...lit('#e5386d', 0.4) }); k.box(0.62, 0.62, 0.02, 0, 0.1, 0.04, '#ffffff', lit('#ffffff')); const s = 0.075; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i < 2 && j < 2) || (i < 2 && j > 4) || (i > 4 && j > 4) || (i * 5 + j * 3 + i * j) % 3 === 0) k.box(s, s, 0.02, (i - 3) * s, 0.15 + j * s, 0.055, INK); k.box(0.46, 0.09, 0.02, 0, 0.85, 0.04, '#ffffff', lit('#ffffff')); }); } },
  'addon-ai': { x: -1.95, y: 0, z: 2.4, make(k) { const B = '#f4f7fa', V = '#5b3fd6'; for (const d of [-1, 1]) { k.box(0.16, 0.24, 0.22, d * 0.15, 0, 0.02, V); k.tube([[d * 0.33, 0.72, 0], [d * 0.47, 0.58, 0.05], [d * 0.44, 0.4, 0.14]], 0.05, V, { seg: 8, sides: 8 }); k.ball(0.075, d * 0.44, 0.37, 0.16, B, { d: 2 }); } k.add(new THREE.CapsuleGeometry(0.29, 0.22, 8, 22), 0, 0.58, 0, B); k.ball(0.075, 0, 0.62, 0.27, '#19d694', { d: 2, ...lit('#19d694', 1.4) }); k.at(0, 0.98, 0, () => { k.cut(slab(0.8, 0.56, 0.18), 0.42, 0, 0, -0.21, B, { seg: 8 }); k.at(0, 0.08, 0, () => k.cut(slab(0.66, 0.4, 0.13), 0.02, 0, 0, 0.205, '#14202c', { seg: 8 })); for (const d of [-1, 1]) k.ball(0.062, d * 0.15, 0.31, 0.225, '#7fe0ff', { d: 2, ...lit('#7fe0ff', 1.8) }); k.torus(0.085, 0.017, 0, 0.21, 0.23, '#7fe0ff', { arc: Math.PI, rz: Math.PI, ...lit('#7fe0ff', 1.6) }); k.cyl(0.02, 0.02, 0.2, 0, 0.56, 0, V, { seg: 8 }); k.ball(0.065, 0, 0.8, 0, '#ffd21f', { d: 2, ...lit('#ffd21f', 1.4) }); }); } },
  'addon-notify': { x: -2.15, y: 0.18, z: 0, roof: true, make(k) { const Y = '#ffc21f'; k.add(new THREE.LatheGeometry([[0.02, 1.12], [0.16, 1.08], [0.3, 0.9], [0.36, 0.6], [0.42, 0.36], [0.58, 0.2], [0.58, 0.14], [0.02, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 28), 0, 0, 0, Y, lit(Y, 0.6)); k.ball(0.13, 0, 0.1, 0, '#c98500', { d: 2 }); k.torus(0.1, 0.035, 0, 1.2, 0, Y); k.ball(0.23, 0.44, 0.98, 0.2, '#e3262e', { d: 2, ...lit('#ff2a2a', 0.8) }); k.box(0.07, 0.24, 0.04, 0.45, 0.86, 0.42, '#ffffff', lit('#ffffff')); } },
  'addon-language': { x: 0, y: 5.05, z: 0.3, make(k) { const a = board('Selamat datang', 1.75, 0.5, '#0b4da2', '#ffffff'), b = board('Welcome', 1.35, 0.5, '#c4161c', '#ffffff'); a.position.set(-1.75, 0.42, 0.75); b.position.set(1.85, 0.1, 0.75); a.rotation.z = 0.05; b.rotation.z = -0.05; for (const [x, y] of [[-2.35, 0.42], [-1.15, 0.42], [1.4, 0.1], [2.3, 0.1]]) k.tube([[x, y + 0.62, 0], [x, y + 0.24, 0.72]], 0.02, INK, { seg: 2 }); return [a, b]; } },
  'addon-page': { x: 0, y: 6.78, z: 0.5, make(k, a, n) { const c = Math.min(8, n), sag = (t: number) => -0.28 * Math.sin(t * Math.PI); k.tube(Array.from({ length: 9 }, (_, i) => [-2.6 + (5.2 * i) / 8, sag(i / 8), 0]), 0.018, INK); for (let i = 0; i < c; i++) { const t = (i + 1) / (c + 1), x = -2.6 + 5.2 * t, y = sag(t) - 0.6; k.at(x, y, 0.02, () => { k.box(0.42, 0.58, 0.02, 0, 0, 0, '#ffffff', lit('#ffffff', 0.5)); k.box(0.32, 0.14, 0.02, 0, 0.38, 0.01, a, lit(a, 0.5)); for (let j = 0; j < 3; j++) k.box(0.3 - (j === 2 ? 0.1 : 0), 0.03, 0.02, j === 2 ? -0.05 : 0, 0.28 - j * 0.08, 0.01, '#9aa6b0'); }); } } },
  'addon-hosting': { x: 2.75, y: 0, z: 2.5, make(k) { k.cyl(0.05, 0.05, 2.9, 0, 0, 0, '#8d9296', { seg: 10 }); k.ball(0.09, 0, 2.95, 0, '#8d9296', { d: 2 }); const b = board('www.', 1.25, 0.5, '#0b4da2', '#ffffff'); b.position.set(0, 2.5, 0.07); return [b]; } },
};

/** Syafiq's place at the end of the road: a kampung house, one lit window, a letterbox. x = 0 is its middle. */
export function buildHome(k: Kit) {
  const T = '#2f8f8a', D = '#8a5a34', C = '#fff8ea'; for (const x of [-2.4, 0, 2.4]) for (const z of [-0.2, -3.6]) { k.box(0.3, 1.05, 0.3, x, -0.1, z, C); k.box(0.42, 0.2, 0.42, x, -0.14, z, '#b9b0a2'); }
  k.box(5.9, 0.16, 4.7, 0, 0.92, -1.9, D); k.box(5.4, 2.4, 3.2, 0, 1.08, -2.5, T, { foot: 0.1 }); for (let i = 0; i < 22; i++) k.box(0.03, 2.4, 0.03, -2.6 + i * 0.248, 1.08, -0.89, '#27807b');
  // Verandah, stairs, roof.
  for (let i = 0; i < 12; i++) if (i < 3 || i > 5) k.box(0.05, 0.6, 0.05, -2.8 + i * 0.51, 1.08, 0.36, C); k.box(1.45, 0.07, 0.08, -2.2, 1.66, 0.36, C); k.box(3.1, 0.07, 0.08, 1.4, 1.66, 0.36, C); for (const x of [-2.85, -1.45, 0.05, 2.85]) k.box(0.13, 2.4, 0.13, x, 1.08, 0.36, C);
  for (let i = 0; i < 5; i++) k.box(1.2, 0.09, 0.34, -0.7, 0.78 - i * 0.2, 0.62 + i * 0.27, i % 2 ? '#c4161c' : C);
  for (const d of [-1, 1]) k.box(6.7, 0.12, 3.5, 0, 4.1, -1.95 + d * 1.42, '#a4472a', { rx: d * 0.58 }); k.box(6.75, 0.16, 0.2, 0, 4.97, -1.95, '#7e341d'); for (const x of [-3.2, 3.2]) k.add(new THREE.ExtrudeGeometry(shape([[-1.75, 0], [1.75, 0], [0, 1.25]]), { depth: 0.08, bevelEnabled: false }), x, 3.5, -1.95, C, { ry: Math.PI / 2 });
  k.box(5.7, 0.2, 0.1, 0, 3.3, 0.42, C); for (let i = 0; i < 23; i++) k.cone(0.12, 0.26, -2.75 + i * 0.25, 3.05, 0.42, C, { rx: Math.PI, seg: 4 });
  // The door, and the window with somebody still working in it.
  k.box(1, 1.95, 0.08, -0.7, 1.08, -0.86, D); k.box(0.8, 0.75, 0.05, -0.7, 2.1, -0.82, '#ffd98a', lit('#ffc978', 1)); k.box(2, 1.4, 0.06, 1.4, 1.62, -0.87, '#ffe7b0', lit('#ffd38a', 1.1)); for (const [w, h, x, y] of [[2.2, 0.12, 1.4, 1.55], [2.2, 0.12, 1.4, 3], [0.12, 1.5, 0.36, 1.55], [0.12, 1.5, 2.44, 1.55]]) k.box(w, h, 0.14, x, y, -0.82, C);
  k.at(1.3, 1.62, -0.78, () => { k.add(new THREE.SphereGeometry(0.3, 20, 14).scale(1, 0.9, 0.5), 0, 0.16, 0, '#c4161c'); k.ball(0.19, 0, 0.62, 0.02, '#c4875a', { d: 3 }); k.add(new THREE.SphereGeometry(0.205, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.64, 0, '#1b1716', { rx: -0.3 }); k.torus(0.21, 0.025, 0, 0.64, 0, '#ffd21f', { arc: Math.PI }); for (const d of [-1, 1]) { k.ball(0.06, d * 0.2, 0.62, 0.02, '#ffd21f', { d: 2 }); k.ball(0.02, d * 0.065, 0.64, 0.2, '#17130f', { d: 1 }); } k.torus(0.05, 0.01, 0, 0.57, 0.19, '#5a2b1e', { arc: 2.2, rz: Math.PI + 0.47 }); k.box(0.62, 0.36, 0.04, 0, 0, 0.26, '#c9d2d6', { rx: -0.1 }); k.ball(0.04, 0, 0.18, 0.28, '#ffffff', { d: 2, ...lit('#ffffff') }); });
  for (const [x, s] of [[2.3, 1], [-2.5, 1.2]]) { k.cyl(0.2 * s, 0.15 * s, 0.3 * s, x, 1.06, 0.02, '#b4532f', { seg: 12 }); for (let i = 0; i < 7; i++) k.ball(0.13 * s, x + Math.cos(i * 0.9) * 0.14, 1.5 + (i % 3) * 0.1, 0.02 + Math.sin(i * 0.9) * 0.1, i % 3 ? '#3ba357' : '#e5386d', { d: 1 }); }
  const sign = board('Syafiq', 1.9, 0.5, '#0b4da2', '#ffffff'); sign.position.set(-0.7, 3.62, 0.62); return sign;
}
/** A red letterbox. The flag is separate, so it can go up. */
export function buildBox(k: Kit, flag: Kit) {
  k.box(0.14, 1, 0.14, 0, 0, 0, '#8a5a34'); k.box(0.52, 0.42, 0.72, 0, 1, 0, '#d3151f'); k.add(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 0, 1.42, 0, '#d3151f'); k.box(0.36, 0.05, 0.03, 0, 1.34, 0.37, '#1d2024'); k.box(0.3, 0.2, 0.02, 0, 1.06, 0.365, '#ffffff', lit('#ffffff', 0.5));
  flag.box(0.05, 0.6, 0.05, 0, 0, 0, '#ffd21f', lit('#ffd21f', 0.7)); flag.box(0.05, 0.22, 0.3, 0, 0.4, 0.14, '#ffd21f', lit('#ffd21f', 0.7));
}
