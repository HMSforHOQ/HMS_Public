// The look of the robots page: materials with textures, clear coat, a floor that reflects, light beams, glow and colour grading.
// Everything is made in code when the page opens, so the page stays one file that needs no pictures and no internet.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { D, M, X, Z, box, mesh, scene, sky, sun, floors, roof, garden, roomMeshes } from '../building/scene3d.js';

const time = { value: 0 }, dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** Things that are drawn but not mirrored in the floor: labels, routes, light beams. */
export const only = o => { o.traverse(q => q.layers.set(1)); return o; };

// ---------- PBR textures: colour, roughness and normals from one height function that repeats without a seam ----------
const N = 256;
function noise(cells, seed) { const r = dice(seed), g = Float32Array.from({ length: cells * cells }, r), s = t => t * t * (3 - 2 * t); return (u, v) => { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), at = (p, q) => g[((q % cells) + cells) % cells * cells + ((p % cells) + cells) % cells]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; }
function surface(height, { bump = 1, rough = [0.5, 0.7], shade = [0.92, 1], tint }) {
  const h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = height(x / N, y / N);
  const paint = f => { const c = document.createElement('canvas'); c.width = c.height = N; const k = c.getContext('2d'), im = k.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = f(x, y, h[y * N + x]); im.data.set([p[0] * 255, p[1] * 255, p[2] * 255, 255], (y * N + x) * 4); } k.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const at = (x, y) => h[((y + N) % N) * N + (x + N) % N], mix = (r, k) => r[0] + (r[1] - r[0]) * k, map = paint((x, y, q) => { const s = mix(shade, q); return tint ? tint(x / N, y / N, q, s) : [s, s, s]; }); map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap: paint((x, y, q) => [1, mix(rough, q), 1]), normalMap: paint((x, y) => { const a = (at(x - 1, y) - at(x + 1, y)) * bump, b = (at(x, y - 1) - at(x, y + 1)) * bump, l = Math.hypot(a, b, 1); return [a / l / 2 + 0.5, -b / l / 2 + 0.5, 1 / l / 2 + 0.5]; }), roughness: 1 };
}
const n4 = noise(4, 3), n16 = noise(16, 5), n64 = noise(64, 7), n128 = noise(128, 9), ring = noise(8, 11);
export const T = {
  vinyl: surface((u, v) => 0.55 * n64(u, v) + 0.25 * n16(u, v) + (n128(u, v) > 0.86 ? 0.35 : 0), { bump: 0.08, rough: [0.16, 0.34], shade: [0.965, 1] }),
  wood: surface((u, v) => { const w = n4(u, v) * 0.5 + ring(u, v * 0.125) * 0.12, g = 0.5 + 0.5 * Math.sin((u + w * 0.12) * Math.PI * 44); return 0.4 * g + 0.6 * n128(u, v * 0.125); }, { bump: 0.18, rough: [0.55, 0.38], shade: [0.86, 1.0], tint: (u, v, q, s) => [s, s * 0.965, s * 0.92] }),
  plaster: surface((u, v) => 0.5 * n64(u, v) + 0.35 * n128(u, v) + 0.15 * n4(u, v), { bump: 0.12, rough: [0.8, 0.92], shade: [0.97, 1] }),
  brushed: surface((u, v) => 0.6 * n128(u, v * 0.0625) + 0.4 * n64(u, v * 0.03125), { bump: 0.12, rough: [0.26, 0.44], shade: [0.93, 1] }),
  cloth: surface((u, v) => { const a = Math.sin(u * Math.PI * 64), b = Math.sin(v * Math.PI * 64); return 0.5 + 0.25 * (a * (b > 0 ? 1 : 0.3)) + 0.15 * n16(u, v); }, { bump: 1.1, rough: [0.95, 0.8], shade: [0.84, 1] }),
  ground: surface((u, v) => 0.5 * n16(u, v) + 0.5 * n128(u, v), { bump: 1.6, rough: [0.9, 1], shade: [0.7, 1] }),
};
/** Texture coordinates in metres, taken from the place and the direction of each face, so that a texture has one size everywhere. */
export function metres(g, size, name = 'uv') { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); uv[i * 2] = (y >= x && y >= z ? p.getX(i) : x > z ? p.getZ(i) : p.getX(i)) / size; uv[i * 2 + 1] = (y >= x && y >= z ? p.getZ(i) : p.getY(i)) / size; } g.setAttribute(name, new THREE.BufferAttribute(uv, 2)); return g; }

// ---------- materials ----------
/** Lacquer: a coloured base under a clear, hard and shiny layer. */
export const coat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3, ...o });
const BUILD = { wall: [T.plaster, 1.6], ext: [T.plaster, 2.4], door: [T.wood, 0.9, { clearcoat: 0.5, clearcoatRoughness: 0.3 }], wood: [T.wood, 0.9, { clearcoat: 0.7, clearcoatRoughness: 0.2 }], metal: [T.brushed, 0.8, { metalness: 0.85, color: 0xb4bec8 }], bed: [T.cloth, 0.5], pillow: [T.cloth, 0.4], chair: [T.cloth, 0.4], wc: [null, 1, { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }], rack: [T.brushed, 0.8, { metalness: 0.5, clearcoat: 0.4 }], glass: [null, 1, { roughness: 0.04, clearcoat: 1, opacity: 0.3, color: 0xa9d4ee }], slab: [T.plaster, 2] };
const swap = new Map(), sizeOf = new Map();
for (const [k, [t, size, o = {}]] of Object.entries(BUILD)) { const old = M[k], m = new THREE.MeshPhysicalMaterial({ color: old.color, roughness: old.roughness, metalness: old.metalness, transparent: old.transparent, opacity: old.opacity, side: old.side, ...(t || {}), ...o }); swap.set(old, m); if (t) sizeOf.set(m, size); M[k] = m; }
scene.traverse(o => { if (!o.isMesh) return; if (swap.has(o.material)) o.material = swap.get(o.material); const s = sizeOf.get(o.material); if (s) metres(o.geometry, s); });
/** The same textures for parts that the page makes itself, whose own coordinates run from 0 to 1. */
export const earth = color => new THREE.MeshStandardMaterial({ color, ...T.ground });
export const cloth = color => new THREE.MeshStandardMaterial({ color, ...T.cloth });

// ---------- planar reflection: the scene is drawn once more from under the floor and shown in the floor material ----------
// Each mirror is one level: the floor of the rooms, and for the page of the building also the street.
const mirrors = [], eye = new THREE.PerspectiveCamera();
export function mirrorAt(far) { const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), q = { far, target, power: 1, map: { value: target.texture }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 }, y: { value: 0 } }; mirrors.push(q); return q; }
export const mirror = mirrorAt(60);
export function reflects(m, gloss, mirror_ = mirror) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMirror: mirror_.map, uMirrorAt: mirror_.matrix, uMirrorOn: mirror_.on, uMirrorY: mirror_.y, uGloss: { value: gloss } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; varying float vUp;').replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.)).xyz; vUp = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMirror; uniform mat4 uMirrorAt; uniform float uMirrorOn, uMirrorY, uGloss; varying vec3 vSpot; varying float vUp;').replace('#include <opaque_fragment>', `if (uMirrorOn > 0. && vUp > .5 && abs(vSpot.y - uMirrorY) < .25) {
      vec4 q = uMirrorAt * vec4(vSpot, 1.); vec2 at = q.xy / q.w + normalMapWave(normal) ; float facing = clamp(dot(normalize(cameraPosition - vSpot), vec3(0., 1., 0.)), 0., 1.), far = length(cameraPosition - vSpot) * .0011;
      vec4 c = textureLod(uMirror, at, 1.2) * .36 + (textureLod(uMirror, at + vec2(far, 0.), 2.4) + textureLod(uMirror, at - vec2(far, 0.), 2.4) + textureLod(uMirror, at + vec2(0., far * 1.6), 2.4) + textureLod(uMirror, at - vec2(0., far * 1.6), 2.4)) * .16;
      float k = uMirrorOn * uGloss * mix(.30, .95, pow(1. - facing, 1.8)) * (1.15 - roughnessFactor); outgoingLight = outgoingLight * (1. - c.a * k) + c.rgb * k; }\n#include <opaque_fragment>`)
      .replace('void main() {', 'vec2 normalMapWave(vec3 n) { return (n.xy - (viewMatrix * vec4(0., 1., 0., 0.)).xy) * .035; }\nvoid main() {');
  }; m.customProgramCacheKey = () => 'mirror'; return m;
}
for (const o of roomMeshes) { const g = o.userData.room.garden; metres(o.geometry, g ? 1.2 : 1.1); const m = new THREE.MeshPhysicalMaterial({ color: o.material.color, ...(g ? T.ground : T.vinyl), clearcoat: g ? 0 : 0.5, clearcoatRoughness: 0.1 }); o.material = g ? m : reflects(m, /corridor|core|critical|public/.test(o.userData.room.kind) ? 1 : 0.75); }
/** Draws into the picture of a mirror. A picture cannot be read while it is drawn, so the materials get an empty one meanwhile. */
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
function into(renderer, q, draw) { q.map.value = blank; renderer.setRenderTarget(q.target); draw(); renderer.setRenderTarget(null); q.map.value = q.target.texture; }
const plane = new THREE.Plane(), clip = new THREE.Vector4(), corner = new THREE.Vector4(), up = new THREE.Vector3(0, 1, 0), look = new THREE.Vector3(), from = new THREE.Vector3(), hidden = [];
function drawMirror(renderer, camera, y, mirror) {
  from.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(look).add(from); eye.position.set(from.x, 2 * y - from.y, from.z); eye.up.set(0, -1, 0); look.y = 2 * y - look.y; eye.lookAt(look); eye.near = camera.near; eye.far = mirror.far; eye.projectionMatrix.copy(camera.projectionMatrix); eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
  mirror.matrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  // The near plane is laid on the floor, so that nothing below the floor is drawn.
  plane.setFromNormalAndCoplanarPoint(up, look.set(0, y + 0.02, 0)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements; corner.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(corner)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  const back = scene.background; scene.background = null; for (const q of mirrors) q.on.value = 0; into(renderer, mirror, () => { renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, eye); }); scene.background = back; mirror.y.value = y;
}

// ---------- volumetric light: the ray of each pixel is followed through the beam, in steps, with dust in the air ----------
const AIR = `uniform float uTime, uFloor; uniform vec3 uColor; varying vec3 vAt; varying vec3 vEye; varying mat4 vInto;
float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dust(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const airVertex = `varying vec3 vAt; varying vec3 vEye; varying mat4 vInto; void main() { mat4 m = modelMatrix;
#ifdef USE_INSTANCING
 m = modelMatrix * instanceMatrix;
#endif
 vec4 w = m * vec4(position, 1.); vAt = w.xyz; vInto = inverse(m); vEye = cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** shape: GLSL that gives the light at local place p (0 outside). reach: the longest way through it in metres. */
export const air = (shape, reach, color, steps = 14) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uFloor: { value: -99 }, uColor: { value: new THREE.Color(color) }, uPower: { value: 1 } }, vertexShader: airVertex, fragmentShader: `${AIR} uniform float uPower; float shape(vec3 p) { ${shape} }
void main() { vec3 d = normalize(vAt - vEye); float step_ = ${reach.toFixed(2)} / ${steps}., sum = 0., t = step_ * hash(vec3(gl_FragCoord.xy, 1.)); for (int i = 0; i < ${steps}; i++) { vec3 w = vAt + d * t; if (w.y < uFloor) break; vec3 p = (vInto * vec4(w, 1.)).xyz; float s = shape(p); if (s > 0.) sum += s * (.55 + .9 * dust(w * 2.6 + vec3(uTime * .12, -uTime * .07, uTime * .09))); t += step_; } gl_FragColor = vec4(uColor * uPower * sum * step_, 1.); }` });
/** A headlight that shines along +x from where it is placed. */
export function headlight(to, x, y, color = 0xcfe9ff) { const L = 2.6, R = 0.85, g = new THREE.CylinderGeometry(R, 0.05, L, 28, 1).rotateZ(-Math.PI / 2).translate(L / 2, 0, 0), m = air(`float r = length(p.yz), w = .05 + ${(R / L).toFixed(3)} * p.x; if (p.x < 0. || p.x > ${L} || r > w) return 0.; float a = 1. - r / w; return a * 2.6 / (1. + p.x * p.x * 1.4) * (1. - p.x / ${L});`, 1.9, color), o = new THREE.Mesh(g, m); o.position.set(x, y, 0); o.rotation.z = -0.06; o.renderOrder = 4; to.add(only(o)); return o; }
/** The light round the UV lamp. */
export function halo(to, y, h, r, color) { const g = new THREE.CapsuleGeometry(r, h, 8, 28), m = air(`vec3 q = p; q.y -= clamp(q.y, ${(-h / 2).toFixed(2)}, ${(h / 2).toFixed(2)}); float d = length(q) / ${r.toFixed(2)}; return d > 1. ? 0. : (1. - d) * (1. - d) / (.12 + d * d * 2.2);`, r * 2.4, color, 18), o = new THREE.Mesh(g, m); o.position.y = y; o.renderOrder = 4; to.add(only(o)); return o; }
// Sunlight through every window on the south and west side: one box per window, pushed along the light, all in one draw call for each floor.
const ray = sun.position.clone().normalize().negate(), shafts = floors.map(({ g, f }) => {
  const list = f.windows.filter(w => w.h ? w.y === 0 || Math.abs(w.y - 17.7) < 0.01 : w.x === 0), o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0.5), air('if (abs(p.x) > .5 || p.y < 0. || p.y > 1. || p.z < 0. || p.z > 1.) return 0.; float e = smoothstep(.5, .42, abs(p.x)) * smoothstep(0., .12, p.y) * smoothstep(1., .75, p.y); return e * (1. - p.z) * .55;', 3.4, 0xffe2b0, 12), list.length), m = new THREE.Matrix4();
  list.forEach((w, i) => { const court = Math.abs(w.y - 17.7) < 0.01, lo = court ? 0.2 : 0.95, hi = 2.7, len = hi / -ray.y; m.makeBasis(w.h ? new THREE.Vector3(w.w - 0.15, 0, 0) : new THREE.Vector3(0, 0, w.w - 0.15), new THREE.Vector3(0, hi - lo, 0), ray.clone().multiplyScalar(len)).setPosition(X(w.x), lo, Z(w.y)); o.setMatrixAt(i, m); }); o.frustumCulled = false; o.renderOrder = 3; g.add(only(o)); return o;
});

// ---------- procedural instancing: thousands of leaves and hundreds of rail holders, each kind in one draw call ----------
export const wind = m => { m.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float a_ = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3; transformed.x += sin(uTime * 1.6 + a_) * .10 * position.y; transformed.z += cos(uTime * 1.3 + a_) * .07 * position.y;\n#endif'); }; m.customProgramCacheKey = () => 'wind'; return m; };
const blade = (w, bend = 0.25) => { const g = new THREE.PlaneGeometry(w, 1, 1, 3).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (y > 0.9 ? 0.08 : 1 - y * 0.35)); p.setZ(i, bend * y * y); } g.computeVertexNormals(); return g; };
export const leafShape = (() => { const g = new THREE.PlaneGeometry(1, 1, 2, 3).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = Math.sin(Math.min(1, y * 0.92 + 0.08) * Math.PI); p.setXYZ(i, p.getX(i) * w * 0.62, y, 0.22 * Math.abs(p.getX(i)) * w + 0.18 * y * y); } g.computeVertexNormals(); return g; })();
export const cast = o => { o.castShadow = true; return o; };
export function scatter(geo, m, n, place, tint) { const o = new THREE.InstancedMesh(geo, m, n), a = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { a.rotation.set(0, 0, 0); const s = place(a, i); a.updateMatrix(); o.setMatrixAt(i, a.matrix); o.setColorAt(i, tint ? tint(i) : c.setScalar(s)); } o.receiveShadow = true; o.computeBoundingSphere(); return o; }
/** The plants of one raised bed, about 25 leaves on each stem. Kind 5 is rosemary, with narrow needles. */
export function plants(kind, w, d, m) { const r = dice(41 + kind * 97), needle = [2, 5].includes(kind); m.side = THREE.DoubleSide; wind(m); const stems = Array.from({ length: 24 }, (_, i) => [-w / 2 + 0.22 + (i % 8) * (w - 0.44) / 7 + (r() - 0.5) * 0.1, (Math.floor(i / 8) - 1) * (d - 0.5) / 2 + (r() - 0.5) * 0.1, 0.26 + r() * 0.16]); return scatter(needle ? blade(0.09, 0.1) : leafShape, m, 24 * 26, (a, i) => { const [x, z, h] = stems[i % 24], u = Math.floor(i / 24) / 26, t = i * 2.4; a.position.set(x + Math.cos(t) * 0.02, 0.47 + u * h, z + Math.sin(t) * 0.02); a.rotation.set(0, -t, 0); a.rotateX(needle ? 0.5 : 1.15 - u * 0.75); const s = (needle ? 0.26 : 0.22) * (1.15 - u * 0.5) * (0.85 + r() * 0.4); a.scale.set(s, s, s); return 0.62 + u * 0.4 + r() * 0.2; }); }
{ const r = dice(8), q = D.garden, area = q.green.map(b => (b[2] - b[0]) * (b[3] - b[1])), all = area.reduce((a, b) => a + b), grass = wind(new THREE.MeshStandardMaterial({ color: 0x7fb865, roughness: 0.8, side: THREE.DoubleSide })), n = 9000;
  garden.add(scatter(blade(0.05), grass, n, a => { let k = r() * all, i = 0; while (k > area[i] && i < area.length - 1) k -= area[i++]; const b = q.green[i]; a.position.set(X(b[0] + r() * (b[2] - b[0])), 0.13, Z(b[1] + r() * (b[3] - b[1]))); a.rotation.y = r() * 6.3; const h = 0.1 + r() * 0.13; a.scale.set(0.7, h, h); return 0.7 + r() * 0.55; }));
  const per = 420; garden.add(scatter(leafShape, wind(new THREE.MeshStandardMaterial({ color: 0x79b75c, roughness: 0.7, side: THREE.DoubleSide })), q.trees.length * per, (a, i) => { const [x, y, R] = q.trees[Math.floor(i / per)], t = r() * 6.3, v = Math.acos(1 - 2 * r()), k = R * (0.92 + r() * 0.16); a.position.set(X(x) + Math.sin(v) * Math.cos(t) * k, 2 + R * 0.8 + Math.cos(v) * k, Z(y) + Math.sin(v) * Math.sin(t) * k); a.rotation.set(r() * 6.3, r() * 6.3, r() * 6.3); a.scale.setScalar(0.24 + r() * 0.16); return 0.65 + r() * 0.5; })); }
// Furniture made of real parts instead of blocks: chairs, shelves with boxes on them, and screens on the desks.
{ const steel = new THREE.MeshPhysicalMaterial({ color: 0xc4ccd4, metalness: 0.9, roughness: 0.3 }), seat = new THREE.MeshPhysicalMaterial({ color: 0x1f8f7d, ...T.cloth, sheen: 0.4 }), pack = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, clearcoat: 0.3 }), shell = coat(0x18222e, { roughness: 0.35 }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4fd8ff).multiplyScalar(1.7) });
  const bar = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), one = l => mergeGeometries(l), cushion = one([new RoundedBoxGeometry(0.46, 0.09, 0.46, 3, 0.04).translate(0, 0.45, 0), new RoundedBoxGeometry(0.07, 0.42, 0.44, 3, 0.03).rotateZ(0.12).translate(-0.24, 0.74, 0)].map(g => g.toNonIndexed())), legs = one([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => new THREE.CylinderGeometry(0.014, 0.012, 0.4, 8).translate(a * 0.19, 0.22, b * 0.19))), shell2 = coat(0xe9eef2), mattress = new RoundedBoxGeometry(1.98, 0.17, 0.9, 3, 0.05).translate(0, 0.565, 0), frame = one([bar(1.95, 0.06, 0.86, 0, 0.44, 0), bar(1.1, 0.05, 0.5, 0, 0.3, 0), bar(0.9, 0.03, 0.02, 0.1, 0.8, 0.46), bar(0.9, 0.03, 0.02, 0.1, 0.68, 0.46), bar(0.9, 0.03, 0.02, 0.1, 0.8, -0.46), bar(0.9, 0.03, 0.02, 0.1, 0.68, -0.46), ...[-0.34, 0.54].flatMap(x => [-0.46, 0.46].map(z => bar(0.03, 0.42, 0.02, x, 0.6, z))), ...[-0.8, 0.8].flatMap(x => [-0.36, 0.36].flatMap(z => [bar(0.05, 0.36, 0.05, x, 0.26, z), new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16).rotateX(Math.PI / 2).translate(x, 0.075, z)]))]),
    bowl = one([new THREE.CylinderGeometry(0.19, 0.13, 0.36, 24).scale(1.2, 1, 1).translate(0.06, 0.2, 0), new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24).scale(1.25, 1, 1).translate(0.06, 0.41, 0), bar(0.16, 0.42, 0.38, -0.22, 0.58, 0), bar(0.17, 0.03, 0.4, -0.22, 0.8, 0)]), PACKS = [0xf4f7f9, 0x00a58c, 0x2f7de1, 0xe8a33a, 0xd6407f, 0xf4f7f9, 0xdfe6ec].map(c => new THREE.Color(c)), r = dice(77);
  for (const { furniture, f } of floors) {
    const chairs = [], racks = [], boxes = [], screens = [], beds = [], ends = [], toilets = [], keep = { chair: [], metal: [], bed: [], wc: [] };
    for (const m of f.rooms) { const tops = m.furniture.filter(q => /desk|table|counter/.test(q.t)), mid = q => [q.x + q.w / 2, q.y + q.h / 2]; for (const q of m.furniture) { const [x, y] = mid(q);
      if (q.t === 'chair') { const near = tops.map(mid).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0], [tx, ty] = near && Math.hypot(near[0] - x, near[1] - y) < 2.2 ? near : [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2], dx = tx - x, dy = ty - y; chairs.push([X(x), Z(y), Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : Math.PI) : (dy > 0 ? Math.PI / 2 : -Math.PI / 2), Math.min(q.w, q.h) / 0.5]); }
      else if (q.t === 'shelf' && !q.a) { const top = Math.min(q.z, 1.2), long = q.w >= q.h; for (const z of [0.12, 0.48, 0.84, 1.18]) if (z <= top) racks.push([X(x), z, Z(y), q.w, 0.025, q.h]); for (const a of [0.03, 0.97]) for (const b of [0.06, 0.94]) racks.push([X(q.x + q.w * a), top / 2 + 0.02, Z(q.y + q.h * b), 0.035, top, 0.035]); const len = long ? q.w : q.h, deep = long ? q.h : q.w; for (const z of [0.12, 0.48, 0.84]) for (let u = 0.1; u < len - 0.12;) { const w = 0.09 + r() * 0.15, h = 0.1 + r() * 0.18, d = deep * (0.5 + r() * 0.35); if (r() > 0.14) boxes.push(long ? [X(q.x + u + w / 2), z + 0.013 + h / 2, Z(y), w, h, d] : [X(x), z + 0.013 + h / 2, Z(q.y + u + w / 2), d, h, w]); u += w + 0.02; } }
      else if (q.t === 'bed') { const long = q.h > q.w, L = long ? q.h : q.w, W = long ? q.w : q.h, a = long ? Math.PI / 2 : 0; beds.push([X(x), Z(y), a]); for (const s of [-1, 1]) ends.push(long ? [X(x), 0.55, Z(y) + s * (L / 2 - 0.03), W * 0.96, 0.62, 0.04] : [X(x) + s * (L / 2 - 0.03), 0.55, Z(y), 0.04, 0.62, W * 0.96]); }
      else if (q.t === 'wc') { const d = [[x - m.x0, 0], [y - m.y0, Math.PI / 2 * 1], [m.x1 - x, Math.PI], [m.y1 - y, -Math.PI / 2]], long = q.h > q.w, pick = d.filter((_, i) => long === (i % 2 === 1)).sort((a, b) => a[0] - b[0])[0]; toilets.push([X(x), Z(y), pick[1]]); }
      else if (/^(couch|basin|scanner)$/.test(q.t)) { const g = box(q.x, q.y, q.x + q.w, q.y + q.h, 0.04, q.z); if (q.a) g.translate(-X(x), 0, -Z(y)).rotateY(-q.a * Math.PI / 180).translate(X(x), 0, Z(y)); keep[q.t === 'couch' ? 'bed' : 'wc'].push(metres(g, 0.5)); }
      else if (/^(shelf|bench|cart|mat)$/.test(q.t)) { const g = box(q.x, q.y, q.x + q.w, q.y + q.h, 0.04, q.z); if (q.a) g.translate(-X(x), 0, -Z(y)).rotateY(-q.a * Math.PI / 180).translate(X(x), 0, Z(y)); keep[q.t === 'mat' ? 'chair' : 'metal'].push(metres(g, q.t === 'mat' ? 0.4 : 0.8)); }
      if (q.t === 'desk') { const c = m.furniture.filter(o => o.t === 'chair').map(mid).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0], dx = c ? c[0] - x : 0, dy = c ? c[1] - y : 1; screens.push([X(x), q.z, Z(y), q.w > q.h ? (dy > 0 ? Math.PI / 2 : -Math.PI / 2) : (dx > 0 ? 0 : Math.PI)]); } } }
    for (const o of [...furniture.children]) if ([M.chair, M.metal, M.bed, M.wc].includes(o.material)) { furniture.remove(o); o.geometry.dispose(); } for (const k in keep) if (keep[k].length) furniture.add(mesh(keep[k], M[k]));
    const cubes = (l, m, tint) => l.length && furniture.add(cast(scatter(new THREE.BoxGeometry(1, 1, 1), m, l.length, (o, i) => { const q = l[i]; o.position.set(q[0], q[1], q[2]); o.scale.set(q[3], q[4], q[5]); return 1; }, tint))), put = (l, geo, m, s) => l.length && furniture.add(cast(scatter(geo, m, l.length, (o, i) => { s(o, l[i]); return 1; })));
    cubes(ends, shell2); const lie = (o, q) => { o.position.set(q[0], 0, q[1]); o.rotation.y = q[2]; o.scale.setScalar(1); }; put(beds, mattress, M.bed, lie); put(beds, frame, steel, lie); put(toilets, bowl, M.wc, lie); cubes(racks, steel); cubes(boxes, pack, i => PACKS[(i * 7 + (i >> 3)) % 7]); for (const [g, m] of [[cushion, seat], [legs, steel]]) put(chairs, g, m, (o, q) => { o.position.set(q[0], 0.04, q[1]); o.rotation.y = q[2]; o.scale.setScalar(q[3]); });
    const face = (o, q) => { o.position.set(q[0], q[1], q[2]); o.rotation.y = q[3]; o.scale.setScalar(1); }; put(screens, one([bar(0.025, 0.31, 0.52, -0.1, 0.3, 0), bar(0.03, 0.16, 0.05, -0.12, 0.08, 0), bar(0.16, 0.012, 0.22, -0.1, 0.008, 0), bar(0.13, 0.016, 0.4, 0.14, 0.01, 0)]), shell, face); put(screens, one([bar(0.004, 0.27, 0.48, -0.086, 0.3, 0)]), glow, face);
  } }
// Handrails on both sides of the long corridors, as patients need them, with a holder every 1.2 m.
{ const wood = new THREE.MeshPhysicalMaterial({ color: 0xc08d58, ...T.wood, clearcoat: 0.9, clearcoatRoughness: 0.12 }), steel = new THREE.MeshPhysicalMaterial({ color: 0xc4ccd4, metalness: 0.9, roughness: 0.3 });
  for (const { g, f } of floors) { const bars = [], pins = []; for (const w of f.walls) { if (w.ext || w.y0 !== w.y1) continue; const s = Math.abs(w.y0 - 6.45) < 0.01 ? 1 : Math.abs(w.y0 - 20.55) < 0.01 ? -1 : 0, a = Math.max(21.2, w.x0) + 0.12, b = Math.min(62.8, w.x1) - 0.12; if (!s || b - a < 0.6) continue; const z = Z(w.y0 + s * 0.17); bars.push([X((a + b) / 2), z, b - a]); const n = Math.max(1, Math.round((b - a) / 1.2)); for (let i = 0; i <= n; i++) pins.push([X(a + 0.08 + (b - a - 0.16) * i / n), Z(w.y0 + s * 0.13)]); }
    if (!bars.length) continue; const rail = scatter(new THREE.CapsuleGeometry(0.024, 1, 4, 10).rotateZ(Math.PI / 2), wood, bars.length, (o, i) => { o.position.set(bars[i][0], 0.9, bars[i][1]); o.scale.set(bars[i][2] / 1.048, 1, 1); return 1; }), hold = scatter(new THREE.CylinderGeometry(0.011, 0.016, 0.09, 8).rotateX(Math.PI / 2), steel, pins.length, (o, i) => { o.position.set(pins[i][0], 0.88, pins[i][1]); o.scale.setScalar(1); return 1; }); g.add(rail, hold); } }

// ---------- light, and the shadows of a building that has its walls and ceilings although the picture shows it open ----------
export const lamps = new THREE.DirectionalLight(0xffffff, 1); lamps.position.set(9, 60, 14); lamps.castShadow = true; scene.add(lamps); for (const l of [sun, lamps]) { l.shadow.mapSize.set(4096, 4096); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 2.5; l.shadow.autoUpdate = false; } Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 46, bottom: -46, near: 10, far: 220 }); Object.assign(lamps.shadow.camera, { left: -38, right: 38, top: 18, bottom: -18, near: 10, far: 90 }); lamps.shadow.camera.updateProjectionMatrix(); sun.shadow.camera.updateProjectionMatrix();
let dark = 0, inside = 1; const tint = new THREE.Color();
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uDark: { value: 0 }, uTime: time }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D tDiffuse; uniform float uDark, uTime; varying vec2 vUv;
vec3 neutral(vec3 c) { float s = .8 - .04, d = .15, x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float k = 1. - s, n = 1. - k * k / (p + k - s); c *= n / p; return mix(c, vec3(n), 1. - 1. / (d * (p - n) + 1.)); }
void main() { vec3 c = neutral(max(texture2D(tDiffuse, vUv).rgb, 0.)); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));   // from here on in display colours
  float l = dot(c, vec3(.2126, .7152, .0722)); vec3 low = mix(vec3(-.012, .006, .022), vec3(-.02, .004, .035), uDark), high = mix(vec3(.018, .008, -.014), vec3(.012, .010, -.004), uDark);
  c += low * (1. - smoothstep(0., .6, l)) + high * smoothstep(.45, 1., l); c = mix(c, c * c * (3. - 2. * c), mix(.22, .30, uDark)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.10);   // cool shadows, warm highlights, contrast, saturation
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * mix(.22, .5, uDark); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23)) + uTime) * 43758.5) - .5) / 200.; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }` });

/** level 3: everything. 2: smaller picture. 1: no mirror and no glow. 0: effects off. The page goes down by itself when a computer is too slow. */
export function studio(renderer, camera, start = 3) {
  const born = performance.now(); let level = start, sharp = false, w = 0, h = 0, slow = 0, frames = 0; camera.layers.enable(1); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose();
  const box = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), composer = new EffectComposer(renderer, box), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 1); composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(grade);
  const fit = () => { if (!w) return; const r = Math.min(devicePixelRatio, sharp && level ? 2 : [1, 1.25, 1, 1.25][level]); renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); bloom.setSize(w * r / 2, h * r / 2); for (const q of mirrors) q.target.setSize(Math.max(2, w * r / 2 | 0), Math.max(2, h * r / 2 | 0)); };
  // n: 0 is day and 1 is night, a: 0 is the closed building and 1 the open one. The opening of the website goes slowly from one to the other.
  const hook = {}, mood = () => {
    const n = dark, a = inside, fx = level > 0, mix = (x, y, k = n) => x + (y - x) * k, tone = (c, day, night) => c.set(day).lerp(tint.set(night), n);
    tone(scene.background, 0xdbe6ee, 0x0a1420); scene.fog.color.copy(scene.background); scene.environmentIntensity = mix(0.34, 0.18); tone(sky.color, 0xffffff, 0xa9bedc); tone(sky.groundColor, 0xb9c0bd, 0x26323f); sky.intensity = mix(0.92, 0.6) * mix(1.1, 1, a); tone(sun.color, 0xffe7c2, 0x9fbcff); sun.intensity = mix(3, 1);
    tone(lamps.color, 0xffffff, 0xffe6c8); lamps.intensity = mix(mix(0.4, 0.3), mix(0.9, 0.95), a); bloom.strength = mix(0.32, 0.55); bloom.threshold = mix(1.7, 1); grade.uniforms.uDark.value = n;
    for (const s of shafts) { s.visible = fx && a > 0.01; tone(s.material.uniforms.uColor.value, 0xffdca0, 0x86a8f0); s.material.uniforms.uPower.value = mix(0.75, 0.55) * a; } hook.mood?.(n, level, a);
  };
  return {
    get level() { return level; }, set level(v) { level = v; fit(); mood(); }, composer, bloom, hook,
    /** A picture that stands still gets all the pixels of the screen. */
    get sharp() { return sharp; }, set sharp(v) { if (v !== sharp) { sharp = v; fit(); } },
    size(a, b) { w = a; h = b; fit(); }, theme(night, open = inside) { dark = +night; inside = +open; mood(); },
    /** full(true) shows the whole building for the sun's shadow, full(false) brings the open picture back. */
    shadows(open, full) { inside = +open; mood(); renderer.shadowMap.needsUpdate = true; lamps.shadow.needsUpdate = true; if (!open || !full) { sun.shadow.needsUpdate = true; return; } const was = roof.visible; full(true); roof.visible = true; sun.shadow.needsUpdate = true; lamps.shadow.needsUpdate = false; renderer.shadowMap.needsUpdate = true; lamps.visible = false; into(renderer, mirror, () => renderer.render(scene, camera)); lamps.visible = true; roof.visible = was; full(false); lamps.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; },
    /** near: draw the reflection in the floor at height y. more: other mirrors, as [height, mirror]. */
    render(dt, y, near, more = []) {
      time.value += Math.min(dt, 0.1); for (const s of shafts) s.material.uniforms.uFloor.value = s.parent.position.y + 0.05;
      if (level && !document.hidden && performance.now() - born > 5000 && dt > 0) { if (dt > 0.036) slow++; if (++frames === 90) { if (slow > 55 && level > 1) { level--; fit(); mood(); } slow = frames = 0; } }     // most frames were late: a lighter picture
      const on = level > 1 ? [...(near ? [[y, mirror]] : []), ...more] : []; for (const [a, q] of on) drawMirror(renderer, camera, a, q); for (const q of mirrors) q.on.value = on.some(p => p[1] === q) ? q.power : 0; bloom.enabled = level > 1; if (level) composer.render(dt); else renderer.render(scene, camera);
    },
  };
}
