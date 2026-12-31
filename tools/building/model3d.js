// The interactive 3D model of the hospital. esbuild bundles this file with three.js into one HTML page (see build3d.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { D, H, COLOR, VC, css, scene, M, X, Z, box, floors, roomMeshes, roof, garden, label, wayPoints, shortest, signReady } from './scene3d.js';
import { studio, only, lamps } from '../robots/looks.js';
import { street, STREET, evening } from './outside.js';
const $ = id => document.getElementById(id);

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;   // the building stands still
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600), controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = Math.PI / 2 - 0.03; controls.minDistance = 8; controls.maxDistance = 220; controls.enableDamping = true;
const embed = document.documentElement.classList.contains('embed');                 // inside the website, scrolling must keep moving the page: zoom has buttons
if (embed) { controls.enableZoom = false; renderer.domElement.style.touchAction = 'pan-y'; $('stage').append($('way')); }

// ---------- state ----------
const state = { floor: 0, net: false, names: !embed, spread: embed, ways: false, screens: true, garden: true, furniture: true, monitors: true }; let route = null, pick = null;
// Rooms with an Arduino project (tools/arduino/status.js has the same list): a round sign over the room opens it.
const MONITORS = { K12: ['water', 'Water monitor'], 'F1-ELE': ['energy', 'Energy monitor'], 'F1-PHA': ['fridge', 'Medicine fridge'], 'B-203A': ['nurse_call', 'Nurse call'], 'C-301': ['gases', 'Medical gas panel'], 'F3-TER': ['watering', 'Plant watering'] };
const DRAW = { water: 'M12 3c4 5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z', energy: 'M13 2L4 14h7l-1 8 9-12h-7z', gases: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7', fridge: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM6 10h12M9 5v2M9 13v3', nurse_call: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', watering: 'M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM5 19l8-8' };
function badge(kind) {
  const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = 128; k.beginPath(); k.arc(64, 64, 58, 0, 7); k.fillStyle = '#00c9a7'; k.fill(); k.lineWidth = 7; k.strokeStyle = '#fff'; k.stroke();
  k.translate(28, 28); k.scale(3, 3); k.lineWidth = 2.2; k.lineCap = k.lineJoin = 'round'; k.strokeStyle = '#091420'; k.stroke(new Path2D(DRAW[kind]));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 12; s.scale.set(3, 3, 1); return s;
}
const watch = floors.map(({ g, f }) => { const w = new THREE.Group(); for (const m of f.rooms) if (MONITORS[m.id]) { const s = badge(MONITORS[m.id][0]); s.position.set(X((m.x0 + m.x1) / 2), H + 2.6, Z((m.y0 + m.y1) / 2)); s.userData.room = m.id; w.add(only(s)); } g.add(w); return w; });
const yOf = i => i * D.STOREY + (state.spread && !state.floor ? i * 9 : 0);
function show() {
  floors.forEach(({ g, net, names, ways, screens, furniture }, i) => { ways.visible = state.ways; screens.visible = state.screens; furniture.visible = state.furniture; watch[i].visible = state.monitors && !state.net && !route && !!(state.floor || state.spread); g.visible = !state.floor || i + 1 === state.floor || !!(route && route.floors.has(i + 1)); g.position.y = yOf(i); net.visible = state.net; const open = state.floor || state.spread; names.visible = state.names && !state.net && (!state.ways || state.floor > 0) && !route && !!open && (state.floor ? i + 1 === state.floor : true); });
  garden.visible = state.garden; roof.visible = !state.floor && !state.spread && !route; roof.position.y = 3 * D.STOREY; shade();
  document.querySelectorAll('[data-floor]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.floor === state.floor)); for (const k of ['net', 'names', 'spread', 'ways', 'screens', 'garden', 'furniture', 'monitors']) $(k).setAttribute('aria-pressed', state[k]); $('fx').setAttribute('aria-pressed', look3.level > 0);
  $('spread').disabled = !!state.floor; $('names').disabled = state.net || (state.ways && !state.floor) || !!route || (!state.floor && !state.spread); $('legend').innerHTML = state.net ? Object.entries(D.vlans).filter(([, v]) => !state.floor || v[1] === state.floor).map(([k, v]) => `<li><i style="background:${css(VC[k])}"></i>VLAN ${k} ${v[0]}</li>`).join('') : state.ways ? Object.values(D.kinds).map(([t, c]) => `<li><i style="background:${c}"></i>${t}</li>`).join('') : Object.entries({ public: 'Public', clinical: 'Clinics and tests', ward: 'Patient rooms', critical: 'Emergency, ICU, operating', support: 'Stores and services', staff: 'Staff', core: 'Lifts, stairs, toilets' }).map(([k, v]) => `<li><i style="background:${css(COLOR[k])}"></i>${v}</li>`).join('');
  if (route) drawRoute(); if (pick) mark(pick); dirty = true;
}
let dirty = true, fly = null;
// The look: textures, reflections, glow and light beams come from looks.js. A phone starts with a lighter picture.
const best = matchMedia('(pointer: coarse)').matches ? 1 : 3, look3 = studio(renderer, camera, best); look3.hook.mood = evening;
for (const f of floors) { only(f.names); only(f.net); only(f.ways); f.net.traverse(o => { if (o.userData.device) o.layers.enable(0); }); }      // names and lines are not mirrored; devices can still be clicked
function light() { look3.theme(document.documentElement.dataset.theme === 'dark'); dirty = true; }
/** One floor on its own keeps the sunlight of the whole building: it comes in through the windows only. */
function shade() { const one = state.floor && !route; lamps.shadow.intensity = one ? 1 : 0; look3.shadows(!roof.visible, one ? full => floors.forEach(({ g }, i) => { g.visible = full || i + 1 === state.floor; g.position.y = full ? i * D.STOREY : yOf(i); }) : null); dirty = true; }
addEventListener('themechange', light); signReady.then(() => { dirty = true; });
 const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const far = () => Math.max(1, 1.75 / camera.aspect);                               // a narrow window needs more distance
function look(px, py, pz, tx, ty, tz) { const to = { p: new THREE.Vector3(px, py, pz), t: new THREE.Vector3(tx, ty, tz) }; to.p.sub(to.t).multiplyScalar(far()).add(to.t); if (still) { camera.position.copy(to.p); controls.target.copy(to.t); dirty = true; } else fly = { p0: camera.position.clone(), t0: controls.target.clone(), ...to, s: performance.now() }; }
const home = () => state.floor ? look(-14, 52, 46, 0, (state.floor - 1) * D.STOREY, 2) : state.spread ? look(-52, 52, 78, 0, 14, 0) : look(-48, 36, 66, 0, 4, 2);

// ---------- picking ----------
const outline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x007a66 })); const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x00c9a7, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(only(outline), only(glow)); outline.visible = glow.visible = false;
function mark(o) { const d = o.userData, b = d.room ? box(d.room.x0 + 0.1, d.room.y0 + 0.1, d.room.x1 - 0.1, d.room.y1 - 0.1, 0.05, H) : box(d.device.x - 0.7, d.device.y - 0.6, d.device.x + 0.7, d.device.y + 0.6, o.position.y - 0.5, o.position.y + 0.5); glow.geometry.dispose(); outline.geometry.dispose(); glow.geometry = b; outline.geometry = new THREE.EdgesGeometry(b); glow.position.y = outline.position.y = floors[d.floor - 1].g.position.y; glow.visible = outline.visible = floors[d.floor - 1].g.visible; }
const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, KIND = { public: 'Public', clinical: 'Clinics and tests', ward: 'Patient room', critical: 'Emergency, ICU, operating', support: 'Stores and services', staff: 'Staff', core: 'Lifts, stairs, toilets', corridor: 'Corridor' };
function info(o) {
  pick = o; if (!o) { glow.visible = outline.visible = false; $('info').hidden = true; dirty = true; return; } mark(o); const d = o.userData; let h;
  if (d.device) { const v = d.device; h = `<h2>${v.name}</h2><dl>${row('Floor', v.floor)}${v.vlan ? row('VLAN', `${v.vlan} ${D.vlans[v.vlan][0]}`) + row('Address', v.fixed ? `192.168.${v.vlan}.${v.fixed}` : `DHCP, 192.168.${v.vlan}.0/24`) + row('Switch port', v.port ? `S${v.floor} ${v.port}` : 'Wireless') : row('Type', v.type)}${v.cable ? row('Cable', v.cable + ' m') : ''}</dl>`; }
  else { const m = d.room, dv = D.devices.filter(v => v.room === m.id && v.floor === d.floor); h = `<h2>${m.name}</h2><dl>${row('Floor', d.floor)}${row('Use', m.db ? { General: 'General room', Private: 'Private room', ICU: 'Intensive care', Ward: 'Ward', Operation: 'Operating room' }[m.db] : KIND[m.kind])}${row('Area', ((m.x1 - m.x0) * (m.y1 - m.y0)).toFixed(1) + ' m²')}${row('Size', `${(m.x1 - m.x0).toFixed(2)} x ${(m.y1 - m.y0).toFixed(2)} m`)}${m.beds ? row('Beds', m.beds) : ''}${dv.length ? row('Network', dv.map(v => v.name).join(', ')) : ''}</dl>`; const lab = MONITORS[m.id]; if (lab) h += `<a class="lab" data-lab="${lab[0]}" href="../../../arduino/index.html?model=${lab[0]}">Open its monitor: ${lab[1].toLowerCase()}</a>`; }
  $('body').innerHTML = h; const go = $('body').querySelector('[data-lab]'); if (go && embed) go.onclick = e => { e.preventDefault(); parent.postMessage({ lab: go.dataset.lab }, '*'); }; $('info').hidden = false; dirty = true;
}
// The website can show a room (its tour, and the way back from a project): { room: 'F1-PHA' }.
if (embed) addEventListener('message', e => { const o = e.source === parent && roomMeshes.find(o => o.userData.room.id === e.data?.room); if (!o) return; clearRoute(); state.floor = o.userData.floor; state.spread = false; state.monitors = true; info(null); show(); home(); info(o); });
const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let down = null; ray.layers.enable(1);      // the signs are on layer 1
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = renderer.domElement.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(at, camera); const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; const sign = ray.intersectObjects(watch.filter(seen).flatMap(w => w.children), false)[0]; if (sign) return info(roomMeshes.find(o => o.userData.room.id === sign.object.userData.room)); if (roof.visible) { const hit = ray.intersectObjects([roof], true)[0]; if (hit) return info(null); }
  const devs = state.net ? floors.flatMap(f => f.net.children.filter(o => o.userData.device)) : []; const hit = ray.intersectObjects(devs.filter(seen), false)[0] || ray.intersectObjects(roomMeshes.filter(seen), false)[0]; info(hit ? hit.object : null); });

// ---------- shortest way, Dijkstra on the same map as the program ----------
let line = null, ends = [];
function drawRoute() { for (const o of [line, ...ends]) if (o) { scene.remove(o); o.geometry?.dispose(); } ends = []; const pts = wayPoints(route.path); const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 0.01) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); const l = []; for (const k of c.curves) l.push(new THREE.TubeGeometry(k, 1, 0.24, 8)); for (const p of pts) { const s = new THREE.SphereGeometry(0.3, 10, 8); s.translate(p.x, p.y, p.z); l.push(s.toNonIndexed()); } line = new THREE.Mesh(mergeGeometries(l.map(q => q.index ? q.toNonIndexed() : q)), new THREE.MeshBasicMaterial({ color: 0xff7a00, depthTest: false, transparent: true })); line.renderOrder = 8; scene.add(only(line)); for (const [p, t] of [[pts[0], route.path[0]], [pts[pts.length - 1], route.path[route.path.length - 1]]]) { const s = label(t, '#a84f00', 1.1); s.position.set(p.x, p.y + 2.2, p.z); scene.add(only(s)); ends.push(s); } }
function clearRoute() { for (const o of [line, ...ends]) if (o) scene.remove(o); line = null; ends = []; route = null; $('way').textContent = ''; $('clear').hidden = true; }
const opts = Object.keys(D.places).filter(k => !/^(Elevator|Stairs)/.test(k)).map(k => `<option value="${k}">${k}</option>`).join(''); $('from').innerHTML = opts; $('to').innerHTML = opts; $('from').value = 'Main entrance'; $('to').value = 'C-304';
$('go').onclick = () => { const a = $('from').value, b = $('to').value; clearRoute(); if (a === b) { $('way').textContent = 'You are already there.'; show(); return; } const r = shortest(a, b); route = { ...r, floors: new Set(r.path.map(p => D.places[p][0])) }; info(null); $('way').textContent = embed ? `${r.metres} m` : `${r.metres} m: ${r.path.join(' > ')}`; pop(null); $('clear').hidden = false; const one = route.floors.size === 1; state.floor = one ? [...route.floors][0] : 0; state.spread = !one; state.net = state.ways = false; show(); home(); };
$('clear').onclick = () => { clearRoute(); show(); };
document.querySelectorAll('[data-floor]').forEach(b => b.onclick = () => { clearRoute(); state.floor = +b.dataset.floor; if (state.floor) state.spread = false; if (pick && state.floor && pick.userData.floor !== state.floor) info(null); show(); home(); });
$('fx').onclick = () => { look3.level = look3.level ? 0 : best; show(); };
for (const k of ['screens', 'garden', 'furniture', 'monitors']) $(k).onclick = () => { state[k] = !state[k]; show(); };
$('ways').onclick = () => { state.ways = !state.ways; if (state.ways) { state.net = false; if (route) clearRoute(); if (!state.floor && !state.spread) { state.spread = true; home(); } } show(); };
$('net').onclick = () => { state.net = !state.net; if (state.net) state.ways = false; if (state.net && !state.floor && !state.spread) { state.spread = true; home(); } show(); }; $('names').onclick = () => { state.names = !state.names; show(); }; $('spread').onclick = () => { state.spread = !state.spread; show(); home(); }; $('home').onclick = home; $('close').onclick = () => info(null); addEventListener('keydown', e => { if (e.key === 'Escape') { info(null); pop(null); } });
const fog = [scene.fog.near, scene.fog.far];
function size() { const r = $('stage').getBoundingClientRect(); look3.size(r.width, r.height); camera.aspect = r.width / r.height; scene.fog.near = fog[0] * far(); scene.fog.far = fog[1] * far(); camera.updateProjectionMatrix(); dirty = true; } new ResizeObserver(size).observe($('stage')); size();
controls.addEventListener('change', () => { dirty = true; });
const pop = b => document.querySelectorAll('[data-pop]').forEach(x => { const on = x === b && x.getAttribute('aria-expanded') !== 'true'; x.setAttribute('aria-expanded', on); $(x.dataset.pop).classList.toggle('open', on); });
document.querySelectorAll('[data-pop]').forEach(b => { b.onclick = () => pop(b); });
const zoom = f => { const t = controls.target.clone(), d = camera.position.clone().sub(t); fly = { p0: camera.position.clone(), t0: t, t, p: d.setLength(Math.min(210, Math.max(9, d.length() * f))).add(t), s: performance.now() }; };
$('in').onclick = () => zoom(0.7); $('out').onclick = () => zoom(1.4);
if (embed) { camera.position.set(-52, 52, 78); controls.target.set(0, 12, 0); } else { camera.position.set(-48, 36, 66); controls.target.set(0, 4, 2); } camera.position.sub(controls.target).multiplyScalar(far()).add(controls.target); light(); show();
// Names that would cover each other move up or down on the screen. If there is no free place, the name is hidden until you zoom in.
const spot = new THREE.Vector3();
function tidyNames() {
  const used = [], hgt = renderer.domElement.clientHeight, wid = renderer.domElement.clientWidth, k = hgt / 2 * camera.projectionMatrix.elements[5]; scene.updateMatrixWorld(); camera.updateMatrixWorld();
  for (const f of floors) if (f.g.visible) for (const grp of [f.names, f.net]) if (grp.visible) for (const s of grp.children) if (s.isSprite) {
    s.getWorldPosition(spot).applyMatrix4(camera.matrixWorldInverse); if (spot.z > -1) continue;
    const u = k / -spot.z, w = s.scale.x * u / 2 + 1, h = s.scale.y * u / 2 + 1; spot.applyMatrix4(camera.projectionMatrix); const x = (spot.x + 1) / 2 * wid, y = (1 - spot.y) / 2 * hgt;
    const step = [0, 1, -1, 2, -2].find(n => !used.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - (y + n * h * 2)) < q[3] + h));
    s.material.opacity = step === undefined ? 0 : 1; if (step !== undefined) { s.center.set(0.5, 0.5 + step * h / (h - 1)); used.push([x, y + step * h * 2, w, h]); }
  }
}
// Drawn only when something moves. When it stands still, one more picture is made with all the pixels of the screen.
let before = 0;
function draw(dt) { tidyNames(); const top = state.floor || (roof.visible ? 0 : 3); look3.render(dt, top ? yOf(top - 1) + 0.04 : 0, top > 0, [[STREET, street]]); }
renderer.setAnimationLoop(t => { if (fly) { const k = Math.min(1, (performance.now() - fly.s) / 700), e = 1 - (1 - k) ** 3; camera.position.lerpVectors(fly.p0, fly.p, e); controls.target.lerpVectors(fly.t0, fly.t, e); dirty = true; if (k === 1) fly = null; } controls.update(); if (dirty) { look3.sharp = false; draw(before ? (t - before) / 1000 : 0); before = t; dirty = false; } else { if (before && t - before > 200) { look3.sharp = true; draw(0); before = 0; } } });
window.hms3d = { state, roomMeshes, info, show, look: look3, camera, controls, renderer, redraw: () => { dirty = true; } };
