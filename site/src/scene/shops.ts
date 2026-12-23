// The shops. Each project gets a Malaysian shophouse: a covered five-foot way downstairs, shuttered windows and a
// shaped gable upstairs, its own signboard, and the things that trade would really have out front.
import * as THREE from 'three';
import { Kit, shape } from './kit';
import type { SignSpec } from './signs';
import { LOOK, type Kind } from '../data/trades';

const WARM = '#ffb866', GROUND = 3.5;
type Gable = 'step' | 'curve' | 'tri' | 'flat' | 'dutch';
interface House { w: number; wall: string; trim: string; shutter: string; tile: [string, string]; inside: string; gable: Gable; win: 'arch' | 'rect'; bays: number; h?: number; awning?: [string, string]; open?: number; rail?: string }

function gable(kind: Gable, w: number, top: number): [number, number][] {
  const a = w / 2;
  if (kind === 'step') return [[a, top], [a * 0.72, top], [a * 0.72, top + 0.45], [a * 0.42, top + 0.45], [a * 0.42, top + 0.95], [-a * 0.42, top + 0.95], [-a * 0.42, top + 0.45], [-a * 0.72, top + 0.45], [-a * 0.72, top], [-a, top]];
  if (kind === 'tri') return [[a, top], [a * 0.62, top], [0, top + 1.25], [-a * 0.62, top], [-a, top]];
  if (kind === 'curve' || kind === 'dutch') {
    const pts: [number, number][] = [[a, top]], n = 22;
    for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n; pts.push([-t * a * 0.7, top + (kind === 'curve' ? 1.15 * Math.sqrt(1 - t * t) : 0.4 + 0.75 * Math.cos(t * Math.PI * 0.5) ** 0.6)]); }
    return [...pts, [-a, top]];
  }
  return [[a, top + 0.35], [-a, top + 0.35]];
}

/** One row of shuttered windows, cut into `front`, starting at y0. */
function windows(k: Kit, H: House, front: THREE.Shape, y0: number) {
  const { w, trim, shutter } = H, ww = Math.min(0.86, (w - 1.2) / H.bays - 0.62), gap = (w - 0.9) / H.bays, y1 = y0 + 1.35;
  for (let i = 0; i < H.bays; i++) {
    const x = (i - (H.bays - 1) / 2) * gap, r = ww / 2, hole = new THREE.Path();
    hole.moveTo(x - r, y0); hole.lineTo(x + r, y0); hole.lineTo(x + r, y1);
    if (H.win === 'arch') hole.absarc(x, y1, r, 0, Math.PI, false); else hole.lineTo(x - r, y1);
    hole.lineTo(x - r, y0); front.holes.push(hole);
    k.box(ww, 2, 0.05, x, y0, -0.34, '#2d4350', { glow: i % 2 === 0 ? '#ffc978' : '#7a5a34', gi: 1 });
    k.box(0.05, 1.35, 0.08, x, y0, -0.3, trim); k.box(ww, 0.05, 0.08, x, y0 + 0.85, -0.3, trim);
    k.box(ww + 0.34, 0.1, 0.3, x, y0 - 0.1, 0.04, trim);
    if (H.win === 'arch') k.torus(r + 0.07, 0.055, x, y1, 0.02, trim, { arc: Math.PI }); else k.box(ww + 0.3, 0.12, 0.2, x, y1 + 0.02, 0.06, trim);
    // Louvred shutters, folded open.
    for (const d of [-1, 1]) k.at(x + d * (r + 0.03), y0, 0.03, () => {
      const sw = Math.min(r * 0.95, 0.4);
      k.box(sw, 1.35, 0.045, (d * sw) / 2, 0, 0, shutter);
      for (let l = 0; l < 9; l++) k.box(sw - 0.09, 0.055, 0.05, (d * sw) / 2, 0.1 + l * 0.135, 0.03, shutter, { rx: 0.5 });
    }, d * -0.42);
  }
}

function house(k: Kit, H: House, part: 'all' | 'base' | 'crown' = 'all') {
  const { w, wall, trim } = H, up = H.h ?? 3.5, top = GROUND + up, a = w / 2;
  if (part === 'crown') return crown(k, H, top);
  // Floor, tiles, side walls, back room.
  k.box(w, 0.24, 9, 0, 0, -4, '#b9b0a2', { foot: 0.25 });
  const n = Math.round(w / 0.6), s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) k.box(s, 0.03, 0.6, -a + s * (i + 0.5), 0.24, -0.02 - j * 0.6, H.tile[(i + j) % 2], { glow: WARM, gi: 0.1 });
  for (const x of [-a + 0.11, a - 0.11]) k.box(0.22, top - 0.2, 6, x, 0, -5.4, wall, { foot: 0.2 });
  k.box(w, up, 0.2, 0, GROUND, -8.2, wall);
  // Back wall of the five-foot way with a wide opening, and the lit room behind it.
  const open = H.open ?? w - 1.7, wallS = shape([[-a, 0], [a, 0], [a, GROUND], [-a, GROUND]]);
  wallS.holes.push(shape([[-open / 2, 0.24], [open / 2, 0.24], [open / 2, 2.75], [-open / 2, 2.75]]));
  k.cut(wallS, 0.16, 0, 0, -2.6, wall, { glow: WARM, gi: 0.14 });
  k.box(open + 0.24, 0.13, 0.26, 0, 2.75, -2.5, trim);
  for (const x of [-open / 2 - 0.06, open / 2 + 0.06]) k.box(0.13, 2.52, 0.26, x, 0.24, -2.5, trim);
  k.box(w - 0.4, 2.9, 0.1, 0, 0.24, -5.6, H.inside, { glow: H.inside, gi: 0.95 });
  k.box(w - 0.4, 0.05, 3, 0, 0.24, -4.1, '#d9cdb9', { glow: WARM, gi: 0.35 });
  k.box(w - 0.4, 0.08, 3, 0, 3.1, -4.1, '#fff3dc', { glow: WARM, gi: 0.7 });
  // Ceiling, lamp and columns.
  k.box(w, 0.1, 2.5, 0, GROUND - 0.12, -1.25, '#efe6d4', { glow: WARM, gi: 0.3 });
  k.ball(0.13, 0, GROUND - 0.3, -1.2, '#fff4d8', { glow: '#ffe2a8', gi: 1.4, d: 1 });
  for (const x of [-a + 0.24, a - 0.24]) {
    k.box(0.44, GROUND, 0.44, x, 0, -0.24, wall, { foot: 0.25 });
    k.box(0.54, 0.3, 0.54, x, 0.2, -0.24, trim); k.box(0.56, 0.12, 0.56, x, GROUND - 0.62, -0.24, trim);
  }
  k.box(w, 0.42, 0.36, 0, GROUND - 0.42, -0.2, trim);
  // Upstairs front, cut from one sheet with the gable and the window openings.
  const front = shape([[-a, GROUND], [a, GROUND], ...(part === 'base' ? ([[a, top], [-a, top]] as [number, number][]) : gable(H.gable, w, top))]);
  windows(k, H, front, GROUND + 1.28);
  k.cut(front, 0.28, 0, 0, -0.28, wall);
  if (part === 'all') rim(k, H, top);
  // Cornices and pilasters.
  k.box(w + 0.1, 0.16, 0.44, 0, top - 0.32, 0.02, trim); k.box(w + 0.2, 0.09, 0.56, 0, top - 0.16, 0.04, trim);
  for (const x of [-a + 0.17, a - 0.17]) k.box(0.24, up - 0.35, 0.12, x, GROUND, 0.05, trim);
  if (H.rail) for (let i = 0; i < 13; i++) k.cyl(0.035, 0.05, 0.42, -a + 0.7 + (i * (w - 1.4)) / 12, GROUND + 0.02, 0.35, H.rail, { seg: 6 });
  if (part === 'all') roof(k, H, top);
  if (H.awning) awning(k, w - 0.7, GROUND - 0.5, H.awning);
}
function rim(k: Kit, H: House, top: number) {
  const { w, trim } = H, a = w / 2;
  // A plaster edge that follows the gable, and a medallion where nothing else sits.
  const edge = gable(H.gable, w, top), top2 = Math.max(...edge.map((p) => p[1])) - top;
  k.cut(shape([[-a, top - 0.2], [a, top - 0.2], ...edge.map(([x, y]) => [x * (1 + 0.13 / a), y + 0.13] as [number, number])]), 0.4, 0, 0, -0.42, trim);
  if (H.gable === 'curve' || H.gable === 'dutch') { k.torus(top2 * 0.27, 0.05, 0, top + top2 * 0.46, 0.02, trim); for (const d of [-1, 1]) k.torus(top2 * 0.34, 0.045, d * top2 * 0.74, top + top2 * 0.5, 0.01, trim, { arc: Math.PI * 0.8, rz: d > 0 ? -2.6 : 3.2 }); }
  if (H.gable === 'step') for (const d of [-1, 0, 1]) k.box(0.34, 0.34, 0.06, d * w * 0.13, top + 0.28, 0.02, trim, { rz: 0 });
  if (H.gable === 'tri') k.cyl(0.2, 0.2, 0.08, 0, top + 0.5, -0.02, trim, { rx: Math.PI / 2, seg: 20 });
}
function roof(k: Kit, H: House, top: number) {
  const { w } = H, a = w / 2;
  // Terracotta roof behind the gable.
  for (const d of [-1, 1]) k.box(w, 0.14, 4.4, 0, top + 0.55, -4.2 + d * 2, '#b4532f', { rx: d * 0.36 });
  for (let i = 0; i < Math.round(w / 0.42); i++) k.box(0.1, 0.1, 4.4, -a + 0.2 + i * 0.42, top + 0.66, -2.2, '#9c4526', { rx: 0.36 });
}
/** The gable and roof on their own, so floors can be slipped in under them. */
function crown(k: Kit, H: House, top: number) { k.cut(shape(gable(H.gable, H.w, top)), 0.28, 0, 0, -0.28, H.wall); rim(k, H, top); roof(k, H, top); }
function awning(k: Kit, w: number, y: number, [c1, c2]: [string, string]) {
  const n = Math.round(w / 0.42), s = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + s * (i + 0.5), c = i % 2 ? c1 : c2;
    k.box(s, 0.05, 1.5, x, y - 0.38, 0.72, c, { rx: 0.42, glow: WARM, gi: 0.1 });
    k.add(new THREE.CylinderGeometry(s / 2, s / 2, 0.04, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), x, y - 0.66, 1.42, c);
  }
}
// Street furniture used by several shops.
export const plant = (k: Kit, x: number, z: number, s = 1, pot = '#b4532f') => k.at(x, 0, z, () => {
  k.cyl(0.24, 0.17, 0.4, 0, 0, 0, pot, { seg: 12 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, t = 0.35 + (i % 3) * 0.2; k.cone(0.085, 0.85, Math.cos(a) * 0.08, 0.34, Math.sin(a) * 0.08, i % 2 ? '#2f8f4e' : '#4bab5b', { rx: Math.sin(a) * t, rz: -Math.cos(a) * t, seg: 4 }); }
}, 0, s);
const chair = (k: Kit, x: number, z: number, ry: number, c = '#e3262e') => k.at(x, 0, z, () => {
  k.box(0.42, 0.05, 0.42, 0, 0.44, 0, c); k.box(0.42, 0.42, 0.05, 0, 0.5, -0.2, c, { rx: -0.12 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.05, 0.45, 0.05, a * 0.18, 0, b * 0.18, c);
}, ry);
const table = (k: Kit, x: number, z: number) => k.at(x, 0, z, () => {
  k.cyl(0.55, 0.55, 0.06, 0, 0.74, 0, '#f4f1ea', { seg: 24 }); k.cyl(0.05, 0.05, 0.74, 0, 0, 0, '#444'); k.cyl(0.3, 0.34, 0.05, 0, 0, 0, '#333');
  k.cyl(0.07, 0.05, 0.18, 0.18, 0.8, 0.1, '#c8743a'); k.cyl(0.07, 0.05, 0.18, -0.2, 0.8, -0.05, '#3b2417');
  chair(k, 0.95, 0.1, -1.5); chair(k, -0.95, 0, 1.5); chair(k, 0.1, 0.95, Math.PI); 
});
const aircon = (k: Kit, x: number, y: number) => { k.box(0.9, 0.62, 0.34, x, y, 0.22, '#e9e7e0'); k.cyl(0.22, 0.22, 0.03, x - 0.12, y + 0.31, 0.39, '#8d9296', { rx: Math.PI / 2 }); k.tube([[x + 0.45, y + 0.3, 0.1], [x + 0.6, y + 0.1, 0.06], [x + 0.6, y - 1.2, 0.06]], 0.025, '#e9e7e0'); };
const frames = (k: Kit, cs: string[], w: number, z = -5.5) => cs.forEach((c, i) => { const cols = Math.ceil(cs.length / 2), x = ((i % cols) - (cols - 1) / 2) * (w / cols), y = i < cols ? 1.85 : 0.95; k.box(0.78, 0.66, 0.06, x, y, z, '#fffaf0', { glow: '#fff', gi: 0.5 }); k.box(0.62, 0.5, 0.08, x, y + 0.08, z + 0.02, c, { glow: c, gi: 0.8 }); });
const counter = (k: Kit, w: number, c: string, topc: string) => { k.box(w, 0.95, 0.6, 0, 0.26, -3.4, c, { glow: c, gi: 0.35 }); k.box(w + 0.1, 0.07, 0.7, 0, 1.21, -3.4, topc, { glow: topc, gi: 0.4 }); };

export interface ShopDef { id: string; w: number; sign: SignSpec; signW: number; signH?: number; signY?: number; blade?: [string, string, string, string?, string?]; build(k: Kit): void }
const W = 5.6;
export const SHOPS: ShopDef[] = [
  { id: 'maigambar', w: W, signW: 4.9, blade: ['FOTO', '#ffd23f', '#d0342c'],
    sign: { text: 'MaiGambar', sub: 'KEDAI GAMBAR', font: 'Overpass Variable', weight: 900, bg: '#ff5a4f', fg: '#fff', subFg: '#ffe9b0' },
    build(k) {
      house(k, { w: W, wall: '#ffb7a3', trim: '#fff4e6', shutter: '#0f8a8a', tile: ['#f4ead8', '#e0695a'], inside: '#ffe3d6', gable: 'curve', win: 'arch', bays: 3, awning: ['#ff5a4f', '#fff4e6'] });
      // A camera the size of a car on the roof, because every photo shop deserves one.
      k.at(0, 7.95, -0.6, () => {
        k.box(2.5, 1.5, 0.9, 0, 0, 0, '#24303a'); k.box(2.54, 0.5, 0.94, 0, 0.5, 0, '#ff5a4f'); k.box(0.9, 0.36, 0.7, 0, 1.5, 0, '#24303a'); k.box(0.42, 0.16, 0.4, -0.85, 1.5, 0, '#d8dde0');
        k.cyl(0.68, 0.68, 0.5, 0, 0.76, 0.4, '#d8dde0', { rx: Math.PI / 2, seg: 32 }); k.cyl(0.54, 0.6, 0.34, 0, 0.76, 0.85, '#24303a', { rx: Math.PI / 2, seg: 32 }); k.cyl(0.4, 0.4, 0.06, 0, 0.76, 1.17, '#5fc6e8', { rx: Math.PI / 2, seg: 32, glow: '#5fc6e8', gi: 0.9 });
        k.box(0.4, 0.26, 0.06, 0.88, 1.08, 0.47, '#fff6cf', { glow: '#fff6cf', gi: 1.3 });
      });
      frames(k, ['#5fc6e8', '#ffd23f', '#e0695a', '#4bab5b', '#8b6bd1', '#ff9f68'], 3.4);
      k.at(1.5, 0.27, -1.1, () => { for (let i = 0; i < 3; i++) k.cyl(0.03, 0.03, 1.35, Math.cos(i * 2.1) * 0.24, 0, Math.sin(i * 2.1) * 0.24, '#24303a', { rz: Math.cos(i * 2.1) * 0.2, rx: -Math.sin(i * 2.1) * 0.2, seg: 6 }); k.box(0.46, 0.3, 0.26, 0, 1.3, 0, '#24303a'); k.cyl(0.11, 0.13, 0.22, 0, 1.45, 0.12, '#24303a', { rx: Math.PI / 2 }); });
      k.box(0.8, 1.25, 0.07, -1.6, 0.03, 0.75, '#fff4e6', { rx: -0.16 }); k.box(0.62, 0.7, 0.08, -1.6, 0.42, 0.7, '#0f8a8a', { rx: -0.16 });
    } },
  { id: 'maispend', w: W, signW: 4.9, blade: ['RM', '#e8c15a', '#1c1a2e', 'DM Serif'],
    sign: { text: 'mAIspend', sub: 'KNOW EVERY RINGGIT', font: 'DM Serif', bg: '#1c1a2e', fg: '#efca66', edge: '#efca66' },
    build(k) {
      house(k, { w: W, wall: '#38507e', trim: '#f0dca4', shutter: '#e8c15a', tile: ['#f0dca4', '#2a3658'], inside: '#f3d68c', gable: 'step', win: 'rect', bays: 3 });
      // A stack of coins and a bank card.
      k.at(0, 7.9, -0.7, () => {
        [[-0.95, 5], [0.1, 3], [1.05, 7]].forEach(([x, n]) => { for (let i = 0; i < n; i++) k.cyl(0.46, 0.46, 0.17, x + Math.sin(i * 7) * 0.04, i * 0.185 + (x === 0.1 ? 0.45 : 0), x === 0.1 ? 0.35 : 0, i % 2 ? '#f0c64a' : '#dba92e', { seg: 28, glow: '#f0c64a', gi: 0.35 }); });
      });
      k.at(-1.5, 0.27, -1.9, () => { k.box(1, 1.95, 0.6, 0, 0, 0, '#efca66', { glow: '#efca66', gi: 0.3 }); k.box(0.7, 0.5, 0.05, 0, 1.15, 0.31, '#16324a', { glow: '#7fe0ff', gi: 0.9 }); k.box(0.7, 0.08, 0.2, 0, 0.92, 0.38, '#2a3658'); k.box(0.4, 0.04, 0.03, 0, 0.62, 0.32, '#1c1a2e'); });
      counter(k, 2.4, '#2a3658', '#f0dca4'); aircon(k, 1.9, 6.25); plant(k, 2.1, 0.7, 1.1, '#e8c15a');
    } },
  { id: 'design-web-visualizer', w: W, signW: 4.9, blade: ['WARNA', '#fff', '#5b3fd6', 'Bungee', '400'],
    sign: { text: 'VISUALIZER', sub: 'COLOURS AND FONTS, MIXED WHILE YOU WAIT', font: 'Bungee', bg: '#fffdf6', fg: '#111', subFg: '#33294f', letters: ['#e5383b', '#f48c06', '#e0b400', '#2a9d5c', '#1481ba', '#5b3fd6', '#c2349b'] },
    build(k) {
      house(k, { w: W, wall: '#8fd3c4', trim: '#fffdf6', shutter: '#5b3fd6', tile: ['#fffdf6', '#8a74e0'], inside: '#fffdf6', gable: 'flat', win: 'rect', bays: 3 });
      const P = ['#e5383b', '#f48c06', '#ffd23f', '#2a9d5c', '#1481ba', '#5b3fd6', '#c2349b', '#ff8fab'];
      // Paint charts up the wall, tins on the shelves, and a tipped tin on the roof.
      P.forEach((c, i) => k.box(W / 8 - 0.04, 0.3, 0.12, -W / 2 + (W / 8) * (i + 0.5), 7.38, 0.03, c));
      for (let r = 0; r < 3; r++) { k.box(4, 0.05, 0.4, 0, 0.72 + r * 0.72, -5.3, '#d8cfc0', { glow: '#fff', gi: 0.4 }); for (let i = 0; i < 8; i++) { const c = P[(i + r * 3) % 8]; k.cyl(0.18, 0.18, 0.42, -1.7 + i * 0.49, 0.78 + r * 0.72, -5.25, c, { glow: c, gi: 0.7 }); } }
      k.at(0.1, 8.35, -0.4, () => {
        k.cyl(0.78, 0.78, 1.5, 0.75, 0.05, 0, '#e8ebee', { rz: 1.12, seg: 32 }); k.cyl(0.8, 0.8, 0.1, 0.75, 0.05, 0, '#aab2b8', { rz: 1.12, seg: 32 }); 
        k.cyl(0.7, 0.7, 0.05, -0.62, 0.72, 0, '#e5383b', { rz: 1.12, seg: 32, glow: '#e5383b', gi: 0.3 });
        [['#e5383b', -1.05, 1.9], ['#e5383b', -0.78, 1.15], ['#e5383b', -1.3, 1.25]].forEach(([c, x, h]) => { k.cyl(0.13, 0.13, h as number, x as number, 0.35 - (h as number), 0.75, c as string); k.ball(0.17, x as number, 0.35 - (h as number), 0.75, c as string); });
        k.box(1.1, 0.16, 1.15, -1.02, 0.22, 0.24, '#e5383b');
      });
      [['#e5383b', 1.7], ['#ffd23f', 2.15], ['#1481ba', 1.93]].forEach(([c, x], i) => { k.cyl(0.21, 0.21, 0.42, x as number, i === 2 ? 0.46 : 0.03, 0.6, '#d5dadd'); k.cyl(0.215, 0.215, 0.24, x as number, i === 2 ? 0.55 : 0.12, 0.6, c as string); });
      k.at(-1.75, 0, 0.7, () => { for (const d of [-1, 1]) { for (const x of [-0.3, 0.3]) k.box(0.06, 2.1, 0.06, x, 0, d * 0.35, '#c98d4b', { rx: d * -0.17 }); for (let i = 1; i < 6; i++) k.box(0.6, 0.05, 0.07, 0, i * 0.34, d * (0.35 - i * 0.058), '#c98d4b'); } });
    } },
  { id: 'cooperative-web-system', w: W, signW: 4.9,
    sign: { text: 'Koperasi AIMS', sub: 'PULAU PINANG BERHAD', font: 'Overpass Variable', weight: 800, bg: '#0f4fa8', fg: '#fff', edge: '#2fbf71' },
    build(k) {
      house(k, { w: W, wall: '#f7e3a1', trim: '#ffffff', shutter: '#0f4fa8', tile: ['#ffffff', '#2fbf71'], inside: '#d8ecff', gable: 'dutch', win: 'arch', bays: 3 });
      // Members' building: a round emblem in the gable, flags, a notice board and a queue of blue seats.
      k.cyl(0.6, 0.6, 0.12, 0, 7.42, 0.02, '#0f4fa8', { rx: Math.PI / 2, seg: 32 }); k.torus(0.6, 0.06, 0, 7.42, 0.14, '#2fbf71');
      for (let i = 0; i < 3; i++) k.box(0.18, 0.28 + i * 0.16, 0.05, -0.26 + i * 0.26, 7.15, 0.15, '#fff', { glow: '#fff', gi: 0.5 });
      for (const x of [-2.1, 2.1]) { k.cyl(0.03, 0.03, 2.2, x, 7.2, 0.1, '#f2f2f2', { seg: 6 }); for (let i = 0; i < 6; i++) k.box(0.16, 0.7, 0.02, x + 0.1 + i * 0.16, 8.6 + Math.sin(i * 0.9) * 0.05, 0.1 + Math.sin(i) * 0.05, i < 3 ? '#0f4fa8' : '#2fbf71'); }
      counter(k, 3.2, '#0f4fa8', '#ffffff');
      k.box(1, 1.1, 0.08, -2.05, 1.1, -2.36, '#8a5a34'); [['#fff', -0.24, 0.6], ['#ffe08a', 0.22, 0.62], ['#bfe3ff', -0.2, 0.18], ['#fff', 0.24, 0.16]].forEach(([c, x, y]) => k.box(0.36, 0.34, 0.03, -2.05 + (x as number), 1.1 + (y as number), -2.29, c as string, { glow: '#fff', gi: 0.2 }));
      for (let i = 0; i < 3; i++) chair(k, 1 + i * 0.52, -1.6, 0, '#0f4fa8'); plant(k, -2.2, 0.6); plant(k, 2.2, 0.6);
    } },
  { id: 'student-attendance', w: W, signW: 4.9, blade: ['SCAN', '#111827', '#7dffb0'],
    sign: { text: 'HADIR!', sub: 'STUDENT ATTENDANCE SYSTEM', font: 'Rubik Mono', bg: '#17613f', fg: '#fffbe6', subFg: '#ffe08a', edge: '#c98d4b' },
    build(k) {
      house(k, { w: W, wall: '#bcdcf5', trim: '#ffffff', shutter: '#f48c06', tile: ['#ffffff', '#6fa8d8'], inside: '#fff1c9', gable: 'tri', win: 'rect', bays: 4 });
      // A phone taller than the door, showing the code you scan on the way in.
      k.at(0.9, 7.2, -0.7, () => {
        k.box(1.7, 2.9, 0.22, 0, 0, 0, '#111827'); k.box(1.52, 2.55, 0.05, 0, 0.18, 0.11, '#ffffff', { glow: '#ffffff', gi: 0.85 });
        const q = 11, u = 1.2 / q; for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const f = (a: number, b: number) => x >= a && x < a + 3 && y >= b && y < b + 3, eye = f(0, 0) || f(8, 0) || f(0, 8), on = eye ? !(x % 8 === 1 && y % 8 === 1) : (x * 7 + y * 13 + x * y * 3) % 5 < 2; if (on) k.box(u, u, 0.03, -0.6 + u * (x + 0.5), 2.05 - u * y, 0.13, '#111827'); }
        k.box(1.2, 0.3, 0.04, 0, 0.36, 0.13, '#2fbf71', { glow: '#2fbf71', gi: 1 });
      }, -0.12);
      // Classroom: blackboard, desks, school shoes lined up outside.
      k.box(3.2, 1.3, 0.06, 0, 1.2, -5.5, '#c98d4b'); k.box(3, 1.12, 0.07, 0, 1.29, -5.48, '#17613f', { glow: '#1f7d52', gi: 0.7 }); [0.95, 0.62, 0.3].forEach((y, i) => k.box(1.6 - i * 0.4, 0.05, 0.02, -0.5 - i * 0.1, 1.3 + y, -5.43, '#fff', { glow: '#fff', gi: 0.7 }));
      for (let i = 0; i < 3; i++) { k.box(0.8, 0.05, 0.5, -1.2 + i * 1.2, 0.95, -4.3, '#c98d4b', { glow: WARM, gi: 0.4 }); for (const d of [-0.34, 0.34]) k.box(0.05, 0.7, 0.4, -1.2 + i * 1.2 + d, 0.27, -4.3, '#7a5a3a'); }
      for (let i = 0; i < 9; i++) k.box(0.1, 0.09, 0.26, -2 + i * 0.17 + (i % 2) * 0.03 + Math.floor(i / 2) * 0.05, 0.27, -0.6, i % 4 < 2 ? '#ffffff' : '#2b2b33');
      k.at(2.05, 0.27, -1, () => { k.box(0.2, 1.05, 0.2, 0, 0, 0, '#111827'); k.box(0.34, 0.44, 0.07, 0, 1.02, 0.05, '#2fbf71', { rx: -0.4, glow: '#2fbf71', gi: 1 }); });
    } },
  { id: 'hall-booking', w: 9.6, signW: 6.4, signH: 1.05,
    sign: { text: 'Rumah Kawin MADAD', sub: 'DEWAN PERKAHWINAN', font: 'Berkshire', bg: '#7b1e3a', fg: '#ffdf8e', edge: '#e2b04a' },
    build(k) {
      const w = 9.6;
      house(k, { w, wall: '#fbd3dc', trim: '#fffaf2', shutter: '#b23a5e', tile: ['#fffaf2', '#e59bb0'], inside: '#ffeef2', gable: 'dutch', win: 'arch', bays: 6, open: 7, h: 3.7 });
      // The pelamin (wedding dais) inside: arch of flowers, two chairs, gold steps.
      k.box(4.6, 0.22, 1.1, 0, 0.27, -4.7, '#e2b04a', { glow: '#ffd98a', gi: 0.6 }); k.box(3.6, 0.2, 0.9, 0, 0.48, -4.8, '#fffaf2', { glow: '#fff1d6', gi: 0.7 });
      const F = ['#ff8fab', '#ffffff', '#e5386d', '#ffd23f', '#ffc2d1'];
      for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI, c = F[i % 5]; k.ball(0.17, Math.cos(a) * 1.55, 0.95 + Math.sin(a) * 1.45, -5.1, c, { d: 1, glow: c, gi: 0.7 }); k.ball(0.12, Math.cos(a + 0.05) * 1.78, 0.95 + Math.sin(a) * 1.62, -5, F[(i + 2) % 5], { d: 1, glow: F[(i + 2) % 5], gi: 0.6 }); }
      for (const x of [-0.42, 0.42]) { k.box(0.6, 0.45, 0.5, x, 0.68, -4.8, '#b23a5e', { glow: '#b23a5e', gi: 0.7 }); k.box(0.6, 1, 0.12, x, 0.9, -5.02, '#e2b04a', { glow: '#e2b04a', gi: 0.6 }); }
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) k.at(d * 3 + i * 0.1 * d, 0.26, -4.6 + i * 0.7, () => { k.cyl(0.4, 0.4, 0.05, 0, 0.7, 0, '#fff', { glow: '#fff', gi: 0.5 }); k.cone(0.42, 0.72, 0, 0, 0, '#ffd9e2', { glow: '#ffd9e2', gi: 0.4, seg: 14 }); });
      // Bunga manggar: the tinsel palms carried at a Malay wedding, lining the way in.
      const T = ['#ff3d7f', '#ffd23f', '#19b27b', '#ff7a1a', '#3aa0ff', '#c247d6'];
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) k.at(d * (1.5 + i * 1.2), 0, 1.35 - i * 0.12, () => {
        k.cyl(0.03, 0.03, 2.75, 0, 0, 0, '#ffe9a8', { seg: 6 }); k.cyl(0.2, 0.24, 0.16, 0, 0, 0, '#fff', { seg: 12 });
        for (let s = 0; s < 34; s++) { const a = s * 2.399, dr = 0.25 + (s / 34) * 1.5, L = 0.62 + (s % 4) * 0.07; k.at(0, 2.72, 0, () => { const c = T[(s + i) % 6], x = Math.cos(a) * Math.sin(dr) * L, z = Math.sin(a) * Math.sin(dr) * L, y = Math.cos(dr) * L; k.tube([[0, 0, 0], [x * 0.6, y * 0.75 + 0.1, z * 0.6], [x * 1.05, y - 0.12, z * 1.05]], 0.03, c, { glow: c, gi: 0.35, seg: 5, sides: 3 }); }); }
      });
      // Bunting across the front.
      for (let i = 0; i < 26; i++) { const t = i / 25, x = -4.5 + t * 9, y = 6.95 - Math.sin((t * 3 % 1) * Math.PI) * 0.4; k.cone(0.13, 0.3, x, y - 0.25, 0.5, T[i % 6], { rx: Math.PI, seg: 3 }); k.ball(0.05, x + 0.17, y, 0.5, '#fff3c4', { d: 0, glow: '#ffe2a0', gi: 1.6 }); }
      k.box(2.2, 0.03, 3, 0, 0.255, -0.6, '#c21f4a'); k.box(2.2, 0.03, 1.6, 0, 0.02, 1.2, '#c21f4a');
    } },
  { id: 'restaurant-booking', w: W, signW: 4.9, blade: ['MAKAN', '#e3262e', '#ffe14d', 'Shrikhand', '400'],
    sign: { text: 'Restoran', sub: 'MEJA ANDA SUDAH DITEMPAH', font: 'Shrikhand', bg: '#ffd21f', fg: '#d3151f', subFg: '#7a1015', shadow: '#ffffff' },
    build(k) {
      house(k, { w: W, wall: '#a9d8a0', trim: '#fff7df', shutter: '#d3151f', tile: ['#fff7df', '#5fa35b'], inside: '#c9ecd2', gable: 'step', win: 'arch', bays: 3, awning: ['#d3151f', '#ffffff'] });
      // Teh tarik on the roof, with the pull.
      k.at(0, 8.05, -0.7, () => {
        k.cyl(0.66, 0.5, 1.55, 0, 0, 0, '#c8743a', { seg: 28, glow: '#e08a45', gi: 0.45 }); k.cyl(0.7, 0.66, 0.34, 0, 1.5, 0, '#f6dfbd', { seg: 28, glow: '#ffe8c4', gi: 0.5 }); k.torus(0.42, 0.09, 0.78, 0.9, 0, '#dfe7ea');
        k.cyl(0.36, 0.24, 0.62, -0.95, 2.45, 0, '#c9d2d6', { rz: -2.1, seg: 20 }); k.tube([[-0.72, 2.75, 0], [-0.3, 2.75, 0], [-0.08, 2.3, 0], [0, 1.75, 0]], 0.08, '#d98d54', { glow: '#e08a45', gi: 0.4 });
      });
      counter(k, 3.4, '#e8efe6', '#d3151f'); for (let i = 0; i < 5; i++) { k.box(0.62, 0.5, 0.04, -1.5 + i * 0.75, 2.2, -5.5, i % 2 ? '#fff' : '#ffe14d', { glow: '#fff', gi: 0.7 }); }
      table(k, -1.35, -1.2); table(k, 1.35, -1.1); k.at(0.2, 0, 1.05, () => table(k, 0, 0), 0.5);
      for (const x of [-1.4, 1.4]) { k.cyl(0.03, 0.03, 0.25, x, 3.1, -1.2, '#444', { seg: 6 }); for (let i = 0; i < 4; i++) k.box(0.9, 0.02, 0.13, x + Math.cos(i * 1.57 + 0.3) * 0.45, 3.08, -1.2 + Math.sin(i * 1.57 + 0.3) * 0.45, '#8a5a34', { ry: -(i * 1.57 + 0.3) }); }
    } },
  { id: 'gold-now', w: W, signW: 4.9, blade: ['EMAS', '#c4161c', '#ffd86b', 'Abril', '400'],
    sign: { text: 'Gold NOW', sub: 'KEDAI EMAS', font: 'Abril', bg: '#c4161c', fg: '#ffd86b', edge: '#ffd86b' },
    build(k) {
      house(k, { w: W, wall: '#e8503f', trim: '#ffd98a', shutter: '#7e1512', tile: ['#ffe9bd', '#a3241c'], inside: '#ffe6a3', gable: 'curve', win: 'rect', bays: 3 });
      // Bars of gold, stacked the way everyone draws them.
      const bar = (x: number, y: number) => k.at(x, y, -0.7, () => { k.cut(shape([[-0.52, 0], [0.52, 0], [0.38, 0.42], [-0.38, 0.42]]), 1.5, 0, 0, -0.75, '#f2bd35', { glow: '#ffcf4a', gi: 0.45 }); k.box(0.44, 0.16, 0.03, 0, 0.13, 0.75, '#d99f1c'); });
      k.at(0, 8.1, 0, () => { bar(-1.1, 0); bar(0, 0); bar(1.1, 0); bar(-0.55, 0.45); bar(0.55, 0.45); bar(0, 0.9); });
      // Glass counters of necklaces.
      for (const x of [-1.15, 1.15]) { k.box(1.5, 0.75, 0.6, x, 0.26, -2.9, '#a3241c', { glow: '#a3241c', gi: 0.4 }); k.box(1.5, 0.32, 0.6, x, 1.01, -2.9, '#fff0c2', { glow: '#ffe6a3', gi: 1 }); for (let i = 0; i < 4; i++) k.torus(0.11, 0.025, x - 0.52 + i * 0.35, 1.18, -2.57, '#f2bd35', { glow: '#ffcf4a', gi: 0.8 }); }
      for (let i = 0; i < 6; i++) { k.box(0.5, 0.72, 0.05, -1.55 + i * 0.62, 1.75, -5.5, '#a3241c', { glow: '#c4161c', gi: 0.8 }); k.torus(0.16, 0.03, -1.55 + i * 0.62, 2.18, -5.45, '#ffd86b', { glow: '#ffd86b', gi: 1.2 }); }
      for (const x of [-2.1, 2.1]) k.at(x, 2.72, 0.35, () => { k.ball(0.32, 0, 0, 0, '#e3262e', { glow: '#ff5a3c', gi: 1 }); k.cyl(0.16, 0.16, 0.08, 0, 0.28, 0, '#ffd86b'); k.cyl(0.16, 0.16, 0.08, 0, -0.36, 0, '#ffd86b'); k.cyl(0.03, 0.07, 0.36, 0, -0.74, 0, '#ffd86b', { seg: 8 }); });
    } },
];

/** The empty lot. It is freshly painted and waiting; `kind` decides what gets moved in. */
const BARE = { wall: '#f1ece1', trim: '#ffffff', accent: '#c9c2b4', ink: '#8b8474' };
const lotHouse = (kind: Kind | null): House => { const L = kind ? LOOK[kind] : BARE; return { w: W, wall: L.wall, trim: L.trim, shutter: L.accent, tile: ['#ffffff', L.accent], inside: '#fff0d2', gable: 'curve', win: 'arch', bays: 3, ...(kind ? { awning: [L.accent, L.trim] as [string, string] } : {}) }; };
export const LOT_TOP = GROUND + 3.5, FLOOR = 2.9;
export function buildCrown(k: Kit, kind: Kind | null) { house(k, lotHouse(kind), 'crown'); if (kind === 'clinic') { k.box(1.5, 0.46, 0.4, 0, 8.5, -0.2, '#0e9f6e', { glow: '#19d694', gi: 1 }); k.box(0.46, 1.5, 0.4, 0, 7.98, -0.2, '#0e9f6e', { glow: '#19d694', gi: 1 }); } }
/** One more storey for the visitor's shop: a business system moves in upstairs. */
export function buildFloor(k: Kit, kind: Kind) {
  const H = lotHouse(kind), a = W / 2, front = shape([[-a, 0], [a, 0], [a, FLOOR], [-a, FLOOR]]); windows(k, H, front, 0.6); k.cut(front, 0.28, 0, 0, -0.28, H.wall);
  for (const x of [-a + 0.11, a - 0.11]) k.box(0.22, FLOOR, 8, x, 0, -4.3, H.wall); k.box(W, FLOOR, 0.2, 0, 0, -8.2, H.wall);
  k.box(W + 0.1, 0.14, 0.42, 0, FLOOR - 0.3, 0.02, H.trim); k.box(W + 0.2, 0.09, 0.54, 0, FLOOR - 0.15, 0.04, H.trim); for (const x of [-a + 0.17, a - 0.17]) k.box(0.24, FLOOR - 0.3, 0.12, x, 0, 0.05, H.trim);
}
export function buildLot(k: Kit, kind: Kind | null) {
  const L = kind ? LOOK[kind] : BARE;
  house(k, lotHouse(kind), 'base');
  if (!kind) { // just painted: ladder, paint tins, a sheet on the ground
    k.box(2, 0.02, 1.2, 1.2, 0.02, 1, '#e7e2d6'); k.cyl(0.2, 0.2, 0.4, 0.8, 0.03, 0.9, '#d5dadd'); k.cyl(0.2, 0.2, 0.4, 1.4, 0.03, 1.2, '#d5dadd'); k.cyl(0.17, 0.17, 0.02, 1.4, 0.43, 1.2, '#ffd166');
    return;
  }
  counter(k, 2.6, L.accent, L.trim);
  // Shelves behind the counter, stocked in the shop's own colours.
  for (const y of [1.55, 2.15]) for (const d of [-1, 1]) { k.box(1.5, 0.06, 0.34, d * 1.5, y, -5.36, L.trim, { glow: L.trim, gi: 0.5 }); for (let i = 0; i < 6; i++) { const c = [L.accent, L.wall, '#ffffff', '#ffd23f'][(i * 3 + (d > 0 ? 1 : 0) + (y > 2 ? 2 : 0)) % 4], x = d * 1.5 - 0.6 + i * 0.24, h = 0.2 + ((i * 7 + (y > 2 ? 3 : 0)) % 4) * 0.045; i % 3 ? k.box(0.17, h, 0.17, x, y + 0.06, -5.34, c, { glow: c, gi: 0.55 }) : k.cyl(0.08, 0.08, h, x, y + 0.06, -5.34, c, { glow: c, gi: 0.55 }); } }
  if (kind === 'cafe') { table(k, -1.3, -1.1); k.at(1.5, 0, 0.9, () => table(k, 0, 0), 0.4); }
  if (kind === 'clinic') { for (let i = 0; i < 4; i++) chair(k, -1.7 + i * 0.55, -1.7, 0, '#0e9f6e'); }
  if (kind === 'salon') for (const x of [-1.9, 1.9]) k.at(x, 1.1, 0.2, () => { for (let i = 0; i < 10; i++) k.cyl(0.13, 0.13, 0.12, 0, i * 0.12, 0, ['#e5386d', '#ffffff', '#3aa0ff'][i % 3], { glow: ['#e5386d', '#ffffff', '#3aa0ff'][i % 3], gi: 0.8 }); k.ball(0.17, 0, 1.3, 0, '#e9edf0'); });
  if (kind === 'workshop') { for (let i = 0; i < 4; i++) k.torus(0.32, 0.13, -1.7, 0.15 + i * 0.25, 0.9, '#23272b', { rx: Math.PI / 2 }); k.torus(0.32, 0.13, -0.95, 0.44, 0.75, '#23272b', { rx: -0.2 }); k.box(1, 0.9, 0.5, 1.7, 0.02, 0.7, '#e3262e'); for (let i = 0; i < 4; i++) k.box(0.86, 0.03, 0.02, 1.7, 0.2 + i * 0.2, 0.96, '#f5f7f8'); }
  if (kind === 'shop') for (let i = 0; i < 4; i++) { const c = ['#f48c06', '#e5383b', '#7bb12d', '#ffd23f'][i], x = -1.9 + i * 0.8 + (i > 1 ? 0.7 : 0); k.box(0.7, 0.4, 0.5, x, 0.03, 0.85, '#b88a52'); for (let j = 0; j < 8; j++) k.ball(0.11, x - 0.22 + (j % 4) * 0.15, 0.47 + (j % 3) * 0.03, 0.74 + Math.floor(j / 4) * 0.2, c, { d: 1 }); }
  if (kind === 'office') { plant(k, -1.9, 0.7, 1.35, '#2b2a63'); plant(k, 1.9, 0.7, 1.35, '#2b2a63'); for (const x of [-0.95, 0.95]) k.box(0.6, 0.4, 0.05, x, 1.28, -3.4, '#16324a', { glow: '#7fe0ff', gi: 1 }); }
  // Opening day: two flower stands, the kind friends send with "Tahniah".
  for (const d of [-1, 1]) k.at(d * 2.45, 0, 1.75, () => {
    for (const x of [-0.25, 0.25]) k.cyl(0.03, 0.03, 1.5, x, 0, 0, '#c98d4b', { rz: -x * 0.2, seg: 6 }); k.cyl(0.56, 0.56, 0.08, 0, 1.75, 0, '#fff', { rx: Math.PI / 2, seg: 24, glow: '#fff', gi: 0.3 });
    const F = ['#ff3d7f', '#ffd23f', '#ff7a1a', '#ffffff', '#c247d6']; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; k.ball(0.14, Math.cos(a) * 0.58, 1.75 + Math.sin(a) * 0.58, 0.06, F[i % 5], { d: 1, glow: F[i % 5], gi: 0.25 }); k.ball(0.1, Math.cos(a + 0.2) * 0.42, 1.75 + Math.sin(a + 0.2) * 0.42, 0.1, i % 2 ? '#2f8f4e' : F[(i + 2) % 5], { d: 1 }); }
  });
}
export const LOT_W = W;
