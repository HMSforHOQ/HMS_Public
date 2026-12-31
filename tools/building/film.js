// The opening of the website: scrolling moves the camera through the hospital. esbuild bundles this file with three.js (see build3d.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { D, scene, sun, floors, roof, M, X, Z, wayPoints, shortest, signReady } from './scene3d.js';
import { studio, only, lamps } from '../robots/looks.js';
import { street, STREET, evening } from './outside.js';

const film = document.getElementById('film'), canvas = document.getElementById('film-view'), captions = [...film.querySelectorAll('[data-from]')];
const small = innerWidth < 760 || matchMedia('(pointer: coarse)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
sun.shadow.mapSize.setScalar(small ? 1024 : 2048); lamps.castShadow = false; lamps.shadow.intensity = 0;     // the shadows are drawn again while the floors move, so they stay small
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 700);
// The same look as the interactive model (looks.js, outside.js). A phone gets the lighter picture.
const look = studio(renderer, camera, small ? 1 : 3); look.hook.mood = evening;

const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const span = (p, a, b) => ease((p - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;

// Camera: [scroll, position, target]
const SHOTS = [
  [0.00, V(-66, 7, 62), V(4, 7, 0)], [0.15, V(-38, 9, 52), V(-4, 6, 0)], [0.32, V(-34, 58, 52), V(0, 4, 2)],
  [0.48, V(-64, 44, 82), V(0, 15, 0)], [0.66, V(54, 40, 84), V(2, 15, 0)], [0.90, V(34, 46, 78), V(2, 15, 0)], [1.00, V(8, 84, 120), V(0, 12, 0)]];
const path = new THREE.CatmullRomCurve3(SHOTS.map(s => s[1]), false, 'centripetal'), aim = new THREE.CatmullRomCurve3(SHOTS.map(s => s[2]), false, 'centripetal');
const where = p => { let i = 1; while (i < SHOTS.length - 1 && p > SHOTS[i][0]) i++; const [a] = SHOTS[i - 1], [b] = SHOTS[i]; return (i - 1 + clamp((p - a) / (b - a))) / (SHOTS.length - 1); };

// Network cables as wide bright lines, with a light that runs along each one to the switch
const GAP = 9, GLOW = new THREE.Color(2, 2, 2), wires = [], runners = [];
floors.forEach(({ net, names }, i) => {
  names.visible = false;
  for (const o of [...net.children]) {
    if (o.isSprite) o.visible = false;
    if (!o.isLineSegments) continue;
    const pos = o.geometry.attributes.position, hsl = o.material.color.getHSL({}), color = new THREE.Color().setHSL(hsl.h, 0.95, 0.62);
    const g = new LineSegmentsGeometry(); g.setPositions([...pos.array]);
    const w = new LineSegments2(g, new LineMaterial({ color, linewidth: small ? 2 : 3, transparent: true, opacity: 0, depthTest: false })); w.renderOrder = 6; net.add(w); wires.push(w); o.visible = false;
    let leg = []; const at = k => V(pos.getX(k), pos.getY(k), pos.getZ(k));
    const close = () => { if (!leg.length) return; const c = new THREE.CurvePath(); leg.forEach(([a, b]) => { if (a.distanceTo(b) > 0.01) c.add(new THREE.LineCurve3(a, b)); }); if (c.curves.length) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: GLOW, fog: false, transparent: true, depthTest: false })); m.renderOrder = 7; net.add(m); runners.push({ m, c, o: runners.length * 0.37 % 1 }); } leg = []; };
    for (let k = 0; k < pos.count; k += 2) { const a = at(k), b = at(k + 1); if (leg.length && leg[leg.length - 1][1].distanceTo(a) > 0.01) close(); leg.push([a, b]); } close();
  }
});
const height = (i, s) => i * D.STOREY + i * GAP * s;
const routers = floors.map((f, i) => { const r = D.devices.find(v => v.floor === i + 1 && v.type === 'router'); return r && [X(r.x), 2.2, Z(r.y)]; }).filter(Boolean);
const trunk = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0xffffff, linewidth: small ? 3 : 5, transparent: true, opacity: 0, depthTest: false })); trunk.renderOrder = 6; scene.add(trunk);
trunk.geometry.setPositions(routers.slice(1).flatMap(([x, y, z], i) => [routers[i][0], routers[i][1] + height(i, 1), routers[i][2], x, y + height(i + 1, 1), z]));

// The shortest way, measured on the separated floors
floors.forEach(({ g }, i) => { g.position.y = height(i, 1); });
const pts = wayPoints(shortest('Emergency', 'C-304').path), way = new THREE.CurvePath();
for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 0.01) way.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
const pieces = []; for (const c of way.curves) { pieces.push(new THREE.TubeGeometry(c, Math.ceil(c.getLength() * 2), 0.32, 8).toNonIndexed()); const s = new THREE.SphereGeometry(0.4, 10, 8); s.translate(c.v2.x, c.v2.y, c.v2.z); pieces.push(s.toNonIndexed()); }
const ends = []; { let n = 0, len = 0; way.curves.forEach((c, i) => { const a = n; n += pieces[2 * i].attributes.position.count; ends.push({ a, b: n, l0: len, l1: len += c.getLength() }); n += pieces[2 * i + 1].attributes.position.count; }); }
const trail = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x00c9a7).multiplyScalar(1.6), fog: false, depthTest: false, transparent: true })); trail.renderOrder = 8; trail.frustumCulled = false; scene.add(trail);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), new THREE.MeshBasicMaterial({ color: GLOW, fog: false, depthTest: false, transparent: true })); head.renderOrder = 9; scene.add(head);
const total = ends[ends.length - 1].l1;

const tmp = V(0, 0, 0);
let lastShape = '';
function frame(p, dt = 0) {
  const day = span(p, 0.14, 0.28) * (1 - span(p, 0.46, 0.58)), lift = span(p, 0.18, 0.31), split = span(p, 0.32, 0.46), net = span(p, 0.50, 0.58) * (1 - 0.8 * span(p, 0.70, 0.77)), run = span(p, 0.73, 0.90);
  look.theme(1 - day, lift); street.power *= 1 - span(p, 0.13, 0.22); const back = Math.max(1, 1.45 / camera.aspect); scene.fog.near = back * mix(90, 170, Math.max(day, split)); scene.fog.far = back * mix(230, 340, Math.max(day, split)); // a narrow screen moves the camera back, so the fog moves too
  M.glass.emissiveIntensity *= 1 - 0.6 * split; M.glass.opacity = mix(M.glass.opacity, 0.92, (1 - day) * (1 - lift));
  roof.position.y = 3 * D.STOREY + lift * 46; roof.visible = lift < 0.99; floors.forEach(({ g, net: n }, i) => { g.position.y = height(i, split); n.visible = net > 0.01; });
  wires.forEach(w => { w.material.opacity = net; }); trunk.visible = net > 0.01; trunk.material.opacity = net;
  runners.forEach(({ m, c, o }) => { m.material.opacity = net; m.position.copy(c.getPointAt((p * 22 + o) % 1)); });
  const done = run * total; let n = 0, k = ends.length - 1; for (let i = 0; i < ends.length; i++) if (done <= ends[i].l1) { k = i; break; }
  const e = ends[k], part = clamp((done - e.l0) / (e.l1 - e.l0)); n = e.a + Math.floor((e.b - e.a) * part / 48) * 48;
  trail.visible = head.visible = run > 0.001; trail.geometry.setDrawRange(0, run >= 1 ? Infinity : n); head.position.copy(way.curves[k].getPointAt(part));
  const u = where(p); path.getPoint(u, camera.position); aim.getPoint(u, tmp);
  tmp.lerp(head.position, 0.35 * span(p, 0.72, 0.76) * (1 - span(p, 0.90, 0.97)));
  camera.position.sub(tmp).multiplyScalar(back).add(tmp); camera.lookAt(tmp);
  const shape = lift.toFixed(3) + split.toFixed(3); if (shape !== lastShape) { renderer.shadowMap.needsUpdate = sun.shadow.needsUpdate = true; lastShape = shape; }
  canvas.style.opacity = 1 - span(p, 0.94, 1);
  look.render(dt, 0, false, street.power > 0.02 ? [[STREET, street]] : []);
}
function captionsAt(p) {
  for (const c of captions) { const a = +c.dataset.from, b = +c.dataset.to, k = Math.min(a <= 0 ? 1 : span(p, a, a + 0.03), b >= 1 ? 1 : 1 - span(p, b - 0.03, b)); c.style.opacity = k; c.style.transform = `translateY(${((1 - k) * (p > (a + b) / 2 ? -28 : 28)).toFixed(1)}px)`; c.style.visibility = k < 0.01 ? 'hidden' : 'visible'; }
}
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; look.size(w, h); camera.aspect = w / h;
  if (w > 900) camera.setViewOffset(w, h, w * (document.documentElement.dir === 'rtl' ? 0.19 : -0.19), -h * 0.02, w, h); else camera.setViewOffset(w, h, 0, h * 0.13, w, h);
  [...wires, trunk].forEach(o => o.material.resolution.set(w, h)); camera.updateProjectionMatrix(); dirty = true;
}
let now = 0, before = 0, dirty = true; signReady.then(() => { dirty = true; }); const goal = () => clamp(-film.getBoundingClientRect().top / (film.offsetHeight - innerHeight));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
new ResizeObserver(size).observe(canvas); size(); now = still ? 0 : goal();
document.documentElement.classList.add('film-on');
renderer.setAnimationLoop(t => {
  if (still) { if (dirty) { frame(0.4); dirty = false; } return; }
  const g = goal(), d = g - now; if (Math.abs(d) < 0.00005 && !dirty) { if (before && t - before > 300) { before = 0; look.sharp = true; frame(now); } return; }      // at rest: one more picture with all the pixels of the screen
  if (film.getBoundingClientRect().bottom < 0) { now = g; dirty = false; return; }
  now = Math.abs(d) < 0.0002 ? g : now + d * 0.11; look.sharp = false; frame(now, before ? (t - before) / 1000 : 0); before = t; captionsAt(now); dirty = false;
});
window.hmsFilm = p => { now = p; frame(p); captionsAt(p); }; window.hmsFilm.look = look; window.hmsFilm.renderer = renderer;
