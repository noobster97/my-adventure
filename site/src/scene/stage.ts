// Renders the live instrument over its still image. Loaded only when capability.ts says the device can take it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildInstrument, screenTexture, productTexture, textScreen, yearScreen, addTrace, PAL, CELLS, W, D, TOP, type Instrument } from './instrument';
import type { Tier } from './capability';
import { setSound, setVolume, volume, note, tick, arpeggio } from './sound';

type Target = { label: string; sub?: string; href?: string; action?: string; obj: THREE.Object3D };

export async function mountStage(figure: HTMLElement, tier: Tier) {
  const img = figure.querySelector('img') as HTMLImageElement;
  const base = (figure.dataset.base || '/').replace(/\/?$/, '/');
  // Preview builds use file links (work.html); the real site uses folder links (work/).
  const link = (h: string) => figure.dataset.links === 'file' ? base + h.replace(/^([^#]*?)\/(#|$)/, (_m, p, e) => `${p}.html${e}`) : base + h;
  await document.fonts.ready;

  // Renderer and canvas, laid exactly over the still.
  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas'; if (figure.dataset.mode === 'film') canvas.classList.add('film'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: tier === 'full' ? 'high-performance' : 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, tier === 'full' ? 2 : 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;

  // Studio: the page colour is the backdrop; only shadows are rendered on a catcher.
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.95;
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: PAL.shadow, opacity: 0.26 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);
  // Soft studio light without area-light lookup tables (keeps the download small): a broad key, a cool strip, a warm rim.
  const key = new THREE.DirectionalLight('#fff3e6', 1.5); key.position.set(-3, 8, 5);
  const strip = new THREE.DirectionalLight('#ffffff', 0.7); strip.position.set(7, 3.5, 1);
  const rim = new THREE.DirectionalLight('#ffd9c2', 0.8); rim.position.set(0, 3, -6);
  const sun = new THREE.DirectionalLight('#fff4e6', 1.1); sun.position.set(-2, 12, 4); sun.castShadow = true;
  const sm = tier === 'full' ? 2048 : 1024; sun.shadow.mapSize.set(sm, sm); sun.shadow.radius = tier === 'full' ? 22 : 12; sun.shadow.blurSamples = tier === 'full' ? 25 : 12; sun.shadow.bias = -0.0003;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  scene.add(key, strip, rim, sun, new THREE.HemisphereLight('#ffffff', PAL.ground, 0.6));

  const I: Instrument = buildInstrument();
  const REST_Y = -0.22;
  I.root.rotation.y = REST_Y; scene.add(I.root);
  I.screen.material.map = screenTexture('boot'); I.screen.material.needsUpdate = true;

  // Project view (Work pages): the screen shows the real product and the parts the project uses are outlined and
  // joined by a lit trace along the gutters. Everything comes from the project's content file.
  let projectRoute: [number, number][] | null = null;
  const used = (figure.dataset.parts || '').split(',').filter(Boolean);
  if (used.length) {
    const CELL_OF: Record<string, string> = { '02': 'integ', '03': 'data', '04': 'intel', '05': 'exp', '06': 'next' };
    const cells = used.map((id) => CELL_OF[id]).filter(Boolean).map((k) => CELLS[k]);
    for (const c of cells) {
      const x0 = c.x - c.w / 2 - 0.05, x1 = c.x + c.w / 2 + 0.05, z0 = c.z - c.d / 2 - 0.05, z1 = c.z + c.d / 2 + 0.05;
      addTrace(I, [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]);
    }
    // Bus along the middle gutter (z = 0) from the keys and screen (01, where every project starts) to the furthest part.
    const far = Math.max(-0.6, ...cells.map((c) => c.x));
    if (cells.length) { addTrace(I, [[-0.6, -0.1], [-0.6, 0], [far, 0]]); const last = cells.reduce((a, b) => (b.x > a.x ? b : a)); projectRoute = [[-0.6, -0.1], [-0.6, 0], [far, 0], [last.x, last.z < 0 ? -0.1 : 0.1]]; }
    for (const c of cells) addTrace(I, [[c.x, 0], [c.x, c.z < 0 ? -0.1 : 0.1]]);
  }
  if (figure.dataset.screen) {
    const pic = new Image(); pic.decoding = 'async'; pic.src = figure.dataset.screen;
    pic.decode().then(() => { I.screen.material.map = productTexture(pic, figure.dataset.title || '', figure.dataset.index || '', figure.dataset.status || ''); I.screen.material.needsUpdate = true; invalidate(); }).catch(() => {});
  }

  // Camera: exactly the camera the still was rendered with (study frame 1600 x 1000, lens 17°), showing the same
  // crop window, so the canvas lands pixel-for-pixel on the still and the handover has no jump.
  // Each view has the camera and crop its still was rendered with (docs/planning/studies/origin-machine-v5.html, ?bare=1).
  const VIEWS = {
    arrival: { dir: [2.6, 6.2, 10.7], look: [0, 0, 0.1], crop: [702, 550, 2517, 1392] },
    core: { dir: [2.4, 6.0, 14.5], look: [0, 1.6, 0], crop: [831, 442, 2466, 1543] },
  } as const;
  const view = figure.dataset.view === 'core' ? VIEWS.core : VIEWS.arrival;
  const film = figure.dataset.mode === 'film';
  const camera = new THREE.PerspectiveCamera(film ? 20 : 17, 1.6, 0.1, 400);
  const look = new THREE.Vector3(...view.look);
  camera.position.copy(look).add(new THREE.Vector3(...view.dir).sub(look).multiplyScalar(2.15)); camera.lookAt(look);
  const [cx0, cy0, cx1, cy1] = view.crop;
  const CROP = { x: cx0 / 3200, y: cy0 / 2000, w: (cx1 - cx0) / 3200, h: (cy1 - cy0) / 2000 }; // where the still was cut from that frame
  function fit() {
    if (film) { renderer.setSize(innerWidth, innerHeight); camNow.ok = false; invalidate(); return; }
    const w = img.clientWidth, h = img.clientHeight; if (!w || !h) return; // the canvas covers the still exactly
    renderer.setSize(w, h); // also sets the canvas's CSS size, so it covers the still exactly
    canvas.style.left = img.offsetLeft + 'px'; canvas.style.top = img.offsetTop + 'px';
    const fullW = w / CROP.w, fullH = h / CROP.h;
    camera.aspect = fullW / fullH; camera.setViewOffset(fullW, fullH, CROP.x * fullW, CROP.y * fullH, w, h); camera.updateProjectionMatrix();
    invalidate();
  }

  // Film mode (the one-page home): the canvas fills the screen and the page steers the camera with 'camera' events.
  // az/el: degrees around the look point; size: world units that should fill `fit` of the screen width;
  // sx/sy: lens shift as a fraction of the screen (positive moves the instrument right / down).
  // lock (0..1) blends towards a camera square above the screen, page-up aligned. zf (0..1) is the zoom into the screen:
  // at 0 the whole screen fills zf0 of the view; at 1 the camera is inside the screen and the page laid on its glass
  // (see 'quad' below) covers the view exactly. The zoom runs at an even rate (distance interpolated in log space).
  type Cam = { az: number; el: number; look: number[]; size: number; fit: number; sx: number; sy: number; lock: number; zf: number; zf0: number };
  const KEYS_CAM = ['az', 'el', 'size', 'fit', 'sx', 'sy', 'lock', 'zf', 'zf0'] as const;
  const camGoal: Cam = { az: 14, el: 30, look: [0, 0, 0], size: 7, fit: 0.5, sx: 0, sy: 0, lock: 0, zf: 0, zf0: 0.42 };
  const camNow = { ...camGoal, look: [...camGoal.look], ok: false };
  figure.addEventListener('camera', (e) => { Object.assign(camGoal, (e as CustomEvent).detail); invalidate(); });
  figure.addEventListener('visible', (e) => { const was = shown; shown = !!(e as CustomEvent).detail; if (shown && !was) camNow.ok = false; /* reappear in place, no swoop */ if (shown) invalidate(); });
  let shown = true;
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  const SCREEN_W = 2.04, SCREEN_D = 0.86;
  // The page laid on the screen: the view's proportions, as large as fits inside the glass with a small margin, so it
  // never needs cutting; zooming in until it fills the view is zooming into the screen.
  function pageHalf() {
    const asp = innerWidth / innerHeight; let hh = SCREEN_D / 2 - 0.03, hw = hh * asp;
    if (hw > SCREEN_W / 2 - 0.03) { hw = SCREEN_W / 2 - 0.03; hh = hw / asp; }
    return [hw, hh];
  }
  // Where a page the size of the view lands when laid on the screen (full screen width, the view's proportions,
  // centred), in view pixels, corners TL TR BR BL. The page layer is mapped onto these with a CSS matrix3d.
  function sendQuad() {
    const w = innerWidth, h = innerHeight, [hw, hh] = pageHalf();
    const q = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]].map(([x, y]) => {
      const v = I.screen.localToWorld(new THREE.Vector3(x, y, 0)).project(camera);
      return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h];
    });
    figure.dispatchEvent(new CustomEvent('quad', { detail: q }));
  }
  let camT = 0;
  function stepCamera() {
    let moving = false;
    // Ease towards the goal by time, not by frame, so slow devices arrive as soon as fast ones.
    const now = performance.now(), dt = Math.min(0.25, (now - (camT || now)) / 1000) || 1 / 60; camT = now;
    const ease = camNow.ok ? 1 - Math.exp(-dt * 10) : 1;
    for (const k of KEYS_CAM) { const d = camGoal[k] - camNow[k]; camNow[k] += d * ease; if (Math.abs(d) > 0.0005) moving = true; }
    camNow.look = camNow.look.map((v, i) => { const d = camGoal.look[i] - v; if (Math.abs(d) > 0.0005) moving = true; return v + d * ease; });
    camNow.ok = true;
    const w = innerWidth, h = innerHeight, aspect = w / h, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Far enough that `size` fills `fit` of the width, and never so close that the instrument overflows the height.
    const top = clamp01((camNow.el - 60) / 25); // looking straight down: only the width matters
    const dist = Math.max(camNow.size / (camNow.fit * 2 * tan * aspect), (1 - top) * (camNow.size * 0.55) / (Math.min(0.95, camNow.fit * 1.2) * 2 * tan));
    const az = THREE.MathUtils.degToRad(camNow.az), el = THREE.MathUtils.degToRad(camNow.el);
    const L = new THREE.Vector3(...(camNow.look as [number, number, number]));
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(L);
    camera.up.set(0, 1, 0); if (camNow.el > 80) camera.up.set(-Math.sin(az), 0, -Math.cos(az));
    camera.lookAt(L);
    const lock = clamp01(camNow.lock);
    if (lock > 0) {
      I.root.updateMatrixWorld(true);
      const c = I.screen.getWorldPosition(new THREE.Vector3());
      const n = new THREE.Vector3(0, 0, 1).transformDirection(I.screen.matrixWorld), up = new THREE.Vector3(0, 1, 0).transformDirection(I.screen.matrixWorld);
      const d0 = SCREEN_W / (camNow.zf0 * 2 * tan * aspect), d1 = (2 * pageHalf()[0]) / (2 * tan * aspect);
      const p2 = c.clone().addScaledVector(n, d0 * Math.pow(d1 / d0, clamp01(camNow.zf)));
      // Blend position, aim point and up together, so the camera always looks at a point on its way from the
      // instrument's centre to the screen: the instrument never drifts out of frame mid-move.
      if (lock >= 0.999) { camera.position.copy(p2); camera.up.copy(up); camera.lookAt(c); }
      else { camera.position.lerp(p2, lock); camera.up.lerp(up, lock).normalize(); camera.lookAt(L.clone().lerp(c, lock)); }
    }
    camera.aspect = aspect; camera.setViewOffset(w, h, -camNow.sx * (1 - lock) * w, -camNow.sy * (1 - lock) * h, w, h); camera.updateProjectionMatrix();
    return moving;
  }

  // Exploded view (Core page): layers separate along one axis; the active part lifts a little further.
  const LIFT = { board: 1.2, inserts: 2.1, plate: 3.15 } as const;
  const PART_OBJ: Record<string, THREE.Object3D> = { '01': I.layers.board, '02': I.parts.integ, '03': I.parts.data, '04': I.parts.intel, '05': I.parts.exp, '06': I.parts.next };
  const explode = { now: figure.dataset.view === 'core' ? 1 : 0, goal: figure.dataset.view === 'core' ? 1 : 0 };
  const lift: Record<string, { now: number; goal: number }> = {}; for (const id in PART_OBJ) lift[id] = { now: 0, goal: 0 };
  const baseY = new Map<THREE.Object3D, number>(); for (const o of Object.values(PART_OBJ)) baseY.set(o, o.position.y);
  // While a part is selected the top plate fades to a ghost so the part is never hidden behind it. The part lifts 0.3 in
  // place: the tallest insert (the dial, top 2.1 + 0.635 + 0.3 = 3.04) stays clear of the plate (3.44); the board
  // (top 1.2 + 0.245 + 0.3 = 1.75) stays clear of the inserts (2.38).
  const ghost = { now: 0, goal: 0 };
  const plateMats: THREE.Material[] = [];
  I.layers.plate.traverse((o) => { if ((o as THREE.Mesh).isMesh) { const m = o as THREE.Mesh; m.material = (m.material as THREE.Material).clone(); (m.material as THREE.Material).transparent = true; plateMats.push(m.material as THREE.Material); } });
  figure.addEventListener('explode', (e) => { explode.goal = Math.max(0, Math.min(1, (e as CustomEvent).detail)); invalidate(); });
  // Focus (How I build, About): what is being explained stays solid and the rest dims. Every mesh belongs to one group,
  // the way the hardware works: screen, keys and controls = ui; the jacks (and cables) = plugs; the logic board =
  // backend; its memory chips = data; the case (base shell and top frame) = hosting.
  // hosting = the lid (top plate); case = the base shell, which lights with hosting and stays solid in Services.
  const GROUPS = ['ui', 'plugs', 'backend', 'data', 'hosting', 'case'] as const;
  const groupMats: Record<string, THREE.Material[]> = { ui: [], plugs: [], backend: [], data: [], hosting: plateMats, case: [] };
  const under = (o: THREE.Object3D, top: THREE.Object3D | undefined) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === top) return true; return false; };
  const groupOf = (m: THREE.Object3D, layer: string) =>
    layer === 'base' ? 'case' : layer === 'board' ? (under(m, I.layers.storage) ? 'data' : 'backend') : under(m, I.parts.integ) ? 'plugs' : 'ui';
  for (const k of ['base', 'board', 'inserts']) {
    I.layers[k].traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || m.renderOrder === 1) return;
      m.material = (m.material as THREE.Material).clone(); (m.material as THREE.Material).transparent = true;
      groupMats[groupOf(m, k)].push(m.material as THREE.Material);
    });
  }
  const dim: Record<string, { now: number; goal: number }> = Object.fromEntries(GROUPS.map((g) => [g, { now: 0, goal: 0 }]));
  // detail: one group, a list of groups to keep solid, or '' for none.
  figure.addEventListener('layer', (e) => {
    const d = (e as CustomEvent).detail as string | string[]; const on = new Set(Array.isArray(d) ? d : d ? [d] : []);
    if (on.has('hosting')) on.add('case');
    for (const g of GROUPS) dim[g].goal = on.size && !on.has(g) ? 1 : 0; invalidate();
  });

  // Cables: outside services plugging into the jacks. 'plugs' detail: { pay, ai, alert } each 0..1 (how far plugged in).
  // Each is a real jack plug (metal tip in the hole, a collar, a body in the cable's colour) with its cable leading up
  // and away. The whole thing is lowered in as one piece and seats in the jack, so the plug always meets the cable.
  const JACKS: Record<string, [number, number]> = { pay: [-0.2, -0.2], ai: [0.2, -0.2], alert: [-0.2, 0.18] };
  const CABLE_COL: Record<string, string> = { pay: '#f0ab90', ai: '#c4b6e6', alert: '#9dd1bb' };
  const cables: Record<string, { g: THREE.Group; rest: THREE.Vector3; now: number; goal: number }> = {};
  const steelM = new THREE.MeshPhysicalMaterial({ color: '#dcdcdc', metalness: 1, roughness: 0.25 });
  for (const [id, [x, z]] of Object.entries(JACKS)) {
    const T = TOP - 0.02, out = id === 'alert' ? -1 : 1;
    const col = new THREE.MeshPhysicalMaterial({ color: CABLE_COL[id], roughness: 0.5, clearcoat: 0.3 });
    const metal = steelM.clone();
    const g = new THREE.Group();
    const part = (geo: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
    part(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 24), metal, -0.03);   // tip, down into the hole
    part(new THREE.CylinderGeometry(0.078, 0.078, 0.05, 32), metal, 0.065);   // collar resting on the jack ring
    part(new THREE.CylinderGeometry(0.07, 0.088, 0.22, 32), col, 0.2);       // body
    // The cable leaves the top of the body and runs up and away behind the instrument.
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0, 0.75, -0.12),
      new THREE.Vector3(-0.35 * out, 1.35, -1.0), new THREE.Vector3(-0.9 * out, 1.9, -2.6),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.035, 12, false), col); tube.castShadow = true; g.add(tube);
    const rest = new THREE.Vector3(x, T, z);
    g.position.copy(rest); g.visible = false; g.userData.cable = true; I.parts.integ.add(g);
    groupMats.plugs.push(col, metal);
    cables[id] = { g, rest, now: 0, goal: 0 };
  }
  let cableT = 0;
  figure.addEventListener('plugs', (e) => { const d = (e as CustomEvent).detail as Record<string, number>; for (const id in cables) cables[id].goal = d?.[id] ?? 0; invalidate(); });
  function stepCables() {
    let moving = false;
    // Time-based easing, like the camera: the same pace on every device.
    const now = performance.now(), dt = Math.min(0.1, (now - (cableT || now)) / 1000) || 1 / 60; cableT = now;
    const ease = 1 - Math.exp(-dt * 7);
    for (const c of Object.values(cables)) {
      const d = c.goal - c.now; c.now += d * ease; if (Math.abs(d) > 0.001) moving = true; else c.now = c.goal;
      const k = c.now, u = 1 - k; c.g.visible = k > 0.001;
      // Lowered in from above and behind, ending straight down into the jack.
      c.g.position.set(c.rest.x, c.rest.y + u * 3.2, c.rest.z - u * u * 1.4);
    }
    if (!moving) cableT = 0;
    return moving;
  }


  figure.addEventListener('part', (e) => { const id = (e as CustomEvent).detail; for (const k in lift) lift[k].goal = k === id ? 1 : 0; ghost.goal = id ? 1 : 0; invalidate(); });
  // Services builds the instrument as packages are picked: parts not picked hover above the empty case ('build'
  // detail: { k: how far Services is in (0..1), on: { ui, plugs, backend, data, hosting } }); picked ones drop into place.
  const OUT = { ui: 1.7, plugs: 1.7, backend: 0.95, data: 0.55, hosting: 2.6 } as Record<string, number>;
  const out: Record<string, { now: number; goal: number }> = Object.fromEntries(Object.keys(OUT).map((k) => [k, { now: 0, goal: 0 }]));
  let buildT = 0;
  figure.addEventListener('build', (e) => {
    const d = (e as CustomEvent).detail as { k: number; on: Record<string, boolean> };
    for (const g in out) out[g].goal = d.k * (d.on[g] ? 0 : 1); invalidate();
  });
  function stepBuild() {
    let moving = false; const now = performance.now(), dt = Math.min(0.1, (now - (buildT || now)) / 1000) || 1 / 60; buildT = now;
    const ease = 1 - Math.exp(-dt * 6);
    for (const g in out) { const o = out[g], d = o.goal - o.now; o.now += d * ease; if (Math.abs(d) > 0.001) moving = true; else o.now = o.goal; }
    if (!moving) buildT = 0;
    return moving;
  }
  function applyExplode() {
    const e = explode.now;
    I.layers.board.position.y = e * LIFT.board; I.layers.inserts.position.y = e * LIFT.inserts; I.layers.plate.position.y = e * LIFT.plate + out.hosting.now * OUT.hosting;
    I.layers.storage.position.y = out.data.now * OUT.data;
    for (const k of ['screen', 'keys', 'idea']) I.parts[k].position.y = out.ui.now * OUT.ui;
    for (const id in PART_OBJ) { const o = PART_OBJ[id]; const b = id === '01' ? e * LIFT.board : baseY.get(o)!; o.position.y = b + lift[id].now * 0.3 * e; (halos[id]?.material as THREE.MeshBasicMaterial | undefined)?.setValues({ opacity: 0.55 * lift[id].now * e }); }
    I.layers.board.position.y += out.backend.now * OUT.backend;
    for (const k of ['data', 'intel', 'exp', 'next']) I.parts[k].position.y += out.ui.now * OUT.ui;
    I.parts.integ.position.y += out.plugs.now * OUT.plugs;
  }
  // A soft peach glow in the slot a part lifts out of.
  const glowMat = () => new THREE.MeshBasicMaterial({ color: PAL.c.orange, transparent: true, opacity: 0, depthWrite: false });
  const halos: Record<string, THREE.Mesh> = {};
  for (const id in PART_OBJ) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat()); m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
    if (id === '01') { m.scale.set(W - 0.4, D - 0.4, 1); m.position.y = 0.305; I.layers.base.add(m); }
    else { const k = ({ '02': 'integ', '03': 'data', '04': 'intel', '05': 'exp', '06': 'next' } as Record<string, string>)[id]; const c = CELLS[k];
      m.scale.set(c.w - 0.12, c.d - 0.12, 1); m.position.set(c.x, TOP - 0.13, c.z); I.layers.inserts.add(m); }
    halos[id] = m;
  }
  applyExplode();

  // Where each group sits with the instrument open, for the camera to fly to (home.ts reads data-targets).
  {
    const save = explode.now; explode.now = 1; applyExplode(); I.root.updateMatrixWorld(true);
    const box = (objs: THREE.Object3D[]) => { const b = new THREE.Box3(); for (const o of objs) b.expandByObject(o); return b; };
    const t = (b: THREE.Box3) => { const c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); return { c: c.toArray().map((v) => +v.toFixed(3)), s: +Math.max(z.x, z.z).toFixed(3) }; };
    figure.dataset.targets = JSON.stringify({
      ui: t(box([I.parts.screen, I.parts.keys])), backend: t(box([I.layers.board.children[0]])), data: t(box([I.layers.storage])),
      plugs: t(box([I.parts.integ.children[0]])), hosting: t(box([I.layers.base.children[0]])),
    });
    explode.now = save; applyExplode(); I.root.updateMatrixWorld(true);
    // The "Idea in" ball is visited with the instrument closed (Contact).
    const tg = JSON.parse(figure.dataset.targets); tg.idea = t(box([I.parts.idea.children[0]])); tg.lens = t(box([I.parts.next.children[0]])); figure.dataset.targets = JSON.stringify(tg);
  }

  // Controls. Each does one thing that matches what it looks like, shows it on the instrument first, and then tells
  // the page (window 'instrument' event) so the site follows with one continuous move:
  //   keys → go to that section · the ball → start a project · the dial → browse projects (the screen shows them)
  //   left fader → sound volume · right fader → how much the instrument moves · lens → simple view
  //   ports → how integrations work · level bars → how far through the site you are (no action).
  const tell = (detail: Record<string, unknown>) => dispatchEvent(new CustomEvent('instrument', { detail }));
  const touchUI = matchMedia('(pointer: coarse)').matches;
  const targets: Target[] = [];
  I.keys.forEach((k) => targets.push({ label: k.userData.name, sub: touchUI ? 'tap to go there' : 'press to go there', action: 'key', obj: k }));
  targets.push({ label: 'Idea in', sub: touchUI ? 'tap to start a project' : 'press to start a project', action: 'idea', obj: I.ball });
  targets.push({ label: 'Dial', sub: touchUI ? 'tap to browse projects' : 'turn to browse projects', action: 'dial', obj: I.dial });
  targets.push({ label: 'Ports', sub: 'how integrations plug in', action: 'ports', obj: I.parts.integ });
  targets.push({ label: 'Sound', sub: touchUI ? 'tap to turn on or off' : 'slide up for sound', action: 'fader0', obj: I.alive.faders[0] });
  targets.push({ label: 'Motion', sub: touchUI ? 'tap for still or lively' : 'slide for more or less movement', action: 'fader1', obj: I.alive.faders[1] });
  targets.push({ label: 'Lens', sub: 'switch to the simple view', action: 'lens', obj: I.parts.next });
  targets.push({ label: 'Levels', sub: 'how far through the site you are', obj: I.parts.data });
  targets.push({ label: 'Screen', sub: 'open this project', action: 'screen', obj: I.screen });
  const pickables = targets.map((t) => t.obj);
  const findTarget = (o: THREE.Object3D | null) => { while (o) { const t = targets.find((x) => x.obj === o); if (t) return t; o = o.parent; } return null; };

  const tip = document.createElement('div'); tip.className = 'scene-tip'; tip.setAttribute('aria-hidden', 'true'); figure.appendChild(tip);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered: Target | null = null;
  const tilt = new THREE.Vector2(), tiltGoal = new THREE.Vector2();
  const fine = matchMedia('(pointer: fine)').matches;

  // Dial: the projects it browses (from the page), shown on the screen.
  const projects = JSON.parse(figure.dataset.projects || '[]') as { slug: string; title: string; index: string; status: string; screen: string }[];
  const projTex = new Map<number, THREE.Texture>();
  let dialIndex = -1, dialAngle = 0, showing = -1;
  function showProject(i: number) {
    if (!projects.length) return;
    i = ((i % projects.length) + projects.length) % projects.length; showing = i; dialIndex = i;
    scope.on = false; tick();
    const put = (t: THREE.Texture) => { if (showing === i) { I.screen.material.map = t; I.screen.material.needsUpdate = true; invalidate(); } };
    if (projTex.has(i)) return put(projTex.get(i)!);
    const p = projects[i], img = new Image(); img.decoding = 'async';
    img.src = figure.dataset.links === 'file' ? base + p.screen.replace(/^\//, '') : p.screen; // preview copies use relative paths
    img.decode().then(() => { const t = productTexture(img, p.title, p.index, p.status); projTex.set(i, t); put(t); }).catch(() => {});
  }
  figure.addEventListener('screen-reset', () => { showing = -1; });

  // Faders: values 0..1 (1 = slid up, away from you). Left = volume, right = motion.
  const FADER = { top: -0.3, bottom: 0.3 };
  const fader = [{ now: 0, goal: 0 }, { now: 1, goal: 1 }];
  let motion = 1;
  const setFader = (k: number, v: number) => {
    fader[k].goal = Math.max(0, Math.min(1, v));
    if (k === 0) { setVolume(fader[k].goal); tell({ type: 'sound', on: fader[k].goal > 0.04 }); } else motion = fader[k].goal;
    invalidate();
  };
  figure.addEventListener('sound', (e) => setFader(0, (e as CustomEvent).detail ? 0.7 : 0));
  // Project a point of the instrument to view pixels.
  const toView = (o: THREE.Object3D, local: THREE.Vector3) => { const v = o.localToWorld(local.clone()).project(camera); const r = canvas.getBoundingClientRect(); return new THREE.Vector2((v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height); };

  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pickables, true)[0];
    let t = hit ? findTarget(hit.object) : null;
    if (t?.action === 'screen' && showing < 0) t = null; // the screen only opens a project the dial has shown
    return { t, x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function setHover(t: Target | null, x = 0, y = 0) {
    if (hovered !== t) {
      if (hovered?.obj.userData.kind === 'key') hovered.obj.position.y = hovered.obj.userData.rest - (hovered.obj.userData.lit ? 0.02 : 0);
      hovered = t; canvas.style.cursor = t?.action ? (t.action === 'dial' || t.action.startsWith('fader') ? 'grab' : 'pointer') : '';
      if (t?.obj.userData.kind === 'key') { t.obj.position.y = t.obj.userData.rest - 0.032; tick(); }
      invalidate();
    }
    tip.classList.toggle('on', !!t);
    if (t) { tip.innerHTML = `<b>${t.label}</b>${t.sub ? `<span>${t.sub}</span>` : ''}`; tip.style.transform = `translate(${x + 14}px, ${y + 14}px)`; }
  }

  // Dragging the dial and the faders (mouse and pen). On touch screens they are tapped instead, so the page still scrolls.
  let drag: { kind: string; x: number; y: number; moved: boolean; a0?: number; c?: THREE.Vector2 } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    const p = pick(e); if (!p.t || e.pointerType === 'touch') return;
    if (p.t.action === 'dial' || p.t.action === 'fader0' || p.t.action === 'fader1') {
      drag = { kind: p.t.action, x: e.clientX, y: e.clientY, moved: false };
      if (p.t.action === 'dial') { drag.c = toView(I.dial, new THREE.Vector3()); drag.a0 = Math.atan2(p.y - drag.c.y, p.x - drag.c.x); }
      canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; e.preventDefault();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) { const p = pick(e); setHover(p.t, p.x, p.y); return; }
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
    if (drag.kind === 'dial' && drag.c && projects.length) {
      const a = Math.atan2(y - drag.c.y, x - drag.c.x); let d = a - drag.a0!; d = Math.atan2(Math.sin(d), Math.cos(d)); drag.a0 = a;
      dialAngle += d; I.dial.rotation.y = -dialAngle;
      const i = Math.round(dialAngle / ((Math.PI * 2) / projects.length));
      if (i !== dialIndex) showProject(i);
      invalidate();
    } else if (drag.kind.startsWith('fader')) {
      const k = drag.kind === 'fader0' ? 0 : 1, f = I.alive.faders[k], base = f.userData.base as THREE.Vector3;
      const a = toView(f.parent!, new THREE.Vector3(base.x, base.y, FADER.top)), b = toView(f.parent!, new THREE.Vector3(base.x, base.y, FADER.bottom));
      const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, new THREE.Vector2(x, y).sub(a).dot(ab) / ab.lengthSq()));
      setFader(k, 1 - t);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return; const d = drag; drag = null; canvas.style.cursor = 'grab';
    if (!d.moved) activate(d.kind, e);
  });
  canvas.addEventListener('pointerleave', () => { if (!drag) setHover(null); });
  canvas.addEventListener('click', (e) => {
    const p = pick(e as PointerEvent); if (!p.t || !p.t.action) return;
    if ((p.t.action === 'dial' || p.t.action.startsWith('fader')) && (e as PointerEvent).pointerType !== 'touch' && !touchUI) return; // handled on release
    activate(p.t.action, e as PointerEvent, p.t);
  });
  function activate(action: string, e: PointerEvent | MouseEvent, t?: Target | null) {
    t = t ?? pick(e as PointerEvent).t;
    if (action === 'key' && t) { note(t.obj.userData.index); const h = String(t.obj.userData.href); tell({ type: 'go', to: h.startsWith('#') ? h.slice(1) : link(h) }); }
    else if (action === 'idea') { runIdea(); tell({ type: 'idea' }); }
    else if (action === 'dial') { if (showing >= 0 && !touchUI) tell({ type: 'project', slug: projects[showing].slug, i: showing }); else { dialAngle += (Math.PI * 2) / Math.max(1, projects.length); I.dial.rotation.y = -dialAngle; showProject(dialIndex + 1); } }
    else if (action === 'screen' && showing >= 0) tell({ type: 'project', slug: projects[showing].slug, i: showing });
    else if (action === 'fader0') setFader(0, fader[0].goal > 0.04 ? 0 : 0.7);
    else if (action === 'fader1') setFader(1, fader[1].goal > 0.5 ? 0 : 1);
    else if (action === 'lens') tell({ type: 'simple' });
    else if (action === 'ports') tell({ type: 'ports' });
  }
  // For tests: where a control is on screen (view pixels), e.g. figure.__where('dial').
  (figure as any).__where = (name: string) => {
    const t = targets.find((x) => x.action === name || x.label === name); if (!t) return null;
    const c = new THREE.Box3().setFromObject(t.obj).getCenter(new THREE.Vector3()).project(camera); const r = canvas.getBoundingClientRect();
    return { x: r.left + (c.x + 1) / 2 * r.width, y: r.top + (1 - c.y) / 2 * r.height };
  };
  if (fine) addEventListener('pointermove', (e) => { if (drag) return; tiltGoal.set((e.clientX / innerWidth - 0.5) * motion, (e.clientY / innerHeight - 0.5) * motion); invalidate(); }, { passive: true });

  // The idea sequence: the idea sinks into the well, the screen answers, traces light up module by module. It can be
  // played again a few seconds later.
  let ideaT = -1; const timers: number[] = [];
  function runIdea() {
    if (ideaT >= 0) return; ideaT = performance.now(); figure.dataset.idea = 'sent'; arpeggio(); scope.on = false; showing = -1;
    I.screen.material.map = screenTexture('idea'); I.screen.material.needsUpdate = true;
    I.traces.clear();
    const y0 = 0.6, routes: [number, number][][] = [
      [[0, y0 - 0.5], [0, 0], [0, -0.1]], [[0.1, 0], [0.6, 0], [0.6, -0.6], [0.7, -0.6]], [[0.6, 0], [1.8, 0], [1.8, -0.6], [1.9, -0.6]],
    ];
    routes.forEach((r, i) => timers.push(window.setTimeout(() => { addTrace(I, r); invalidate(); }, 300 + i * 260)));
    timers.push(window.setTimeout(() => setPulse([[0, 0.1], [0, 0], [1.8, 0], [1.8, -0.1]]), 300 + routes.length * 260));
    timers.push(window.setTimeout(() => { ideaT = -1; invalidate(); }, 2600));
    invalidate();
  }

  // The key of the section you are in stays lit and slightly down ('key-on' detail: index or -1).
  figure.addEventListener('key-on', (e) => {
    const on = Number((e as CustomEvent).detail);
    I.keys.forEach((k, i) => {
      const lit = i === on; k.userData.lit = lit; if (hovered?.obj !== k) k.position.y = k.userData.rest - (lit ? 0.02 : 0);
      const m = k.material as THREE.MeshPhysicalMaterial; k.userData.color ??= m.color.getHex();
      m.color.set(lit ? '#f0ab90' : k.userData.color); m.emissive?.set(lit ? '#f0ab90' : '#000000'); m.emissiveIntensity = lit ? 0.35 : 0;
    });
    invalidate();
  });
  // How far through the site (0..1): the four level bars fill up in turn.
  let progress = 0;
  figure.addEventListener('progress', (e) => { progress = Number((e as unknown as CustomEvent).detail) || 0; invalidate(); });
  // A gentle pulse on the ball on the opening screen, so people see it can be pressed.
  let hint = false;
  figure.addEventListener('hint', (e) => { hint = !!(e as CustomEvent).detail; invalidate(); });

  figure.addEventListener('idea', () => runIdea());
  // Contact: the "Idea in" ball pressed down by the scroll (0..1).
  const press = { now: 0, goal: 0 };
  figure.addEventListener('press', (e) => { press.goal = Number((e as CustomEvent).detail) || 0; invalidate(); });

  // Screen content from the page (Lab steps, Path years).
  figure.addEventListener('screen', (e) => {
    const d = (e as CustomEvent).detail as { head?: string; lines?: string[]; year?: string; role?: string; org?: string; note?: string; scope?: boolean };
    if (d.scope) { // back to the idle screen
      showing = -1;
      if (I.screen.material.map !== scope.tex && ![...projTex.values()].includes(I.screen.material.map!)) I.screen.material.map?.dispose();
      scope.on = !!scope.tex; I.screen.material.map = scope.tex || screenTexture('boot'); I.screen.material.needsUpdate = true; invalidate(); return;
    }
    scope.on = false; showing = -1; if (I.screen.material.map !== scope.tex && ![...projTex.values()].includes(I.screen.material.map!)) I.screen.material.map?.dispose();
    I.screen.material.map = d.year ? yearScreen(d.year, d.role || '', d.org || '', d.note || '') : textScreen(d.head || '', d.lines || []);
    I.screen.material.needsUpdate = true; invalidate();
  });
  // Lit traces from the page: a list of routes of grid points; replaces the previous ones.
  figure.addEventListener('traces', (e) => {
    const routes = (e as CustomEvent).detail as [number, number][][]; I.traces.clear(); for (const r of routes) addTrace(I, r); setPulse(routes[0] || null);
  });
  // Path page: which parts were installed by the selected year. Controls of the others sink into their insert and
  // disappear (never above it), leaving blank covers.
  const CELL_ID: Record<string, string> = { integ: '02', data: '03', intel: '04', exp: '05', next: '06', idea: '00', keys: 'keys', screen: 'screen' };
  const install: Record<string, { now: number; goal: number; kids: { o: THREE.Object3D; y: number }[] }> = {};
  for (const k of ['integ', 'data', 'intel', 'exp', 'next']) install[CELL_ID[k]] = { now: 1, goal: 1, kids: I.parts[k].children.slice(1).filter((o) => !o.userData.cable).map((o) => ({ o, y: o.position.y })) /* cables have their own animation */ };
  figure.addEventListener('install', (e) => { const on = new Set((e as CustomEvent).detail as string[]); for (const id in install) install[id].goal = on.has(id) ? 1 : 0; invalidate(); });
  function applyInstall() {
    for (const id in install) { const s = install[id]; for (const k of s.kids) { k.o.visible = s.now > 0.5; k.o.position.y = k.y - (1 - s.now) * 0.25; } }
  }

  // A light pulse that travels along a route of grid points (project pages, lab steps). Off under reduced motion.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pulse = { pts: [] as THREE.Vector3[], lens: [] as number[], total: 0, t: 0, last: 0 };
  const pulseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff1e6' }));
  const pulseHalo = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshBasicMaterial({ color: PAL.c.orange, transparent: true, opacity: 0.45, depthWrite: false }));
  pulseMesh.add(pulseHalo); pulseMesh.visible = false; I.layers.plate.add(pulseMesh);
  function setPulse(route: [number, number][] | null) {
    pulse.pts = (route || []).map(([x, z]) => new THREE.Vector3(x, TOP + 0.03, z)); pulse.lens = []; pulse.total = 0;
    for (let k = 1; k < pulse.pts.length; k++) { const l = pulse.pts[k].distanceTo(pulse.pts[k - 1]); pulse.lens.push(l); pulse.total += l; }
    pulse.t = 0; pulseMesh.visible = !reduceMotion && pulse.total > 0; invalidate();
  }
  function stepPulse(now: number) {
    if (!pulseMesh.visible) return false;
    const dt = Math.min(0.05, (now - (pulse.last || now)) / 1000); pulse.last = now;
    pulse.t = (pulse.t + dt * 1.6) % (pulse.total + 0.8); // short rest at the end of each run
    let d = Math.min(pulse.t, pulse.total), k = 0; while (k < pulse.lens.length - 1 && d > pulse.lens[k]) { d -= pulse.lens[k]; k++; }
    pulseMesh.position.copy(pulse.pts[k]).lerp(pulse.pts[k + 1], pulse.lens[k] ? Math.min(1, d / pulse.lens[k]) : 0);
    pulseHalo.scale.setScalar(1 + 0.25 * Math.sin(now / 120));
    return true;
  }

  // Home page: the instrument idles like a powered-on device. The lens watches the cursor, the data bars move like a
  // level meter, the faders drift, the light blinks, and the screen shows a waveform driven by pointer speed.
  const alive = figure.dataset.alive === '1' && !reduceMotion;
  const scope = { on: alive && tier === 'full', canvas: null as HTMLCanvasElement | null, tex: null as THREE.CanvasTexture | null, last: 0, energy: 0.15 };
  let lastPointer = { x: 0, y: 0, t: 0 };
  if (alive) addEventListener('pointermove', (e) => { const dt = Math.max(16, e.timeStamp - lastPointer.t); const v = Math.hypot(e.clientX - lastPointer.x, e.clientY - lastPointer.y) / dt; scope.energy = Math.min(1, scope.energy + v * 0.08); lastPointer = { x: e.clientX, y: e.clientY, t: e.timeStamp }; invalidate(); }, { passive: true });
  if (scope.on) {
    scope.canvas = document.createElement('canvas'); scope.canvas.width = 1360; scope.canvas.height = 573;
    scope.tex = new THREE.CanvasTexture(scope.canvas); scope.tex.colorSpace = THREE.SRGBColorSpace; scope.tex.anisotropy = 4;
    I.screen.material.map = scope.tex; I.screen.material.needsUpdate = true;
  }
  function drawScope(t: number) {
    const c = scope.canvas!, g = c.getContext('2d')!, w = c.width, h = c.height;
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f1f1f'; g.lineWidth = 1; for (let x = 0; x < w; x += 45) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = '#efede8'; g.font = '200 114px "Geist Variable", system-ui'; g.fillText('syafiq', 60, 170);
    g.fillStyle = PAL.hot; g.font = '500 28px "Geist Mono Variable", monospace'; g.fillText('WAITING FOR AN IDEA', 64, 240);
    g.fillStyle = '#8b8984'; g.font = '500 22px "Geist Mono Variable", monospace'; g.fillText('PRESS THE BALL TO START · TURN THE DIAL FOR WORK', 64, 284);
    const amp = (18 + scope.energy * 90) * Math.max(0.08, motion), y0 = 430;
    for (const [col, ph, a] of [[PAL.c.orange, 0, 1], [PAL.c.mint, 1.7, 0.55]] as const) {
      g.strokeStyle = col; g.lineWidth = 4; g.beginPath();
      for (let x = 40; x < w - 40; x += 6) { const k = x / w; const y = y0 + Math.sin(k * 18 + t * 3.2 + ph) * amp * a * Math.sin(k * Math.PI) + Math.sin(k * 61 + t * 7) * amp * 0.18 * a; x === 40 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    scope.tex!.needsUpdate = true;
  }
  function stepAlive(now: number) {
    let moving = false;
    const t = now / 1000;
    // Level bars: how far through the site you are.
    I.alive.bars.forEach((b, k) => { const s = Math.max(0.08, Math.min(1, progress * 4 - k)); b.scale.x = s; b.position.x = b.userData.base.x - (1 - s) * 0.34; });
    // Faders sit where their values are; they ease there when changed.
    I.alive.faders.forEach((f, k) => {
      const v = fader[k]; v.now += (v.goal - v.now) * 0.25; if (Math.abs(v.goal - v.now) > 0.002) moving = true; else v.now = v.goal;
      f.position.z = FADER.top + (1 - v.now) * (FADER.bottom - FADER.top);
    });
    // The ball pulses gently on the opening screen.
    const ballMat = I.ball.material as THREE.MeshStandardMaterial;
    ballMat.emissiveIntensity = 0.5 + (hint && !reduceMotion ? 0.45 * (0.5 + 0.5 * Math.sin(t * 3)) : 0);
    if (hint) moving = true;
    if (!alive) return moving;
    // Motion fader: how lively the idle instrument is (0 = still).
    (I.alive.led.material as THREE.MeshStandardMaterial).emissiveIntensity = motion > 0.05 && Math.sin(t * 5) > 0 ? 1.2 : 0.15;
    const lx = (fine ? tilt.x * 0.09 : Math.sin(t * 0.7) * 0.06) * motion, lz = (fine ? tilt.y * 0.09 : Math.cos(t * 0.5) * 0.05) * motion;
    I.alive.pupil.forEach((o) => { o.position.x = o.userData.base.x + lx; o.position.z = o.userData.base.z + lz; });
    scope.energy += (0.15 - scope.energy) * 0.03;
    if (scope.on && now - scope.last > 50) { scope.last = now; drawScope(t); }
    return motion > 0.05 || moving;
  }


  // Render on demand: only while something is moving.
  let raf = 0, running = true, moving0 = false; // moving0: the last frame was still moving (the loop is running)
  function invalidate() { if (!raf && running) { if (!moving0) camT = 0; raf = requestAnimationFrame(frame); } }
  function frame(now: number) {
    raf = 0; let moving = false;
    if (film && !shown) return;
    tilt.lerp(tiltGoal, 0.08); if (tilt.distanceTo(tiltGoal) > 0.0005) moving = true;
    const still = film ? 1 - clamp01(camNow.lock) : 1; // no pointer tilt while the camera sits on the screen
    I.root.rotation.y = REST_Y + tilt.x * (film ? 0.06 : 0.12) * still; I.root.rotation.x = tilt.y * 0.05 * still;
    if (film && stepCamera()) moving = true;
    explode.now += (explode.goal - explode.now) * 0.18; if (Math.abs(explode.goal - explode.now) > 0.001) moving = true; else explode.now = explode.goal;
    for (const id in lift) { const l = lift[id]; l.now += (l.goal - l.now) * 0.16; if (Math.abs(l.goal - l.now) > 0.002) moving = true; else l.now = l.goal; }
    const g = ghost.goal * explode.now; ghost.now += (g - ghost.now) * 0.14; if (Math.abs(g - ghost.now) > 0.002) moving = true;
    for (const k in dim) { const d = dim[k]; d.now += (d.goal - d.now) * 0.14; if (Math.abs(d.goal - d.now) > 0.002) moving = true; else d.now = d.goal; }
    for (const k in groupMats) {
      const o = (k === 'hosting' ? 1 - 0.78 * ghost.now : 1) * (1 - 0.92 * dim[k].now);
      for (const m of groupMats[k]) { m.opacity = o; m.depthWrite = o > 0.95; }
    }
    if (stepCables()) moving = true;
    if (stepBuild()) moving = true;
    applyExplode();
    for (const id in install) { const s = install[id]; s.now += (s.goal - s.now) * 0.25; if (Math.abs(s.goal - s.now) > 0.003) moving = true; else s.now = s.goal; }
    applyInstall();
    if (stepPulse(now)) moving = true;
    if (stepAlive(now)) moving = true;
    if (ideaT < 0) {
      press.now += (press.goal - press.now) * 0.2; if (Math.abs(press.goal - press.now) > 0.002) moving = true; else press.now = press.goal;
      I.ball.position.y = I.ball.userData.rest - 0.11 * press.now;
    }
    if (ideaT >= 0) {
      const k = Math.min(1, (now - ideaT) / 700), e = k * k * (3 - 2 * k);
      I.ball.position.y = I.ball.userData.rest - 0.11 * e; I.dial.rotation.y = -e * 1.2;
      if (k < 1) moving = true;
    }
    renderer.render(scene, camera);
    if (film) sendQuad();
    moving0 = moving;
    if (moving) invalidate();
  }

  // Pause when off-screen or hidden; give up cleanly if the GPU context is lost.
  new IntersectionObserver(([en]) => { running = en.isIntersecting && !document.hidden; if (running) invalidate(); }).observe(figure);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) invalidate(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.remove(); tip.remove(); img.style.opacity = ''; figure.dataset.scene = 'lost'; timers.forEach(clearTimeout); });
  if (film) addEventListener('resize', fit); else new ResizeObserver(fit).observe(img);

  if (projectRoute) setPulse(projectRoute);
  figure.appendChild(canvas); fit();
  renderer.render(scene, camera);
  // Hand over from the still to the canvas.
  requestAnimationFrame(() => { canvas.classList.add('on'); img.style.opacity = '0'; figure.dataset.scene = 'live'; });
}
