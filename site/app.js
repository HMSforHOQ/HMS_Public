'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = (tag, attrs = {}, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
const icon = (k) => { const s = svg('svg', { class: 'ic', 'aria-hidden': 'true' }); s.append(svg('use', { href: '#i-' + k })); return s; };
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();

/* ---------- Floor lines: from each directory row, down the left side, to its department ---------- */
const links = $$('.directory a'), rtl = document.documentElement.dir === 'rtl';      // Arabic: the lines are drawn as in English, and the style sheet mirrors them
$$('[data-line]').forEach((e) => e.style.setProperty('--c', `var(--${e.dataset.line})`));
function drawLines() {
  const box = $('#lines'), page = $('#page').getBoundingClientRect();
  const near = (b) => rtl ? page.right - b.right : b.left - page.left;
  box.replaceChildren(); lines = [];
  if (innerWidth <= 900) return;
  const n = links.length, pitch = 11, x0 = 30, lane = (i) => x0 + i * pitch, r = 14;
  const y = links.map((a) => { const b = a.getBoundingClientRect(); return b.top + b.height / 2 - page.top; });
  const ends = links.map((a) => { const b = $('#' + a.dataset.line + ' h2').getBoundingClientRect(); return { x: near(b) - 18, y: b.top + b.height / 2 - page.top }; });
  const start = near(links[0].getBoundingClientRect()) + 8;
  links.forEach((a, i) => {
    const x = lane(i), e = ends[i];
    // Gaps where this line passes over lines that already turned off
    for (let j = 0; j < i; j++) box.append(svg('path', { d: `M${x} ${ends[j].y - 9}V${ends[j].y + 9}`, stroke: css('surface'), style: 'stroke-width:12' }));
    const p = svg('path', { class: 'line', 'data-line': a.dataset.line, stroke: css(a.dataset.line),
      d: `M${start} ${y[i]}H${x + r}Q${x} ${y[i]} ${x} ${y[i] + r}V${e.y - r}Q${x} ${e.y} ${x + r} ${e.y}H${e.x}` });
    box.append(p); lines.push({ p, y0: y[i], y1: e.y, side: start - x, len: p.getTotalLength() });
  });
}
links.forEach((a) => {
  const pick = (on) => { $('#lines').classList.toggle('pick', on); $$('#lines .line').forEach((p) => p.classList.toggle('on', p.dataset.line === a.dataset.line)); };
  a.addEventListener('pointerenter', () => pick(true)); a.addEventListener('pointerleave', () => pick(false));
  a.addEventListener('focus', () => pick(true)); a.addEventListener('blur', () => pick(false));
});
/* The lines grow with the scroll: each one reaches its department as you do. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lines = [];
function growLines() {
  if (calm || !lines.length) return;
  const reach = innerHeight * .72 - $('#page').getBoundingClientRect().top;
  for (const l of lines) {
    const len = reach < l.y0 ? 0 : Math.min(l.side, (reach - l.y0) * 3) + Math.max(0, Math.min(l.y1, reach) - l.y0 - l.side / 3) + Math.max(0, reach - l.y1) * 3;
    l.p.style.strokeDasharray = len >= l.len ? 'none' : `${Math.max(0, len)} 99999`;
  }
}
const relayout = () => { drawLines(); growLines(); };
new ResizeObserver(relayout).observe($('#page'));
if (document.fonts) document.fonts.ready.then(relayout);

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
  say('#triage-msg', `${p.what}: place ${[...queue.a].sort(before).indexOf(p) + 1} in the queue, ${times(queue.steps)}.` + (queue.a.length >= MAX ? ' Full: call a patient first.' : ''));
});
$('#call').addEventListener('click', () => {
  const n = queue.a.length, p = queue.removeMin(); called.push(p); drawQueue();
  say('#triage-msg', `Now calling: ${p.what}. ` + (n > 1 ? `Next one ready after ${times(queue.steps)}.` : 'The queue is empty.'));
});
$('#undo').addEventListener('click', () => { const p = called.pop(); queue.insert(p); drawQueue(); say('#triage-msg', `${p.what} is back in the same place.`); });
const FIRST = [3, 4, 2, 5, 3, 4, 2, 3], hello = () => say('#triage-msg', 'Add a level 1 patient and watch.');
FIRST.forEach((l) => queue.insert(newPatient(l))); drawQueue(); hello();

/* ---------- Shortest way ---------- */
const PLACES = { 'Elevator F3': [330, 70], 'C-301': [470, 70], 'C-302': [580, 70], 'C-303': [690, 70], 'C-304': [800, 70], 'Stairs F3': [905, 70],
  Laboratory: [190, 190], 'Elevator F2': [330, 190], 'B-201': [470, 190], 'B-202': [580, 190], 'B-203': [690, 190], 'B-204': [800, 190], 'Stairs F2': [905, 190],
  'Main entrance': [70, 305], Reception: [200, 305], 'Elevator F1': [330, 305], 'A-104': [470, 305], 'A-103': [580, 305], 'A-102': [690, 305], 'A-101': [800, 305], Pharmacy: [200, 383], Emergency: [580, 383] };
const EDGES = [['Main entrance', 'Reception', 15], ['Reception', 'Emergency', 40], ['Reception', 'Elevator F1', 25], ['Reception', 'Pharmacy', 22], ['Emergency', 'A-101', 30], ['Emergency', 'Elevator F1', 35], ['A-101', 'A-102', 8], ['A-102', 'A-103', 8], ['A-103', 'A-104', 8], ['A-104', 'Elevator F1', 12], ['Elevator F1', 'Elevator F2', 10], ['Elevator F2', 'Elevator F3', 10], ['Elevator F2', 'Laboratory', 18], ['Elevator F2', 'B-201', 14], ['B-201', 'B-202', 8], ['B-202', 'B-203', 10], ['B-203', 'B-204', 10], ['B-204', 'Stairs F2', 6], ['Stairs F2', 'Stairs F3', 14], ['Stairs F3', 'C-304', 6], ['Elevator F3', 'C-301', 16], ['C-301', 'C-302', 10], ['C-302', 'C-303', 10], ['C-303', 'C-304', 8]];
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
  say('#route-msg', a === b ? 'You are here' : `${r.metres} metres`);
}
$('#from').value = 'Emergency'; $('#to').value = 'C-304';
$('#from').onchange = $('#to').onchange = route;
$('#swap').onclick = () => { const f = $('#from').value; $('#from').value = $('#to').value; $('#to').value = f; route(); };
route();

/* ---------- Benchmark (microseconds for 1,000 operations) ---------- */
const SIZES = [1000, 2000, 4000, 8000, 16000, 32000];
const BENCH = [
  ['Most urgent patient', 'pulse', 'Heap', [1811.1, 3842.3, 7175.6, 16401.7, 33144.7, 85755.1], [227.3, 248.1, 378.1, 362.7, 429.3, 439.2]],
  ['Next appointment', 'calendar', 'AVL tree', [4076.8, 9405.7, 19229.6, 39314.2, 91633.2, 195312.1], [149.5, 165.6, 283.8, 250.9, 245.1, 225.6]],
  ['Find a record', 'key', 'Hash table', [472.5, 1043.2, 1858, 3740.5, 12023.5, 45879.6], [65.3, 67.8, 63.8, 66.3, 68.9, 41.6]],
  ['Search by name', 'search', 'Trie', [3800.6, 8090.3, 19726.1, 72509.1, 177271.6, 264856.6], [1514.1, 915, 928.4, 1014.4, 1037.2, 780.7]]];
const ms = (us) => (us / 1000).toFixed(us < 10000 ? 2 : 1) + ' ms';
const rows = BENCH.map(([task, pic, name, list, own]) => {
  const l = el('i'), s = el('i', { className: 's' }), lt = el('span'), st = el('span'), x = el('span', { className: 'x' });
  const m = el('div', { className: 'meter' }, el('span', { textContent: 'List' }), el('div', {}, l, lt), el('span', { textContent: name }), el('div', {}, s, st, x));
  $('#bench').append(el('div', { className: 'test' }, el('h3', {}, icon(pic), task), m));
  return (i) => { const w = (v) => `calc((100% - 80px) * ${v / list[5]})`; l.style.width = w(list[i]); s.style.width = w(own[i]); lt.textContent = ms(list[i]); st.textContent = ms(own[i]); const f = list[i] / own[i]; x.textContent = `${f < 10 ? f.toFixed(1) : Math.round(f).toLocaleString('en')}\u00d7 faster`; };
});
const showSize = () => { const i = +$('#size').value, t = SIZES[i].toLocaleString('en'); $('#size-out').textContent = t; $('#size').setAttribute('aria-valuetext', t + ' records'); rows.forEach((f) => f(i)); };
$('#size').addEventListener('input', showSize); showSize();

/* ---------- Screens by role (from Screen.java) ---------- */
const ROLES = { Receptionist: 'dashboard reception billing directory profile', Doctor: 'dashboard triage doctor directory profile', Nurse: 'dashboard triage nurse directory profile', Pharmacist: 'dashboard pharmacy profile', 'Lab technician': 'dashboard lab profile', Administrator: 'dashboard reception triage nurse lab pharmacy billing directory queries admin profile' };
const SCREENS = { dashboard: ['Dashboard', 'The day at a glance'], reception: ['Reception', 'Register patients and book appointments'], triage: ['Emergency Triage', 'The queue from Emergency, in daily use'], doctor: ['My Patients', 'Notes and prescriptions'], nurse: ['Wards & Rooms', 'Free rooms, and the way to each'], lab: ['Laboratory', 'Test requests and results'], pharmacy: ['Pharmacy', 'Stock and prescriptions'], billing: ['Billing', 'Invoices and payments'], directory: ['Staff Directory', 'Who works here'], queries: ['Reports & SQL', 'Ready reports with their SQL'], admin: ['Administration', 'Accounts, backups and audit log'], profile: ['My Profile', 'Password and two-step sign-in'] };
const SCREEN_ICON = { dashboard: 'grid', reception: 'calendar', triage: 'pulse', doctor: 'steth', nurse: 'bed', lab: 'flask', pharmacy: 'pill', billing: 'receipt', directory: 'users', queries: 'db', admin: 'sliders', profile: 'user' };
const ROLE_ICON = { Receptionist: 'headset', Doctor: 'steth', Nurse: 'cross', Pharmacist: 'pill', 'Lab technician': 'flask', Administrator: 'sliders' };
const pressed = (group, b) => $$('button', group).forEach((x) => x.setAttribute('aria-pressed', x === b));
let role = 'Nurse';
function openScreen(k) {
  $('#shot').src = `media/screenshots/${k}.png`; $('#shot').alt = `${SCREENS[k][0]} screen`; $('#shot-cap').textContent = SCREENS[k][1]; $('#shot-btn').dataset.full = `media/screenshots/${k}.png`;
  pressed($('#screens'), $(`#screens [data-k=${k}]`));
}
for (const k in SCREENS) $('#screens').append(el('li', {}, el('button', { type: 'button', onclick: () => openScreen(k) }, icon(SCREEN_ICON[k]), SCREENS[k][0])));
$$('#screens button').forEach((b, i) => { b.dataset.k = Object.keys(SCREENS)[i]; });
function setRole(r) {
  role = r; const ok = ROLES[r].split(' ');
  $$('#screens button').forEach((b) => { b.disabled = !ok.includes(b.dataset.k); b.title = b.disabled ? `Closed for this role: ${r}` : ''; $('.shut', b)?.remove(); if (b.disabled) { const s = icon('lock'); s.classList.add('shut'); b.append(s); } });
  pressed($('#roles'), $(`#roles [data-role="${r}"]`));
  openScreen(ok[1]);
}
for (const r in ROLES) { const b = el('button', { type: 'button', onclick: () => setRole(r) }, icon(ROLE_ICON[r]), r); b.dataset.role = r; $('#roles').append(b); }
setRole(role);

/* ---------- Network ---------- */
const HOSTS = { 'Recep-PC1': [1, 10], 'Pharm-PC': [1, 20], 'Clinic-PC1': [1, 30], 'ER-PC': [1, 30], 'Doctor-Tab1': [1, 80], 'Lab-PC': [2, 40], 'Ward-PC1': [2, 50], 'Nurse-LT': [2, 85], 'Admin-PC': [3, 60], 'OR-PC1': [3, 65], 'Surgeon-Tab': [3, 90] };
const LAP = { 'Doctor-Tab1': 'LAP2', 'Nurse-LT': 'LAP6', 'Surgeon-Tab': 'LAP9' };
for (const h in HOSTS) $('#host').append(new Option(`${h}, floor ${HOSTS[h][0]}`, h));
const TASKS = {
  db3306: { dev: 'HMS-DB', floor: 1, vlan: 70, ok: 'Connected.' },
  db80: { dev: 'HMS-DB', floor: 1, vlan: 70, stop: true, ok: 'Blocked at router R1.' },
  dbping: { dev: 'HMS-DB', floor: 1, vlan: 70, ok: 'The server replies.' },
  prn: { dev: 'Lab-PRN', floor: 2, vlan: 40, ok: 'The printer replies.' },
  net: { dev: 'Internet', floor: 0, ok: 'The address replies through router R4.' } };
const devIcon = (n, s) => s === 'Router' ? 'router' : s === 'Switch' ? 'switch' : s === 'Access point' ? 'wifi' : n === 'HMS-DB' ? 'db' : n === 'Lab-PRN' ? 'printer' : n === 'Internet' ? 'globe' : 'monitor';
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
  $('#hops').replaceChildren(...hops.map(([n, s, via, c], i) => { const li = el('li', { className: c || '' }); li.style.setProperty('--i', i); if (i) li.append(el('span', { className: 'link' }, ...(via ? [el('span', { textContent: via })] : []))); li.append(el('span', { className: 'dev' }, icon(devIcon(n, s)), n, el('small', { textContent: s }))); return li; }));
  say('#net-msg', t.ok + (same ? ' Same network, no router needed.' : t.stop ? '' : ` ${routers} router${routers > 1 ? 's' : ''} on the way.`));
  $('#net-msg').prepend(icon(t.stop ? 'x' : 'check')); $('#net-msg').classList.toggle('no', !!t.stop);
}
$('#host').value = 'Admin-PC'; $('#host').onchange = $('#task').onchange = trace; trace();

/* ---------- Security findings (short form of SECURITY_REVIEW.md) ---------- */
const OPEN = [
  ['High', 'users', 'Roles', 'Roles are checked in the program, not in the database.', 'Needs a server between the two.'],
  ['High', 'db', 'Database account', 'The limited account is ready but not switched on.', 'The administrator runs one script.'],
  ['Medium', 'key', 'Two-step keys', 'Encrypted only where a secret key is set.', 'Whoever installs HMS sets it.'],
  ['Medium', 'list', 'Audit log', 'A database administrator can remove its protection.', 'Needs a copy on a second system.'],
  ['Low', 'lock', 'Common passwords', 'The check uses a short list.', 'Add a published list.']];
const FIXED = [
  ['High', 'user', 'Demo accounts', 'They kept known passwords.', 'The first sign-in asks for a new one.'],
  ['High', 'server', 'Server identity', 'The database certificate was not checked.', 'A server on another computer must prove its identity.'],
  ['High', 'clip', 'Attachments', 'A stored program could run when opened.', 'Only pictures, sounds and PDF, checked by content.'],
  ['High', 'file', 'Backups', 'Anyone could read them.', 'Encrypted with AES-256-GCM. Changed files are refused.'],
  ['Medium', 'lock', 'Password hashing', 'Used 120,000 rounds.', 'Now 600,000, and older hashes are renewed at sign-in.'],
  ['Medium', 'key', 'Two-step keys', 'Stored as plain text.', 'Encrypted with a key kept outside the database.'],
  ['Medium', 'list', 'Audit log', 'Entries could be changed.', 'Changing and deleting are refused.'],
  ['Medium', 'code', 'Medical notes', 'HTML was not cleaned.', 'Only basic formatting is kept.'],
  ['Medium', 'x', 'Common passwords', 'They were accepted.', 'Common words with numbers and the own username are refused.'],
  ['Medium', 'undo', 'Password attempts', 'No limit in My Profile.', 'The same limit as the sign-in screen.'],
  ['Medium', 'users', 'Names', 'Could be drawn as HTML.', 'Shown as plain text.'],
  ['Low', 'search', 'Usernames', 'Messages revealed which ones exist.', 'One message for every failed sign-in.'],
  ['Low', 'unlock', 'Locked accounts', 'Stayed locked until an administrator opened them.', 'The lock ends after 15 minutes.'],
  ['Low', 'db', 'Database errors', 'Were shown to the user.', 'A general message. Details go to a log file.'],
  ['Low', 'bell', 'Failed audit entries', 'Went unnoticed.', 'Sign-in, exports and backups stop when they cannot be logged.']];
function findings(list, b) {
  pressed($('#sec-filter'), b); let i = 0;
  $('#findings').replaceChildren(...['High', 'Medium', 'Low'].map((s) => el('div', { className: 'group' }, el('span', { className: 'sev ' + s, textContent: s }), el('div', { className: 'points' }, ...list.filter((p) => p[0] === s).map((p) => {
    const c = el('button', { type: 'button', className: 'finding', onclick: () => pickPoint(p, c, list) }, icon(p[1]), p[2]); c.style.setProperty('--i', i++); return c; })))));
  pickPoint(list[0], $('.finding'), list);
}
function pickPoint(p, b, list) { pressed($('#findings'), b); $('#sec-msg').replaceChildren(p[3] + ' ', el('span', {}, icon(list === FIXED ? 'check' : 'unlock'), p[4])); }
[['Fixed', 'check', FIXED], ['Still open', 'unlock', OPEN]].forEach(([t, k, l]) => { const b = el('button', { type: 'button' }, icon(k), `${t} (${l.length})`); b.onclick = () => findings(l, b); $('#sec-filter').append(b); });
findings(FIXED, $('#sec-filter').firstChild);

/* ---------- 3D frames ---------- */
// A frame starts by itself shortly before it comes into view. The picture stays until it is ready, and messages wait for it.
const frames = {};
function frame(id, title, src, margin) {
  const box = $('#' + id), f = frames[id] = { box, later: [] };
  const start = () => { f.el = el('iframe', { src: src(), title }); f.el.onload = () => { f.ready = true; $('img', box)?.remove(); f.later.splice(0).forEach((d) => tell(id, d)); }; box.append(f.el); };
  if ('IntersectionObserver' in window) new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: margin + 'px 0px' }).observe(box); else start();
}
function tell(id, data) { const f = frames[id]; if (f.ready) f.el.contentWindow.postMessage(data, '*'); else f.later.push(data); }
const goTo = (target) => $(target).scrollIntoView({ behavior: calm ? 'instant' : 'smooth' });
addEventListener('message', (e) => {
  const id = Object.keys(frames).find((k) => frames[k].el?.contentWindow === e.source), d = e.data; if (!id || !d) return;
  if (typeof d.sheet === 'string') { for (const g in SHEETS) for (const [t, f] of Object.entries(SHEETS[g][1])) if (f.startsWith(d.sheet + '_')) view(sheetPath(g, f), `${g}: ${t}`); }      // "Open sheet" on a part
  if (typeof d.lab === 'string' && Object.hasOwn(MODELS, d.lab)) { pickModel(d.lab); goTo('#watering'); }      // a room with a monitor, or a card of the control room
  if (id === 'control' && d.height > 0) frames.control.box.style.height = Math.min(d.height, 4000) + 'px';
});

/* ---------- Building ---------- */
frame('model', 'Interactive 3D model of the hospital', () => 'diagrams/building/3d/?embed', 900);
const SHEETS = { Architectural: ['architectural', { Cover: 'A-00_cover_and_list_of_sheets', 'Floor 1': 'A-01_floor_1_plan', 'Floor 2': 'A-02_floor_2_plan', 'Floor 3': 'A-03_floor_3_plan', 'Elevation and section': 'A-04_south_elevation_and_section', Roof: 'A-05_roof_plan', 'Wall and ceiling': 'A-06_wall_section_and_ceiling_space', 'Window screens': 'A-07_screens_on_the_sunny_sides', 'Courtyard garden': 'A-08_courtyard_garden', Climate: 'A-09_climate_heat_humidity_wind_and_sound' }],
  Ways: ['routes', { 'Floor 1': 'R-01_floor_1_ways_of_people_and_goods', 'Floor 2': 'R-02_floor_2_ways_of_people_and_goods', 'Floor 3': 'R-03_floor_3_ways_of_people_and_goods' }],
  Structural: ['structural', { Foundations: 'S-01_foundation_plan', 'Floor framing': 'S-02_floor_framing_floors_2_3_and_roof' }],
  Electrical: ['electrical', { 'Floor 1': 'E-01_floor_1_lighting_and_power', 'Floor 2': 'E-02_floor_2_lighting_and_power', 'Floor 3': 'E-03_floor_3_lighting_and_power', 'Single line': 'E-04_electrical_single_line_diagram', 'Solar power': 'E-05_solar_power', 'Solar glass': 'E-06_glass_with_solar_cells' }],
  Mechanical: ['mechanical', { 'Floor 1': 'M-01_floor_1_air_conditioning_water_and_gases', 'Floor 2': 'M-02_floor_2_air_conditioning_water_and_gases', 'Floor 3': 'M-03_floor_3_air_conditioning_water_and_gases', 'Medical gas': 'M-04_medical_gas_diagram' }],
  Civil: ['civil', { 'Site, levels and drainage': 'C-01_site_plan_levels_and_drainage' }],
  Network: ['network', { 'Floor 1': 'N-01_floor_1_network_plan', 'Floor 2': 'N-02_floor_2_network_plan', 'Floor 3': 'N-03_floor_3_network_plan', Riser: 'N-04_network_riser_diagram' }],
  Fire: ['fire', { 'Floor 1': 'F-01_floor_1_fire_plan', 'Floor 2': 'F-02_floor_2_fire_plan', 'Floor 3': 'F-03_floor_3_fire_plan' }] };
const SHEET_ICON = { Architectural: 'plan', Ways: 'route', Structural: 'columns', Electrical: 'bolt', Mechanical: 'wind', Civil: 'hill', Network: 'net', Fire: 'flame' };
// The second model shows the systems inside the walls. The buttons choose the system for the model and for the sheets below it.
let system = 'Mechanical';
const sheetPath = (g, file) => `diagrams/building/${SHEETS[g][0]}/${file}.svg`;
function pickSystem(g) {
  system = g; const id = SHEETS[g][0], list = SHEETS[g][1]; pressed($('#system-pick'), [...$('#system-pick').children].find((b) => b.dataset.system === g));
  $('#sheets').replaceChildren(...Object.keys(list).map((t) => el('button', { type: 'button', className: 'sheet', onclick: () => view(sheetPath(g, list[t]), `${g}: ${t}`) }, el('img', { src: `diagrams/building/thumbs/${list[t].slice(0, 4)}.webp`, width: 720, height: 509, loading: 'lazy', alt: '' }), el('span', {}, el('b', {}, list[t].slice(0, 4)), t))));
  $('#inside-full').href = `diagrams/building/systems/?system=${id}`; if (frames.inside.ready) tell('inside', { system: id });
}
for (const g in SHEETS) { const b = el('button', { type: 'button', onclick: () => pickSystem(g) }, icon(SHEET_ICON[g]), g); b.dataset.system = g; $('#system-pick').append(b); }
frame('inside', 'Interactive 3D model of the systems inside the building', () => `diagrams/building/systems/?embed&system=${SHEETS[system][0]}`, 500);

/* ---------- Robots ---------- */
frame('team', 'Interactive 3D simulation of the hospital robots', () => 'diagrams/robots/?embed', 300);
$$('#robot-send button').forEach((b) => { b.onclick = () => tell('team', { send: b.dataset.send }); });

/* ---------- Arduino models ---------- */
// The 3D lab starts when the visitor comes near it. The buttons change the project inside it.
const MODELS = {
  water: 'Measures the tank and the flow. Closes the valve when water is lost.', energy: 'Measures current and power at 12 V. Switches off the less important loads first.',
  gases: 'Watches the line pressure. Changes to the full bank of cylinders.', fridge: 'Watches the temperature, 2 to 8 °C, and the door. Remembers when medicine must be checked.',
  nurse_call: 'Two beds and a bathroom cord. Gets louder when nobody comes.', watering: 'Waters one plant when its soil is dry. Stops the pump when something is wrong.',
};
const MODEL_ROOM = { water: 'K12', energy: 'F1-ELE', gases: 'C-301', fridge: 'F1-PHA', nurse_call: 'B-203A', watering: 'F3-TER' };      // as in tools/arduino/status.js
let model = 'water';
function pickModel(m) {
  model = m; pressed($('#model-pick'), $(`#model-pick [data-model=${m}]`)); $('#model-say').textContent = MODELS[m]; if (frames.lab.ready) tell('lab', { model });
  $('#model-try').href = 'arduino/?model=' + m; $('#model-wiring').href = `arduino/${m}/wiring.svg`; $('#model-code').href = `https://github.com/HMSforHOQ/HMS_Public/tree/main/arduino/${m}`;
}
frame('lab', 'Arduino models in 3D with the real program', () => 'arduino/?embed&model=' + model, 300);
$$('#model-pick button').forEach((b) => { b.onclick = () => pickModel(b.dataset.model); });
$('#model-room').onclick = () => { tell('model', { room: MODEL_ROOM[model] }); goTo('#model'); };
frame('control', 'Control room of the six Arduino models', () => 'arduino/control.html?embed', 300);

/* ---------- Diagrams and viewer ---------- */
// A card shows one part of the diagram up close: [name, what it shows, icon, file, zoom, place]. On hover it moves back to the whole diagram, a click opens it.
[['Use cases', 'Who does what', 'users', 'analysis/use_case_diagram', 2.1, '4% 12%'], ['Context', 'What goes in and out', 'swap', 'analysis/context_diagram', 1.9, '50% 50%'], ['Data flow', 'Where the data is kept', 'db', 'analysis/dfd_level1', 2, '44% 20%'],
  ['Booking', 'From request to visit', 'calendar', 'analysis/bpmn1_appointment', 2.5, '16% 38%'], ['Billing', 'From prescription to payment', 'receipt', 'analysis/bpmn2_dispense_billing', 2.4, '10% 64%'], ['Classes', 'People in the code', 'code', 'uml/class_hierarchy', 2, '42% 30%']]
  .forEach(([t, note, ic, f, zoom, place]) => {
    const img = el('img', { src: `diagrams/thumbs/${f.split('/')[1]}.webp`, loading: 'lazy', alt: '' }); img.style.setProperty('--zoom', zoom); img.style.transformOrigin = place;
    $('#diagrams').append(el('li', {}, el('button', { type: 'button', className: 'chart', onclick: () => view(`diagrams/${f}.png`, t) }, el('span', { className: 'paper' }, img), icon(ic), el('b', {}, t), el('span', { className: 'what' }, note))));
  });
const viewer = $('#viewer'), vbody = $('.viewer-body');
function view(src, title) { $('#viewer-img').src = src; $('#viewer-img').alt = title; $('#viewer-title').textContent = title; full(false); viewer.showModal(); }
function full(on) { vbody.classList.toggle('full', on); $('#viewer-size span').textContent = on ? 'Fit to window' : 'Enlarge'; }
$$('.zoom').forEach((b) => b.addEventListener('click', () => view(b.dataset.full, $('img', b).alt)));
$('#viewer-size').onclick = () => full(!vbody.classList.contains('full'));
$('#viewer-close').onclick = () => viewer.close();
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => $('#viewer-img').removeAttribute('src'));
pickSystem(system);
relayout(); addEventListener('themechange', relayout);

/* ---------- Guided tour ---------- */
// [where, what to say, what to do there, seconds before it]. It goes on by itself, and stops as soon as the visitor does something else.
const STOPS = [
  ['#emergency', 'The most urgent patient is called first, not the first to arrive.', () => $('#call').click(), 4],
  ['#corridors', 'The program finds the shortest way through three floors.', () => { $('#from').value = 'Main entrance'; $('#to').value = 'C-303'; route(); }, 2],
  ['#reception', 'A doctor sees the patients. The other screens stay locked.', () => setRole('Doctor'), 2],
  ['#server-room', 'A forbidden request to the database server is stopped on the way.', () => { $('#task').value = 'db80'; trace(); }, 2],
  ['#model', 'This is the pharmacy. Its fridge has a monitor of its own.', () => tell('model', { room: 'F1-PHA' }), 2],
  ['#team', 'A robot takes medicine to a patient by itself.', () => tell('team', { send: 'medicine' }), 2],
  ['#lab', 'The pipe breaks. The Arduino notices it and closes the valve.', () => { pickModel('water'); tell('lab', { model: 'water', press: 'burst' }); }, 4],
  ['#control-room', 'All alarms of the hospital come together here.', () => tell('control', { break: 'gases' }), 4],
  ['footer', 'The whole project is open on GitHub. Look around as you like.', () => {}, 0]];
const tour = $('#tour'), tourTime = $('#tour-time'); let stop = -1, act;
function hold(on) { tour.classList.toggle('held', on); $('#tour-pause').textContent = on ? 'Continue' : 'Pause'; }
function visit(n) {
  clearTimeout(act); stop = n; const s = STOPS[n]; if (!s) { tour.hidden = true; stop = -1; return; }
  tour.hidden = false; hold(calm); $('#tour-at').textContent = `Stop ${n + 1} of ${STOPS.length}`; $('#tour-say').textContent = s[1]; $('#tour-back').disabled = !n; $('#tour-next').textContent = n === STOPS.length - 1 ? 'Finish' : 'Next';
  goTo(s[0]); act = setTimeout(s[2], s[3] * 1000); tourTime.style.animation = 'none'; void tourTime.offsetWidth; tourTime.style.animation = '';
}
tourTime.addEventListener('animationend', () => { if (stop < STOPS.length - 1) visit(stop + 1); });
$$('[data-tour]').forEach((b) => { b.onclick = () => { visit(0); $('#tour-next').focus({ preventScroll: true }); }; });
$('#tour-next').onclick = () => visit(stop + 1); $('#tour-back').onclick = () => visit(stop - 1); $('#tour-end').onclick = () => visit(-1); $('#tour-pause').onclick = () => hold(!tour.classList.contains('held'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && stop >= 0 && !viewer.open) visit(-1); });
['wheel', 'touchstart', 'pointerdown'].forEach((t) => addEventListener(t, (e) => { if (stop >= 0 && !tour.contains(e.target)) hold(true); }, { passive: true }));
addEventListener('blur', () => { if (stop >= 0 && document.activeElement?.tagName === 'IFRAME') hold(true); });      // a click inside a 3D frame

/* A link to a department (as from Exit in the 3D page) stays on it while pictures above still load, until the visitor moves. */
const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
if (goal && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  const hold = new ResizeObserver(() => goal.scrollIntoView({ behavior: 'instant' })), free = () => hold.disconnect();
  hold.observe($('#page')); addEventListener('load', () => { goal.scrollIntoView({ behavior: 'instant' }); setTimeout(free, 3000); });
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((e) => addEventListener(e, free, { once: true, passive: true }));
}

/* ---------- Moments: each plays once, when its department comes into view ---------- */
if (!calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('moving');
  const once = (target, share, fn) => new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: share }).observe(target);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  $$('main section > h2').forEach((h) => new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); h.classList.add('arrived'); } }, { rootMargin: '0px 0px -26% 0px' }).observe(h.parentElement.querySelector('.lead')));

  // Emergency: the patients arrive one after the other. Any button ends the scene.
  let touched = false; $('.triage-side').addEventListener('pointerdown', () => { touched = true; }, { capture: true }); $('.triage-side').addEventListener('keydown', () => { touched = true; }, { capture: true });
  const arriving = queue.a.slice().sort((p, q) => p.id - q.id); let left = arriving.slice();
  const finish = () => { left.splice(0).forEach((p) => queue.insert(p)); drawQueue(); hello(); };
  queue.a.length = 0; drawQueue(); say('#triage-msg', 'Patients are arriving.');
  ['pointerdown', 'keydown'].forEach((t) => $('.triage-side').addEventListener(t, () => { if (left.length) finish(); }));
  once($('#heap'), .35, async () => { while (left.length) { queue.insert(left.shift()); drawQueue(); await wait(300); } if (!touched) hello(); });

  // Corridors: the way is drawn from start to end.
  const draw = () => { const n = routePath.getTotalLength(); routePath.animate([{ strokeDasharray: `0 ${n + 20}` }, { strokeDasharray: `${n} ${n + 20}` }], { duration: Math.min(1800, 500 + n * 1.6), easing: 'ease-in-out' }); };
  routePath.style.visibility = 'hidden';
  once(map, .5, () => { routePath.style.visibility = ''; draw(); new MutationObserver(draw).observe(routePath, { attributes: true, attributeFilter: ['d'] }); });

  // Laboratory: records are added until the visitor takes the slider.
  const slider = $('#size'); let mine = false; ['pointerdown', 'keydown'].forEach((t) => slider.addEventListener(t, () => { mine = true; }));
  slider.value = 0; showSize();
  once($('#bench'), .4, async () => { for (let i = 1; i <= 5 && !mine; i++) { await wait(520); if (!mine) { slider.value = i; showSize(); } } });

  // Server room and security: play again on every change, first when seen.
  $('#hops').replaceChildren(); once($('#net-form'), 1, trace);
  $('#findings').style.minHeight = $('#findings').offsetHeight + 'px'; $('#findings').replaceChildren(); once($('#sec-filter'), 1, () => { findings(FIXED, $('#sec-filter').firstChild); $('#findings').style.minHeight = ''; });

  // Tied to the scroll: the application stands up from the desk, and the model opens to full width.
  const app = $('.app'), model = $('#model'); app.classList.add('tilt'); model.classList.add('open-up');
  const part = (e, from, to) => { const y = e.getBoundingClientRect().top / innerHeight; return Math.min(1, Math.max(0, (from - y) / (from - to))); };
  let y = -1;
  const onScroll = () => {
    if (scrollY !== y) {
      y = scrollY; growLines();
      const a = 1 - part(app.parentElement.querySelector('.roles'), .95, .35), m = 1 - part(model.previousElementSibling, .9, .2);
      app.style.transform = a ? `perspective(1400px) rotateX(${a * 38}deg) scale(${1 - a * .1})` : '';
      model.style.clipPath = m ? `inset(${m * 16}% ${m * 24}% round 6px)` : '';
    }
    requestAnimationFrame(onScroll);
  };
  onScroll();
}
