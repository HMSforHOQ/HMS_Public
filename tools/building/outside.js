// The outside of the hospital for the 3D model: lawns, street, cars, trees, window screens and street lamps with the materials of looks.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { D, M, X, Z, OUT, SITE, scene, sky, sun, signFace } from './scene3d.js';
import { T, lamps, coat, metres, mirrorAt, reflects, air, only, scatter, cast, leafShape, wind } from '../robots/looks.js';

/** Height of the street, and its mirror. */
export const STREET = -0.5, street = mirrorAt(330);
const real = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, ...o });
// [material, size of the texture in metres]
const LOOK = {
  grass: [real(0x86ad6a, { ...T.ground, normalScale: new THREE.Vector2(0.45, 0.45) }), 5], court: [real(0x7fae67, T.ground), 1.5], lawn: [real(0x79ad60, T.ground), 1.2], soil: [real(0x6b4c30, T.ground), 0.8], sand: [real(0xe2d6bd, T.plaster), 1.5], star: [coat(0x00a58c), 0], herb: [real(0x5f9f49, { ...T.ground, flatShading: true }), 0.6], rim: [real(0x9a6a38, { metalness: 0.75, roughness: 0.38, clearcoat: 0.5 }), 0],
  road: [reflects(real(0x6d747c, { ...T.ground, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4 }), 1.25, street), 4], plaza: [real(0xcfd3d6, T.plaster), 2.2], redPad: [coat(0xc0494e, { roughness: 0.6, clearcoat: 0.4 }), 0], tealPad: [coat(0x3aa996, { roughness: 0.6, clearcoat: 0.4 }), 0], solar: [coat(0x10294d, { metalness: 0.4, roughness: 0.2 }), 0],
  van: [coat(0xf6f8fa), 0], stripe: [coat(0xd6383d), 0], teal: [coat(0x079a82), 0], red: [coat(0xb92d33), 0], tank: [coat(0x9ccfe0), 0], crown: [real(0x4f8a3e, { flatShading: true, roughness: 0.9 }), 0],
};
const swap = new Map(Object.entries(LOOK).map(([k, v]) => [OUT[k], v])); OUT.paths.forEach((m, i) => swap.set(m, [real(m.color, i === 2 ? { ...T.wood, clearcoat: 0.4 } : T.plaster), 1.4]));
scene.traverse(o => { const v = o.isMesh && swap.get(o.material); if (!v) return; o.material = v[0]; if (v[1]) metres(o.geometry, v[1]); });
for (const [k, v] of Object.entries(LOOK)) OUT[k] = v[0];
Object.assign(OUT.bronze, { metalness: 0.55, roughness: 0.4 });
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 60, bottom: -60 }); sun.shadow.camera.updateProjectionMatrix();

// Trees: leaves on the round crowns, all in one draw call.
{ let seed = 5; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, per = 520;
  scene.add(cast(scatter(leafShape, wind(new THREE.MeshStandardMaterial({ color: 0x74ad55, roughness: 0.75, side: THREE.DoubleSide })), SITE.trees.length * per, (a, i) => { const [x, y, R] = SITE.trees[Math.floor(i / per)], t = r() * 6.3, v = Math.acos(1 - 2 * r()), k = R * (0.9 + r() * 0.2); a.position.set(X(x) + Math.sin(v) * Math.cos(t) * k, 3.3 + Math.cos(v) * k, Z(y) + Math.sin(v) * Math.sin(t) * k); a.rotation.set(r() * 6.3, r() * 6.3, r() * 6.3); a.scale.setScalar(0.5 + r() * 0.35); return 0.6 + r() * 0.55; }))); }

// Cars: one shape for each part, repeated for every car. The front looks to the building or away from it.
const side = (pts, w, bevel) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1 }).translate(0, 0, -w / 2 + bevel).rotateY(Math.PI / 2);
const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), one = l => mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g));
const headlamps = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, emissive: 0xdfeaff, emissiveIntensity: 0.2, roughness: 0.2 }), tail = new THREE.MeshStandardMaterial({ color: 0x9c1c22, emissive: 0xff2a30, emissiveIntensity: 0.15, roughness: 0.3 });
{ for (const o of SITE.carBlocks) scene.remove(o);
  const body = side([[-2.0, 0.34], [2.0, 0.34], [2.02, 0.68], [1.75, 0.8], [0.95, 0.86], [-1.7, 0.88], [-2.02, 0.76]], 1.72, 0.07), glass = side([[-1.45, 0.86], [0.95, 0.86], [0.28, 1.32], [-0.98, 1.32]], 1.5, 0.05), top = side([[-0.98, 1.33], [0.26, 1.33], [0.16, 1.38], [-0.9, 1.38]], 1.42, 0.03), tyre = one([-1.25, 1.25].flatMap(z => [-0.76, 0.76].map(x => new THREE.CylinderGeometry(0.32, 0.32, 0.2, 20).rotateZ(Math.PI / 2).translate(x, 0.32, z)))), rimG = one([-1.25, 1.25].flatMap(z => [-0.87, 0.87].map(x => new THREE.CylinderGeometry(0.19, 0.19, 0.02, 14).rotateZ(Math.PI / 2).translate(x, 0.32, z))));
  const PAINT = [0xf1f4f6, 0x1d4f86, 0x48525c, 0x8d1f28, 0x0c7f70].map(c => new THREE.Color(c)), put = (g, m, tint) => scene.add(cast(scatter(g, m, SITE.cars.length, (o, i) => { const [x, y] = SITE.cars[i]; o.position.set(X(x), STREET, Z(y)); o.rotation.y = i % 3 ? Math.PI : 0; return 1; }, tint))), paint = i => PAINT[(SITE.cars[i][2] + (i % 5 === 4 ? 3 : 0)) % 5];
  put(one([body, top]), coat(0xffffff, { metalness: 0.25, roughness: 0.35 }), paint); put(glass, new THREE.MeshPhysicalMaterial({ color: 0x0b1620, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.6 })); put(tyre, new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.85 })); put(rimG, new THREE.MeshPhysicalMaterial({ color: 0xc4ccd4, metalness: 0.9, roughness: 0.3 }));
  put(one([-0.62, 0.62].map(x => block(0.34, 0.12, 0.06, x, 0.66, -2.06))), headlamps); put(one([-0.62, 0.62].map(x => block(0.36, 0.1, 0.06, x, 0.72, 2.06))), tail);
  // The soft dark under a car, which the shadow of the sun does not give.
  const under = scatter(new THREE.PlaneGeometry(2.7, 5.2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; void main() { vec2 d = smoothstep(vec2(1.), vec2(.35), abs(q)); gl_FragColor = vec4(0., 0., 0., d.x * d.y * .62); }' }), SITE.cars.length, (o, i) => { o.position.set(X(SITE.cars[i][0]), STREET + 0.04, Z(SITE.cars[i][1])); return 1; }); under.receiveShadow = false; scene.add(only(under)); }

// Street lamps: at night each one has a beam in the air and a pool of light on the ground.
const night = []; const bulb = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffd9a0, emissiveIntensity: 0 });
{ const at = [18, 36, 54, 72, 90].map(x => [x - 28, 9.8 - 30, 0]), HI = 6.4, set = (g, m) => scatter(g, m, at.length, (o, i) => { const [x, y] = at[i]; o.position.set(X(x), STREET, Z(y)); return 1; });
  scene.add(cast(set(one([new THREE.CylinderGeometry(0.06, 0.1, HI, 10).translate(0, HI / 2, 0), block(0.08, 0.08, 3.2, 0, HI, 0), new THREE.CylinderGeometry(0.22, 0.26, 0.3, 12).translate(0, 0.15, 0)]), real(0x39444f, { metalness: 0.7, roughness: 0.4 }))), set(one([-1.45, 1.45].map(z => block(0.26, 0.07, 0.7, 0, HI - 0.07, z))), bulb));
  const both = at.flatMap(([x, y]) => [[x, y - 1.45], [x, y + 1.45]]), R = 3.4, put = (g, m, h) => { const o = scatter(g, m, both.length, (a, i) => { a.position.set(X(both[i][0]), h, Z(both[i][1])); return 1; }); o.receiveShadow = false; o.renderOrder = 4; o.visible = false; night.push(o); scene.add(only(o)); };
  put(new THREE.CylinderGeometry(0.15, R, HI, 28, 1, true).translate(0, -HI / 2, 0), air(`float h = -p.y / ${HI.toFixed(1)}; if (h < 0. || h > 1.) return 0.; float w = .15 + ${(R - 0.15).toFixed(2)} * h, r = length(p.xz); if (r > w) return 0.; float a = 1. - r / w; return a * a * .55 * (1. - h) / (.06 + h * 1.2);`, 7, 0xffd9a0, 12), STREET + HI - 0.12);
  put(new THREE.CircleGeometry(R * 1.5, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPower: { value: 1 } }, vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uPower; varying vec2 q; void main() { float r = length(q) / ${(R * 1.5).toFixed(2)}; gl_FragColor = vec4(vec3(1., .78, .5) * .34 * uPower * pow(max(0., 1. - r), 1.6), 1.); }` }), STREET + 0.05); }
// A line of light under the edge of both entrance roofs.
const edge = (c, l) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 }), o = new THREE.Mesh(mergeGeometries(l.map(([x0, y0, x1, y1, z]) => new THREE.BoxGeometry(x1 - x0, 0.07, y1 - y0).translate(X((x0 + x1) / 2), z, Z((y0 + y1) / 2)))), m); scene.add(o); return m; };
const entrance = [edge(0x5fffe0, [[0.5, -2.66, 6.5, -2.6, 3.06], [0.44, -2.6, 0.5, 0, 3.06], [6.5, -2.6, 6.56, 0, 3.06]]), edge(0xff5a55, [[48, -5.06, 57, -5, 3.36], [47.94, -5, 48, 0, 3.36], [57, -5, 57.06, 0, 3.36]])];

const mix = (a, b, k) => a + (b - a) * k, tint = new THREE.Color(); M.glass.emissive.set(0xffb45a);
/** Called when the theme, the view or the quality changes. n: from 0 (day) to 1 (night), open: from 0 (closed building) to 1. */
export function evening(n, level, open) {
  const one = open > 0.5 && lamps.shadow.intensity > 0;
  scene.background.set(0xd3e2ee).lerp(tint.set(0x15222f), n); scene.fog.color.copy(scene.background); street.power = mix(0.6, 1, n);
  sun.intensity = mix(one ? 2.5 : 1.9, 1, n); sun.color.set(one ? 0xffe7c2 : 0xfff0da).lerp(tint.set(0x9fbcff), n); sky.intensity = mix(one ? 0.92 : 0.72, 0.6 * mix(1.1, 1, open), n);
  for (const o of night) { o.visible = n > 0.01 && level > 0; o.material.uniforms.uPower.value = n; }
  M.glass.emissiveIntensity = 1.5 * n; signFace.emissiveIntensity = mix(0.12, 0.2, n); M.glass.opacity = mix(0.3, 0.5, n);
  bulb.emissiveIntensity = 5 * n; OUT.lights.emissiveIntensity = mix(0.9, 3.2, n); headlamps.emissiveIntensity = mix(0.2, 0.5, n); tail.emissiveIntensity = mix(0.15, 0.6, n); for (const m of entrance) m.emissiveIntensity = mix(0.4, 2.6, n);
}
