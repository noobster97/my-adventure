// The street: eight shops, one empty lot, a road, wires, Gunung Jerai behind, and a day that passes as you walk.
// One renderer, one directional light. It only draws while it can be seen (see start/stop).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, night, paint, rng, shape } from './kit';
import { makeSign, makeBlade, loadFonts, type Sign, type SignSpec } from './signs';
import { SHOPS, LOT_W, LOT_TOP, FLOOR, buildLot, buildCrown, buildFloor } from './shops';
import { PARTS, buildHome, buildBox } from './parts';
import { KINDS, LOOK, type Kind } from '../data/trades';
import { createPeople, type Heard } from './people';
import { createRain, createRoad, createPops, shadowOf, sunU, wx } from './weather';
import { createRide, kapcai, type RideEvent } from './ride';

export type View = { mode: 'hero' } | { mode: 'walk'; at: number } | { mode: 'lot' } | { mode: 'still'; at: number } | { mode: 'ride' } | Quote | { mode: 'courier' };
/** The visitor's shop, framed in the part of the screen the questions leave free (fractions of it). */
export interface Quote { mode: 'quote'; x: number; w: number; top: number; bottom: number; yaw: number; near?: boolean }
const LANE = 4.4; // the side lane after the fourth shop
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const damp = (a: number, b: number, l: number, dt: number) => lerp(a, b, 1 - Math.exp(-l * dt)), near = (a: number, b: number, by: number) => (Math.abs(b - a) < by ? b : a + Math.sign(b - a) * by);
const GREY = new THREE.Color('#5d7488'), PALE = new THREE.Color('#c3d0d6');

// Where everything stands. x = 0 is the middle of the empty lot.
export const PLACES = (() => { let x = LOT_W / 2; return SHOPS.map((s, i) => { if (i === 4) x += LANE; const at = x + s.w / 2; x += s.w; return { id: s.id, x: at, w: s.w }; }); })();
export const HOME = () => END + 14.5;
const END = PLACES.at(-1)!.x + PLACES.at(-1)!.w / 2, START = -LOT_W / 2;

const LAMPS = [START - 17, START - 6, PLACES[0].x + PLACES[0].w / 2, PLACES[2].x + PLACES[2].w / 2, PLACES[4].x - PLACES[4].w / 2 - 0.5, PLACES[5].x + PLACES[5].w / 2, PLACES[7].x + PLACES[7].w / 2 + 0.6, END + 6.6];

// The day, as five moments. Everything between them is blended.
const DAY = [
  { t: 0, zen: '#2e9fe0', hor: '#d9f1f4', sun: '#fff1d4', si: 3.1, sky: '#cfeaff', gnd: '#c9ab86', hi: 1.75, hill: '#6fa9b8', n: 0, el: 50, az: 38 },
  { t: 0.42, zen: '#2a92dc', hor: '#f3efd2', sun: '#ffeabf', si: 3.1, sky: '#d6ecff', gnd: '#c9a47a', hi: 1.6, hill: '#6d9fb4', n: 0.05, el: 42, az: -14 },
  { t: 0.68, zen: '#5a86cf', hor: '#ffc27d', sun: '#ffcb8f', si: 2.9, sky: '#f3dcf0', gnd: '#c08a6c', hi: 1.5, hill: '#8c7fa6', n: 0.35, el: 22, az: -52 },
  { t: 0.86, zen: '#34307c', hor: '#ff7f66', sun: '#ff8a5c', si: 1.3, sky: '#b9a0e6', gnd: '#6b4a63', hi: 1.15, hill: '#5a4685', n: 0.85, el: 12, az: -66 },
  { t: 1, zen: '#0c1238', hor: '#3a3f86', sun: '#9db4ff', si: 0.75, sky: '#8a93d8', gnd: '#4a3f63', hi: 1.15, hill: '#1f2557', n: 1, el: 48, az: 30 },
].map((d) => ({ ...d, zen: new THREE.Color(d.zen), hor: new THREE.Color(d.hor), sun: new THREE.Color(d.sun), sky: new THREE.Color(d.sky), gnd: new THREE.Color(d.gnd), hill: new THREE.Color(d.hill) }));

export async function createStreet(canvas: HTMLCanvasElement, opts: { small?: boolean; still?: boolean; onNight?: (n: number) => void; onRide?: (e: RideEvent, at: number) => void; heard?: Heard } = {}) {
  await loadFonts();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, alpha: !!opts.still, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.still });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), fog = (scene.fog = new THREE.Fog('#fff', 60, 170)), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 400), mat = paint();
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#aaa', 1.6);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(opts.small ? 1536 : 3072); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 24; sc.bottom = -16; sc.near = 1; sc.far = 120;
  scene.add(sun, sun.target, hemi);

  // Sky: a gradient with a sun, a moon and stars, drawn behind everything.
  const skyU = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, uNight: night, res: { value: new THREE.Vector2(1, 1) }, base: { value: 0.35 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 zen, hor; uniform float uNight, base; uniform vec2 res;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){ float t = clamp(abs(v.y - base) / (1. - base), 0., 1.); vec3 c = mix(hor, zen, pow(t, .72));
        vec2 g = v * res / 26., id = floor(g); float s = h(id); vec2 o = vec2(h(id + 3.), h(id + 7.)) * .7 + .15;
        c += step(.86, s) * smoothstep(.09, .0, length(fract(g) - o)) * smoothstep(.55, 1., uNight) * smoothstep(.1, .5, t) * (.4 + .6 * h(id + 9.));
        gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.visible = !opts.still; scene.add(sky);

  // ---- the shops
  const shops = SHOPS.map((s, i) => {
    const g = new THREE.Group(), k = new Kit(); s.build(k); g.add(k.mesh(mat));
    const h = s.signH ?? 0.98, sign = makeSign(s.signW, h, s.sign); sign.mesh.position.set(0, 3.5 + h / 2 + 0.06, 0.24); g.add(sign.mesh);
    if (s.blade) { const b = makeBlade(s.blade[0], s.blade[1], s.blade[2], s.blade[3], (s.blade[4] ?? 900) as number); b.position.set(-s.w / 2 + 0.02, 5.35, 0.78); g.add(b); }
    g.position.x = PLACES[i].x; scene.add(g); return { g, box: new THREE.Box3(), up: 0 };
  });
  // ---- the empty lot, rebuilt whenever a visitor names it
  const lot = new THREE.Group(); scene.add(lot);
  const blank: SignSpec = { text: 'Your business', sub: 'THIS LOT IS FREE', font: 'Overpass Variable', weight: 900, bg: '#fffdf8', fg: '#b9b0a0', edge: '#d8d0c0' };
  const lotSign: Sign = makeSign(4.9, 0.98, blank); lotSign.mesh.position.set(0, 4.05, 0.24); lot.add(lotSign.mesh);
  let lotKind: Kind | null | undefined, pop = 1;
  const tower = new THREE.Group(), crown = new THREE.Group(), storeys = [0, 1, 2].map(() => new THREE.Group()); lot.add(tower); tower.add(crown, ...storeys);
  const fill = (g: THREE.Object3D, make: (k: Kit) => THREE.Object3D[] | void) => { g.children.filter((c) => (c as THREE.Mesh).isMesh).forEach((c) => { (c as THREE.Mesh).geometry.dispose(); g.remove(c); }); const k = new Kit(), more = make(k); g.add(k.mesh(mat), ...(more || [])); };
  // What the visitor has ordered so far. Everything arrives on a spring: s is where it is, v how fast it is moving.
  interface Spring { g: THREE.Object3D; s: number; v: number; id: string; roof: boolean; n: number }
  const base = new THREE.Group(), floors: Spring[] = storeys.map((g, i) => ({ g, s: 0, v: 0, id: `floor-${i}`, roof: true, n: 1 })), parts = new Map<string, Spring>(); tower.add(base); let order: string[] = [], pages = 1, want = 0, landed: (id: string) => void = () => {};
  const spring = (p: Spring, to: number, dt: number) => { if (p.s === to && !p.v) return false; const was = p.s; p.v += ((to - p.s) * 130 - p.v * 12) * dt; p.s += p.v * dt; if (Math.abs(p.s - to) < 0.002 && Math.abs(p.v) < 0.02) { p.s = to; p.v = 0; } if (to && was < 1 && p.s >= 1) landed(p.id); return true; };
  const showing = () => view.mode === 'quote' || view.mode === 'lot' || view.mode === 'courier';
  function build(dt: number) {
    let moved = false; const tall = showing(); let up = 0; for (const f of floors) { moved = spring(f, tall && floors.indexOf(f) < want ? 1 : 0, dt) || moved; const h = Math.max(0.001, f.s); f.g.visible = f.s > 0.01; f.g.scale.set(1 + (h - 1) * -0.05, h, 1); f.g.position.y = LOT_TOP + up; up += Math.max(0, f.s) * FLOOR; }
    crown.position.y = up;
    for (const [id, p] of parts) { const on = order.includes(id) && (tall || !p.roof); moved = spring(p, on ? 1 : 0, dt) || moved; const h = Math.max(0.001, p.s), P = PARTS[id]; p.g.visible = p.s > 0.01; p.g.scale.set(2 - h > 0.2 && p.s > 0.5 ? 2 - h : h, h, 2 - h > 0.2 && p.s > 0.5 ? 2 - h : h); p.g.position.set(P.x, P.y + (p.roof ? LOT_TOP + up : 0), P.z); }
    if (moved) renderer.shadowMap.needsUpdate = true;
  }
  const height = () => LOT_TOP + 1.3 + want * FLOOR + (order.some((o) => o.startsWith('web')) ? (order.includes('web-landing') ? 2.6 : 3.4) : 0);
  function setOrder(ids: string[], n = 1) {
    order = ids; want = ['sys-starter', 'sys-business', 'sys-saas'].findIndex((i) => ids.includes(i)) + 1; const a = LOOK[lotKind || 'shop'].accent;
    for (const id of ids) { const P = PARTS[id]; if (!P) continue; let p = parts.get(id); if (p && p.n === n) continue; if (!p) { p = { g: new THREE.Group(), s: 0, v: 0, id, roof: !!P.roof, n }; parts.set(id, p); tower.add(p.g); } else if (id !== 'addon-page') continue; p.n = n; fill(p.g, (k) => P.make(k, a, n)); if (p.s === 1) p.s = 0.82; }
    pages = n; aim();
  }
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(3.9, 2.5, 0.08).translate(0, -1.25, 0), new THREE.MeshLambertMaterial({ map: stripes() })); shutter.position.set(0, 2.75, -2.42); shutter.receiveShadow = true; lot.add(shutter);
  let shutterTo = 1, lotText = '', seen = false;
  function setLot(name: string, kind: Kind) {
    const text = name.trim().slice(0, 26), k: Kind | null = text ? kind : null;
    if (k !== lotKind) { fill(base, (q) => buildLot(q, k)); fill(crown, (q) => buildCrown(q, k)); storeys.forEach((g) => fill(g, (q) => buildFloor(q, k ?? 'shop'))); for (const [id, p] of parts) fill(p.g, (q) => PARTS[id].make(q, LOOK[k ?? 'shop'].accent, pages)); if (lotKind !== undefined) pop = 0; lotKind = k; }
    const painted = !!k && text !== lotText && !opts.still && seen; lotText = text;
    lotSign.set(k ? { text, sub: KINDS[k], font: 'Overpass Variable', weight: 900, bg: LOOK[k].accent, fg: LOOK[k].ink, subFg: LOOK[k].wall } : blank, painted);
    shutterTo = k ? 0.03 : 1; renderer.shadowMap.needsUpdate = true;
  }

  // ---- everything around them
  const lineMat = paint({ transparent: true }), land = [ground(mat), far(mat), markings(lineMat)]; scene.add(...land); if (opts.still) land.forEach((m) => (m.visible = false));
  const hillMat = new THREE.MeshBasicMaterial({ fog: false }), hills = jerai(hillMat); scene.add(hills); if (opts.still) hills.visible = false;
  const pools = lightPools(); scene.add(pools.mesh);
  const clouds = opts.still ? null : cloudBank(); if (clouds) scene.add(clouds.g);
  const car = vehicle(mat), bike = kapcaiOf(mat, true), parked = kapcaiOf(mat, false); car.rotation.y = Math.PI; parked.position.set(-1.35, -0.14, 4.15); parked.rotation.set(-0.07, 0.42, 0); scene.add(car, bike, parked);
  const flock = birds(); scene.add(flock.mesh);
  // ---- people, weather and the ride. None of it is in the still pictures of single shops.
  const pops = createPops(), people = createPeople(PLACES, START, END, !!opts.small, pops.pop, (w, x) => opts.heard?.(w, clamp(1 - Math.abs(x - cur.x) / 12, 0, 1) * (view.mode === 'ride' ? 0.6 : 1)));
  const rain = createRain(!!opts.small), road = createRoad(END - START + 160, (END + START) / 2, !!opts.small), ride = createRide(mat, hillMat, hills.geometry, PLACES, START, END); ride.on = false;
  const shades = [shadowOf(people.mesh, people.uCrowd)]; for (const m of [car, bike, parked, ...ride.parts]) { const q = shadowOf(m); m.add(q); shades.push(q); }
  scene.add(people.mesh, shades[0], pops.mesh, rain.g, road.mesh, road.damp, ride.g, ride.gate, ride.rural);
  if (opts.still) for (const o of [car, bike, parked, flock.mesh, people.mesh, shades[0]]) o.visible = false;
  // ---- the courier: collects the visitor's quote, rides it past every shop, and stops at Syafiq's letterbox
  const home = new THREE.Group(), flag = new THREE.Group(); { const k = new Kit(), name = buildHome(k); home.add(k.mesh(mat), name); const b = new Kit(), f = new Kit(); buildBox(b, f); const box = b.mesh(mat), arm = f.mesh(mat); box.position.set(-4.3, 0, 3.3); flag.position.set(-4.02, 1.2, 3.3); flag.add(arm); home.add(box, flag); } home.position.set(HOME(), 0, -1.4); home.visible = !opts.still; scene.add(home);
  const courier = (() => {
    const FROM = -1.5, TO = HOME() - 6.3, RIDE = 8.5; let phase: 'off' | 'come' | 'wait' | 'go' | 'there' = 'off', t = 0, past = -1, tell: (e: 'here' | 'past' | 'there', i: number) => void = () => {}, up = 0; const p = bike.position;
    const ease = (u: number) => { const a = 0.16, m = 1 / (1 - a); return u < a ? (m * u * u) / (2 * a) : u > 1 - a ? 1 - (m * (1 - u) * (1 - u)) / (2 * a) : m * (u - a / 2); };
    return { get on() { return phase !== 'off'; }, get near() { return phase === 'go' ? past : -1; }, get speed() { return phase === 'come' ? 6 * (1 - t / 1.9) : phase === 'go' ? 9 * Math.min(1, t, (RIDE - t) * 0.7) : 0; }, get day() { return phase === 'go' ? 0.12 + 0.72 * clamp(t / RIDE, 0, 1) : phase === 'there' ? 0.84 : 0.12; },
      /** Fetch the courier. `fn` hears when they are at the shop, which shops they pass, and when they arrive. */
      call(fn: typeof tell) { tell = fn; phase = 'come'; t = 0; past = -1; up = 0; flag.rotation.x = 1.5; p.set(-19, -0.14, 5.3); }, go() { phase = 'go'; t = 0; }, end() { phase = 'off'; past = -1; bike.rotation.set(0, 0, 0); flag.rotation.x = 1.5; }, skip() { if (phase === 'come' || phase === 'wait') phase = 'go'; t = RIDE; },
      step(dt: number, s: number) {
        if (phase === 'off') return false; t += dt;
        if (phase === 'come') { const u = clamp(t / 1.9, 0, 1); p.x = lerp(-19, FROM, 1 - (1 - u) * (1 - u)); if (u === 1) { phase = 'wait'; tell('here', -1); } }
        else if (phase === 'go') { const u = clamp(t / RIDE, 0, 1); p.x = lerp(FROM, TO, ease(u)); const i = PLACES.findIndex((q) => Math.abs(q.x - p.x) < q.w / 2); if (i >= 0 && i !== past) { past = i; tell('past', i); } if (u === 1) { phase = 'there'; t = 0; tell('there', -1); } }
        else if (phase === 'there') { up = Math.min(1, up + dt * 1.4); flag.rotation.x = 1.5 * (1 - up) ** 2 * Math.cos(up * 9); }
        const v = this.speed; p.z = 5.3; p.y = -0.14 + (v > 0.5 ? Math.abs(Math.sin(s * 27)) * 0.014 : 0); bike.rotation.z = phase === 'go' && t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 0.16 : 0; return true;
      },
      camera(tall: boolean) {
        if (phase === 'there') return tall ? { x: HOME() - 4, y: 3, z: 27, tx: HOME() - 2.1, ty: 2.6, tz: 0, fov: 44, sx: 0, sy: 0.17 } : { x: HOME() - 7.5, y: 2.8, z: 21, tx: HOME() - 2, ty: 2.7, tz: 0, fov: 31, sx: 0.2, sy: 0 };
        const p = { x: phase === 'come' ? FROM : bike.position.x };
        return tall ? { x: p.x - 1.5, y: 2.2, z: 20, tx: p.x + 0.6, ty: 3.3, tz: 0, fov: 38, sx: 0, sy: 0 } : { x: p.x - 4.4, y: 2.1, z: 17.5, tx: p.x + 2.2, ty: 3.5, tz: 0, fov: 34, sx: 0, sy: 0 };
      } };
  })();
  const settle = () => { for (let i = 0; i < 90; i++) build(1 / 30); };
  const unseen = [rain.g, pops.mesh, pools.mesh, ...shades]; let soaked = false, rainTo = 0, gloom = 0, gloomed = -1;

  // ---- view
  let W = 1, H = 1, view: View = { mode: 'hero' }, hover = -1, timeTo = 0, time = -1, looks = { x: 0, y: 0 };
  const cur = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, fov: 30, sx: 0, sy: 0 }, goal = { ...cur }; let push = 0, pushTo = 0, room = { top: 0.32, bottom: 0.9, road: 0.3 };
  setLot('', 'shop');
  function aim() {
    const a = W / H, tall = a < 0.85;
    if (view.mode === 'ride') { Object.assign(goal, ride.camera(tall)); return; }
    if (view.mode === 'quote') { // stand back just far enough for the shop and everything ordered so far
      const v = view, wide = order.some((o) => o.startsWith('care')) ? 12.6 : order.some((o) => o.startsWith('mob')) ? 10.4 : 7.6, left = wide > 12 ? -2.9 : wide > 10 ? -1.75 : 0, h = v.near ? 5.6 : height() + 0.8;
      const fov = 24, span = Math.max(h / Math.max(0.1, v.bottom - v.top), wide / (v.w * a)), D = span / 2 / Math.tan((fov / 2) * (Math.PI / 180)), y = h / 2 - 0.3;
      Object.assign(goal, { x: left + Math.sin(v.yaw) * D, y: y + D * 0.035, z: Math.cos(v.yaw) * D, tx: left, ty: y, tz: 0, fov, sx: 0.5 - v.x, sy: 0.5 - (v.top + v.bottom) / 2 }); return;
    }
    if (view.mode === 'courier') { Object.assign(goal, courier.camera(tall)); return; }
    goal.tz = 0;
    if (view.mode === 'hero') {
      // Three-quarter view down the street, the empty lot nearest. The page says how much height the headline and the
      // form leave free (frame), and the lens is chosen so the street fills exactly that band.
      const k = clamp((a - 0.85) / 1, 0, 1), e = tall ? { x: -4.6, y: 2, z: 25, tx: 3.2 } : { x: lerp(-7, -9.5, k), y: 1.9, z: lerp(20, 21, k), tx: lerp(6, 10.5, k) };
      const eye = new THREE.PerspectiveCamera(); eye.position.set(e.x, e.y, e.z); eye.lookAt(e.tx, e.y, 0); eye.updateMatrixWorld();
      const rise = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(eye.matrixWorld.clone().invert()); return v.y / -v.z; };
      const lo = rise(tall ? 2.8 : 0, 0, 3), hi = Math.max(rise(0, 9.6, 0), rise(5.6, 11.3, 0.5)), zoom = Math.max((2 * (room.bottom - room.top)) / (hi - lo), 1);
      Object.assign(goal, e, { ty: e.y, fov: (Math.atan(1 / zoom) * 360) / Math.PI, sx: 0, sy: 0.5 - 0.5 * zoom * lo - room.bottom });
      return;
    }
    // Square on, like an architect's photograph: verticals stay vertical, the frame shifts instead of tilting.
    const lotView = view.mode === 'lot', stop = view.mode === 'lot' ? 0 : view.at, x = lotView ? 0 : at(stop), w = lotView ? LOT_W : widthAt(stop), still = view.mode === 'still';
    const floor = still ? 0.06 : lotView ? (tall ? 0.47 : 0.27) : room.road; // where the pavement sits, from the bottom edge
    const needW = still ? w * 1.02 : tall ? w + 1.5 : w + 3, needH = still ? 12.6 : lotView ? (tall ? 18 : 14.5) : 11.4 / Math.max(0.2, 1 - floor - 62 / H), fov = 22, half = Math.tan((fov / 2) * (Math.PI / 180));
    const vis = Math.max(needH, needW / a), z = vis / 2 / half; // metres shown top to bottom, and how far back that puts us
    Object.assign(goal, { x, y: 4.4, z, tx: x, ty: 4.4, fov, sx: lotView && !tall ? 0.21 : 0, sy: floor - 0.5 + (4.4 / vis) * (view.mode === 'walk' ? z / (z - 3) : 1) });
  }
  const at = (p: number) => { const i = clamp(Math.floor(p), 0, PLACES.length - 1), f = p - i, e = f * f * f * (f * (f * 6 - 15) + 10); return i >= PLACES.length - 1 ? PLACES[i].x : lerp(PLACES[i].x, PLACES[i + 1].x, e); };
  const widthAt = (p: number) => { const i = clamp(Math.floor(p), 0, PLACES.length - 1); return lerp(PLACES[i].w, PLACES[Math.min(i + 1, PLACES.length - 1)].w, clamp(p - i, 0, 1)); };
  function place(dt: number) {
    const l = dt < 0 ? 1e9 : view.mode === 'walk' ? 6 : view.mode === 'ride' ? (ride.st.time < 1.2 ? 2.6 : 7) : view.mode === 'courier' ? 4.2 : view.mode === 'quote' ? 3 : 3.4; for (const k of Object.keys(cur) as (keyof typeof cur)[]) cur[k] = dt < 0 ? goal[k] : damp(cur[k], goal[k], l, dt);
    push = damp(push, pushTo, 5, Math.max(dt, 0));
    const sway = opts.still || view.mode === 'ride' ? 0 : view.mode === 'hero' ? 0.5 : view.mode === 'quote' ? 0.8 : 0.25;
    cam.position.set(cur.x + looks.x * sway, cur.y - looks.y * sway * 0.4, lerp(cur.z, 4, push)); cam.fov = cur.fov; cam.lookAt(cur.tx, lerp(cur.ty, 2, push), cur.tz);
    cam.setViewOffset(W, H, cur.sx * W, cur.sy * H * (1 - push) , W, H); cam.updateProjectionMatrix();
    lineMat.opacity = damp(lineMat.opacity, view.mode === 'walk' ? 0 : 1, 6, Math.abs(dt) * (dt < 0 ? 100 : 1));
    const back = view.mode === 'quote' ? Math.max(0, Math.hypot(cur.x, cur.z) - 40) : 0; fog.near = 60 + back; fog.far = 170 + back * 1.6;
    const tilt = Math.atan2(cur.y - cur.ty, Math.hypot(cur.tx - cur.x, cur.tz - cur.z)); skyU.base.value = clamp(0.5 + cur.sy + (0.5 * Math.tan(tilt)) / Math.tan((cur.fov / 360) * Math.PI), 0.05, 0.85);
    // Captions are painted on the road during the walk, so reflections stay close to the kerb there.
    road.near.value = damp(road.near.value, view.mode === 'walk' ? 3.7 : 60, dt < 0 ? 1e9 : 5, Math.abs(dt)); road.far.value = 0.1;
  }
  function light(t: number) {
    const i = Math.max(0, DAY.findIndex((d) => d.t >= t) - 1), A = DAY[i], B = DAY[Math.min(i + 1, DAY.length - 1)], f = clamp((t - A.t) / (B.t - A.t || 1), 0, 1), m = (k: 'si' | 'hi' | 'n' | 'el' | 'az') => lerp(A[k], B[k], f);
    skyU.zen.value.lerpColors(A.zen, B.zen, f); skyU.hor.value.lerpColors(A.hor, B.hor, f); fog.color.copy(skyU.hor.value); hillMat.color.lerpColors(A.hill, B.hill, f);
    sun.color.lerpColors(A.sun, B.sun, f); sun.intensity = m('si'); hemi.color.lerpColors(A.sky, B.sky, f); hemi.groundColor.lerpColors(A.gnd, B.gnd, f); hemi.intensity = m('hi'); night.value = m('n');
    const el = (m('el') * Math.PI) / 180, az = (m('az') * Math.PI) / 180, c = clamp(cur.x + (view.mode === 'hero' ? 14 : view.mode === 'ride' ? Math.cos(ride.p.cam) * 12 : 0), 0, END);
    // Rain clouds take the colour out of the sky and make the shops switch their lights on early.
    const g = gloom * (1 - 0.45 * night.value), gz = GREY.clone().multiplyScalar(1 - night.value * 0.82), gh = PALE.clone().multiplyScalar(1 - night.value * 0.72); skyU.zen.value.lerp(gz, g * 0.82); skyU.hor.value.lerp(gh, g * 0.6); fog.color.copy(skyU.hor.value); hillMat.color.lerp(gh, g * 0.45); sun.intensity *= 1 - 0.78 * g; hemi.intensity *= 1 - 0.1 * g; hemi.color.lerp(PALE, g * 0.4); night.value = Math.max(night.value, gloom * 0.6);
    sun.target.position.set(c, 2, 0); sun.position.set(c + Math.sin(az) * Math.cos(el) * 55, 2 + Math.sin(el) * 55, Math.cos(az) * Math.cos(el) * 55);
    (pools.mesh.material as THREE.MeshBasicMaterial).opacity = night.value * 0.85; clouds?.tint(skyU.hor.value, sun.color, Math.max(night.value, gloom)); renderer.shadowMap.needsUpdate = true; opts.onNight?.(night.value);
    sunU.dir.value.copy(sun.position).sub(sun.target.position).normalize(); sunU.dark.value = 0.34 * (1 - night.value * 0.6) * (1 - gloom * 0.8);
  }
  let skip = false, last = 0, raf = 0, shadowX = 1e9;
  // If this machine cannot keep up, draw fewer pixels, and the reflection every other frame, instead of stuttering.
  let tier = 0, slow = 0, seenFrames = 0; const EASE = [1, 0.8, 0.65, 0.5];
  function pace(ms: number) { if (ms > 200) return; slow += (ms > 25 ? 1 : -0.6); slow = Math.max(0, slow); if (++seenFrames > 60 && slow > 45 && tier < 3) { tier++; slow = 0; seenFrames = 0; resize(); } }
  function frame(now: number) {
    raf = requestAnimationFrame(frame); pace(now - last); const dt = Math.min((now - last) / 1000, 0.05); last = now; tick(dt, now / 1000);
  }
  function world(dt: number, s: number) { // everything that lives: weather, people, traffic
    wx.t.value = s; wx.rain.value = near(wx.rain.value, rainTo, dt * 0.55); wx.wet.value = clamp(wx.wet.value + (wx.rain.value > 0.1 ? 0.5 : soaked ? 0 : -0.02) * dt, 0, 1); gloom = damp(gloom, wx.rain.value > 0.02 || rainTo ? Math.max(rainTo, wx.rain.value * 0.7) : 0, 1.6, dt);
    people.step(dt, s, wx.rain.value); pops.step(dt);
    if (ride.on) ride.step(dt, s, car, (e, at) => { if (e === 'pick' || e === 'drop') pops.pop(e === 'pick' ? 'box' : 'tick', at === 8 ? 0.6 : PLACES[at].x + 0.6, 2.3, 2.4); if (e === 'done') people.open(true); opts.onRide?.(e, at); });
    // Traffic keeps left, like the rest of the country.
    const L = END + 70; car.position.set(END + 35 - ((s * 5.2) % L), -0.14, 11.6); if (!courier.step(dt, s)) bike.position.set(((s * 7 + 34) % L) - 30, -0.14, 6.6);
  }
  function tick(dt: number, s: number) {
    flock.mesh.visible = !opts.still && gloom < 0.4 && time < 0.9;
    if (dt > 0) world(dt, s); if (view.mode === 'ride') { timeTo = ride.day; aim(); }
    if (view.mode === 'courier') { timeTo = courier.day; aim(); }
    place(dt); rain.uAt.value.set(cam.position.x + (view.mode === 'hero' ? 9 : view.mode === 'ride' ? Math.cos(ride.p.cam) * 10 : 0), 0, view.mode === 'ride' ? cam.position.z : Math.max(8, cam.position.z - 13)); rain.g.visible = wx.rain.value > 0.01;
    const t = time < 0 ? timeTo : damp(time, timeTo, view.mode === 'ride' ? 0.5 : 5, dt); if (Math.abs(t - time) > 0.0004 || Math.abs(cur.x - shadowX) > 1.5 || Math.abs(gloom - gloomed) > 0.004) { time = t; shadowX = cur.x; gloomed = gloom; light(t); }
    shops.forEach((o, i) => { const to = i === hover || i === courier.near ? 1 : 0; if (Math.abs(o.up - to) > 0.002) { o.up = damp(o.up, to, 10, dt); o.g.position.y = o.up * 0.22; renderer.shadowMap.needsUpdate = true; } });
    lotSign.tick(dt);
    if (Math.abs(shutter.scale.y - shutterTo) > 0.004) { shutter.scale.y = damp(shutter.scale.y, shutterTo, 4.5, dt); renderer.shadowMap.needsUpdate = true; }
    build(dt);
    if (pop < 1) { pop = Math.min(1, pop + dt * 1.7); const e = 1 + Math.sin(pop * Math.PI * 2.5) * 0.045 * (1 - pop); tower.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e)); renderer.shadowMap.needsUpdate = true; }
    parked.visible = !opts.still && view.mode !== 'quote' && view.mode !== 'ride' && !courier.on;
    car.visible = !opts.still && view.mode !== 'walk'; // captions are on its side of the road
    if (clouds) clouds.g.position.x = ((s * 0.25) % 40) - 10; flock.move(s, cur.x, view.mode);
    if (tier < 2 || (skip = !skip)) road.mirror(renderer, scene, cam, unseen); renderer.render(scene, cam);
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, opts.small ? 1.75 : 2) * EASE[tier]); renderer.setSize(W, H, false); cam.aspect = W / H; skyU.res.value.set(W, H); { const q = renderer.getPixelRatio(); road.size(W * q, H * q); }; aim(); if (!seen) { place(-1); seen = true; }
  }
  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2(), hit = new THREE.Vector3();
  const seat = new THREE.Box3(new THREE.Vector3(-2.5, -0.2, 3.4), new THREE.Vector3(-0.2, 1.5, 4.9));
  const pick = (x: number, y: number) => { // what is under the pointer: -1 nothing, 0–7 a project, 8 the empty lot, 9 the parked kapcai
    p2.set((x / W) * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(p2, cam); if (parked.visible && ray.ray.intersectBox(seat, hit)) return 9; let best = -1, d = 1e9;
    [...PLACES, { x: 0, w: LOT_W }].forEach((o, i) => { const b = new THREE.Box3(new THREE.Vector3(o.x - o.w / 2, 0, -6), new THREE.Vector3(o.x + o.w / 2, 9, 0.4)); if (ray.ray.intersectBox(b, hit)) { const q = hit.distanceTo(ray.ray.origin); if (q < d) { d = q; best = i; } } }); return best;
  };
  resize();
  return { height,
    /** How the page's text divides the screen, as fractions of its height (road is measured from the bottom). */
    setFrame(f: typeof room) { room = f; aim(); },
    setView(v: View, t: number) { if (view.mode === 'ride' && v.mode !== 'ride') { ride.on = false; bike.visible = parked.visible = true; } if (v.mode !== 'courier' && courier.on) courier.end(); view = v; timeTo = t; soaked &&= v.mode === 'lot'; aim(); },
    setLot(name: string, kind: Kind) { setLot(name, kind); people.open(!!name.trim()); people.dress(LOOK[kind].accent); }, greet: people.greet,
    /** Put what has been ordered on the visitor's shop. `onLand` hears each thing arrive. */
    setOrder, onLand(fn: (id: string) => void) { landed = (id) => { fn(id); const P = PARTS[id]; if (P && showing()) pops.pop('tick', P.x + 0.5, P.y + (P.roof ? LOT_TOP + want * FLOOR + 3 : 2.2), P.z + 1); }; },
    courier, /** Where something is on screen: the courier's box or the letterbox. */ spot(what: 'box' | 'letter') { const v = what === 'box' ? new THREE.Vector3(bike.position.x - 0.8, 1.1, bike.position.z) : new THREE.Vector3(HOME() - 4.3, 1.3, 1.9); v.project(cam); return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H }; },
    /** 0 dry, 1 pouring. */
    setRain(v: number) { rainTo = v; }, get raining() { return rainTo > 0; }, get falling() { return wx.rain.value; }, /** The road is already wet when evening comes. */ soak() { wx.wet.value = Math.max(wx.wet.value, 0.9); soaked = true; },
    /** Get on the kapcai. Read `ride` for where it is and what it carries. */
    startRide() { ride.reset(); ride.on = true; bike.visible = parked.visible = false; view = { mode: 'ride' }; ride.step(0, wx.t.value, car, () => {}); aim(); }, ride, resize, pick,
    hover(i: number) { hover = i; }, look(x: number, y: number) { looks = { x, y }; }, enter(on = true) { pushTo = on ? 1 : 0; if (!on) push = 0; },
    start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }, stop() { cancelAnimationFrame(raf); raf = 0; },
    /** For stills and tests: jump straight to the end state and draw once. */
    run(seconds: number, from = 0) { for (let t = 0; t < seconds; t += 1 / 30) world(1 / 30, from + t); },
    snap(s = 6.4) { if (view.mode === 'courier') { timeTo = courier.day; aim(); } settle(); if (view.mode === 'ride') { timeTo = ride.day; aim(); } place(-1); time = -1; shutter.scale.y = shutterTo; pop = 1; lotSign.finish(); tick(0, s); if (view.mode === 'still') shops.forEach((o, i) => (o.g.visible = i === Math.round((view as any).at))); tick(0, s); return renderer.info.render; },
    /** Where the pavement edge lands on screen, in pixels from the top (used by the layout test). */
    screenY(z: number) { return (1 - new THREE.Vector3(cam.position.x, 0, z).project(cam).y) * 0.5 * H; },
    dispose() { cancelAnimationFrame(raf); road.dispose(); renderer.dispose(); },
  };
}
export type Street = Awaited<ReturnType<typeof createStreet>>;

// ---------------------------------------------------------------- surroundings
function stripes() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#cfd4d6'; x.fillRect(0, 0, 8, 256); x.fillStyle = '#9ba3a7'; for (let i = 0; i < 24; i++) x.fillRect(0, i * 10.7, 8, 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ground(mat: THREE.Material) {
  const k = new Kit(), L = END - START + 160, mid = (END + START) / 2;
  k.box(L, 0.1, 80, mid, -0.25, 42.6, '#4a4f57'); k.box(L, 0.1, 60, mid, -0.22, -28, '#8fb65f');
  k.box(L, 0.16, 2.5, mid, -0.16, 1.55, '#cbbfab');
  for (let x = START - 40; x < END + 40; x += 1.25) k.box(0.03, 0.01, 2.5, x, 0, 1.55, '#b3a690');
  // Black and white kerb, double yellow line, drain covers.
  let i = 0; for (let x = START - 40; x < END + 40; x += 1) k.box(1, 0.2, 0.26, x + 0.5, -0.17, 2.92, i++ % 2 ? '#f6f4ee' : '#24282d');
  k.box(L, 0.012, 0.1, mid, -0.15, 3.5, '#f7c325'); k.box(L, 0.012, 0.1, mid, -0.15, 3.74, '#f7c325');
  for (let x = START + 3; x < END; x += 7) { k.box(1, 0.02, 0.36, x, 0, 2.5, '#6d7278'); for (let j = 0; j < 7; j++) k.box(0.06, 0.025, 0.3, x - 0.4 + j * 0.133, 0, 2.5, '#3a3e43'); }
  // Lamp posts and power poles with their wires.
  for (const x of LAMPS) { k.cyl(0.07, 0.11, 6.4, x, 0, 2.45, '#5d7480', { seg: 8 }); k.box(0.09, 0.09, 1.7, x, 6.35, 3.2, '#5d7480'); k.box(0.3, 0.1, 0.75, x, 6.28, 3.95, '#eceff0', { glow: '#ffe2a6', gi: 1.5 }); }
  const poles: number[] = []; for (let x = START - 24; x < END + 40; x += 19) poles.push(x);
  poles.forEach((x, n) => {
    k.cyl(0.11, 0.17, 10.2, x, 0, -9.6, '#8a7a68', { seg: 8 }); k.box(0.12, 0.14, 2.2, x, 9.6, -9.6, '#6f6152'); 
    if (n) for (const z of [-10.5, -9.6, -8.7]) k.tube(Array.from({ length: 7 }, (_, j) => [lerp(poles[n - 1], x, j / 6), 9.8 - Math.sin((j / 6) * Math.PI) * 0.9, z]), 0.022, '#2a2d33');
  });
  const m = k.mesh(mat); return m;
}
/** Centre line and zebra crossing. They fade while captions are on the road. */
function markings(mat: THREE.Material) {
  const k = new Kit(); for (let x = START - 40; x < END + 40; x += 3.4) k.box(1.7, 0.012, 0.15, x, -0.15, 10, '#f3f1ea');
  for (let z = 0; z < 7; z++) k.box(3.2, 0.014, 0.55, PLACES[5].x, -0.15, 4.5 + z * 1.05, '#f3f1ea');
  const m = k.mesh(mat); m.castShadow = false; return m;
}
function far(mat: THREE.Material) {
  const k = new Kit(), r = rng(77);
  const tree = (x: number, z: number, s: number) => k.at(x, -0.1, z, () => {
    k.cyl(0.14, 0.26, 2.6, 0, 0, 0, '#7a5a3a', { seg: 7 }); const g = ['#23733f', '#2f8f4e', '#3ba357', '#5fbf5c'];
    for (let i = 0; i < 16; i++) { const a = i * 2.399, l = i / 15, R = 1.55 * Math.sin(0.5 + l * 2.3); k.ball(0.62 + r() * 0.4, Math.cos(a) * R, 2.5 + l * 2.3, Math.sin(a) * R * 0.8, g[Math.min(3, Math.floor(l * 3.2 + r() * 0.9))], { d: 2, foot: 0.4 }); }
  }, 0, s);
  const palm = (x: number, z: number, h: number) => k.at(x, -0.1, z, () => {
    const b = (r() - 0.5) * 1.8; k.tube([[0, 0, 0], [b * 0.25, h * 0.5, 0], [b, h, 0]], 0.13, '#a08058'); k.cone(0.26, 0.7, 0, 0, 0, '#8a6b45', { seg: 7 });
    for (let i = 0; i < 13; i++) { // a frond: a curved spine with leaflets hanging off both sides
      const a = (i / 13) * Math.PI * 2 + r() * 0.3, up = i % 2 ? 0.95 : 0.35, L = 2.7 + r() * 0.7, cx = Math.cos(a), cz = Math.sin(a), v: number[] = [], N = 14;
      const P = (t: number) => [b + cx * L * t, h + up * Math.sin(t * 2) * 1.1 - 2.3 * t * t * t, cz * L * t];
      for (let n = 0; n < N; n++) { const p = P(n / N), q = P((n + 1.25) / N), t = P((n + 1.7) / N), len = 0.75 * Math.sin((0.16 + (n / N) * 0.8) * Math.PI); for (const d of [-1, 1]) v.push(...p, ...q, t[0] - cz * d * len, t[1] - 0.42 * len, t[2] + cx * d * len); }
      k.tris(v, i % 3 ? '#2f9450' : '#63b957');
    }
    for (let i = 0; i < 5; i++) k.ball(0.18, b + Math.cos(i * 1.3) * 0.27, h - 0.2, Math.sin(i * 1.3) * 0.27, '#8fae35', { d: 1 });
  });
  // The side lane: a tree, steps of planting, a parked kapcai would fit here.
  const lane = PLACES[4].x - PLACES[4].w / 2 - LANE / 2; k.box(LANE, 0.05, 12, lane, 0, -5, '#d9cdb9'); tree(lane, -4.6, 1.25); for (const x of [-1.5, 1.5]) k.box(0.8, 0.5, 5, lane + x, 0, -3.5, '#fffaf2'); for (let i = 0; i < 8; i++) for (const x of [-1.5, 1.5]) k.ball(0.38, lane + x, 0.62, -1.4 - i * 0.6, i % 3 ? '#3ba357' : '#e5386d', { d: 1 });
  for (let x = START - 40; x < END + 44; x += 3.1) if (r() > 0.25) (r() > 0.4 ? tree : (a: number, b: number) => palm(a, b, 8 + r() * 4))(x + r() * 2, -14 - r() * 9, 1.1 + r() * 0.5);
  tree(START - 4.2, -3, 1.45); palm(START - 8, -5, 9.5); palm(END + 3.4, -3, 10); tree(END + 6.8, -4, 1.5); palm(END + 11, -6, 8);
  // Paddy fields at the edge of town.
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) k.box(30, 0.1, 2.6, d < 0 ? START - 30 : END + 32, -0.12 + i * 0.002, -14 - i * 4.4, i % 2 ? '#a7cf5a' : '#c4dd72');
  return k.mesh(mat);
}
/** Gunung Jerai, the mountain you can see from anywhere in Sungai Petani, as one quiet silhouette. */
function jerai(mat: THREE.Material) {
  const pts: [number, number][] = [[-190, -4], [-190, 4], [-150, 6], [-122, 9], [-100, 12], [-84, 17], [-70, 20], [-58, 26], [-47, 30], [-38, 36], [-30, 38], [-22, 37], [-12, 40], [-4, 39], [6, 34], [15, 33], [26, 27], [40, 22], [52, 20], [70, 13], [92, 9], [120, 7], [160, 5], [200, 4], [200, -4]];
  const s = new THREE.Shape(); s.moveTo(...pts[0]); s.lineTo(...pts[1]); s.splineThru(pts.slice(2, -1).map((p) => new THREE.Vector2(...p))); s.lineTo(...pts.at(-1)!); s.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), mat); m.position.set(58, -3, -150); m.scale.y = 0.72; m.renderOrder = -5; return m;
}
function lightPools() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,196,110,1)'); g.addColorStop(0.5, 'rgba(255,170,80,.35)'); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const spots: [number, number, number, number][] = [[0, 2.2, 7, 5.5], ...PLACES.map((p) => [p.x, 2.2, p.w * 1.3, 5.5] as [number, number, number, number])]; for (const p of LAMPS) spots.push([p, 4.6, 8, 7]);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), spots.length), m = new THREE.Matrix4();
  spots.forEach(([a, z, w, d], i) => mesh.setMatrixAt(i, m.makeScale(w, 1, d).setPosition(a, 0.03, z))); return { mesh };
}
function cloudBank() {
  const g = new THREE.Group(), r = rng(9), m = new THREE.MeshBasicMaterial({ fog: false }), low = new THREE.MeshBasicMaterial({ fog: false });
  // Flat-bottomed cumulus, cut like paper: a lit shape in front of a shaded one.
  for (let i = 0; i < 9; i++) { const w = 9 + r() * 13, parts: THREE.Shape[] = [], n = 5; for (let j = 0; j < n; j++) { const s = new THREE.Shape(), rad = w * (0.1 + 0.13 * Math.sin(((j + 0.5) / n) * Math.PI)) * (0.85 + r() * 0.4); s.absarc((j / (n - 1) - 0.5) * w * 0.74, 0, rad, 0, Math.PI, false); parts.push(s); } const geo = new THREE.ShapeGeometry(parts, 14), x = -70 + i * 29 + r() * 8, y = 34 + r() * 26; const a = new THREE.Mesh(geo, low), b = new THREE.Mesh(geo, m); a.position.set(x, y, -140); b.position.set(x + w * 0.035, y + w * 0.022, -139.5); b.scale.setScalar(0.93); a.renderOrder = -7; b.renderOrder = -6; g.add(a, b); }
  const white = new THREE.Color('#fff');
  return { g, tint(h: THREE.Color, s: THREE.Color, n: number) { m.color.copy(white).lerp(s, 0.35).lerp(h, n * 0.75); low.color.copy(h).lerp(white, 0.35 * (1 - n)); } };
}
function vehicle(mat: THREE.Material) {
  const k = new Kit(), wheel = (x: number, z: number, r = 0.32) => { k.cyl(r, r, 0.2, x, r, z, '#1d2024', { rx: Math.PI / 2, seg: 20 }); k.cyl(r * 0.55, r * 0.55, 0.21, x, r, z, '#c8cdd1', { rx: Math.PI / 2, seg: 14 }); };
  // a small hatchback, the kind every street here has
    const body = new THREE.Shape(); body.moveTo(-1.85, 0.32); body.lineTo(1.8, 0.32); body.quadraticCurveTo(1.98, 0.34, 1.95, 0.72); body.quadraticCurveTo(1.9, 0.95, 1.55, 1); body.lineTo(1.05, 1.08); body.lineTo(-1.72, 1.12); body.quadraticCurveTo(-1.95, 1, -1.92, 0.6); body.closePath();
    const top = new THREE.Shape(); top.moveTo(-1.7, 1.08); top.lineTo(1.1, 1.05); top.quadraticCurveTo(0.6, 1.55, 0.25, 1.62); top.lineTo(-1.15, 1.62); top.quadraticCurveTo(-1.55, 1.58, -1.7, 1.08); const c = '#f2b705';
    k.cut(body, 1.6, 0, 0, -0.8, c); k.cut(top, 1.36, 0, 0, -0.68, '#22333d'); k.cut(shape([[-1.2, 1.58], [0.3, 1.58], [0.2, 1.68], [-1.1, 1.68]]), 1.4, 0, 0, -0.7, c); for (const x of [-0.45, -1.62]) k.box(0.09, 0.56, 1.4, x, 1.06, 0, c);
    for (const x of [-1.2, 1.2]) for (const z of [-0.8, 0.6]) wheel(x, z); for (const z of [-0.55, 0.55]) { k.box(0.06, 0.14, 0.32, 1.93, 0.68, z, '#fff', { glow: '#fff3c9', gi: 1.6 }); k.box(0.06, 0.18, 0.24, -1.92, 0.72, z, '#e3262e', { glow: '#ff2a2a', gi: 1.3 }); }
  const m = k.mesh(mat); m.castShadow = false; return m;
}
function kapcaiOf(mat: THREE.Material, rider: boolean) {
  const k = new Kit(), f = new Kit(); kapcai(k, f, { rider }); const a = k.mesh(mat), b = f.mesh(mat), ga = mergeGeometries([a.geometry, b.geometry.translate(0.44, 0, 0)]), m = new THREE.Mesh(ga, mat); m.receiveShadow = true; return m;
}
/** Swiftlets on the wire. They leave when you set off down the street. */
function birds() {
  const N = 9, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 18), 3)); const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#1f2933', side: THREE.DoubleSide })); mesh.frustumCulled = false; const p = geo.attributes.position; let off = 0, prev = 0;
  return { mesh, move(s: number, camX: number, mode: string) {
    const dt = Math.min(Math.abs(s - prev), 0.1); prev = s; off = damp(off, mode === 'hero' ? 0 : 1, 0.5, dt);
    for (let i = 0; i < N; i++) { const a = s * 0.35 + i * 0.7, x = 17 + i * 0.9 + Math.sin(a) * 6 + off * 16, y = 13.5 + Math.sin(a * 1.7 + i) * 1.1 + off * 9, z = -7 + Math.cos(a) * 3, f = Math.sin(s * 9 + i * 1.9) * 0.28, w = 0.52, d = Math.cos(a) >= 0 ? 1 : -1; const v = [x + 0.25 * d, y, z, x - 0.2 * d, y, z, x - 0.05 * d, y + f, z - w, x + 0.25 * d, y, z, x - 0.2 * d, y, z, x - 0.05 * d, y + f, z + w]; for (let j = 0; j < 6; j++) p.setXYZ(i * 6 + j, v[j * 3], v[j * 3 + 1], v[j * 3 + 2]); }
    p.needsUpdate = true; } };
}
