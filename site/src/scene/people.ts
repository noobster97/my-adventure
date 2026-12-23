// The people. Each one is modelled standing still, then every joint is moved in the vertex shader from a few numbers
// per person kept in a small texture, so the whole crowd is one mesh and one draw call.
import * as THREE from 'three';
import { Kit, paint, rng } from './kit';
import type { Icon } from './weather';

const HIP = 0.84, KNEE = 0.45, SH = 1.36, EL = 1.08;
export interface Body { x: number; y: number; z: number; ry: number; ph: number; st: number; sit: number; lean: number; aL: number; aR: number; eL: number; eR: number; umb: number; head: number; s: number; tint: THREE.Color; dye: number }
type Limb = 'body' | 'thighL' | 'thighR' | 'shinL' | 'shinR' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'brolly' | 'head' | 'skirt' | 'tail';
const LIMB: Limb[] = ['body', 'thighL', 'thighR', 'shinL', 'shinR', 'armL', 'armR', 'foreL', 'foreR', 'brolly', 'head', 'skirt', 'tail'];

// Shared by the visible crowd and by its shadow.
export const SKIN = /* glsl */ `attribute vec3 tag; uniform sampler2D uCrowd;
  vec4 crowd(int c){ return texelFetch(uCrowd, ivec2(c, int(tag.x + .5)), 0); }
  void bend(inout vec3 p, inout vec3 n, float y, float a){ float c = cos(a), s = sin(a); p.y -= y; p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); p.y += y; n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
  void turn(inout vec3 p, inout vec3 n, float a){ float c = cos(a), s = sin(a); p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); }
  void pose(inout vec3 p, inout vec3 n){
    vec4 at = crowd(0), go = crowd(1), arm = crowd(2), aux = crowd(3); int L = int(tag.y + .5); float w = sin(go.x);
    if (L >= 1 && L <= 4) { float d = (L == 1 || L == 3) ? 1. : -1., sw = w * d * .52 * go.y;
      if (L >= 3) bend(p, n, ${KNEE}, max(0., -cos(go.x) * d) * .95 * go.y + go.z * 1.5);
      bend(p, n, ${HIP}, -sw - go.z * 1.5); }
    else if (L == 11) { p.z += w * .1 * go.y * smoothstep(${HIP}, .1, p.y); p *= 1. - step(.5, go.z); }
    else if (L == 12) { p.x += sin(go.x * .5 + p.y * 5.) * .1 * p.y; }
    else {
      if (L >= 5 && L <= 8) { bool l = L == 5 || L == 7; float a = l ? arm.x : arm.y, e = l ? arm.z : arm.w, f = (l ? -w : w) * .5 * go.y * (1. - smoothstep(.2, .8, abs(a) + abs(e) * .5));
        if (L >= 7) bend(p, n, ${EL}, -e - .12); bend(p, n, ${SH}, -a - f); }
      if (L == 9) { float o = aux.x; vec2 c = vec2(.17, .2); float r = clamp((p.y - 1.8) * 8., 0., 1.); p.xz = c + (p.xz - c) * mix(1., mix(.1, 1., o), r); p.y = 1.2 + (p.y - 1.2) * mix(.5, 1., o); p *= step(.02, o); }
      if (L == 10) turn(p, n, aux.y);
      bend(p, n, ${HIP}, go.w); p.y += abs(cos(go.x)) * .035 * go.y;
    }
    p *= aux.z; turn(p, n, at.w); p += at.xyz;
  }`;

const SKINS = ['#a86c46', '#c4875a', '#dba273', '#efc398', '#8a5838'];
interface Look { skin?: number; top?: string; bottom?: string; hair?: string; wear?: 'shirt' | 'kurung' | 'melayu' | 'sari' | 'samfu' | 'apron' | 'dress'; head?: 'hair' | 'long' | 'bun' | 'tudung' | 'songkok' | 'cap' | 'tanjak' | 'crown' | 'grey' | 'sunhat'; cloth?: string; bag?: string; hold?: 'phone' | 'camera' | 'tray' | 'gift' | 'drum' | 'shopping'; brolly?: string; dye?: boolean }

function model(k: Kit, who: number, o: Look) {
  const skin = SKINS[o.skin ?? 1], top = o.top ?? '#3aa0ff', low = o.bottom ?? '#2a3658', hair = o.hair ?? '#1b1716', wear = o.wear ?? 'shirt', long = wear === 'kurung' || wear === 'sari' || wear === 'dress';
  const on = (l: Limb, fn: () => void, dye = 0) => { k.tag = [who, LIMB.indexOf(l), dye]; fn(); }, dye = o.dye ? 1 : 0;
  // Legs, then a skirt over them when there is one (it folds away when they sit).
  for (const [d, a, b] of [[1, 'thighL', 'shinL'], [-1, 'thighR', 'shinR']] as [number, Limb, Limb][]) {
    on(a, () => k.cyl(0.095, 0.078, 0.44, d * 0.09, 0.42, 0, low, { seg: 8 }));
    on(b, () => { k.cyl(0.075, 0.06, 0.4, d * 0.09, 0.06, 0, o.wear === 'dress' ? skin : low, { seg: 8 }); k.box(0.1, 0.07, 0.24, d * 0.09, 0, 0.04, wear === 'melayu' || o.bag ? '#17181b' : '#f4efe6'); });
  }
  if (long) on('skirt', () => k.cyl(0.17, wear === 'dress' ? 0.42 : 0.23, wear === 'dress' ? 0.8 : 0.82, 0, 0.05, 0, low, { seg: 14 }));
  if (wear === 'melayu') on('skirt', () => { k.cyl(0.19, 0.225, 0.4, 0, 0.5, 0, o.cloth ?? '#d8a531', { seg: 14 }); for (let i = 0; i < 3; i++) k.cyl(0.2 + i * 0.009, 0.206 + i * 0.009, 0.02, 0, 0.8 - i * 0.12, 0, '#7e1512', { seg: 14 }); });
  // Trunk.
  on('body', () => {
    if (wear === 'kurung') k.cyl(0.165, 0.245, 0.74, 0, 0.66, 0, top, { seg: 14 }); else k.cyl(0.18, 0.165, 0.56, 0, 0.82, 0, top, { seg: 12 });
    k.ball(0.18, 0, SH - 0.01, 0, top, { d: 2 });
    if (wear === 'sari') { k.tube([[0.17, 1.42, 0.06], [0.03, 1.2, 0.2], [-0.17, 0.95, 0.14], [-0.2, 0.75, -0.02]], 0.055, o.cloth ?? '#ffd23f', { seg: 8 }); k.box(0.2, 0.75, 0.03, 0.13, 0.66, -0.19, o.cloth ?? '#ffd23f'); }
    if (wear === 'samfu') for (let i = 0; i < 4; i++) k.ball(0.018, 0.02, 0.95 + i * 0.12, 0.185, '#ffd86b', { d: 0 });
    if (wear === 'apron') { k.box(0.27, 0.62, 0.03, 0, 0.62, 0.175, o.cloth ?? '#fff'); k.box(0.36, 0.05, 0.36, 0, 0.93, 0, o.cloth ?? '#fff'); }
    if (wear === 'dress') k.cyl(0.21, 0.19, 0.08, 0, 0.82, 0, '#ffd86b', { seg: 14 });
    if (o.bag) { k.box(0.3, 0.4, 0.17, 0, 0.92, -0.25, o.bag); k.box(0.22, 0.17, 0.06, 0, 0.95, -0.35, o.bag); }
    k.cyl(0.06, 0.07, 0.12, 0, 1.44, 0, o.head === 'tudung' ? o.cloth ?? top : skin, { seg: 8 });
  }, dye);
  for (const [d, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']] as [number, Limb, Limb][]) {
    const full = wear !== 'shirt' && wear !== 'apron' && wear !== 'sari';
    on(a, () => { k.ball(0.075, d * 0.225, SH, 0, top, { d: 1 }); k.cyl(0.068, 0.056, 0.3, d * 0.235, EL - 0.01, 0, top, { seg: 8 }); }, dye);
    on(b, () => { k.cyl(0.052, 0.045, 0.26, d * 0.24, EL - 0.26, 0, full ? top : skin, { seg: 8 }); }, full ? dye : 0);
    on(b, () => k.ball(0.055, d * 0.24, EL - 0.29, 0, skin, { d: 1 }));
  }
  on('foreR', () => {
    if (o.hold === 'phone') k.box(0.09, 0.03, 0.17, -0.22, EL - 0.36, 0.03, '#15181d', { glow: '#9fd8ff', gi: 0.6 });
    if (o.hold === 'tray') k.at(-0.24, EL - 0.37, 0, () => { k.cyl(0.03, 0.22, 0.025, 0, 0, 0, '#c9d2d6', { rz: 0, seg: 16 }); });
    if (o.hold === 'gift') { k.box(0.3, 0.2, 0.3, 0.02, EL - 0.4, 0.13, '#e5386d'); k.box(0.31, 0.21, 0.06, 0.02, EL - 0.405, 0.13, '#ffe9a8'); }
    if (o.hold === 'shopping') { k.box(0.24, 0.28, 0.11, -0.25, EL - 0.62, 0, '#ff7a1a'); }
  });
  if (o.hold === 'camera') on('head', () => { k.box(0.2, 0.14, 0.1, 0, 1.5, 0.23, '#1d2024'); k.cyl(0.05, 0.06, 0.13, 0, 1.57, 0.26, '#30363d', { rx: Math.PI / 2, seg: 12 }); k.box(0.09, 0.06, 0.06, 0, 1.64, 0.24, '#fff', { glow: '#fff', gi: 0.5 }); });
  if (o.hold === 'drum') on('body', () => { k.cyl(0.25, 0.22, 0.1, 0.06, 1.02, 0.34, '#8a5a34', { rx: Math.PI / 2 - 0.25, seg: 20 }); k.cyl(0.235, 0.235, 0.012, 0.06, 1.045, 0.44, '#f6ead0', { rx: Math.PI / 2 - 0.25, seg: 20, glow: '#f6ead0', gi: 0.15 }); });
  // Head, face and what is on it.
  on('head', () => {
    k.ball(0.155, 0, 1.62, 0, skin, { d: 2 }); for (const d of [-1, 1]) k.ball(0.018, d * 0.052, 1.635, 0.146, '#17130f', { d: 1 }); k.add(new THREE.TorusGeometry(0.04, 0.008, 4, 7, 1.9), 0, 1.592, 0.146, '#5a2b1e', { rz: Math.PI + 0.62, rx: 0.12 });
    const c = o.cloth ?? '#fff', h = o.head ?? 'hair';
    const mop = (col: string) => { k.add(new THREE.SphereGeometry(0.172, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), 0, 1.625, -0.012, col, { rx: -0.42 }); };
    if (h === 'hair') mop(hair); if (h === 'grey') mop('#d8d4cc');
    if (h === 'long') { mop(hair); k.box(0.26, 0.34, 0.08, 0, 1.3, -0.13, hair); }
    if (h === 'bun') { mop(hair); k.ball(0.075, 0, 1.69, -0.17, hair, { d: 1 }); k.ball(0.03, 0.07, 1.72, -0.16, '#ffd23f', { d: 0 }); }
    if (h === 'tudung') { k.add(new THREE.SphereGeometry(0.18, 16, 12, Math.PI * 0.5 + 0.78, Math.PI * 2 - 1.56), 0, 1.622, -0.008, c); k.add(new THREE.SphereGeometry(0.181, 14, 5, 0, Math.PI * 2, 0, Math.PI * 0.27), 0, 1.622, 0, c); k.cone(0.27, 0.36, 0, 1.2, 0.01, c, { seg: 16 }); }
    if (h === 'songkok') { mop(hair); k.cyl(0.145, 0.158, 0.13, 0, 1.69, -0.01, '#14151a', { seg: 18 }); }
    if (h === 'cap') { mop(hair); k.add(new THREE.SphereGeometry(0.178, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), 0, 1.65, 0, c); k.box(0.2, 0.02, 0.15, 0, 1.69, 0.2, c, { rx: 0.15 }); }
    if (h === 'tanjak') { mop(hair); k.cyl(0.165, 0.17, 0.1, 0, 1.68, 0, c, { seg: 16 }); k.cone(0.1, 0.24, 0.07, 1.74, 0.02, c, { rz: -0.35, seg: 5 }); }
    if (h === 'crown') { k.add(new THREE.SphereGeometry(0.18, 16, 12, Math.PI * 0.5 + 0.78, Math.PI * 2 - 1.56), 0, 1.622, -0.008, c); k.cone(0.26, 0.34, 0, 1.2, 0.01, c, { seg: 16 }); for (let i = 0; i < 7; i++) k.cone(0.03, 0.13 + (i === 3 ? 0.06 : 0), Math.sin((i - 3) * 0.32) * 0.15, 1.74, Math.cos((i - 3) * 0.32) * 0.12, '#ffd86b', { seg: 5, glow: '#ffd86b', gi: 0.9 }); }
    if (h === 'sunhat') { mop(hair); k.cone(0.33, 0.2, 0, 1.7, 0, '#e8c78a', { seg: 18 }); }
  });
  // An umbrella everyone carries, folded to nothing until it rains.
  if (o.brolly) on('brolly', () => {
    k.cyl(0.013, 0.013, 1.02, 0.17, 1.15, 0.2, '#3a3e43', { seg: 5 }); const n = 8, R = 0.66;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, c = i % 2 ? o.brolly! : '#fff8ea', P = (t: number, r: number, y: number) => [0.17 + Math.cos(t) * r, y, 0.2 + Math.sin(t) * r]; const A = P(a, R * 0.62, 2.05), B = P(b, R * 0.62, 2.05), C2 = P(a, R, 1.84), D = P(b, R, 1.84), M = P((a + b) / 2, R * 0.9, 1.89); k.tris([0.17, 2.17, 0.2, ...B, ...A, ...A, ...B, ...M, ...A, ...M, ...C2, ...B, ...D, ...M], o.brolly === '#111' ? '#22262c' : c); }
  });
}
/** The visitor's shopkeeper stands nearest the camera, so this one is modelled more finely than the crowd. */
function shopkeeper(k: Kit, who: number) {
  const skin = '#b87a4b', hair = '#1b1716', shirt = '#f4f1ea', on = (l: Limb, fn: () => void, dye = 0) => { k.tag = [who, LIMB.indexOf(l), dye]; fn(); };
  const side: [number, number][] = [[0.15, 0.5], [0.165, 0.62], [0.162, 0.86], [0.17, 1.06], [0.182, 1.22], [0.178, 1.32], [0.15, 1.385], [0.1, 1.42], [0.062, 1.44]];
  const wrap = (from: number, to: number, out: number, a = Math.PI) => { const g = new THREE.LatheGeometry(new THREE.SplineCurve(side.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(240).filter((_, i) => i % 3 === 0).filter((v) => v.y >= from && v.y <= to).map((v) => new THREE.Vector2(v.x + out, v.y)), 48, -a, a * 2); return g.scale(1.16, 1, 0.84); };
  for (const [d, a, b] of [[1, 'thighL', 'shinL'], [-1, 'thighR', 'shinR']] as [number, Limb, Limb][]) {
    on(a, () => k.cyl(0.092, 0.076, 0.46, d * 0.088, 0.4, 0, '#2b3037', { seg: 20 }));
    on(b, () => { k.cyl(0.074, 0.064, 0.4, d * 0.088, 0.06, 0, '#2b3037', { seg: 20 }); k.add(new THREE.CapsuleGeometry(0.052, 0.13, 6, 14), d * 0.088, 0.05, 0.045, '#f4efe6', { rx: Math.PI / 2 }); });
  }
  on('body', () => {
    k.add(wrap(0.5, 1.5, 0), 0, 0, 0, shirt); k.cyl(0.056, 0.062, 0.12, 0, 1.4, 0, skin, { seg: 28 });
    for (const d of [-1, 1]) k.add(new THREE.CapsuleGeometry(0.017, 0.075, 6, 14), d * 0.038, 1.415, 0.058, '#ffffff', { rz: d * -0.95, rx: -0.5 }); // collar
    for (let i = 0; i < 2; i++) k.ball(0.0075, 0, 1.36 - i * 0.055, 0.148 + i * 0.006, '#c9c2b4', { d: 2 });
  });
  on('body', () => { // apron, in whatever colour the shop is
    k.add(wrap(0.5, 1.21, 0.012, 1.02), 0, 0, 0, '#fff'); k.add(wrap(0.9, 0.935, 0.017), 0, 0, 0, '#fff');
    for (const d of [-1, 1]) k.tube([[d * 0.105, 1.2, 0.147], [d * 0.115, 1.3, 0.135], [d * 0.1, 1.385, 0.07], [d * 0.085, 1.41, 0]], 0.013, '#fff', { seg: 24, sides: 10 });
  }, 1);
  on('body', () => { k.tube([[-0.07, 1.06, 0.16], [-0.068, 0.985, 0.158], [0.068, 0.985, 0.158], [0.07, 1.06, 0.16]], 0.0032, '#fff8ea', { seg: 40, sides: 6 }); });
  for (const [d, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']] as [number, Limb, Limb][]) {
    on(a, () => k.add(new THREE.CapsuleGeometry(0.06, 0.24, 10, 26), d * 0.228, 1.2, 0, shirt));
    on(b, () => { k.add(new THREE.CapsuleGeometry(0.044, 0.2, 8, 22), d * 0.235, 0.955, 0, skin); k.cyl(0.058, 0.056, 0.055, d * 0.235, EL - 0.075, 0, '#ffffff', { seg: 26 }); k.add(new THREE.SphereGeometry(0.053, 22, 16).scale(0.85, 1.15, 0.7), d * 0.235, EL - 0.31, 0, skin); k.add(new THREE.CapsuleGeometry(0.015, 0.035, 6, 12), d * 0.192, EL - 0.29, 0.012, skin, { rz: d * -0.5 }); });
  }
  on('head', () => {
    k.add(new THREE.SphereGeometry(0.152, 40, 30).scale(0.98, 1.06, 1), 0, 1.615, 0, skin); for (const d of [-1, 1]) k.add(new THREE.SphereGeometry(0.032, 16, 12).scale(0.55, 1, 0.8), d * 0.15, 1.61, 0, skin);
    k.add(new THREE.SphereGeometry(0.166, 44, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 1.632, -0.014, hair, { rx: -0.4 }); k.add(new THREE.SphereGeometry(0.075, 26, 18).scale(1.45, 0.62, 0.8), 0.035, 1.765, 0.075, hair, { rz: -0.16 });
    for (const d of [-1, 1]) { k.add(new THREE.SphereGeometry(0.0165, 18, 14).scale(1, 1.2, 0.6), d * 0.052, 1.628, 0.143, '#17130f'); k.ball(0.005, d * 0.052 + 0.005, 1.636, 0.1535, '#ffffff', { d: 2, glow: '#ffffff', gi: 0.6 }); k.add(new THREE.CapsuleGeometry(0.0055, 0.034, 5, 10), d * 0.053, 1.672, 0.139, hair, { rz: Math.PI / 2 + d * -0.14 }); }
    k.add(new THREE.SphereGeometry(0.017, 16, 12), 0, 1.598, 0.153, '#ab6d40'); k.add(new THREE.TorusGeometry(0.042, 0.0062, 10, 28, 2.1), 0, 1.583, 0.137, '#5a2b1e', { rz: Math.PI + 0.52, rx: 0.16 });
  });
}
function cat(k: Kit, who: number, c: string, belly = '#fff8ec') {
  const on = (l: Limb, fn: () => void) => { k.tag = [who, LIMB.indexOf(l), 0]; fn(); };
  on('body', () => { k.add(new THREE.SphereGeometry(0.16, 12, 9).scale(0.85, 1.12, 1), 0, 0.17, -0.04, c); k.add(new THREE.SphereGeometry(0.11, 10, 8).scale(0.8, 1.3, 0.8), 0, 0.17, 0.07, belly); for (const d of [-1, 1]) k.cyl(0.026, 0.03, 0.17, d * 0.055, 0, 0.13, belly, { seg: 6 }); k.ball(0.105, 0, 0.42, 0.06, c, { d: 2 }); for (const d of [-1, 1]) { k.cone(0.042, 0.09, d * 0.062, 0.485, 0.05, c, { seg: 4 }); k.ball(0.014, d * 0.04, 0.435, 0.155, '#17130f', { d: 1 }); } k.ball(0.045, 0, 0.395, 0.14, belly, { d: 1 }); });
  on('tail', () => k.tube([[0, 0.05, -0.17], [0.12, 0.08, -0.27], [0.18, 0.24, -0.27], [0.12, 0.38, -0.24]], 0.028, c, { seg: 8 }));
}

export interface Shop { x: number; w: number }
type Pop = (icon: Icon, x: number, y: number, z: number) => void;
export type Heard = (what: 'shutter' | 'beep' | 'kompang', x: number) => void;

export function createPeople(places: Shop[], from: number, to: number, small: boolean, pop: Pop, heard: Heard) {
  const kit = new Kit(), all: Body[] = [], minds: ((dt: number, s: number) => void)[] = [], r = rng(41);
  const S = places.map((p) => p.x), rain = { on: 0, open: 0 };
  const add = (o: Look | string | null, x: number, z: number, ry = 0, more: Partial<Body> = {}) => {
    const b: Body = { x, y: z < 0.3 ? 0.27 : 0, z, ry, ph: r() * 6, st: 0, sit: 0, lean: 0, aL: 0, aR: 0, eL: 0.1, eR: 0.1, umb: 0, head: 0, s: 1, tint: new THREE.Color(), dye: 0, ...more };
    o === null ? shopkeeper(kit, all.length) : typeof o === 'string' ? cat(kit, all.length, o) : model(kit, all.length, o); all.push(b); return b;
  };
  const near = (v: number, t: number, by: number) => (Math.abs(t - v) <= by ? t : v + Math.sign(t - v) * by);
  const spin = (b: Body, a: number, dt: number) => { let d = (a - b.ry) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; b.ry += d * Math.min(1, dt * 9); };
  const ease = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));
  /** Walk towards a point; true once there. */
  const go = (b: Body, x: number, z: number, v: number, dt: number) => {
    const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), step = v * dt;
    if (d < 0.03) { b.st = ease(b.st, 0, 12, dt); return true; }
    spin(b, Math.atan2(dx, dz), dt); const m = Math.min(1, step / d); b.x += dx * m; b.z += dz * m; b.ph += (step * 4.7) / b.s; b.st = ease(b.st, Math.min(1.35, 0.5 + v * 0.4), 9, dt); b.y = ease(b.y, b.z < 0.35 && b.x > from && b.x < to ? 0.27 : b.z > 3 ? -0.15 : 0, 16, dt); return false;
  };
  const hold = (b: Body, aR: number, eR: number, dt: number, aL = b.aL, eL = b.eL) => { b.aR = ease(b.aR, aR, 9, dt); b.eR = ease(b.eR, eR, 9, dt); b.aL = ease(b.aL, aL, 9, dt); b.eL = ease(b.eL, eL, 9, dt); };
  const every = (gap: number, first: number, fn: () => void) => { let t = first; return (dt: number) => { t -= dt; if (t <= 0) { t = gap; fn(); } }; };
  const brolly = (b: Body, dt: number, want = rain.on > 0.25) => { const v = b as Body & { v?: number }; v.v = ((v.v ?? 0) + ((want ? 1 : 0) - b.umb) * 160 * dt) * Math.exp(-11 * dt); b.umb = Math.max(0, b.umb + v.v * dt); if (b.umb < 0.02 && !want) b.umb = 0; if (b.umb > 0.1) hold(b, 0.45, 1.75, dt); return b.umb > 0.1; };

  // ---- 1. MaiGambar: a photographer and a family who will not all look at the camera.
  { const x = S[0], p = add({ top: '#2b3037', bottom: '#4a4f57', head: 'cap', cloth: '#ff5a4f', hold: 'camera', skin: 2 }, x - 0.1, 2.75, Math.PI, { aL: 1.05, aR: 1.05, eL: 1.35, eR: 1.35, lean: 0.12 });
    const f = [add({ wear: 'melayu', top: '#1f8a70', bottom: '#1f8a70', head: 'songkok', skin: 2 }, x - 0.62, 0.95, 0.1), add({ wear: 'kurung', top: '#e76f9a', bottom: '#d2527f', head: 'tudung', cloth: '#ffd3e0', skin: 3 }, x + 0.12, 0.92, -0.05), add({ top: '#ffd23f', bottom: '#1f8a70', skin: 2 }, x - 0.22, 1.25, 0, { s: 0.62 }), add({ wear: 'kurung', top: '#ff9f68', bottom: '#ff9f68', head: 'bun', skin: 3 }, x + 0.55, 1.2, -0.2, { s: 0.7 })];
    let kid = 0; const shoot = every(4.6, 2.2, () => { pop('flash', p.x, 1.66, p.z - 0.3); heard('shutter', x); kid = 1.4; });
    minds.push((dt, s) => { shoot(dt); kid -= dt; f[2].y = kid > 0 ? Math.abs(Math.sin(kid * 9)) * 0.16 : 0; f[2].aL = f[2].aR = kid > 0 ? 2.6 : 0; f[3].head = Math.sin(s * 0.7) * 0.7; f[0].aL = 0.1; p.lean = 0.12 + Math.sin(s * 0.9) * 0.03; p.x = x - 0.1 + Math.sin(s * 0.45) * 0.12; }); }
  // ---- 2. mAIspend: checking what is safe to spend before spending it.
  { const x = S[1], a = add({ top: '#f4a236', bottom: '#39424e', head: 'long', hold: 'phone', skin: 3 }, x + 1.05, 1.3, 0.35), b = add({ top: '#ffffff', bottom: '#2a3658', skin: 0, hold: 'phone' }, x - 0.7, -0.7, 0.2);
    const ring = every(6.2, 3, () => pop('rm', a.x, 2.05, a.z));
    minds.push((dt, s) => { hold(a, 0.55, 1.5, dt); a.head = Math.sin(s * 0.6) * 0.12; hold(b, 0.5, 1.45, dt); ring(dt); }); }
  // ---- 3. Visualizer: tries on a whole palette, one colour at a time.
  { const x = S[2], b = add({ top: '#ffffff', bottom: '#2b3037', skin: 2, dye: true, head: 'hair' }, x + 0.35, 1.35, 0, { dye: 1 }), c = add({ top: '#f4efe6', bottom: '#5b7fa6', wear: 'apron', cloth: '#5b3fd6', head: 'tudung', skin: 3 }, x - 0.75, 1.25, 0.7);
    const P = ['#e5383b', '#f48c06', '#ffd23f', '#2a9d5c', '#1481ba', '#5b3fd6', '#c2349b'].map((h) => new THREE.Color(h)); let i = 0; b.tint.copy(P[0]);
    const swap = every(2.1, 1.4, () => { i = (i + 1) % P.length; if (i % 3 === 0) pop('paint', b.x, 2.05, b.z); });
    minds.push((dt, s) => { swap(dt); b.tint.lerp(P[i], 1 - Math.exp(-14 * dt)); const l = Math.sin(s * 1.5); hold(b, l > 0 ? 1.1 : 0.1, l > 0 ? 0.5 : 0.1, dt, l > 0 ? 0.1 : 1.1, l > 0 ? 0.1 : 0.5); b.head = -l * 0.5; hold(c, 1.1 + Math.sin(s * 3) * 0.1, 0.5, dt); }); }
  // ---- 4. The cooperative: members waiting their turn.
  { const x = S[3], look: Look[] = [{ wear: 'kurung', top: '#7a5ac8', bottom: '#6a48bd', head: 'tudung', cloth: '#d9c9ff', skin: 2 }, { top: '#e9e4d8', bottom: '#6b6152', head: 'grey', skin: 1 }, { wear: 'sari', top: '#b5179e', bottom: '#d6336c', head: 'bun', cloth: '#ffd23f', skin: 0 }];
    const q = look.map((o, i) => add(o, x + 1 + i * 0.52, -1.52, 0, { sit: 1, y: -0.11, aL: 0.55, aR: 0.55, eL: 0.7, eR: 0.7 })), clerk = add({ wear: 'melayu', top: '#0f4fa8', bottom: '#0f4fa8', head: 'songkok', cloth: '#2fbf71', skin: 2 }, x - 0.3, -3.95, 0, { aL: 0.7, aR: 0.7, eL: 0.6, eR: 0.6 });
    const call = every(7.4, 4, () => pop('queue', clerk.x, 2.35, -3.5)); minds.push((dt, s) => { call(dt); q.forEach((b, i) => (b.head = Math.sin(s * 0.5 + i * 2) * 0.55)); }); }
  // ---- 5. HADIR: one after another, phone out, scan, green tick, in.
  { const x = S[4], n = small ? 4 : 5; for (let i = 0; i < n; i++) {
      const girl = i % 2, b = add(girl ? { wear: 'kurung', top: '#ffffff', bottom: '#16a3b8', head: 'tudung', cloth: '#ffffff', bag: '#e5386d', hold: 'phone', skin: 1 + (i % 3) } : { top: '#ffffff', bottom: '#4d5a34', bag: i % 4 ? '#2a3658' : '#f48c06', hold: 'phone', skin: i % 3 }, x + 4 + i * 1.15, 2.05, -Math.PI / 2, { s: 0.88 });
      let stage = 0, wait = 0;
      minds.push((dt) => {
        if (stage === 0) { hold(b, 0, 0.1, dt); if (go(b, x + 2, 0.75 + (i % 2) * 0.05, rain.on > 0.3 ? 2.4 : 1.25, dt)) { stage = 1; wait = 0.75; } }
        else if (stage === 1) { spin(b, Math.PI, dt); b.st = ease(b.st, 0, 12, dt); hold(b, 1.25, 0.35, dt); wait -= dt; if (wait < 0) { pop('tick', b.x, 2.05, b.z); heard('beep', x); stage = 2; } }
        else if (stage === 2) { hold(b, 0, 0.1, dt); if (go(b, x + 0.9 - i * 0.3, -1.6, 1.25, dt)) stage = 3; }
        else if (stage === 3) { if (go(b, x + 0.6 - i * 0.3, -3.7, 1.25, dt)) { stage = 4; wait = 1 + i * 0.25; } }
        else { b.s = 0; wait -= dt; if (wait < 0) { b.s = 0.88; b.x = x + 7.4 + i * 0.3; b.z = 2.05; b.y = 0; stage = 0; } }
      }); } }
  // ---- 6. The hall: a couple on the dais, a kompang group at the door, guests with presents.
  { const x = S[5]; add({ wear: 'melayu', top: '#f3e3b3', bottom: '#f3e3b3', head: 'tanjak', cloth: '#d8a531', skin: 2 }, x - 0.42, -4.62, 0, { sit: 1, y: 0.33, aL: 0.5, aR: 0.5, eL: 0.6, eR: 0.6 }); add({ wear: 'kurung', top: '#fff3d6', bottom: '#f3e3b3', head: 'crown', cloth: '#fff8ea', skin: 3 }, x + 0.42, -4.62, 0, { sit: 1, y: 0.33, aL: 0.5, aR: 0.5, eL: 0.6, eR: 0.6 });
    const band = [-3.35, -2.1, 2.1, 3.35].map((d, i) => add({ wear: 'melayu', top: '#7b1e3a', bottom: '#7b1e3a', head: 'songkok', cloth: '#e2b04a', hold: 'drum', skin: 1 + (i % 3) }, x + d, 0.72, 0, { aL: 0.75, eL: 1.1 }));
    let beat = -1; const pat = [1, 0, 1, 1, 0, 1, 0, 1]; // the "pung-pak" of a wedding procession
    minds.push((dt, s) => { const n = Math.floor(s * 4.6), f = s * 4.6 - n; if (n !== beat) { beat = n; if (pat[n % 8]) heard('kompang', x); } band.forEach((b, i) => { const hit = pat[(n + (i % 2)) % 8]; b.eR = 1.25 - (hit ? Math.exp(-f * 5) * 0.55 : 0); b.aR = 0.62; b.lean = Math.sin(s * 2.3 * Math.PI * 0.5) * 0.05; b.head = Math.sin(s * 0.8 + i) * 0.3; }); });
    const g: Look[] = [{ wear: 'kurung', top: '#3a86c8', bottom: '#2f6fa8', head: 'tudung', cloth: '#bfe0ff', hold: 'gift', skin: 2, brolly: '#e5386d' }, { wear: 'samfu', top: '#d3354a', bottom: '#2b2b33', head: 'bun', hold: 'gift', skin: 3, brolly: '#1481ba' }];
    g.forEach((o, i) => { const b = add(o, x - 5 + i * 9, 2.3, 0); let st = i; minds.push((dt) => { const wet = brolly(b, dt, rain.on > 0.25 && b.z > 0.4); if (!wet) hold(b, 0.75, 0.75, dt); if (st === 0) { if (go(b, x, 2 - i * 0.2, 1.05, dt)) st = 1; } else if (st === 1) { if (go(b, x + (i ? 0.5 : -0.5), -3.1, 0.95, dt)) { st = 2; pop('heart', x, 2.75, -4); } } else if (st === 2) { if (go(b, x + (i ? 2.6 : -2.6), -3.7, 1, dt)) { b.s = 0; st = 3; } } else { b.s = 1; b.x = x + (i ? 7.5 : -7.5); b.z = 2.3; b.y = 0; st = 0; } }); }); }
  // ---- 7. The restaurant: tables taken, a waiter who never stops.
  { const x = S[6]; add({ top: '#2a9d5c', bottom: '#2b3037', skin: 0 }, x - 2.24, -1.2, 1.5, { sit: 1, y: -0.1, aR: 0.7, eR: 0.9, aL: 0.6, eL: 0.6 }); add({ wear: 'kurung', top: '#f4a236', bottom: '#e58e1c', head: 'tudung', cloth: '#fff0cf', skin: 2 }, x - 0.46, -1.1, -1.5, { sit: 1, y: -0.1, aR: 0.7, eR: 0.7, aL: 0.6, eL: 0.6 });
    const eat = add({ top: '#e5383b', bottom: '#39424e', head: 'grey', skin: 3 }, x + 2.24, -1, -1.5, { sit: 1, y: -0.1, aL: 0.6, eL: 0.6 }), w = add({ top: '#ffffff', bottom: '#1d2024', wear: 'apron', cloth: '#d3151f', head: 'cap', hold: 'tray', skin: 1 }, x, -2.9, 0);
    const stops = [[-0.2, -2.8], [-0.35, -0.35], [0.2, -0.3], [1.1, -2.6]]; let i = 0, wait = 0;
    minds.push((dt, s) => { eat.eR = 1.35 + Math.sin(s * 2.4) * 0.5; eat.aR = 0.7; hold(w, 0.5, 1.75, dt); if (wait > 0) { wait -= dt; b0(w, dt); } else if (go(w, x + stops[i][0], stops[i][1], 1.3, dt)) { if (i === 1 || i === 2) { wait = 1.1; if (i === 1) pop('table', x - 1.35, 2.1, -0.9); } i = (i + 1) % stops.length; } }); }
  function b0(b: Body, dt: number) { b.st = ease(b.st, 0, 12, dt); }
  // ---- 8. Gold: watching the price before buying.
  { const x = S[7]; const a = add({ wear: 'samfu', top: '#f2bd35', bottom: '#7e1512', head: 'bun', skin: 3 }, x - 0.45, 0.85, 2.6), b = add({ top: '#1f2a44', bottom: '#39424e', hold: 'phone', skin: 2 }, x + 0.35, 0.9, -2.5); const up = every(5.4, 2.6, () => pop('up', x, 2.1, 0.9)); minds.push((dt, s) => { up(dt); hold(b, 0.7, 1.3, dt); b.head = Math.sin(s * 0.7) * 0.5; hold(a, Math.sin(s * 0.7) > 0.4 ? 1.35 : 0.1, 0.2, dt); }); }

  // ---- the empty lot: two cats own it until somebody moves in, then the customers come.
  { const c = add('#e8903a', -1.55, 1.15, 0.5), d = add('#3a3a40', 0.1, 0.8, -0.3, { s: 0.85 }); let t = 0; minds.push((dt, s) => { c.ph = s * 3; d.ph = s * 2.4 + 2; const shy = rain.on > 0.3; c.z = near(c.z, shy ? -0.7 : 1.15, dt * 2.4); c.y = c.z < 0.35 ? 0.27 : 0; d.z = near(d.z, shy ? -0.9 : 0.8, dt * 2.4); d.y = d.z < 0.35 ? 0.27 : 0; t += dt; }); }
  let opened = false, cheer = 0, wave = 0;
  // Whoever runs the new shop, in its colours, out front to meet people.
  const keeper = add(null, -0.85, 1.95, -0.2, { dye: 1, s: 0 });
  minds.push((dt, s) => { keeper.s = ease(keeper.s, opened ? 1.05 : 0, 7, dt); wave = Math.max(0, wave - dt); hold(keeper, wave > 0 ? 2.75 : 0.08, wave > 0 ? 0.45 + Math.sin(s * 11) * 0.4 : 0.2, dt, 0.08, 0.2); keeper.lean = 0.03 + Math.sin(s * 1.3) * 0.015; keeper.head = Math.sin(s * 0.55) * 0.14; });
  const queue: Look[] = [{ top: '#ff7a59', bottom: '#2b3037', head: 'long', skin: 3, hold: 'phone', brolly: '#ffd23f' }, { wear: 'melayu', top: '#2f9e8f', bottom: '#2f9e8f', head: 'songkok', skin: 1, brolly: '#1481ba' }, { wear: 'kurung', top: '#8b5fd0', bottom: '#7a4fc0', head: 'tudung', cloth: '#efe4ff', skin: 2, brolly: '#e5386d' }, { top: '#ffd23f', bottom: '#3a5fa0', skin: 0, brolly: '#2a9d5c' }, { wear: 'sari', top: '#0e9f6e', bottom: '#12b981', head: 'bun', cloth: '#ff9f1c', skin: 0, brolly: '#5b3fd6' }];
  const line: Body[] = [];
  queue.slice(0, small ? 4 : 5).forEach((o, i) => { const z = 1.9 + (i % 3) * 0.28, b = add(o, -9 + i * 4.6, z, i % 2 ? 1.57 : -1.57); line.push(b); let dir = i % 2 ? 1 : -1; const v = 0.95 + r() * 0.35;
    minds.push((dt, s) => { brolly(b, dt); if (b.umb < 0.1) hold(b, 0, 0.1, dt, cheer > 0 && opened ? 2.7 : 0, 0.1);
      if (opened) { const there = go(b, 0.35 + i * 0.62, 1 + i * 0.12, 2.6, dt); if (there) { spin(b, i ? -1.2 : Math.PI, dt); b.y = cheer > 0 ? Math.abs(Math.sin(s * 8 + i)) * 0.14 : 0; b.head = Math.sin(s * 0.8 + i * 1.7) * 0.4; } }
      else { b.head = 0; go(b, b.x + dir * 2, z, v, dt); if (b.x > to + 8) dir = -1; if (b.x < from - 9) dir = 1; } }); });
  // ---- everyone else: some brought an umbrella, some run for the five-foot way.
  const crowd: Look[] = [
    { wear: 'kurung', top: '#2aa6a0', bottom: '#23918b', head: 'tudung', cloth: '#d6fff8', hold: 'shopping', skin: 2, brolly: '#ff7a1a' }, { top: '#5b8def', bottom: '#23272e', skin: 3 }, { wear: 'samfu', top: '#ef7fa2', bottom: '#33384a', head: 'grey', skin: 3, brolly: '#c2349b' }, { top: '#f4efe6', bottom: '#6b6152', head: 'cap', cloth: '#d3151f', skin: 0 },
    { wear: 'kurung', top: '#ffb703', bottom: '#f59f00', head: 'tudung', cloth: '#fff4d1', skin: 1, brolly: '#2a9d5c' }, { top: '#19b27b', bottom: '#2a3658', head: 'long', skin: 2, brolly: '#1481ba' }, { top: '#c1440e', bottom: '#2b3037', skin: 1 }, { wear: 'melayu', top: '#4c6ef5', bottom: '#4c6ef5', head: 'songkok', cloth: '#ffd86b', skin: 2, brolly: '#e5383b' } ];
  crowd.slice(0, small ? 6 : 8).forEach((o, i) => { let dir = i % 2 ? 1 : -1, off = r() * 2; const z = 1.75 + ((i * 0.37) % 0.85), v = 0.9 + r() * 0.5, b = add(o, from - 4 + ((i + 0.5) / 8) * (to - from + 8), z, dir * 1.57); let den = 0;
    minds.push((dt, s) => {
      const run = !o.brolly && rain.on > 0.25; if (o.brolly) { brolly(b, dt); if (b.umb < 0.1) hold(b, 0, 0.1, dt); } else hold(b, run && b.z > 0.6 ? 2.7 : 0, run && b.z > 0.6 ? 0.9 : 0.1, dt, 0, 0.1);
      if (run) { if (!den) { const n = [0, ...S].reduce((a, c) => (Math.abs(c - b.x) < Math.abs(a - b.x) ? c : a)); den = n + 0.9 - off * 0.5 || 0.01; } if (go(b, den, -0.25 - off * 0.12, 3.6, dt)) { spin(b, 0, dt); b.head = Math.sin(s * 0.7 + i) * 0.6; } return; }
      den = 0; b.head = 0; go(b, b.x + dir * 2, z, v, dt); if (b.x > to + 9) dir = -1; if (b.x < from - 9) dir = 1; }); });

  // ---- the one mesh
  const N = all.length, data = new Float32Array(N * 5 * 4), tex = new THREE.DataTexture(data, 5, N, THREE.RGBAFormat, THREE.FloatType); const uCrowd = { value: tex };
  const mat = paint({}, (s) => {
    s.uniforms.uCrowd = uCrowd;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SKIN}`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, posed = position; pose(posed, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = posed;').replace('vGlow = glow;', 'vGlow = glow + vColor.rgb * (crowd(0).z < -2.4 ? .5 : .13);').replace('#include <color_vertex>', '#include <color_vertex>\n{ vec4 dye = crowd(4); vColor.rgb = mix(vColor.rgb, dye.rgb, dye.a * tag.z); }');
  });
  const mesh = kit.mesh(mat); mesh.castShadow = false; mesh.frustumCulled = false;
  function write() { for (let i = 0; i < N; i++) { const b = all[i]; data.set([b.x, b.y, b.z, b.ry, b.ph, b.st, b.sit, b.lean, b.aL, b.aR, b.eL, b.eR, Math.min(b.umb, 1.15), b.head, b.s, 0, b.tint.r, b.tint.g, b.tint.b, b.dye], i * 20); } tex.needsUpdate = true; }
  write();
  return { mesh, uCrowd,
    step(dt: number, s: number, wet: number) { rain.on = wet; cheer = Math.max(0, cheer - dt); for (const m of minds) m(dt, s); write(); },
    /** The shopkeeper waves; `glad` makes the queue outside jump as well. */
    greet(glad = false) { wave = glad ? 1.5 : 2.4; if (glad) cheer = 3; }, dress(c: string) { keeper.tint.set(c); },
    open(on: boolean) { if (on && !opened) { cheer = 9; line.forEach((b, i) => { if (Math.abs(b.x) > 10) { b.x = -9 - i * 0.9; b.y = 0; } }); } opened = on; } };
}
