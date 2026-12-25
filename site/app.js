'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = (tag, attrs = {}, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();

/* ---------- Floor lines: from each directory row, down the left side, to its department ---------- */
const links = $$('.directory a');
$$('[data-line]').forEach((e) => e.style.setProperty('--c', `var(--${e.dataset.line})`));
function drawLines() {
  const box = $('#lines'), page = $('#page').getBoundingClientRect();
  box.replaceChildren();
  if (innerWidth <= 900) return;
  const n = links.length, pitch = 11, x0 = 30, lane = (i) => x0 + i * pitch, r = 14;
  const y = links.map((a) => { const b = a.getBoundingClientRect(); return b.top + b.height / 2 - page.top; });
  const ends = links.map((a) => { const b = $('#' + a.dataset.line + ' h2').getBoundingClientRect(); return { x: b.left - page.left - 18, y: b.top + b.height / 2 - page.top }; });
  const start = links[0].getBoundingClientRect().left - page.left + 8;
  links.forEach((a, i) => {
    const x = lane(i), e = ends[i];
    // Gaps where this line passes over lines that already turned off
    for (let j = 0; j < i; j++) box.append(svg('path', { d: `M${x} ${ends[j].y - 9}V${ends[j].y + 9}`, stroke: css('surface'), style: 'stroke-width:12' }));
    box.append(svg('path', { class: 'line', 'data-line': a.dataset.line, stroke: css(a.dataset.line),
      d: `M${start} ${y[i]}H${x + r}Q${x} ${y[i]} ${x} ${y[i] + r}V${e.y - r}Q${x} ${e.y} ${x + r} ${e.y}H${e.x}` }));
  });
}
links.forEach((a) => {
  const pick = (on) => { $('#lines').classList.toggle('pick', on); $$('#lines .line').forEach((p) => p.classList.toggle('on', p.dataset.line === a.dataset.line)); };
  a.addEventListener('pointerenter', () => pick(true)); a.addEventListener('pointerleave', () => pick(false));
  a.addEventListener('focus', () => pick(true)); a.addEventListener('blur', () => pick(false));
});
new ResizeObserver(drawLines).observe($('#page'));
if (document.fonts) document.fonts.ready.then(drawLines);

/* ---------- Heap, as in HeapPriorityQueue.java ---------- */
class Heap {
  constructor(less) { this.a = []; this.lt = less; this.steps = 0; }
  less(i, j) { this.steps++; return this.lt(this.a[i], this.a[j]); }
  swap(i, j) { [this.a[i], this.a[j]] = [this.a[j], this.a[i]]; }
  up(i) { while (i > 0 && this.less(i, (i - 1) >> 1)) { this.swap(i, (i - 1) >> 1); i = (i - 1) >> 1; } }
  down(i) { for (;;) { let c = 2 * i + 1; if (c >= this.a.length) return; if (c + 1 < this.a.length && this.less(c + 1, c)) c++; if (!this.less(c, i)) return; this.swap(i, c); i = c; } }
  insert(v) { this.steps = 0; this.a.push(v); this.up(this.a.length - 1); }
  removeMin() { this.steps = 0; const m = this.a[0], last = this.a.pop(); if (this.a.length) { this.a[0] = last; this.down(0); } return m; }
}
const LEVEL = { 1: ['#C4262E', '#fff'], 2: ['#F07F2E', '#0F1B2A'], 3: ['#F2C230', '#0F1B2A'], 4: ['#62B13C', '#0F1B2A'], 5: ['#3E7BFA', '#fff'] };
const COMPLAINTS = { 1: ['No pulse', 'Not breathing'], 2: ['Chest pain', 'Stroke signs', 'Severe bleeding'], 3: ['High fever', 'Broken arm', 'Stomach pain'], 4: ['Sprained ankle', 'Small cut', 'Ear pain'], 5: ['Repeat prescription', 'Cold', 'Rash'] };
const before = (p, q) => p.level - q.level || p.id - q.id;
const queue = new Heap((p, q) => before(p, q) < 0), called = [], MAX = 15;
let nextId = 1;
const newPatient = (level) => { const c = COMPLAINTS[level], id = nextId++; return { id, level, what: c[id % c.length] }; };
const nodes = new Map(), edgeLayer = svg('g'), nodeLayer = svg('g');
$('#heap').append(edgeLayer, nodeLayer);
const pos = (i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return [720 / 2 ** d * (k + .5), 38 + d * 82]; };
function drawQueue() {
  edgeLayer.replaceChildren(...queue.a.slice(1).map((_, k) => { const [x, y] = pos(k + 1), [px, py] = pos(k >> 1); return svg('line', { class: 'edge', x1: px, y1: py, x2: x, y2: y }); }));
  const live = new Set();
  queue.a.forEach((p, i) => {
    live.add(p.id);
    let g = nodes.get(p.id);
    if (!g) { g = svg('g', { class: 'node' }); g.append(svg('circle', { r: 23, fill: LEVEL[p.level][0] }), svg('text', { y: 7, fill: LEVEL[p.level][1] }, p.level), svg('text', { y: 39, class: 'what' }, p.what)); nodes.set(p.id, g); nodeLayer.append(g); }
    const [x, y] = pos(i); g.style.transform = `translate(${x}px,${y}px)`;
  });
  for (const [id, g] of nodes) if (!live.has(id)) { g.remove(); nodes.delete(id); }
  $('#order').replaceChildren(...[...queue.a].sort(before).slice(0, 6).map((p) => { const b = el('span', { className: 'lv', textContent: p.level }); b.style.cssText = `background:${LEVEL[p.level][0]};color:${LEVEL[p.level][1]}`; return el('li', {}, b, p.what); }),
    ...(queue.a.length > 6 ? [el('li', { textContent: `and ${queue.a.length - 6} more` })] : []));
  $('#call').disabled = !queue.a.length; $('#undo').disabled = !called.length || queue.a.length >= MAX;
  $('#triage-form button').disabled = queue.a.length >= MAX;
}
const say = (id, t) => { $(id).textContent = t; };
const times = (n) => n === 1 ? '1 comparison' : `${n} comparisons`;
$('#triage-form').addEventListener('submit', (e) => {
  e.preventDefault(); if (queue.a.length >= MAX) return;
  const p = newPatient(+$('#level').value); queue.insert(p); drawQueue();
  say('#triage-msg', `${p.what}, level ${p.level}, joined the queue at place ${[...queue.a].sort(before).indexOf(p) + 1}. The heap needed ${times(queue.steps)}.` + (queue.a.length >= MAX ? ' The drawing is full: call a patient to add another.' : ''));
});
$('#call').addEventListener('click', () => {
  const n = queue.a.length, p = queue.removeMin(); called.push(p); drawQueue();
  say('#triage-msg', `Now calling: ${p.what}, level ${p.level}. ` + (n > 1 ? `The heap needed ${times(queue.steps)} to be ready for the next call.` : 'The queue is empty. Add a patient to continue.'));
});
$('#undo').addEventListener('click', () => { const p = called.pop(); queue.insert(p); drawQueue(); say('#triage-msg', `${p.what} is waiting again, in the same place as before.`); });
[3, 4, 2, 5, 3, 4, 2, 3].forEach((l) => queue.insert(newPatient(l)));
drawQueue(); say('#triage-msg', 'Eight patients are waiting. Add one with level 1 and see where it goes.');

/* ---------- Shortest way ---------- */
const PLACES = { 'Elevator F3': [330, 70], 'C-301': [470, 70], 'C-302': [580, 70], 'C-303': [690, 70], 'C-304': [800, 70], 'Stairs F3': [905, 70],
  Laboratory: [190, 190], 'Elevator F2': [330, 190], 'B-201': [470, 190], 'B-202': [580, 190], 'B-203': [690, 190], 'B-204': [800, 190], 'Stairs F2': [905, 190],
  'Main entrance': [70, 305], Reception: [200, 305], 'Elevator F1': [330, 305], 'A-104': [470, 305], 'A-103': [580, 305], 'A-102': [690, 305], 'A-101': [800, 305], Pharmacy: [200, 383], Emergency: [580, 383] };
const EDGES = [['Main entrance', 'Reception', 15], ['Reception', 'Emergency', 40], ['Reception', 'Elevator F1', 25], ['Reception', 'Pharmacy', 20], ['Emergency', 'A-101', 30], ['Emergency', 'Elevator F1', 35], ['A-101', 'A-102', 8], ['A-102', 'A-103', 8], ['A-103', 'A-104', 8], ['A-104', 'Elevator F1', 12], ['Elevator F1', 'Elevator F2', 10], ['Elevator F2', 'Elevator F3', 10], ['Elevator F2', 'Laboratory', 18], ['Elevator F2', 'B-201', 14], ['B-201', 'B-202', 8], ['B-202', 'B-203', 10], ['B-203', 'B-204', 10], ['B-204', 'Stairs F2', 6], ['Stairs F2', 'Stairs F3', 14], ['Stairs F3', 'C-304', 6], ['Elevator F3', 'C-301', 16], ['C-301', 'C-302', 10], ['C-302', 'C-303', 10], ['C-303', 'C-304', 8]];
function shortest(from, to) {
  const dist = { [from]: 0 }, prev = {}, done = new Set(), heap = new Heap((a, b) => a[0] < b[0]); heap.insert([0, from]);
  while (heap.a.length) {
    const [d, u] = heap.removeMin(); if (done.has(u)) continue; done.add(u); if (u === to) break;
    for (const [a, b, w] of EDGES) { const v = a === u ? b : b === u ? a : null; if (v && d + w < (dist[v] ?? Infinity)) { dist[v] = d + w; prev[v] = u; heap.insert([d + w, v]); } }
  }
  const way = [to]; while (way[0] !== from) way.unshift(prev[way[0]]);
  return { way, metres: dist[to], checked: done.size };
}
const map = $('#map');
[['Floor 3', 30, 80], ['Floor 2', 150, 80], ['Floor 1', 250, 166]].forEach(([t, y, h]) => map.append(svg('rect', { class: 'floor', x: 0, y, width: 960, height: h, rx: 6 }), svg('text', { class: 'floor-name', x: 14, y: y + 24 }, t)));
const line = (a, b) => `M${PLACES[a]}L${PLACES[b]}`;
EDGES.forEach(([a, b]) => map.append(svg('path', { class: 'edge', d: line(a, b) })));
const routePath = svg('path', { class: 'path' }); map.append(routePath);
EDGES.forEach(([a, b, w]) => { const [x1, y1] = PLACES[a], [x2, y2] = PLACES[b], v = x1 === x2, slope = !v && y1 !== y2; map.append(svg('text', { class: 'm', x: (x1 + x2) / 2 + (v ? 14 : 0), y: (y1 + y2) / 2 + (v ? 5 : slope ? (a === 'Emergency' && b === 'Elevator F1' ? -12 : 18) : -8) }, w)); });
for (const p in PLACES) {
  const [x, y] = PLACES[p], w = Math.max(56, p.length * 7.4 + 14), g = svg('g', { class: 'place', 'data-p': p });
  g.append(svg('rect', { x: x - w / 2, y: y - 15, width: w, height: 30, rx: 5 }), svg('text', { x, y: y + 5.5 }, p));
  g.addEventListener('click', () => { $('#to').value = p; route(); }); map.append(g);
  $('#from').append(new Option(p)); $('#to').append(new Option(p));
}
function route() {
  const a = $('#from').value, b = $('#to').value, r = shortest(a, b);
  routePath.setAttribute('d', 'M' + r.way.map((p) => PLACES[p]).join('L'));
  $$('.place', map).forEach((g) => { const p = g.dataset.p; g.setAttribute('class', 'place' + (p === a || p === b ? ' end' : r.way.includes(p) ? ' in' : '')); });
  say('#route-msg', a === b ? 'You are already there. Choose another room.' : `${r.metres} metres: ${r.way.join(', ')}.`);
}
$('#from').value = 'Emergency'; $('#to').value = 'C-304';
$('#from').onchange = $('#to').onchange = route;
$('#swap').onclick = () => { const f = $('#from').value; $('#from').value = $('#to').value; $('#to').value = f; route(); };
route();

/* ---------- Benchmark (microseconds for 1,000 operations) ---------- */
const SIZES = [1000, 2000, 4000, 8000, 16000, 32000];
const BENCH = [
  ['Call the most urgent patient', 'Heap', [1811.1, 3842.3, 7175.6, 16401.7, 33144.7, 85755.1], [227.3, 248.1, 378.1, 362.7, 429.3, 439.2]],
  ['Next appointment of a doctor', 'AVL tree', [4076.8, 9405.7, 19229.6, 39314.2, 91633.2, 195312.1], [149.5, 165.6, 283.8, 250.9, 245.1, 225.6]],
  ['Find a record by its key', 'Hash table', [472.5, 1043.2, 1858, 3740.5, 12023.5, 45879.6], [65.3, 67.8, 63.8, 66.3, 68.9, 41.6]],
  ['Find names while typing', 'Trie', [3800.6, 8090.3, 19726.1, 72509.1, 177271.6, 264856.6], [1514.1, 915, 928.4, 1014.4, 1037.2, 780.7]]];
const ms = (us) => (us / 1000).toFixed(us < 10000 ? 2 : 1) + ' ms';
const rows = BENCH.map(([task, name, list, own]) => {
  const l = el('i'), s = el('i', { className: 's' }), lt = el('span'), st = el('span'), x = el('span', { className: 'x' });
  const m = el('div', { className: 'meter' }, el('span', { textContent: 'List' }), el('div', {}, l, lt), el('span', { textContent: name }), el('div', {}, s, st, x));
  $('#bench').append(el('div', { className: 'test' }, el('h3', { textContent: task }), m));
  return (i) => { const w = (v) => `calc((100% - 80px) * ${v / list[5]})`; l.style.width = w(list[i]); s.style.width = w(own[i]); lt.textContent = ms(list[i]); st.textContent = ms(own[i]); const f = list[i] / own[i]; x.textContent = `${f < 10 ? f.toFixed(1) : Math.round(f).toLocaleString('en')} times faster`; };
});
const showSize = () => { const i = +$('#size').value, t = SIZES[i].toLocaleString('en'); $('#size-out').textContent = t; $('#size').setAttribute('aria-valuetext', t + ' records'); rows.forEach((f) => f(i)); };
$('#size').addEventListener('input', showSize); showSize();

/* ---------- Screens by role (from Screen.java) ---------- */
const ROLES = { Receptionist: 'dashboard reception billing directory profile', Doctor: 'dashboard triage doctor directory profile', Nurse: 'dashboard triage nurse directory profile', Pharmacist: 'dashboard pharmacy profile', 'Lab technician': 'dashboard lab profile', Administrator: 'dashboard reception triage nurse lab pharmacy billing directory queries admin profile' };
const SCREENS = { dashboard: ['Dashboard', 'The day at a glance: appointments, rooms and items that need attention.'], reception: ['Reception', 'Register patients and book appointments. The next free time of a doctor is suggested.'], triage: ['Emergency Triage', 'The heap from the Emergency department above, in daily use.'], doctor: ['My Patients', 'A doctor sees their own patients, writes notes and prescribes.'], nurse: ['Wards & Rooms', 'Free and occupied rooms by floor, and the shortest way to each.'], lab: ['Laboratory', 'Test requests and their results.'], pharmacy: ['Pharmacy', 'Stock, and prescriptions that wait to be dispensed.'], billing: ['Billing', 'Invoices, payments and what is still open.'], directory: ['Staff Directory', 'Who works here and how to reach them.'], queries: ['Reports & SQL', 'Ready reports with the SQL behind them.'], admin: ['Administration', 'Accounts, backups, the audit log and the security monitor.'], profile: ['My Profile', 'Change the password and turn on two-step sign-in.'] };
const pressed = (group, b) => $$('button', group).forEach((x) => x.setAttribute('aria-pressed', x === b));
let role = 'Nurse';
function openScreen(k) {
  $('#shot').src = `media/screenshots/${k}.png`; $('#shot').alt = `${SCREENS[k][0]} screen`; $('#shot-cap').textContent = SCREENS[k][1]; $('#shot-btn').dataset.full = `media/screenshots/${k}.png`;
  pressed($('#screens'), $(`#screens [data-k=${k}]`));
}
for (const k in SCREENS) $('#screens').append(el('li', {}, Object.assign(el('button', { type: 'button', textContent: SCREENS[k][0], onclick: () => openScreen(k) }))));
$$('#screens button').forEach((b, i) => { b.dataset.k = Object.keys(SCREENS)[i]; });
function setRole(r) {
  role = r; const ok = ROLES[r].split(' ');
  $$('#screens button').forEach((b) => { b.disabled = !ok.includes(b.dataset.k); b.title = b.disabled ? `Closed for this role: ${r}` : ''; });
  $$('#roles button').forEach((b) => b.setAttribute('aria-pressed', b.textContent === r));
  openScreen(ok[1]);
}
for (const r in ROLES) $('#roles').append(el('button', { type: 'button', textContent: r, onclick: () => setRole(r) }));
setRole(role);

/* ---------- Network ---------- */
const HOSTS = { 'Recep-PC1': [1, 10], 'Pharm-PC': [1, 20], 'Clinic-PC1': [1, 30], 'ER-PC': [1, 30], 'Doctor-Tab1': [1, 80], 'Lab-PC': [2, 40], 'Ward-PC1': [2, 50], 'Nurse-LT': [2, 85], 'Admin-PC': [3, 60], 'OR-PC1': [3, 65], 'Surgeon-Tab': [3, 90] };
const LAP = { 'Doctor-Tab1': 'LAP2', 'Nurse-LT': 'LAP6', 'Surgeon-Tab': 'LAP9' };
for (const h in HOSTS) $('#host').append(new Option(`${h}, floor ${HOSTS[h][0]}`, h));
const TASKS = {
  db3306: { dev: 'HMS-DB', floor: 1, vlan: 70, ok: 'Connected. The access list lets hospital addresses reach MySQL on port 3306.' },
  db80: { dev: 'HMS-DB', floor: 1, vlan: 70, stop: true, ok: 'Blocked at router R1. The access list allows only MySQL and ping to this server.' },
  dbping: { dev: 'HMS-DB', floor: 1, vlan: 70, ok: 'The server replies. Ping is allowed, so faults are easy to find.' },
  prn: { dev: 'Lab-PRN', floor: 2, vlan: 40, ok: 'The printer replies.' },
  net: { dev: 'Internet', floor: 0, ok: 'The address replies. Router R4 replaces the private address with the one public address of the hospital.' } };
function trace() {
  const h = $('#host').value, [f, vlan] = HOSTS[h], t = TASKS[$('#task').value], hops = [[h, `VLAN ${vlan}`]];
  if (LAP[h]) hops.push([LAP[h], 'Access point', 'Wi-Fi']);
  hops.push(['S' + f, 'Switch']);
  const same = t.vlan === vlan;
  let routers = 0;
  if (!same) {
    const end = t.floor || 1; let r = f; const add = (n, via) => { routers++; hops.push(['R' + n, 'Router', via, 'router']); };
    add(r); while (r !== end) { const n = r < end ? r + 1 : r - 1; add(n, r + n === 5 ? 'RIPv2' : 'OSPF'); r = n; }
    if (!t.floor) add(4, 'OSPF'); else hops.push(['S' + end, 'Switch']);
  }
  if (t.stop) { hops.pop(); hops.push([t.dev, 'Not reached', '', 'stop cut']); } else hops.push([t.dev, t.vlan ? `VLAN ${t.vlan}` : '203.0.113.1']);
  $('#hops').replaceChildren(...hops.map(([n, s, via, c], i) => { const li = el('li', { className: c || '' }); if (i) li.append(el('span', { className: 'link' }, ...(via ? [el('span', { textContent: via })] : []))); li.append(el('span', { className: 'dev' }, n, el('small', { textContent: s }))); return li; }));
  say('#net-msg', t.ok + (same ? ' Both are in the same network, so no router is needed.' : t.stop ? '' : ` The packet passes ${routers} router${routers > 1 ? 's' : ''}.`));
}
$('#host').value = 'Admin-PC'; $('#host').onchange = $('#task').onchange = trace; trace();

/* ---------- Security findings (short form of SECURITY_REVIEW.md) ---------- */
const OPEN = [
  ['High', 'Roles are checked in the program, not in the database', 'Needs a server between the program and the database.'],
  ['High', 'The limited database account is ready but not switched on', 'The database administrator runs one script.'],
  ['Medium', 'Two-step keys are encrypted only where a secret key is set', 'Whoever installs HMS sets the key.'],
  ['Medium', 'A database administrator can still remove the audit protection', 'Needs a copy of the log on a second system.'],
  ['Low', 'The check for common passwords uses a short list', 'Add a published list.']];
const FIXED = [
  ['High', 'Demo accounts kept known passwords', 'The first sign-in now asks for a new password.'],
  ['High', 'The certificate of the database server was not checked', 'A server on another computer must prove its identity.'],
  ['High', 'A stored program could run when an attachment was opened', 'Only pictures, sounds and PDF, checked by content.'],
  ['High', 'Backups were readable by anyone', 'Encrypted with AES-256-GCM. Changed files are refused.'],
  ['Medium', 'Password hashing used 120,000 rounds', '600,000 rounds, and older hashes are renewed at sign-in.'],
  ['Medium', 'Two-step keys were stored as plain text', 'Encrypted with a key kept outside the database.'],
  ['Medium', 'The audit log could be changed', 'Changing and deleting entries is refused.'],
  ['Medium', 'HTML in medical notes was not cleaned', 'Only basic formatting is kept.'],
  ['Medium', 'Common passwords were accepted', 'Common words with numbers and the own username are refused.'],
  ['Medium', 'No limit on password attempts in My Profile', 'The same limit as the sign-in screen.'],
  ['Medium', 'Names from the database could be drawn as HTML', 'Shown as plain text.'],
  ['Low', 'Messages revealed which usernames exist', 'One message for every failed sign-in.'],
  ['Low', 'A locked account stayed locked until an administrator opened it', 'The lock ends after 15 minutes.'],
  ['Low', 'Database errors were shown to the user', 'A general message. Details go to a log file.'],
  ['Low', 'A failed audit entry went unnoticed', 'Sign-in, exports and backups stop when they cannot be logged.']];
function findings(list, b) {
  pressed($('#sec-filter'), b);
  $('#findings').replaceChildren(...list.map(([s, what, fix]) => el('div', { className: 'finding' }, el('span', { className: 'sev ' + s, textContent: s }), el('strong', { textContent: what }), el('p', { textContent: fix }))));
  say('#sec-count', `${list.length} points shown`);
}
[[`Still open (${OPEN.length})`, OPEN], [`Fixed (${FIXED.length})`, FIXED]].forEach(([t, l]) => { const b = el('button', { type: 'button', textContent: t }); b.onclick = () => findings(l, b); $('#sec-filter').append(b); });
findings(FIXED, $('#sec-filter').lastChild);

/* ---------- Building ---------- */
$('#load3d').onclick = () => { const f = el('iframe', { src: 'diagrams/building/3d/', title: 'Interactive 3D model of the hospital' }); $('#model').replaceChildren(f); f.focus(); };
const SHEETS = { Architectural: ['architectural', { 'Floor 1': 'A-01_floor_1_plan', 'Floor 2': 'A-02_floor_2_plan', 'Floor 3': 'A-03_floor_3_plan', 'Elevation and section': 'A-04_south_elevation_and_section' }],
  Structural: ['structural', { Foundations: 'S-01_foundation_plan', 'Floor framing': 'S-02_floor_framing_floors_2_3_and_roof' }],
  Electrical: ['electrical', { 'Floor 1': 'E-01_floor_1_lighting_and_power', 'Floor 2': 'E-02_floor_2_lighting_and_power', 'Floor 3': 'E-03_floor_3_lighting_and_power' }],
  Mechanical: ['mechanical', { 'Floor 1': 'M-01_floor_1_air_conditioning_water_and_gases', 'Floor 2': 'M-02_floor_2_air_conditioning_water_and_gases', 'Floor 3': 'M-03_floor_3_air_conditioning_water_and_gases' }],
  Civil: ['civil', { 'Site, levels and drainage': 'C-01_site_plan_levels_and_drainage' }],
  Network: ['network', { 'Floor 1': 'N-01_floor_1_network_plan', 'Floor 2': 'N-02_floor_2_network_plan', 'Floor 3': 'N-03_floor_3_network_plan' }] };
const opener = (text, src, title) => el('button', { type: 'button', className: 'linkish', textContent: text, ariaLabel: title, onclick: () => view(src, title) });
for (const g in SHEETS) { const [dir, s] = SHEETS[g]; $('#sheets').append(el('div', { className: 'group' }, el('b', { textContent: g }), el('div', {}, ...Object.keys(s).map((t) => opener(t, `diagrams/building/${dir}/${s[t]}.svg`, `${g}: ${t}`))))); }

/* ---------- Diagrams and viewer ---------- */
[['Use cases', 'analysis/use_case_diagram'], ['Context', 'analysis/context_diagram'], ['Data flow', 'analysis/dfd_level1'], ['Booking process', 'analysis/bpmn1_appointment'], ['Billing process', 'analysis/bpmn2_dispense_billing'], ['Classes', 'uml/class_hierarchy']]
  .forEach(([t, f]) => $('#diagrams').append(el('li', {}, opener(t, `diagrams/${f}.png`, t))));
const viewer = $('#viewer'), vbody = $('.viewer-body');
function view(src, title) { $('#viewer-img').src = src; $('#viewer-img').alt = title; $('#viewer-title').textContent = title; full(false); viewer.showModal(); }
function full(on) { vbody.classList.toggle('full', on); $('#viewer-size').textContent = on ? 'Fit to window' : 'Enlarge'; }
$$('.zoom').forEach((b) => b.addEventListener('click', () => view(b.dataset.full, $('img', b).alt)));
$('#viewer-size').onclick = () => full(!vbody.classList.contains('full'));
$('#viewer-close').onclick = () => viewer.close();
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => $('#viewer-img').removeAttribute('src'));
drawLines();
