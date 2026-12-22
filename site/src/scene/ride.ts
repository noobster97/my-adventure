// The ride: a kapcai, five deliveries that between them stop at every shop, and the paddy fields on the far side of the
// road, which only exist while somebody is riding (the other cameras stand where they would be).
import * as THREE from 'three';
import { Kit, night, rng, shape } from './kit';
import { ROAD } from './weather';
import type { Icon } from './weather';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, damp = (a: number, b: number, l: number, dt: number) => lerp(a, b, 1 - Math.exp(-l * dt));
/** Where each job starts and ends: 0–7 are the shops, 8 is the visitor's own lot. */
export const JOBS: { what: string; from: number; to: number; icon: Icon }[] = [
  { what: 'Four teh tarik', from: 6, to: 0, icon: 'table' }, { what: 'A wedding album', from: 0, to: 5, icon: 'heart' }, { what: 'A medal for the best student', from: 7, to: 4, icon: 'tick' }, { what: 'Colour samples', from: 2, to: 1, icon: 'paint' }, { what: 'A key', from: 3, to: 8, icon: 'key' },
];
export interface RideState { job: number; carrying: boolean; at: number; target: number; metres: number; side: -1 | 0 | 1; speed: number; time: number; done: boolean; busy: boolean }
export type RideEvent = 'pick' | 'drop' | 'bump' | 'done';
export const keys = { gas: 0, brake: 0, steer: 0 };

/** Facing +x. The front end turns separately. */
export function kapcai(k: Kit, front: Kit, o: { rider: boolean }) {
  const R = 0.29, red = '#d3151f', wheel = (q: Kit, x: number) => { q.torus(R - 0.045, 0.05, x, R, 0, '#17191d'); q.cyl(0.05, 0.05, 0.13, x, R, -0.065, '#c8cdd1', { rx: Math.PI / 2, seg: 10 }); for (let i = 0; i < 5; i++) q.box(0.016, 0.44, 0.016, x + Math.sin(i * 0.628) * 0, R - 0.22 * Math.cos(i * 0.628) , 0, '#dfe3e6', { rz: i * 0.628 }); };
  wheel(k, -0.6); k.tube([[0.4, 0.86, 0], [0.24, 0.52, 0], [-0.05, 0.4, 0], [-0.42, 0.52, 0], [-0.72, 0.68, 0]], 0.085, red, { seg: 14, sides: 8 }); k.box(0.36, 0.2, 0.2, -0.06, 0.22, 0, '#8f979c'); k.tube([[-0.05, 0.24, 0.12], [-0.4, 0.22, 0.15], [-0.86, 0.33, 0.15]], 0.04, '#c8cdd1', { seg: 8 });
  k.box(0.68, 0.12, 0.26, -0.34, 0.72, 0, '#1d2024'); k.add(new THREE.TorusGeometry(0.34, 0.055, 6, 14, 2.2), -0.6, 0.3, 0, red, { rz: 0.5 }); k.box(0.05, 0.1, 0.16, -0.83, 0.62, 0, '#e3262e', { glow: '#ff2a2a', gi: 1.6 }); k.box(0.02, 0.14, 0.2, -0.86, 0.4, 0, '#f6f4ee');
  for (const z of [-0.17, 0.17]) k.cut(shape([[0.2, 0.36], [0.36, 0.34], [0.5, 0.86], [0.38, 0.92]]), 0.03, 0, 0, z - 0.015, '#f6f4ee');
  k.box(0.5, 0.46, 0.5, -0.8, 0.86, 0, '#0e9f6e'); k.box(0.52, 0.06, 0.52, -0.8, 1.3, 0, '#0b7f58'); k.box(0.012, 0.22, 0.3, -1.056, 0.98, 0, '#fff8ea', { glow: '#fff8ea', gi: 0.4 });
  // Front end, modelled around the steering head at (0.44, 0).
  const f = front, X = 0.44; f.at(-X, 0, 0, () => { wheel(f, 0.64); f.add(new THREE.TorusGeometry(0.34, 0.05, 6, 12, 1.7), 0.64, 0.3, 0, '#f6f4ee', { rz: 0.55 }); for (const z of [-0.07, 0.07]) f.tube([[0.64, 0.3, z], [0.46, 0.92, z]], 0.028, '#c8cdd1', { seg: 3 }); f.box(0.17, 0.2, 0.22, 0.47, 0.88, 0, red); f.cyl(0.085, 0.07, 0.06, 0.55, 0.98, 0, '#fff', { rz: -Math.PI / 2, seg: 16, glow: '#fff3c9', gi: 2 }); f.tube([[0.34, 1.12, -0.33], [0.43, 1.06, -0.12], [0.43, 1.06, 0.12], [0.34, 1.12, 0.33]], 0.022, '#22262b', { seg: 10 }); for (const z of [-0.26, 0.26]) { f.tube([[0.4, 1.08, z], [0.44, 1.26, z * 1.15]], 0.01, '#22262b', { seg: 2 }); f.box(0.02, 0.08, 0.12, 0.44, 1.24, z * 1.15, '#22262b'); }
    f.box(0.24, 0.17, 0.3, 0.74, 0.72, 0, '#aab2b8'); f.box(0.2, 0.02, 0.26, 0.74, 0.885, 0, '#2b3037'); });
  if (!o.rider) { k.ball(0.17, -0.3, 0.95, 0, '#ffd21f', { d: 2 }); k.box(0.1, 0.09, 0.24, -0.17, 0.92, 0, '#22333d'); return; }
  const J = '#0e9f6e';
  k.at(-0.28, 0.82, 0, () => { k.cyl(0.19, 0.17, 0.56, 0, 0, 0, J, { rz: -0.16, seg: 12 }); k.ball(0.185, 0.09, 0.55, 0, J, { d: 2 }); k.box(0.02, 0.09, 0.3, -0.13, 0.28, 0, '#fff8a8', { rz: -0.16, glow: '#fff8a8', gi: 0.9 }); k.cyl(0.06, 0.07, 0.1, 0.12, 0.66, 0, '#a8704a', { seg: 8 });
    k.ball(0.15, 0.15, 0.84, 0, '#a8704a', { d: 2 }); k.add(new THREE.SphereGeometry(0.19, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), 0.14, 0.86, 0, '#ffd21f', { rz: 0.12 }); k.box(0.39, 0.05, 0.1, 0.14, 0.93, 0, '#c4161c', { rz: 0.06 }); k.box(0.05, 0.12, 0.26, 0.31, 0.84, 0, '#22333d', { rz: 0.12 });
    for (const z of [-1, 1]) { k.tube([[0.07, 0.52, z * 0.2], [0.3, 0.36, z * 0.3], [0.62, 0.3, z * 0.3]], 0.058, J, { seg: 8, sides: 7 }); k.ball(0.06, 0.64, 0.3, z * 0.3, '#17191d', { d: 1 }); k.tube([[0, 0.04, z * 0.12], [0.22, 0.05, z * 0.2], [0.4, 0.02, z * 0.2]], 0.088, '#2a3658', { seg: 6, sides: 8 }); k.tube([[0.4, 0.02, z * 0.2], [0.35, -0.2, z * 0.2], [0.3, -0.42, z * 0.2]], 0.07, '#2a3658', { seg: 5, sides: 8 }); k.box(0.26, 0.09, 0.11, 0.36, -0.52, z * 0.2, '#f4efe6'); }
  });
}

function acrossTheRoad(mat: THREE.Material, a: number, b: number) {
  const g = new THREE.Group(), k = new Kit(), r = rng(1957), L = b - a + 260, mid = (a + b) / 2, Z = 16.5;
  let i = 0; for (let x = a - 60; x < b + 60; x += 1) k.box(1, 0.2, 0.26, x + 0.5, -0.17, Z, i++ % 2 ? '#f6f4ee' : '#24282d');
  k.box(L, 0.16, 3, mid, -0.16, Z + 1.6, '#7fb255'); k.box(L, 0.3, 0.7, mid, -0.14, Z + 3.4, '#8a7350'); k.box(L, 0.02, 70, mid, -0.13, Z + 38, '#7d9b52'); for (let j = 0; j < 9; j++) k.box(L, 0.2, 0.5, mid, -0.12, Z + 11 + j * 7.4, '#7fa04a'); for (let x = a - 80; x < b + 80; x += 17) k.box(0.5, 0.2, 70, x, -0.12, Z + 38, '#7fa04a');
  const palm = (x: number, z: number, h: number) => k.at(x, -0.1, z, () => { const t = (r() - 0.5) * 2.2; k.tube([[0, 0, 0], [t * 0.25, h * 0.5, 0], [t, h, 0]], 0.13, '#a08058'); for (let n = 0; n < 11; n++) { const q = (n / 11) * Math.PI * 2 + r() * 0.3, up = n % 2 ? 0.95 : 0.35, D = 2.6 + r() * 0.6, cx = Math.cos(q), cz = Math.sin(q), v: number[] = [], P = (s: number) => [t + cx * D * s, h + up * Math.sin(s * 2) * 1.1 - 2.3 * s * s * s, cz * D * s]; for (let m = 0; m < 9; m++) { const p = P(m / 9), u = P((m + 1.3) / 9), w = P((m + 1.8) / 9), len = 0.8 * Math.sin((0.16 + (m / 9) * 0.8) * Math.PI); for (const d of [-1, 1]) v.push(...p, ...u, w[0] - cz * d * len, w[1] - 0.42 * len, w[2] + cx * d * len); } k.tris(v, n % 3 ? '#2f9450' : '#63b957'); } });
  for (let x = a - 50; x < b + 50; x += 8.5) palm(x + r() * 4, Z + 2 + r() * 0.8, 6.5 + r() * 3.5); for (let x = a - 90; x < b + 90; x += 6) palm(x + r() * 4, Z + 58 + r() * 10, 8 + r() * 4);
  // Beyond each end of town: rain trees and more palms, so the road leads somewhere.
  const tree = (x: number, z: number, s: number) => k.at(x, -0.1, z, () => { k.cyl(0.16, 0.3, 2.6, 0, 0, 0, '#7a5a3a', { seg: 7 }); for (let n = 0; n < 11; n++) { const q = n * 2.399, l = n / 10, D = 1.7 * Math.sin(0.5 + l * 2.3); k.ball(0.72 + r() * 0.4, Math.cos(q) * D, 2.6 + l * 2.1, Math.sin(q) * D, ['#23733f', '#2f8f4e', '#3ba357', '#5fbf5c'][Math.min(3, Math.floor(l * 4))], { d: 1, foot: 0.4 }); } }, 0, s);
  for (let n = 0; n < 9; n++) for (const e of [-1, 1]) { const x = e < 0 ? a - 14 - n * 9 : b + 18 + n * 9; (n % 3 ? tree : (p: number, q: number) => palm(p, q, 8 + r() * 3))(x + r() * 3, -2.5 - r() * 3, 1.3 + r() * 0.5); }
  // A field hut, a scarecrow, a buffalo with an egret on its back.
  k.at(24, -0.1, Z + 13, () => { for (const x of [-1.2, 1.2]) for (const z of [-0.9, 0.9]) k.box(0.12, 2.3, 0.12, x, 0, z, '#7a5a3a'); k.box(2.9, 0.12, 2.2, 0, 0.75, 0, '#a87c4d'); for (const d of [-1, 1]) k.box(3.5, 0.1, 1.7, 0, 2.55, d * 0.66, '#c9a35c', { rx: d * 0.6 }); });
  k.at(38, 0, Z + 9.5, () => { k.box(0.08, 1.9, 0.08, 0, 0, 0, '#8a6b45'); k.box(1.5, 0.08, 0.08, 0, 1.25, 0, '#8a6b45'); k.box(0.62, 0.66, 0.18, 0, 0.75, 0, '#e5383b'); k.box(0.4, 0.2, 0.16, -0.5, 1.15, 0, '#e5383b'); k.box(0.4, 0.2, 0.16, 0.5, 1.15, 0, '#e5383b'); k.ball(0.17, 0, 1.6, 0, '#e8c78a'); k.cone(0.36, 0.24, 0, 1.68, 0, '#c9a35c'); });
  k.at(8, -0.05, Z + 9, () => { k.add(new THREE.SphereGeometry(0.62, 12, 9).scale(1.6, 0.95, 0.9), 0, 1, 0, '#4b4a52'); for (const x of [-0.6, 0.6]) for (const z of [-0.3, 0.3]) k.cyl(0.1, 0.09, 0.7, x, 0, z, '#3c3b43', { seg: 7 }); k.add(new THREE.SphereGeometry(0.3, 10, 8).scale(1.5, 0.95, 0.85), 1.15, 0.95, 0, '#4b4a52'); for (const z of [-1, 1]) k.tube([[1.1, 1.18, z * 0.16], [0.95, 1.35, z * 0.6], [0.6, 1.5, z * 0.66]], 0.05, '#b9b2a2', { seg: 8 }); k.cone(0.1, 0.34, -0.2, 1.62, 0, '#fff', { seg: 7, rx: 0.2 }); k.ball(0.06, -0.15, 2, 0.02, '#fff', { d: 1 }); k.cone(0.02, 0.12, -0.06, 2, 0.02, '#f4a236', { rz: -1.57, seg: 4 }); });
  // Town signs, green like the real ones.
  for (const [x, d] of [[a - 20, 1], [b + 22, -1]] as [number, number][]) k.at(x, 0, Z + 1.4, () => { for (const z of [-0.9, 0.9]) k.box(0.1, 2.6, 0.1, 0, 0, z, '#8d9296'); k.box(0.08, 1.1, 2.5, 0, 1.7, 0, '#0b7a4b', { glow: '#0b7a4b', gi: 0.5 }); k.box(0.03, 0.09, 1.9, -0.06 * d, 2.35, 0, '#fff', { glow: '#fff', gi: 0.7 }); k.box(0.03, 0.09, 1.3, -0.06 * d, 2.05, 0.3, '#fff', { glow: '#fff', gi: 0.7 }); });
  const m = k.mesh(mat); m.castShadow = false; g.add(m);
  // Rice, in clumps.
  const tuft = new Kit(); for (let n = 0; n < 5; n++) { const q = n * 1.26, c = Math.cos(q), s = Math.sin(q); tuft.tris([c * 0.05 - s * 0.05, 0, s * 0.05 + c * 0.05, c * 0.05 + s * 0.05, 0, s * 0.05 - c * 0.05, c * 0.34, 0.62 + (n % 2) * 0.16, s * 0.34], n % 2 ? '#a9d24e' : '#c9de6a', { foot: 0.45 }); }
  const one = tuft.mesh(mat), N = 2600, rice = new THREE.InstancedMesh(one.geometry, mat, N), M = new THREE.Matrix4(); for (let n = 0; n < N; n++) { const x = a - 40 + r() * (b - a + 80), z = Z + 4.2 + Math.pow(r(), 1.7) * 38; M.makeRotationY(r() * 6).scale(new THREE.Vector3(1.5, 1.1 + r() * 0.5, 1.5)).setPosition(x, -0.12, z); rice.setMatrixAt(n, M); } rice.castShadow = false; rice.receiveShadow = false; rice.frustumCulled = false; g.add(rice);
  g.visible = false; return g;
}

export function createRide(mat: THREE.Material, hill: THREE.Material, hillGeo: THREE.BufferGeometry, places: { x: number }[], from: number, to: number) {
  const g = new THREE.Group(), lean = new THREE.Group(), fork = new THREE.Group(), kb = new Kit(), kf = new Kit(); kapcai(kb, kf, { rider: true }); const body = kb.mesh(mat), front = kf.mesh(mat); body.castShadow = front.castShadow = false; fork.position.x = 0.44; fork.add(front); lean.add(body, fork); g.add(lean);
  const parcel = (() => { const k = new Kit(); k.box(0.34, 0.26, 0.34, 0.3, 0.9, 0, '#c98d4b'); k.box(0.06, 0.262, 0.342, 0.3, 0.9, 0, '#fff3d6'); const m = k.mesh(mat); m.castShadow = false; return m; })(); fork.add(parcel); parcel.scale.setScalar(0.72); parcel.position.y = 0.26;
  // Headlight on the road, and the gate you ride into.
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 5).rotateX(-Math.PI / 2).translate(5.6, 0.03, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: night }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float uNight; void main(){ float w = .1 + q.x * .9, d = abs(q.y - .5) * 2. / w; gl_FragColor = vec4(1., .86, .6, 1.) * smoothstep(1., 0., d) * smoothstep(0., .12, q.x) * pow(1. - q.x, 1.3) * uNight * .6; }' })); g.add(beam);
  const gate = new THREE.Group(), glow = { uT: { value: 0 } }, G = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, uniforms: glow, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float uT; void main(){ float s = step(.5, fract(q.x * 14. + uT * .5)); gl_FragColor = vec4(1., .82, .12, pow(1. - q.y, 1.6) * (.45 + .4 * s)); }' });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.4, 40, 1, true).translate(0, 1.2, 0), G), ka = new Kit(); ka.cone(0.42, 0.62, 0, 0, 0, '#ffd21f', { rx: Math.PI, seg: 4, glow: '#ffd21f', gi: 1.2 }); const arrow = ka.mesh(mat); arrow.castShadow = false; gate.add(wall, arrow); gate.renderOrder = 6; wall.renderOrder = 6;
  const rural = acrossTheRoad(mat, from, to); for (const e of [-1, 1]) { const m = new THREE.Mesh(hillGeo, hill); m.position.set(e < 0 ? from - 165 : to + 165, -3, 20 + e * 30); m.rotation.y = -e * Math.PI / 2; m.scale.set(0.8, 0.5, 1); m.renderOrder = -5; rural.add(m); }

  const p = { x: from - 6, z: 5.6, h: 0, v: 0, s: 0, cam: 0, tilt: 0 }, st: RideState = { job: 0, carrying: false, at: -1, target: JOBS[0].from, metres: 0, side: 0, speed: 0, time: 0, done: false, busy: false }; let hold = 0, face = 0, on = false, bumped = 0;
  const px = (i: number) => (i === 8 ? 0 : places[i].x), GZ = 5.4;
  const aimGate = () => gate.position.set(px(st.target), ROAD + 0.02, GZ);
  return { g, gate, rural, st, p, keys, parts: [body, front], set on(v: boolean) { on = v; g.visible = gate.visible = rural.visible = v; }, get on() { return on; },
    reset() { Object.assign(p, { x: from - 9, z: 6, h: 0, v: 0, s: 0, cam: 0, tilt: 0 }); Object.assign(st, { job: 0, carrying: false, at: -1, target: JOBS[0].from, time: 0, done: false, busy: false }); hold = 0; aimGate(); },
    /** Late afternoon at the first job, dark by the fourth. */
    get day() { const n = st.done ? 5 : st.job + (st.carrying ? 0.5 : 0); return [0.4, 0.55, 0.7, 0.79, 0.87, 0.93, 0.97, 1, 1, 1, 1][Math.round(n * 2)]; },
    get storm() { const n = st.job + (st.carrying ? 0.5 : 0); return st.done ? 0 : n >= 1.5 && n < 4.4 ? 1 : 0; },
    step(dt: number, s: number, car: THREE.Object3D, emit: (e: RideEvent, at: number) => void) {
      if (!st.done && !hold) st.time += dt; glow.uT.value = s; arrow.position.y = 3.1 + Math.sin(s * 4) * 0.18; arrow.rotation.y = s * 1.6;
      const gas = hold > 0 ? 0 : keys.gas, brake = hold > 0 ? 1 : keys.brake; p.s = damp(p.s, hold > 0 ? 0 : keys.steer, 9, dt);
      if (gas) p.v = Math.min(11.5, p.v + (p.v < 4 ? 8 : 5) * dt); else p.v = damp(p.v, 0, 0.9, dt); if (brake) p.v = hold > 0 ? damp(p.v, 0, 6, dt) : Math.max(-2.6, p.v - 13 * dt);
      p.h += p.s * 2.35 * clamp(Math.abs(p.v) / 3.4, 0, 1) * (p.v < 0 ? -1 : 1) * (1 - Math.min(0.35, Math.abs(p.v) * 0.03)) * dt;
      if (Math.abs(keys.steer) < 0.05 && p.v > 1) { const n = Math.round(p.h / Math.PI) * Math.PI; if (Math.abs(n - p.h) < 1) p.h = damp(p.h, n, 2.4, dt); } // straightens up on its own
      p.x += Math.cos(p.h) * p.v * dt; p.z += Math.sin(p.h) * p.v * dt;
      const zz = clamp(p.z, 3.75, 15.8), xx = clamp(p.x, from - 24, to + 26); if (zz !== p.z || xx !== p.x) { if (zz !== p.z) { if (Math.abs(keys.steer) < 0.3) { const n = Math.round(p.h / Math.PI) * Math.PI; p.h = damp(p.h, n, 7, dt); } else p.v = Math.min(p.v, 3.2); } if (xx !== p.x) p.v *= 1 - 6 * dt; p.x = xx; p.z = zz; }
      bumped -= dt; if (car.visible && bumped < 0 && Math.abs(car.position.x - p.x) < 2.6 && Math.abs(car.position.z - p.z) < 1.15) { p.v = -Math.abs(p.v) * 0.45 - 1; bumped = 1.4; emit('bump', -1); }
      // Riding into the gate is enough: the brakes, the kickstand and the smile are automatic.
      if (hold > 0) { p.h = damp(p.h, face, 5, dt); p.z = damp(p.z, 6.4, 2, dt); hold -= dt; if (hold <= 0) { hold = 0; st.busy = false; const at = st.target; if (!st.carrying) { st.carrying = true; st.target = JOBS[st.job].to; emit('pick', at); } else { st.carrying = false; if (st.job === JOBS.length - 1) { st.done = true; emit('drop', at); emit('done', at); } else { st.job++; st.target = JOBS[st.job].from; if (st.target === at) { st.carrying = true; st.target = JOBS[st.job].to; } emit('drop', at); } } aimGate(); } }
      else if (!st.done && Math.hypot(p.x - gate.position.x, p.z - GZ) < 2.1) { // while the parcel changes hands, the bike turns to face the next address
        hold = 1.05; st.busy = true; const next = !st.carrying ? JOBS[st.job].to : st.job + 1 < JOBS.length ? JOBS[st.job + 1].from : st.target, i = st.target, after = next === i ? JOBS[Math.min(st.job + 1, JOBS.length - 1)].to : next, back = px(after) < px(i), turns = Math.round(p.h / (Math.PI * 2)) * Math.PI * 2; face = back ? turns + (p.h - turns > 0 ? Math.PI : -Math.PI) : turns; }
      gate.visible = on && !st.done && !st.busy; parcel.visible = st.carrying;
      p.tilt = damp(p.tilt, p.s * clamp(p.v / 9, 0, 1) * 0.42, 8, dt); p.cam = damp(p.cam, p.h, 3.2, dt); 
      g.position.set(p.x, ROAD + 0.01, p.z); g.rotation.y = -p.h; lean.rotation.x = p.tilt; lean.position.y = Math.abs(p.v) > 0.5 ? Math.sin(s * 31) * 0.006 : 0; fork.rotation.y = -p.s * 0.45; beam.visible = night.value > 0.05;
      const dx = gate.position.x - p.x; st.metres = Math.round(Math.hypot(dx, GZ - p.z)); st.side = Math.abs(dx) < 3 ? 0 : (Math.sign(dx * Math.cos(p.cam)) as -1 | 1); st.speed = Math.abs(p.v);
    },
    camera(tall: boolean) { if (st.done) return tall ? { x: -1.6, y: 2.2, z: 15.8, tx: 0.3, ty: 0, tz: 0, fov: 60, sx: 0, sy: 0 } : { x: -4.5, y: 2.1, z: 16, tx: 3.6, ty: 3.1, tz: 0, fov: 40, sx: 0, sy: 0 };
      const c = Math.cos(p.cam), s = Math.sin(p.cam), D = tall ? 7.4 : 6.2, A = 7; return { x: p.x - c * D, y: tall ? 3.3 : 2.75, z: p.z - s * D + (tall ? 0.4 : 0.9), tx: p.x + c * A, ty: tall ? 1.5 : 1.75, tz: p.z + s * A - (tall ? 0.5 : 0.8), fov: (tall ? 66 : 50) + clamp(p.v, 0, 12) * 0.7, sx: 0, sy: 0 }; },
  };
}
export type Ride = ReturnType<typeof createRide>;
