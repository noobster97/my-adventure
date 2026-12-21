// The SYAFIQ MS-06, built in code. Ported 1:1 from the approved study (docs/planning/studies/origin-machine-v5.html).
// Strict 5 x 2 grid; every layer has its own height band so nothing intersects:
// shell 0–0.30 · logic board 0.16–0.25 (inside the shell) · inserts 0.28–0.38 · plate 0.29–0.40.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PAL = {
  hot: '#d9876b', shell: '#56606b', shadow: '#33465a', ground: '#c7d3de',
  c: { orange: '#f0ab90', cobalt: '#7f98c0', sun: '#f2d696', mint: '#9dd1bb', lilac: '#c4b6e6', key: '#fbf8f3' },
};
const MONO = '"Geist Mono Variable", ui-monospace, monospace';
const SANS = '"Geist Variable", system-ui, sans-serif';

export const W = 6.2, D = 3.0, TOP = 0.4;
type Cell = { x: number; z: number; w: number; d: number; id?: string; name?: string; href?: string };
export const CELLS: Record<string, Cell> = {
  screen: { x: -1.8, z: -0.6, w: 2.2, d: 1.0 },
  keys: { x: -1.8, z: 0.6, w: 2.2, d: 1.0 },
  integ: { x: 0, z: -0.6, w: 1.0, d: 1.0, id: '02', name: 'Ports', href: '#build' },
  data: { x: 1.2, z: -0.6, w: 1.0, d: 1.0, id: '03', name: 'Levels', href: '#build' },
  intel: { x: 2.4, z: -0.6, w: 1.0, d: 1.0, id: '04', name: 'Dial', href: '#build' },
  idea: { x: 0, z: 0.6, w: 1.0, d: 1.0, id: '00', name: 'Idea in' },
  exp: { x: 1.2, z: 0.6, w: 1.0, d: 1.0, id: '05', name: 'Faders', href: 'lab/payment/' },
  next: { x: 2.4, z: 0.6, w: 1.0, d: 1.0, id: '06', name: 'Lens', href: '#build' },
};
export const KEYS = [
  { label: 'BUILD', name: 'How I build', href: '#build' }, { label: 'WORK', name: 'Work', href: '#work' }, { label: 'LAB', name: 'Lab', href: 'lab/payment/' },
  { label: 'SERV', name: 'Services', href: '#services' }, { label: 'ABOUT', name: 'About', href: '#about' }, { label: 'CONT', name: 'Contact', href: '#contact' },
];

const alu = new THREE.MeshPhysicalMaterial({ color: '#e6e4df', metalness: 1, roughness: 0.4, anisotropy: 0.6, anisotropyRotation: Math.PI / 2 });
const aluDark = new THREE.MeshPhysicalMaterial({ color: '#c6c5c1', metalness: 1, roughness: 0.48 });
const shell = new THREE.MeshPhysicalMaterial({ color: PAL.shell, metalness: 0.45, roughness: 0.55 });
const plastic = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.5 });
const black = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.55 });
const steel = new THREE.MeshStandardMaterial({ color: '#e2e2e2', metalness: 1, roughness: 0.2 });
const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transmission: 1, thickness: 0.2, ior: 1.5 });
export const glow = (c: string, i = 1.5) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i * 0.45, roughness: 0.4 });

const rb = (w: number, h: number, d: number, r = 0.03, s = 5) => new RoundedBoxGeometry(w, h, d, s, r);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; return o; };
const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx?: number, ry = 0) => { o.position.set(x, y, z); if (rx !== undefined) o.rotation.set(rx, ry, 0); return o; };
export const texCanvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
function print(w: number, d: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, res = 900) {
  const t = texCanvas(res, Math.round((res * d) / w), draw);
  const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, metalness: 0.2 }), false);
  m.rotation.x = -Math.PI / 2; return m;
}
function knurl(r: number, h: number, teeth = 90) {
  const g = new THREE.CylinderGeometry(r, r, h, teeth * 2, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x); if (Math.hypot(x, z) > r * 0.9) { const k = 1 + 0.02 * Math.sign(Math.sin(a * teeth)); p.setX(i, x * k); p.setZ(i, z * k); } }
  g.computeVertexNormals(); return g;
}
function rrect<P extends THREE.Path>(path: P, cx: number, cy: number, w: number, h: number, r: number) {
  const x = cx - w / 2, y = cy - h / 2;
  path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r); path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h); path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y); return path;
}

export type Instrument = {
  root: THREE.Group; parts: Record<string, THREE.Group>; layers: Record<string, THREE.Group>;
  screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; keys: THREE.Mesh[]; ball: THREE.Mesh; dial: THREE.Mesh; traces: THREE.Group;
  // Handles for the idle animation on the home page.
  alive: { bars: THREE.Mesh[]; led: THREE.Mesh; faders: THREE.Mesh[]; pupil: THREE.Mesh[] };
};

export function buildInstrument(): Instrument {
  const root = new THREE.Group();
  const parts: Record<string, THREE.Group> = {}, layers: Record<string, THREE.Group> = {};
  // Base shell, with the output slot on the front edge.
  const base = new THREE.Group(); base.add(put(mesh(rb(W, 0.3, D, 0.12, 6), shell), 0, 0.15, 0));
  base.add(put(mesh(rb(1.5, 0.045, 0.05, 0.02), black, false), 1.2, 0.17, D / 2 + 0.005));
  root.add(base); layers.base = base;
  // Logic board (01 Engineering).
  const board = new THREE.Group(); board.position.y = 0.16;
  board.add(put(mesh(rb(W - 0.3, 0.035, D - 0.3, 0.02), new THREE.MeshStandardMaterial({ color: PAL.shell, roughness: 0.6 })), 0, 0.018, 0));
  [[-1.8, -0.5, 1.2, 0.6], [0.0, -0.4, 0.5, 0.5], [1.4, 0.5, 0.6, 0.4], [-0.6, 0.6, 0.4, 0.3], [2.3, -0.5, 0.5, 0.5]].forEach(([x, z, w, d]) => board.add(put(mesh(rb(w, 0.05, d, 0.01), black), x, 0.06, z)));
  board.add(put(print(W - 0.4, D - 0.4, (g, w, h) => {
    g.strokeStyle = PAL.c.orange; g.globalAlpha = 0.6; g.lineWidth = 2;
    for (let k = 0; k < 40; k++) { const y = 20 + (k * (h - 40)) / 40, x2 = w * (0.3 + (0.6 * ((k * 37) % 10)) / 10); g.beginPath(); g.moveTo(20, y); g.lineTo(x2, y); g.lineTo(x2 + 20, y + 14); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#e9e4d6'; g.font = `500 22px ${MONO}`; g.fillText('LOGIC BOARD · BACKEND · MS-06 REV E', 30, h - 26);
  }), 0, 0.037, 0));
  // Memory chips (Data): three modules standing on the board, where the system keeps its records.
  const storage = new THREE.Group(); storage.name = 'storage'; board.add(storage);
  const memMat = new THREE.MeshPhysicalMaterial({ color: '#2f3a4a', roughness: 0.45, clearcoat: 0.4 });
  [2.1, 2.36, 2.62].forEach((x) => {
    storage.add(put(mesh(rb(0.18, 0.12, 0.95, 0.02), memMat), x, 0.1, 0.55)); // stays below the inserts when closed
    storage.add(put(mesh(rb(0.19, 0.02, 0.2, 0.006), glow(PAL.c.cobalt, 1.3), false), x, 0.165, 0.2));
  });
  storage.add(put(print(0.9, 0.22, (g, w, h) => { g.fillStyle = '#e9e4d6'; g.font = `600 40px ${MONO}`; g.textAlign = 'center'; g.fillText('MEMORY · DATA', w / 2, h / 2 + 14); }, 600), 2.36, 0.04, 1.15));
  root.add(board); layers.board = board; layers.storage = storage;
  // Module inserts.
  const inserts = new THREE.Group(); root.add(inserts); layers.inserts = inserts;
  const T = TOP - 0.02;
  const cell = (k: string, mat: THREE.Material = aluDark) => { const c = CELLS[k]; const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.name = k; g.add(put(mesh(rb(c.w - 0.04, 0.1, c.d - 0.04, 0.03), mat), 0, TOP - 0.07, 0)); inserts.add(g); parts[k] = g; return g; };
  const sc = cell('screen', black);
  const screen = mesh(new THREE.PlaneGeometry(2.04, 0.86), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), false) as unknown as Instrument['screen'];
  screen.rotation.x = -Math.PI / 2; screen.position.y = T + 0.003; sc.add(screen);
  const ks = cell('keys', shell); const keys: THREE.Mesh[] = [];
  KEYS.forEach((k, i) => { const key = mesh(rb(0.27, 0.09, 0.3, 0.035), plastic(PAL.c.key)); key.position.set(-0.9 + i * 0.36, T + 0.04, -0.12); key.userData = { kind: 'key', index: i, ...k, rest: key.position.y }; ks.add(key); keys.push(key); });
  ks.add(put(print(2.1, 0.22, (g, w, h) => { g.fillStyle = '#d8d6d0'; g.font = `500 30px ${MONO}`; g.textAlign = 'center'; KEYS.forEach((k, i) => g.fillText(k.label, w / 2 + ((-0.9 + i * 0.36) * w) / 2.1, h / 2 + 10)); }), 0, T + 0.002, 0.25));
  const ig = cell('integ');
  [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.18], [0.2, 0.18]].forEach(([x, z]) => {
    ig.add(put(mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 48), plastic(PAL.c.orange), false), x, T + 0.01, z));
    ig.add(put(mesh(new THREE.TorusGeometry(0.085, 0.02, 16, 48), steel, false), x, T + 0.03, z, Math.PI / 2));
    ig.add(put(mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 32), black, false), x, T + 0.025, z));
  });
  const dt = cell('data');
  for (let k = 0; k < 4; k++) dt.add(put(mesh(rb(0.68, 0.035, 0.1, 0.015), glow(k === 1 ? PAL.c.orange : PAL.c.cobalt, k === 1 ? 1.2 : 0.7), false), -0.05, T + 0.015, -0.3 + k * 0.17));
  dt.add(put(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), glow('#9ff2c9', 1.6), false), 0.38, T + 0.01, -0.3));
  const it = cell('intel');
  it.add(put(mesh(new THREE.TorusGeometry(0.38, 0.012, 12, 96), glow(PAL.c.sun, 1.4), false), 0, T + 0.004, 0, Math.PI / 2));
  const dial = put(mesh(knurl(0.33, 0.2), alu), 0, T + 0.1, 0); it.add(dial);
  const cap = new THREE.Group(); cap.position.y = T; dial.userData.cap = cap; it.add(cap);
  cap.add(put(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 64), glow('#ffcf7a', 0.9), false), 0, 0.205, 0));
  cap.add(put(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 64), glass, false), 0, 0.23, 0));
  cap.add(put(mesh(rb(0.03, 0.012, 0.12, 0.005), black, false), 0, 0.205, -0.27));
  const id = cell('idea', shell);
  id.add(put(mesh(new THREE.TorusGeometry(0.34, 0.025, 16, 80), steel, false), 0, T + 0.01, 0, Math.PI / 2));
  id.add(put(mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.04, 64), black, false), 0, T - 0.01, 0));
  const ball = mesh(new THREE.SphereGeometry(0.15, 48, 32), glow(PAL.c.orange, 1.1)); ball.position.set(0, T + 0.13, 0); ball.userData.rest = ball.position.y; id.add(ball);
  const ex = cell('exp');
  [-0.18, 0.12].forEach((x, k) => { ex.add(put(mesh(rb(0.035, 0.01, 0.72, 0.005), black, false), x, T + 0.003, 0)); ex.add(put(mesh(rb(0.16, 0.08, 0.11, 0.025), plastic(PAL.c.mint)), x, T + 0.04, k ? 0.18 : -0.1)); });
  ex.add(put(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 24), steel, false), 0.38, T + 0.01, -0.3));
  ex.add(put(mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.14, 12), steel), 0.38, T + 0.07, -0.33, -0.4));
  const nx = cell('next');
  nx.add(put(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 64), plastic(PAL.c.lilac)), 0, T + 0.04, 0));
  nx.add(put(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 64), black, false), 0, T + 0.06, 0));
  nx.add(put(mesh(new THREE.SphereGeometry(0.17, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass, false), 0, T + 0.07, 0));
  nx.add(put(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 16), glow(PAL.hot, 2), false), 0.36, T + 0.01, -0.36));
  // Top plate with one hole per cell, printed markings.
  const shape = rrect(new THREE.Shape(), 0, 0, W, D, 0.12);
  Object.values(CELLS).forEach((c) => shape.holes.push(rrect(new THREE.Path(), c.x, -c.z, c.w, c.d, 0.05)));
  const pg = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 12 });
  pg.rotateX(-Math.PI / 2); pg.translate(0, TOP - 0.112, 0);
  const plate = new THREE.Group(); plate.add(mesh(pg, alu)); root.add(plate); layers.plate = plate;
  plate.add(put(print(W - 0.2, D - 0.1, (g, w, h) => {
    const sx = w / (W - 0.2), sz = h / (D - 0.1), X = (x: number) => (x + (W - 0.2) / 2) * sx, Z = (z: number) => (z + (D - 0.1) / 2) * sz;
    g.fillStyle = '#4a4946'; g.font = `500 17px ${MONO}`;
    Object.values(CELLS).forEach((c) => { if (c.name) g.fillText(c.id === '02' ? 'PORTS · INTEGRATIONS' : c.name.toUpperCase(), X(c.x - c.w / 2), Z(c.z + c.d / 2) + 24); });
    g.fillText('SCREEN', X(-2.9), Z(-0.1) + 24); g.fillText('KEYS · NAVIGATE', X(-2.9), Z(1.1) + 24);
    g.font = `600 20px ${MONO}`; g.fillStyle = '#2b2a28'; g.fillText('SYAFIQ  MS-06', X(-2.9), Z(-1.1) - 26);
    g.font = `400 17px ${MONO}`; g.fillStyle = '#6b6a66'; g.textAlign = 'right'; g.fillText('IDEAS IN · SYSTEMS OUT · KEDAH, MY', X(2.9), Z(-1.1) - 26);
  }, 2400), 0, TOP + 0.0015, 0));
  // Traces: drawn when data flows (the idea sequence lights them one by one).
  const traces = new THREE.Group(); plate.add(traces);
  const alive = { bars: dt.children.slice(1, 5) as THREE.Mesh[], led: dt.children[5] as THREE.Mesh, faders: [ex.children[2], ex.children[4]] as THREE.Mesh[], pupil: [nx.children[2], nx.children[3]] as THREE.Mesh[] };
  for (const o of [...alive.bars, ...alive.faders, ...alive.pupil]) o.userData.base = o.position.clone();
  return { root, parts, layers, screen, keys, ball, dial, traces, alive };
}

/** Lit traces along the gutters, as straight segments between grid points (x, z). */
export function addTrace(I: Instrument, pts: [number, number][], col = PAL.c.orange) {
  const g = new THREE.Group(); const y = TOP + 0.004;
  for (let k = 1; k < pts.length; k++) {
    const a = new THREE.Vector3(pts[k - 1][0], y, pts[k - 1][1]), b = new THREE.Vector3(pts[k][0], y, pts[k][1]);
    const m = mesh(new THREE.BoxGeometry(0.026, 0.004, a.distanceTo(b)), glow(col, 1.6), false); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); g.add(m);
  }
  I.traces.add(g); return g;
}

/** The screen's content. */
export function screenTexture(mode: 'boot' | 'idea') {
  return texCanvas(2040, 860, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    const M = (s: string, x: number, y: number, c = '#efede8', sz = 40, wt = 500) => { g.fillStyle = c; g.font = `${wt} ${sz}px ${MONO}`; g.fillText(s, x, y); };
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; for (let x = 0; x < w; x += 68) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = '#efede8'; g.font = `200 170px ${SANS}`; g.fillText('syafiq', 90, 360);
    if (mode === 'boot') {
      g.fillStyle = PAL.hot; g.beginPath(); g.arc(1500, 430, 150, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#efede8'; g.lineWidth = 6; g.beginPath(); g.arc(1500, 430, 230, -1.2, 2.4); g.stroke();
      g.setLineDash([14, 14]); g.beginPath(); g.moveTo(1500, 200); g.lineTo(1500, 40); g.stroke(); g.setLineDash([]);
      M('WAITING FOR AN IDEA', 96, 520, PAL.hot, 44); M('PRESS THE IDEA  ·  OR A KEY TO NAVIGATE', 96, 590, '#8b8984', 34); M('06 MODULES ONLINE', 96, 760, '#5b5955', 30);
    } else {
      M('IDEA RECEIVED', 96, 520, PAL.c.mint, 44); M('INTEGRATION → DATA → INTELLIGENCE', 96, 590, '#8b8984', 34); M('SYSTEM OUT  ·  SCROLL TO SEE HOW', 96, 760, '#efede8', 30);
      [[1360, PAL.c.orange], [1560, PAL.c.cobalt], [1760, PAL.c.sun]].forEach(([x, c]) => { g.fillStyle = c as string; g.beginPath(); g.arc(x as number, 430, 60, 0, Math.PI * 2); g.fill(); });
    }
  });
}

/** The screen showing a real product screenshot, with a status line. */
export function productTexture(img: HTMLImageElement, title: string, index: string, status: string) {
  return texCanvas(2040, 860, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    const top = 96, pad = 40, bw = w - pad * 2, bh = h - top - pad;
    const r = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
    g.save(); g.beginPath(); g.rect(pad, top, bw, bh); g.clip();
    g.drawImage(img, pad + (bw - img.naturalWidth * r) / 2, top, img.naturalWidth * r, img.naturalHeight * r); g.restore();
    g.font = `500 38px ${MONO}`; g.fillStyle = '#efede8'; g.fillText(`${index}  ${title.toUpperCase()}`, pad, 64);
    g.fillStyle = status === 'live' ? PAL.c.mint : '#8b8984'; g.textAlign = 'right'; g.fillText(status === 'live' ? 'LIVE' : 'DELIVERED', w - pad, 64);
  });
}

/** A text screen: a heading line and up to ~9 mono lines. Lines starting with "!" are amber, "+" mint, "-" peach. */
export function textScreen(head: string, lines: string[]) {
  return texCanvas(2040, 860, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    g.fillStyle = PAL.hot; g.font = `600 44px ${MONO}`; g.fillText(head, 60, 92);
    lines.slice(0, 10).forEach((l, i) => {
      const c = l[0] === '!' ? '#ffcf7a' : l[0] === '+' ? PAL.c.mint : l[0] === '-' ? PAL.c.orange : l[0] === '~' ? '#8b8984' : '#efede8';
      const t = /^[!+\-~]/.test(l) ? l.slice(1) : l;
      g.fillStyle = c; g.font = `500 38px ${MONO}`; g.fillText(t, 60, 172 + i * 66);
    });
  });
}
/** The year screen for the Path page. */
export function yearScreen(year: string, role: string, org: string, note: string) {
  return texCanvas(2040, 860, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#efede8'; g.font = `200 220px ${SANS}`; g.fillText(year, 60, 280);
    g.font = `500 46px ${MONO}`; g.fillText(role.toUpperCase(), 66, 420);
    g.fillStyle = '#8b8984'; g.font = `500 38px ${MONO}`; g.fillText(org.toUpperCase(), 66, 490);
    g.fillStyle = PAL.c.mint; g.fillText(note.toUpperCase(), 66, 760);
  });
}
