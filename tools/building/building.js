// The hospital building: one set of data for the drawings, the 3D model and the Packet Tracer network.
// Metres. x grows to the east, y to the north, (0,0) is the south-west corner of the building.
const W = 70, D = 27, STOREY = 4, WALL = 0.2, EXT = 0.3;
const GX = [0, 7, 14, 21, 28, 35, 42, 49, 56, 63, 70], GY = [0, 6.7, 9.3, 17.7, 20.3, 27];

// kind sets the colour: public, clinical, ward, critical, support, staff, core, corridor
// door: [x, y, width]. A point on a wall of the room.
const r = (id, name, kind, x0, y0, x1, y1, doors = [], extra = {}) => ({ id, name, kind, x0, y0, x1, y1, doors, ...extra });
const core = f => [
  r(`K${f}1`, 'Bed lifts', 'core', 23.6, 14.7, 29, 17.7, [[25, 17.7, 1.6], [27.6, 17.7, 1.6]], { lifts: [24.95, 27.6] }),
  r(`K${f}2`, 'Toilets', 'core', 23.6, 12, 30, 14.7, [[23.6, 13.3, 1]], { wet: 4 }),
  r(`K${f}3`, 'Main stairs', 'core', 23.6, 9.3, 30, 12, [[23.6, 10.6, 1.4]], { stairs: 'x' }),
  r(`K${f}4`, 'Riser', 'core', 29, 14.7, 30, 17.7, [[29.5, 17.7, 0.8]]),
  r(`K${f}6`, 'Staff stairs', 'core', 63, 6, 70, 9.6, [[63, 7.2, 1.4]].concat(f === 1 ? [[70, 7.4, 1.4]] : []), { stairs: 'x' }),
];
const corridors = f => [
  r(`H${f}N`, 'North corridor', 'corridor', 21, 17.7, 63, 20.3), r(`H${f}S`, 'South corridor', 'corridor', 21, 6.7, 63, 9.3),
  r(`H${f}W`, 'West corridor', 'corridor', 21, 9.3, 23.6, 17.7), r(`H${f}E`, 'East corridor', 'corridor', 60.4, 9.3, 63, 17.7),
];
// Wall pieces that are left out: [x0,y0,x1,y1]
const openCommon = [[21, 9.3, 23.6, 9.3], [21, 17.7, 23.6, 17.7], [60.4, 9.3, 63, 9.3], [60.4, 17.7, 63, 17.7]];

const floors = [
  { n: 1, name: 'Floor 1', use: 'Public entrance, emergency and private rooms (A)', rooms: [
    ...corridors(1), ...core(1),
    r('K15', 'Server room', 'support', 54, 9.3, 60.4, 17.7, [[60.4, 13.5, 1]], { secure: true }),
    r('F1-LOB', 'Lobby and waiting', 'public', 0, 6.7, 21, 20.3),
    r('F1-ENT', 'Entrance hall', 'public', 0, 0, 7, 6.7, [[3.5, 0, 2.4]]),
    r('F1-BIL', 'Billing and records', 'staff', 7, 0, 14, 6.7, [[10.5, 6.7, 1]]),
    r('F1-CAF', 'Cafe', 'public', 14, 0, 21, 6.7, [[17.5, 6.7, 1.8]]),
    r('F1-C1', 'Clinic 1 - Pediatrics', 'clinical', 0, 20.3, 7, 27, [[4.5, 20.3, 1.1]]),
    r('F1-C2', 'Clinic 2 - Internal medicine', 'clinical', 7, 20.3, 14, 27, [[11.5, 20.3, 1.1]]),
    r('F1-PHA', 'Pharmacy', 'support', 14, 20.3, 21, 27, [[18.5, 20.3, 1.1]]),
    r('F1-C3', 'Treatment room', 'clinical', 21, 20.3, 28, 27, [[24, 20.3, 1.1]]),
    r('F1-NS', 'Nurse station', 'staff', 28, 20.3, 35, 27, [[31.5, 20.3, 1.8]]),
    r('A-104', 'A-104', 'ward', 35, 20.3, 42, 27, [[37, 20.3, 1.3]], { beds: 2, db: 'General', bath: 1 }),
    r('A-103', 'A-103', 'ward', 42, 20.3, 49, 27, [[45, 20.3, 1.3]], { beds: 2, db: 'General', bath: 1 }),
    r('A-102', 'A-102', 'ward', 49, 20.3, 56, 27, [[53, 20.3, 1.3]], { beds: 1, db: 'Private', bath: 1 }),
    r('A-101', 'A-101', 'ward', 56, 20.3, 63, 27, [[61, 20.3, 1.3]], { beds: 1, db: 'Private', bath: 1 }),
    r('F1-STO', 'Clean store', 'support', 63, 17.7, 70, 27, [[63, 19, 1.3]]),
    r('F1-ELE', 'Electrical room', 'support', 63, 13.6, 70, 17.7, [[70, 15.6, 1.6]]),
    r('F1-STF', 'Staff room', 'staff', 63, 9.6, 70, 13.6, [[63, 11.6, 1]]),
    r('F1-RAD', 'Radiology', 'clinical', 21, 0, 35, 6.7, [[31, 6.7, 1.4]]),
    r('F1-ER', 'Emergency', 'critical', 35, 0, 49, 6.7, [[43.4, 6.7, 1.8], [49, 3.4, 1.6]], { bays: 4 }),
    r('F1-TRI', 'Triage and ambulance hall', 'critical', 49, 0, 56, 6.7, [[52.5, 0, 2.4], [52.5, 6.7, 1.6]]),
    r('F1-RES', 'Resuscitation', 'critical', 56, 0, 63, 6.7, [[56, 3.4, 1.6], [59.5, 6.7, 1.4]], { bays: 2 }),
    r('F1-WAS', 'Waste holding', 'support', 63, 0, 70, 6, [[70, 3, 1.4]]),
  ], open: [...openCommon, [21, 6.7, 21, 9.3], [21, 17.7, 21, 20.3], [21, 10.2, 21, 13.2], [1.5, 6.7, 5.5, 6.7]] },
  { n: 2, name: 'Floor 2', use: 'Intensive care, wards and laboratory (B)', rooms: [
    ...corridors(2), ...core(2),
    r('K25', 'Network room', 'support', 57, 9.3, 60.4, 17.7, [[60.4, 13.5, 1]], { secure: true }),
    r('K27', 'Linen store', 'support', 54, 9.3, 57, 17.7, [[55.5, 9.3, 1]]),
    r('F2-LOU', 'Family lounge', 'public', 0, 6.7, 21, 20.3),
    r('F2-ECG', 'ECG and echo', 'clinical', 0, 0, 7, 6.7, [[3.5, 6.7, 1.1]]),
    r('F2-CAR', 'Cardiology clinic', 'clinical', 7, 0, 14, 6.7, [[10.5, 6.7, 1.1]]),
    r('F2-SAM', 'Sample collection', 'clinical', 14, 0, 21, 6.7, [[17.5, 6.7, 1.1]]),
    r('F2-MEE', 'Meeting room', 'staff', 0, 20.3, 7, 27, [[3.5, 20.3, 1]]),
    r('F2-DOC', 'Doctors office', 'staff', 7, 20.3, 14, 27, [[10.5, 20.3, 1]]),
    r('F2-PRA', 'Prayer room', 'public', 14, 20.3, 21, 27, [[17.5, 20.3, 1]]),
    r('F2-REL', 'Relatives room', 'public', 21, 20.3, 28, 27, [[24, 20.3, 1]]),
    r('F2-NS', 'ICU nurse station', 'staff', 28, 20.3, 35, 27, [[31.5, 20.3, 1.8]]),
    r('B-201', 'B-201', 'critical', 35, 20.3, 42, 27, [[39, 20.3, 1.5]], { beds: 1, db: 'ICU' }),
    r('B-202', 'B-202', 'critical', 42, 20.3, 49, 27, [[47, 20.3, 1.5]], { beds: 1, db: 'ICU' }),
    r('B-203', 'B-203', 'ward', 49, 20.3, 63, 27, [[57, 20.3, 1.3]], { beds: 6, db: 'Ward', bath: 1 }),
    r('B-204', 'B-204', 'ward', 63, 9.6, 70, 27, [[63, 13.7, 1.3]], { beds: 6, db: 'Ward', bath: 1 }),
    r('F2-LAB', 'Laboratory', 'clinical', 21, 0, 35, 6.7, [[26.6, 6.7, 1.3]], { benches: 3 }),
    r('F2-BLO', 'Blood bank', 'support', 35, 0, 42, 6.7, [[38.5, 6.7, 1.1]]),
    r('F2-UTI', 'Clean utility', 'support', 42, 0, 49, 6.7, [[45.5, 6.7, 1.1]]),
    r('F2-RST', 'Doctors on call', 'staff', 49, 0, 56, 6.7, [[52.5, 6.7, 1]]),
    r('F2-WNS', 'Ward nurse station', 'staff', 56, 0, 63, 6.7, [[59.5, 6.7, 1.8]]),
    r('F2-EQU', 'Equipment store', 'support', 63, 0, 70, 6, [[63, 3, 1.1]]),
  ], open: [...openCommon, [21, 6.7, 21, 9.3], [21, 17.7, 21, 20.3], [21, 10.2, 21, 13.2]] },
  { n: 3, name: 'Floor 3', use: 'Operating rooms, recovery and administration (C)', rooms: [
    ...corridors(3), ...core(3),
    r('K35', 'Network room', 'support', 57, 9.3, 60.4, 17.7, [[60.4, 13.5, 1]], { secure: true }),
    r('K37', 'Drug store', 'support', 54, 9.3, 57, 17.7, [[55.5, 9.3, 1]]),
    r('F3-TER', 'Roof garden (open)', 'public', 0, 6.7, 14, 20.3, [], { garden: true }),
    r('F3-LOB', 'Administration lobby', 'public', 14, 6.7, 21, 20.3, [[14, 13.5, 1.8]]),
    r('F3-DIR', 'Hospital director', 'staff', 0, 0, 7, 6.7, [[7, 5.6, 1]]),
    r('F3-MEE', 'Board room', 'staff', 7, 0, 14, 6.7, [[14, 5.6, 1]]),
    r('F3-ADM', 'Administration', 'staff', 14, 0, 28, 6.7, [[17.5, 6.7, 1.1], [24.5, 6.7, 1.1]]),
    r('F3-TRA', 'Training room', 'staff', 0, 20.3, 14, 27, [[14, 21.6, 1.1]]),
    r('F3-ITO', 'IT office', 'staff', 14, 20.3, 21, 27, [[17.5, 20.3, 1]]),
    r('F3-CHA', 'Staff changing', 'support', 21, 20.3, 28, 27, [[24, 20.3, 1]]),
    r('F3-REC', 'Recovery', 'critical', 28, 20.3, 35, 27, [[31.5, 20.3, 1.6]], { bays: 2 }),
    r('C-301', 'C-301', 'critical', 35, 20.3, 42, 27, [[41, 20.3, 1.6]], { or: true, db: 'Operation' }),
    r('F3-SCR', 'Scrub and sterile store', 'support', 42, 20.3, 49, 27, [[45.5, 20.3, 1.1], [42, 23.5, 1.1], [49, 23.5, 1.1]]),
    r('C-302', 'C-302', 'critical', 49, 20.3, 56, 27, [[51, 20.3, 1.6]], { or: true, db: 'Operation' }),
    r('C-303', 'C-303', 'ward', 56, 20.3, 63, 27, [[61, 20.3, 1.3]], { beds: 2, db: 'General', bath: 1 }),
    r('F3-DAY', 'Day room', 'public', 63, 17.7, 70, 27, [[63, 19, 1.3]]),
    r('C-304', 'C-304', 'ward', 63, 9.6, 70, 17.7, [[63, 12.2, 1.3]], { beds: 1, db: 'Private', bath: 1 }),
    r('F3-CSS', 'Sterile services', 'support', 28, 0, 42, 6.7, [[35, 6.7, 1.4]]),
    r('F3-HR', 'Staff affairs', 'staff', 42, 0, 49, 6.7, [[45.5, 6.7, 1]]),
    r('F3-FIN', 'Finance', 'staff', 49, 0, 56, 6.7, [[52.5, 6.7, 1]]),
    r('F3-SRG', 'Surgeons office', 'staff', 56, 0, 63, 6.7, [[59.5, 6.7, 1]]),
    r('F3-EQU', 'Equipment store', 'support', 63, 0, 70, 6, [[63, 3, 1.1]]),
  ], open: [...openCommon, [21, 6.7, 21, 9.3], [21, 17.7, 21, 20.3], [21, 10.2, 21, 13.2]] },
];
// F1-WAS opens to the yard only; F2/F3 equipment stores need the corridor, which stops at y=6.7:
for (const f of floors) for (const m of f.rooms) if (/^F[23]-EQU$/.test(m.id)) { m.doors = [[66.5, 6, 1.1]]; }

const courtyard = { x0: 30, y0: 9.3, x1: 54, y1: 17.7 };

// Walking routes of app/src/hms/db/sql/04_map.sql, drawn on the plan. Same names as the corridor table.
const N = 19, S = 8, Wc = 22.3, Ec = 61.7;
const places = {
  'Main entrance': [1, 3.5, 0], 'Reception': [1, 7.3, 11.7], 'Pharmacy': [1, 18.5, 20.3], 'Emergency': [1, 43.4, S],
  'A-101': [1, 61, N], 'A-102': [1, 53, N], 'A-103': [1, 45, N], 'A-104': [1, 37, N], 'Elevator F1': [1, 25, N],
  'Elevator F2': [2, 25, N], 'Laboratory': [2, 26.6, S], 'B-201': [2, 39, N], 'B-202': [2, 47, N], 'B-203': [2, 57, N], 'B-204': [2, Ec, 13.7], 'Stairs F2': [2, Ec, 7.2],
  'Elevator F3': [3, 25, N], 'C-301': [3, 41, N], 'C-302': [3, 51, N], 'C-303': [3, 61, N], 'C-304': [3, Ec, 12.2], 'Stairs F3': [3, Ec, 7.2],
};
const via = {
  'Main entrance|Reception': [[3.5, 11.7]], 'Reception|Emergency': [[Wc, 11.7], [Wc, S]], 'Reception|Elevator F1': [[Wc, 11.7], [Wc, N]],
  'Reception|Pharmacy': [[18.5, 11.7]], 'Emergency|A-101': [[Ec, S], [Ec, N]], 'Emergency|Elevator F1': [[Wc, S], [Wc, N]],
  'Elevator F2|Laboratory': [[Wc, N], [Wc, S]], 'B-203|B-204': [[Ec, N]], 'C-303|C-304': [[Ec, N]],
};

// Network. port = switch port; fixed = last part of a fixed address, otherwise DHCP.
const vlans = {
  10: ['Reception', 1], 20: ['Pharmacy', 1], 30: ['Clinics', 1], 70: ['Servers', 1], 80: ['Wireless-F1', 1],
  40: ['Laboratory', 2], 50: ['Wards', 2], 85: ['Wireless-F2', 2],
  60: ['Admin', 3], 65: ['Surgery', 3], 90: ['Wireless-F3', 3],
};
const d = (name, type, floor, x, y, room, vlan, port, fixed) => ({ name, type, floor, x, y, room, vlan, port, fixed });
const devices = [
  d('R4-Edge', 'router', 1, 55.2, 16.9, 'K15'), d('R1', 'router', 1, 55.2, 15.8, 'K15'), d('S1', 'switch', 1, 55.2, 14.7, 'K15'),
  d('Recep-PC1', 'pc', 1, 4.9, 12.6, 'F1-LOB', 10, 'Fa0/1'), d('Recep-PC2', 'pc', 1, 7.8, 12.6, 'F1-LOB', 10, 'Fa0/2'), d('Recep-PRN', 'printer', 1, 10.7, 12.6, 'F1-LOB', 10, 'Fa0/3', 5),
  d('Bill-PC', 'pc', 1, 9, 3, 'F1-BIL', 10, 'Fa0/4'), d('Pharm-PC', 'pc', 1, 16, 22, 'F1-PHA', 20, 'Fa0/5'),
  d('Clinic-PC1', 'pc', 1, 2, 25, 'F1-C1', 30, 'Fa0/6'), d('Clinic-PC2', 'pc', 1, 9, 25, 'F1-C2', 30, 'Fa0/7'), d('ER-PC', 'pc', 1, 47.5, 5.4, 'F1-ER', 30, 'Fa0/8'), d('Rad-PC', 'pc', 1, 33.5, 4.8, 'F1-RAD', 30, 'Fa0/9'),
  d('HMS-DB', 'server', 1, 55.2, 12.5, 'K15', 70, 'Fa0/10', 10), d('DHCP-DNS', 'server', 1, 55.2, 11.4, 'K15', 70, 'Fa0/11', 11),
  d('WLC1', 'wlc', 1, 55.2, 13.6, 'K15', 80, 'Fa0/12', 2), d('LAP1', 'ap', 1, 13, 15.5, 'F1-LOB', 80, 'Fa0/13'), d('LAP2', 'ap', 1, 35, 19, 'H1N', 80, 'Fa0/14'), d('LAP3', 'ap', 1, 58, 8, 'H1S', 80, 'Fa0/15'),
  d('Doctor-Tab1', 'tablet', 1, 39, 3, 'F1-ER', 80),
  d('R2', 'router', 2, 58, 15.8, 'K25'), d('S2', 'switch', 2, 58, 14.4, 'K25'),
  d('Lab-PC', 'pc', 2, 23, 4.8, 'F2-LAB', 40, 'Fa0/1'), d('Lab-PRN', 'printer', 2, 33.5, 4.8, 'F2-LAB', 40, 'Fa0/2', 5),
  d('ICU-PC', 'pc', 2, 30, 22.5, 'F2-NS', 50, 'Fa0/3'), d('Ward-PC1', 'pc', 2, 58, 3.4, 'F2-WNS', 50, 'Fa0/4'), d('Ward-PC2', 'pc', 2, 60.5, 3.4, 'F2-WNS', 50, 'Fa0/5'), d('Ward-PRN', 'printer', 2, 62, 2.4, 'F2-WNS', 50, 'Fa0/6', 5),
  d('WLC2', 'wlc', 2, 58, 13, 'K25', 85, 'Fa0/7', 2), d('LAP4', 'ap', 2, 13, 13.5, 'F2-LOU', 85, 'Fa0/8'), d('LAP5', 'ap', 2, 35, 8, 'H2S', 85, 'Fa0/9'), d('LAP6', 'ap', 2, 56, 19, 'H2N', 85, 'Fa0/10'),
  d('Doctor-Tab2', 'tablet', 2, 43.5, 24, 'B-202', 85), d('Nurse-LT', 'laptop', 2, 55, 24, 'B-203', 85),
  d('R3', 'router', 3, 58, 15.8, 'K35'), d('S3', 'switch', 3, 58, 14.4, 'K35'),
  d('Admin-PC', 'pc', 3, 16, 3, 'F3-ADM', 60, 'Fa0/1'), d('Admin-LT', 'laptop', 3, 20, 3, 'F3-ADM', 60, 'Fa0/2'), d('Admin-PRN', 'printer', 3, 24, 3, 'F3-ADM', 60, 'Fa0/3', 5), d('IT-PC', 'pc', 3, 16, 24, 'F3-ITO', 60, 'Fa0/4'),
  d('OR-PC1', 'pc', 3, 36, 21.5, 'C-301', 65, 'Fa0/5'), d('OR-PC2', 'pc', 3, 55, 21.5, 'C-302', 65, 'Fa0/6'),
  d('WLC3', 'wlc', 3, 58, 13, 'K35', 90, 'Fa0/7', 2), d('LAP7', 'ap', 3, 17.5, 13.5, 'F3-LOB', 90, 'Fa0/8'), d('LAP8', 'ap', 3, 38, 19, 'H3N', 90, 'Fa0/9'), d('LAP9', 'ap', 3, 58, 8, 'H3S', 90, 'Fa0/10'),
  d('Surgeon-Tab', 'tablet', 3, 60, 3, 'F3-SRG', 90),
];
// Longest cable: along walls to the switch, 3 m up to the ceiling and down again, 10% spare.
const cableLength = v => { const s = devices.find(k => k.type === 'switch' && k.floor === v.floor); return Math.round((Math.abs(s.x - v.x) + Math.abs(s.y - v.y) + 6) * 1.1); };

const seg = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const route = (a, b) => [places[a].slice(1), ...(via[a + '|' + b] || []), places[b].slice(1)];
const length = pts => pts.slice(1).reduce((s, p, i) => s + seg(pts[i], p), 0);

/** Wall pieces of a floor with the door and passage gaps taken out: {x0,y0,x1,y1,ext}. */
function walls(f) {
  const lines = {};
  const add = (key, a, b) => (lines[key] = lines[key] || []).push([a, b]);
  for (const m of f.rooms) { add('h' + m.y0, m.x0, m.x1); add('h' + m.y1, m.x0, m.x1); add('v' + m.x0, m.y0, m.y1); add('v' + m.x1, m.y0, m.y1); }
  const cuts = f.open.map(o => o[1] === o[3] ? ['h' + o[1], o[0], o[2]] : ['v' + o[0], o[1], o[3]]);
  for (const m of f.rooms) for (const [x, y, w] of m.doors) {
    if (y === m.y0 || y === m.y1) cuts.push(['h' + y, x - w / 2, x + w / 2]);
    else if (x === m.x0 || x === m.x1) cuts.push(['v' + x, y - w / 2, y + w / 2]);
    else throw new Error(`Door of ${m.id} on floor ${f.n} is not on a wall: ${x},${y}`);
  }
  const res = [];
  for (const key in lines) {
    const c = +key.slice(1), u = [];
    for (const s of lines[key].sort((a, b) => a[0] - b[0])) { const l = u[u.length - 1]; if (l && s[0] <= l[1]) l[1] = Math.max(l[1], s[1]); else u.push([...s]); }
    let parts = u;
    for (const [k, a, b] of cuts) if (k === key) parts = parts.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(z => z[1] - z[0] > 0.01));
    const h = key[0] === 'h', ext = c === 0 || c === (h ? D : W);
    for (const [a, b] of parts) res.push(h ? { x0: a, y0: c, x1: b, y1: c, ext } : { x0: c, y0: a, x1: c, y1: b, ext });
  }
  return res;
}

/** Windows on outside walls and glass along the courtyard: {x,y,w,h:true|false}. */
function windows(f) {
  const res = [], blind = /Server|Network|Electrical|Waste|stairs|store|Riser|Blood/i;
  for (const m of f.rooms) {
    if (blind.test(m.name) || m.garden) continue;
    const mid = (a, b) => { const o = []; for (let p = a; p < b - 4; p += 7) o.push(p + Math.min(7, b - p) / 2); return o; };
    if (m.y0 === 0) for (const x of mid(m.x0, m.x1)) if (!m.doors.some(k => k[1] === 0 && Math.abs(k[0] - x) < 2)) res.push({ x, y: 0, w: m.or ? 1.5 : 3.6, h: true });
    if (m.y1 === D) for (const x of mid(m.x0, m.x1)) res.push({ x, y: D, w: m.or ? 1.5 : 3.6, h: true });
    if (m.x0 === 0) for (const y of mid(m.y0, m.y1)) res.push({ x: 0, y, w: 3.6, h: false });
    if (m.x1 === W) for (const y of mid(m.y0, m.y1)) if (!m.doors.some(k => k[0] === W)) res.push({ x: W, y, w: 3, h: false });
  }
  for (let x = 32; x < 54; x += 4) for (const y of [9.3, 17.7]) res.push({ x, y, w: 3.2, h: true });
  return res;
}
const area = m => (m.x1 - m.x0) * (m.y1 - m.y0);

function check() {
  const out = [];
  for (const f of floors) {
    const rs = f.rooms;
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j], w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (w > 0.01 && h > 0.01) out.push(`floor ${f.n}: ${a.id} overlaps ${b.id}`);
    }
    const sum = rs.reduce((s, m) => s + area(m), 0) + area(courtyard);
    if (Math.abs(sum - W * D) > 0.1) out.push(`floor ${f.n}: rooms and courtyard cover ${sum.toFixed(1)} of ${W * D} m2`);
    // Everybody can get out: walk door to door from the stairs or the entrance.
    const joined = (a, b) => f.open.some(o => touches(a, o) && touches(b, o)) || a.doors.concat(b.doors).some(k => on(a, k) && on(b, k));
    const on = (m, k) => k[0] >= m.x0 - .01 && k[0] <= m.x1 + .01 && k[1] >= m.y0 - .01 && k[1] <= m.y1 + .01;
    const touches = (m, o) => on(m, [(o[0] + o[2]) / 2, (o[1] + o[3]) / 2]);
    const seen = new Set([rs.find(m => m.name === 'Main stairs')]);
    for (const m of seen) for (const k of rs) if (joined(m, k)) seen.add(k);
    for (const m of rs) if (!seen.has(m) && !(f.n === 1 && m.doors.some(k => k[0] === W || k[1] === 0))) out.push(`floor ${f.n}: no way to ${m.id}`);
  }
  for (const v of devices) {
    const m = floors[v.floor - 1].rooms.find(k => k.id === v.room);
    if (!m || v.x < m.x0 || v.x > m.x1 || v.y < m.y0 || v.y > m.y1) out.push(`${v.name} is outside ${v.room}`);
    if (v.port && cableLength(v) > 90) out.push(`${v.name}: cable ${cableLength(v)} m is over 90 m`);
  }
  const sql = require('fs').readFileSync(require('path').join(__dirname, '../../app/src/hms/db/sql/04_map.sql'), 'utf8');
  const map = [...sql.matchAll(/\('([^']+)',\s*'([^']+)',\s*(\d+)\)/g)].map(m => [m[1], m[2], +m[3]]);
  for (const [a, b, m] of map) {
    if (!places[a] || !places[b]) { out.push(`no place for ${a} or ${b}`); continue; }
    if (places[a][0] !== places[b][0]) continue;
    const l = length(route(a, b));
    if (Math.abs(l - m) > 1.25) out.push(`${a} - ${b}: ${l.toFixed(1)} m on the plan, ${m} m in the app`);
  }
  return { problems: out, map };
}
module.exports = { W, D, STOREY, WALL, EXT, GX, GY, floors, courtyard, places, route, length, vlans, devices, cableLength, walls, windows, area, check };
if (require.main === module) { const c = check(); console.log(c.problems.length ? c.problems.join('\n') : `plan is consistent; ${c.map.length} map distances checked`); console.log('longest cable', Math.max(...devices.filter(v => v.port).map(cableLength)), 'm'); process.exitCode = c.problems.length ? 1 : 0; }
