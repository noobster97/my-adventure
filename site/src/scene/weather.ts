// Everything that is not a building or a person: rain, splashes, a road that mirrors the street once it is wet, sun
// shadows for things that move, and the small signs that pop up when one of the systems does its job.
import * as THREE from 'three';
import { night } from './kit';
import { SKIN } from './people';

export const ROAD = -0.15;
export const wx = { rain: { value: 0 }, wet: { value: 0 }, t: { value: 0 } };
const quad = (n: number) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); let k = 7; for (let i = 0; i < s.length; i++) { k = (k * 16807) % 2147483647; s[i] = k / 2147483647; } g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g; };

/** Falling streaks in a box that travels with the camera, and the splash each one leaves on the ground. */
export function createRain(small: boolean) {
  const g = new THREE.Group(), uAt = { value: new THREE.Vector3() }, uSize = { value: 1 };
  const streak = new THREE.Mesh(quad(small ? 900 : 2200), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uRain: wx.rain, uT: wx.t, uAt, uSize, uNight: night },
    vertexShader: `attribute vec4 seed; uniform float uT, uRain, uSize; uniform vec3 uAt; varying float a; varying vec2 q;
      void main(){ vec3 B = vec3(46., 17., 26.) * uSize, p; p.x = uAt.x + mod(seed.x * B.x - uAt.x, B.x) - B.x * .5; p.z = uAt.z + mod(seed.z * B.z - uAt.z, B.z) - B.z * .5; float v = 15. + seed.w * 6.; p.y = mod(seed.y * B.y - uT * v, B.y) + ${ROAD}; p.x -= p.y * .09;
        vec4 m = viewMatrix * vec4(p, 1.); float L = .42 + seed.w * .4; vec4 top = viewMatrix * vec4(p.x - L * .09, p.y + L, p.z, 1.); m = mix(m, top, position.y); m.x += position.x * (.0045 + .00035 * -m.z);
        a = step(seed.w * .9 + .02, uRain) * smoothstep(.9, 1.6, p.z) * smoothstep(1.5, 5., -m.z); q = position.xy; gl_Position = a > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying float a; varying vec2 q; uniform float uNight; void main(){ gl_FragColor = vec4(mix(vec3(.93, .97, 1.), vec3(.72, .82, 1.), uNight), a * mix(.5, .34, uNight) * smoothstep(0., .3, q.y) * smoothstep(1., .5, q.y)); }` }));
  const splash = new THREE.Mesh(quad(small ? 260 : 700), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uRain: wx.rain, uT: wx.t, uAt },
    vertexShader: `attribute vec4 seed; uniform float uT, uRain; uniform vec3 uAt; varying float a, l; varying vec2 q; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      void main(){ float c = uT * (1.6 + seed.w) + seed.x * 9., n = floor(c); l = fract(c); vec3 p; p.x = uAt.x + (h(vec2(n, seed.y)) - .5) * 44.; p.z = 1.5 + h(vec2(n, seed.z)) * 14.; p.y = (p.z < 3.04 ? .02 : ${ROAD + 0.01});
        vec4 m = viewMatrix * vec4(p, 1.); float s = .035 + l * .085; m.xy += vec2(position.x, position.y * 1.1) * s; q = position.xy; a = step(seed.w, uRain) * (1. - l); gl_Position = a > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying float a, l; varying vec2 q; void main(){ float r = length(vec2(q.x, q.y * 1.4)); float c = smoothstep(.22, .0, abs(r - .75)) * step(.12, q.y); gl_FragColor = vec4(.92, .97, 1., c * a * .6); }` }));
  for (const m of [streak, splash]) { m.frustumCulled = false; m.renderOrder = 20; g.add(m); }
  g.visible = false; return { g, uAt, uSize };
}

/** The wet road. The street is drawn once more from below the ground, then smeared by asphalt, puddles and ripples. */
export function createRoad(L: number, mid: number, small: boolean) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 0 : 2 }), res = { value: new THREE.Vector2(1, 1) }, near = { value: 9 }, far = { value: 0.12 };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tRef: { value: rt.texture }, res, uWet: wx.wet, uRain: wx.rain, uT: wx.t, uNight: night, uNear: near, uFar: far },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D tRef; uniform vec2 res; uniform float uWet, uRain, uT, uNight, uNear, uFar;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      vec2 rings(vec2 p, float k){ vec2 g = p * k, id = floor(g), o = vec2(0.); float s = h(id + k), t = fract(uT * (.7 + s * .5) + s * 7.), cyc = floor(uT * (.7 + s * .5) + s * 7.); vec2 c = vec2(h(id + cyc), h(id - cyc)) * .5 + .25, d = fract(g) - c; float r = length(d), R = t * .42, b = smoothstep(.07, 0., abs(r - R)); return step(s, uRain * .85) * normalize(d + 1e-4) * b * sin((r - R) * 70.) * (1. - t); }
      void main(){
        float D = distance(w, cameraPosition), pud = smoothstep(.5, .66, n(w.xz * vec2(.33, .75)) * .65 + n(w.xz * vec2(.9, 2.1) + 7.) * .35 + uWet * .06);
        vec2 rip = rings(w.xz, 1.3) + rings(w.xz + 3.7, 2.1), uv = gl_FragCoord.xy / res; uv.x = 1. - uv.x;
        uv += rip * vec2(.16, .22) / D * (.35 + .65 * pud) + (vec2(n(w.xz * 9.), n(w.xz * 9. + 40.)) - .5) * vec2(.05, .16) / D * (1.3 - pud);
        float s = mix(.75, .1, pud) / D, j = h(gl_FragCoord.xy) - .5; vec3 c = vec3(0.); float tot = 0.;
        for (int i = -3; i <= 3; i++) { float f = float(i) + j, q = exp(-f * f * .16); c += min(texture2D(tRef, uv + vec2(0., f * s * .34)).rgb, 1.6) * q; tot += q; } c /= tot;
        vec3 V = normalize(cameraPosition - w); float fr = mix(.42, 1., pow(1. - clamp(V.y, 0., 1.), 4.));
        float band = mix(uFar, 1., smoothstep(uNear + 1.6, uNear, w.z)), k = uWet * mix(.42, .95, pud) * fr * band * smoothstep(90., 40., D);
        c *= mix(vec3(1.), vec3(1.12, 1.08, 1.04), uNight);
        gl_FragColor = vec4(c * k, clamp(uWet * mix(.42, .7, pud) * smoothstep(100., 45., D) + k * .2, 0., .92));
#include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(L, 80).rotateX(-Math.PI / 2), mat); mesh.position.set(mid, ROAD + 0.004, 43.05); mesh.renderOrder = 2; mesh.visible = false; mesh.frustumCulled = false;
  // Damp slabs on the pavement: only darker, with a soft sheen.
  const damp = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { tRef: { value: rt.texture }, res, uWet: wx.wet },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D tRef; uniform vec2 res; uniform float uWet; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){ vec2 uv = gl_FragCoord.xy / res; uv.x = 1. - uv.x; float D = distance(w, cameraPosition), j = h(gl_FragCoord.xy); vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(tRef, uv - vec2(0., (.12 + (float(i) + j) * .22) / D)).rgb, 1.2); c *= .25; gl_FragColor = vec4(c * uWet * .3, uWet * .42);
#include <colorspace_fragment>
      }` })); damp.position.set(mid, 0.012, 1.65); damp.renderOrder = 1; damp.visible = false; damp.frustumCulled = false;
  const eye = new THREE.PerspectiveCamera(); eye.matrixAutoUpdate = false; const dir = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(), m = new THREE.Matrix4(), plane = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4();
  return { mesh, damp, near, far,
    size(w: number, h: number) { const s = small ? 0.4 : 0.5; rt.setSize(Math.ceil(w * s), Math.ceil(h * s)); res.value.set(w, h); },
    /** Draw the mirrored street. `hide` lists what a puddle should not show. */
    mirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, hide: THREE.Object3D[]) {
      const on = wx.wet.value > 0.01; mesh.visible = damp.visible = on; if (!on) return;
      cam.updateMatrixWorld(); pos.setFromMatrixPosition(cam.matrixWorld); dir.set(0, 0, -1).transformDirection(cam.matrixWorld); up.set(0, 1, 0).transformDirection(cam.matrixWorld); pos.y = 2 * ROAD - pos.y; dir.y *= -1; up.y *= -1;
      m.lookAt(pos, dir.add(pos), up).setPosition(pos); eye.matrix.copy(m); eye.updateMatrixWorld(true);
      // Same lens, with any sideways shift reversed, and a near plane laid along the road so nothing below it shows.
      eye.projectionMatrix.copy(cam.projectionMatrix); const P = eye.projectionMatrix, e = P.elements; e[8] *= -1;
      plane.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), dir.set(0, ROAD + 0.01, 0)).applyMatrix4(eye.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; eye.projectionMatrixInverse.copy(P).invert();
      const was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); mesh.visible = damp.visible = false; const auto = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = auto; hide.forEach((o, i) => (o.visible = was[i])); mesh.visible = damp.visible = true;
    }, dispose() { rt.dispose(); } };
}

/** Moving things are not in the shadow map. They are pressed flat along the sun's direction instead, which costs nothing. */
export const sunU = { dir: { value: new THREE.Vector3(0, 1, 0) }, dark: { value: 0.3 } };
export function shadowOf(mesh: THREE.Mesh, crowd?: { value: THREE.Texture }) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, uniforms: { uSun: sunU.dir, uDark: sunU.dark, ...(crowd ? { uCrowd: crowd } : {}) },
    vertexShader: `${crowd ? SKIN : ''} uniform vec3 uSun; void main(){ vec3 p = position, n = vec3(0., 1., 0.); float g = ${ROAD}; ${crowd ? 'pose(p, n); vec4 at = crowd(0); g = at.z < .3 ? -9. : at.z > 3. ? ' + ROAD + ' : 0.;' : ''} vec4 w = modelMatrix * vec4(p, 1.); float h = max(0., w.y - g); w.xz -= uSun.xz / max(uSun.y, .2) * h; w.y = g + .014; gl_Position = g < -8. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * w; }`,
    fragmentShader: 'uniform float uDark; void main(){ gl_FragColor = vec4(.05, .06, .16, uDark); }' });
  const s = new THREE.Mesh(mesh.geometry, mat); s.frustumCulled = false; s.renderOrder = 3; return s;
}

// ---------------------------------------------------------------- pops
export type Icon = 'flash' | 'rm' | 'paint' | 'queue' | 'tick' | 'heart' | 'table' | 'up' | 'box' | 'key';
const ICONS: Icon[] = ['flash', 'rm', 'paint', 'queue', 'tick', 'heart', 'table', 'up', 'box', 'key'];
export function createPops() {
  const S = 160, c = document.createElement('canvas'); c.width = S * ICONS.length; c.height = S; const x = c.getContext('2d')!;
  const round = (a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  ICONS.forEach((k, i) => { x.save(); x.translate(i * S, 0); x.lineCap = x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (k === 'flash') { const g = x.createRadialGradient(80, 80, 0, 80, 80, 78); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,255,240,.85)'); g.addColorStop(1, 'rgba(255,255,230,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.restore(); return; }
    x.fillStyle = k === 'tick' ? '#17a35a' : k === 'rm' ? '#1c1a2e' : k === 'queue' ? '#0f4fa8' : k === 'heart' ? '#7b1e3a' : k === 'up' ? '#c4161c' : k === 'table' ? '#ffd21f' : '#fff'; round(14, 10, 132, 112, 30); x.beginPath(); x.moveTo(62, 116); x.lineTo(80, 146); x.lineTo(98, 116); x.fill();
    x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 15;
    if (k === 'tick') { x.beginPath(); x.moveTo(48, 68); x.lineTo(71, 91); x.lineTo(114, 43); x.stroke(); }
    if (k === 'rm') { x.fillStyle = '#efca66'; x.font = '900 60px "Overpass Variable", sans-serif'; x.fillText('RM', 80, 70); }
    if (k === 'queue') { x.font = '900 72px "Overpass Variable", sans-serif'; x.fillText('24', 80, 71); }
    if (k === 'paint') ['#e5383b', '#ffd23f', '#1481ba', '#2a9d5c'].forEach((f, j) => { x.fillStyle = f; round(34 + (j % 2) * 48, 24 + (j >> 1) * 44, 44, 40, 9); });
    if (k === 'heart') { x.fillStyle = '#ff8fab'; x.beginPath(); x.moveTo(80, 104); x.bezierCurveTo(20, 62, 46, 20, 80, 48); x.bezierCurveTo(114, 20, 140, 62, 80, 104); x.fill(); }
    if (k === 'table') { x.strokeStyle = '#7a1015'; x.lineWidth = 12; x.beginPath(); x.moveTo(40, 54); x.lineTo(120, 54); x.moveTo(80, 54); x.lineTo(80, 100); x.moveTo(58, 100); x.lineTo(102, 100); x.stroke(); }
    if (k === 'up') { x.strokeStyle = '#ffd86b'; x.lineWidth = 13; x.beginPath(); x.moveTo(36, 92); x.lineTo(66, 66); x.lineTo(86, 80); x.lineTo(122, 40); x.moveTo(94, 38); x.lineTo(123, 38); x.lineTo(123, 67); x.stroke(); }
    if (k === 'box') { x.fillStyle = '#c98d4b'; round(42, 34, 76, 66, 6); x.fillStyle = '#f6dfbd'; x.fillRect(73, 34, 14, 66); }
    if (k === 'key') { x.strokeStyle = '#d99f1c'; x.lineWidth = 12; x.beginPath(); x.arc(56, 66, 17, 0, 7); x.moveTo(73, 66); x.lineTo(122, 66); x.moveTo(104, 66); x.lineTo(104, 86); x.moveTo(121, 66); x.lineTo(121, 84); x.stroke(); }
    x.restore(); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const N = 14, at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), kind = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), g = quad(N); g.deleteAttribute('seed'); g.setAttribute('at', at); g.setAttribute('kind', kind); let next = 0; const age = new Float32Array(N).fill(9);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: map } },
    vertexShader: `attribute vec4 at; attribute float kind; varying vec2 q; varying float a; void main(){ float t = at.w; bool f = kind < .5; float s = f ? 1.1 * (1. - t * 3.) + .3 : .34 * (1. + exp(-t * 7.) * sin(t * 22.) * .8) * smoothstep(0., .09, t); a = f ? smoothstep(.22, 0., t) : smoothstep(2., 1.6, t); vec4 m = viewMatrix * vec4(at.xyz + vec3(0., f ? -s : t * .16, 0.), 1.); m.xy += vec2(position.x, position.y * 2.) * s; m.z += f ? .4 : .2; q = vec2((kind + position.x * .5 + .5) / ${ICONS.length}., position.y); gl_Position = a > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying vec2 q; varying float a; uniform sampler2D map; void main(){ vec4 c = texture2D(map, q); gl_FragColor = vec4(c.rgb, c.a * a);
#include <colorspace_fragment>
      }` })); mesh.frustumCulled = false; mesh.renderOrder = 12; for (let i = 0; i < N; i++) at.setW(i, 9);
  return { mesh, pop(k: Icon, x: number, y: number, z: number) { at.setXYZW(next, x, y, z, 0); kind.setX(next, ICONS.indexOf(k)); age[next] = 0; next = (next + 1) % N; kind.needsUpdate = true; },
    step(dt: number) { for (let i = 0; i < N; i++) { age[i] += dt; at.setW(i, age[i]); } at.needsUpdate = true; } };
}
