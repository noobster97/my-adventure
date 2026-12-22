// A small modelling kit: every shop is built in code from boxes, cylinders and cut-out shapes, each with a paint
// colour and a "glow" colour (what it gives off after dark). Everything in one shop merges into a single mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Opt { rx?: number; ry?: number; rz?: number; glow?: string; gi?: number; foot?: number }
const C = new THREE.Color(), G = new THREE.Color();

export class Kit {
  private geos: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  /** Extra data written to every point: which person it belongs to, which limb, and whether it can be re-tinted. */
  tag: [number, number, number] | null = null;
  at(x: number, y: number, z: number, fn: () => void, ry = 0, s = 1) {
    const keep = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
    fn(); this.m.copy(keep);
  }
  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: Opt = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3), glow = new Float32Array(n * 3);
    C.set(color); G.set(o.glow ?? '#000'); const gi = o.glow ? o.gi ?? 1 : 0;
    // `foot` darkens the lowest points a little: cheap contact shading where things meet the ground.
    g.computeBoundingBox(); const lo = g.boundingBox!.min.y, hi = g.boundingBox!.max.y, pos = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const f = o.foot ? 1 - o.foot * (1 - (pos.getY(i) - lo) / (hi - lo || 1)) : 1;
      col.set([C.r * f, C.g * f, C.b * f], i * 3); glow.set([G.r * gi, G.g * gi, G.b * gi], i * 3);
    }
    if (this.tag) { const t = new Float32Array(n * 3); for (let i = 0; i < n; i++) t.set(this.tag, i * 3); g.setAttribute('tag', new THREE.BufferAttribute(t, 3)); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(glow, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(1, 1, 1)));
    g.applyMatrix4(this.m); this.geos.push(g); return this;
  }
  /** A box, placed by the middle of its base. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, o?: Opt) { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), x, y, z, color, o); }
  cyl(r1: number, r2: number, h: number, x: number, y: number, z: number, color: string, o?: Opt & { seg?: number }) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o?.seg ?? 16).translate(0, h / 2, 0), x, y, z, color, o); }
  ball(r: number, x: number, y: number, z: number, color: string, o?: Opt & { d?: number }) { return this.add(new THREE.IcosahedronGeometry(r, o?.d ?? 2), x, y, z, color, o); }
  cone(r: number, h: number, x: number, y: number, z: number, color: string, o?: Opt & { seg?: number }) { return this.add(new THREE.ConeGeometry(r, h, o?.seg ?? 10).translate(0, h / 2, 0), x, y, z, color, o); }
  torus(R: number, r: number, x: number, y: number, z: number, color: string, o?: Opt & { arc?: number }) { return this.add(new THREE.TorusGeometry(R, r, 8, 28, o?.arc ?? Math.PI * 2), x, y, z, color, o); }
  /** A flat outline given thickness, front face towards +z. */
  cut(shape: THREE.Shape, depth: number, x: number, y: number, z: number, color: string, o?: Opt & { seg?: number }) { return this.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: o?.seg ?? 12 }), x, y, z, color, o); }
  tube(pts: number[][], r: number, color: string, o?: Opt & { seg?: number; sides?: number }) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...(p as [number, number, number])))), o?.seg ?? 18, r, o?.sides ?? 6), 0, 0, 0, color, o); }
  /** Loose triangles, lit from both sides (palm leaves). */
  tris(v: number[], color: string, o?: Opt) {
    const both = [...v]; for (let i = 0; i < v.length; i += 9) both.push(...v.slice(i, i + 3), ...v.slice(i + 6, i + 9), ...v.slice(i + 3, i + 6));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(both), 3)); g.computeVertexNormals(); return this.add(g, 0, 0, 0, color, o);
  }
  mesh(mat: THREE.Material) {
    const mesh = new THREE.Mesh(mergeGeometries(this.geos), mat);
    this.geos.forEach((g) => g.dispose()); this.geos = [];
    mesh.castShadow = mesh.receiveShadow = true; return mesh;
  }
}

/** Shared by every material: how dark it is outside, 0 (day) to 1 (night). */
export const night = { value: 0 };
export function paint(opts: THREE.MeshLambertMaterialParameters = {}, more?: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, ...opts });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 glow; varying vec3 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlow; uniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * (0.3 + 0.7 * uNight);');
    more?.(s);
  };
  if (more) mat.customProgramCacheKey = () => more.toString().length + 'x';
  return mat;
}
export const shape = (pts: [number, number][]) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
// Repeatable randomness, so the street is the same on every visit.
export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
