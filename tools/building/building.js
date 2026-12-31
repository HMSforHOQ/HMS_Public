// The hospital building: one set of data for the drawings, the 3D model and the Packet Tracer network.
// Metres. x grows to the east, y to the north, (0,0) is the south-west corner of the building.
const W = 70, D = 27, STOREY = 4.5, WALL = 0.2, EXT = 0.3;
// Corridor sides that face the rooms and the core. Corridors are 2.85 m between wall centres: 2.65 m clear.
const YS = 6.45, YN = 20.55, XW = 23.85, XE = 60.15;
const GX = [0, 7, 14, 21, 28, 35, 42, 49, 56, 63, 70], GY = [0, YS, 9.3, 17.7, YN, 27];

// kind sets the colour: public, clinical, ward, critical, support, staff, core, corridor
// door: [x, y, width]. A point on a wall of the room.
const r = (id, name, kind, x0, y0, x1, y1, doors = [], extra = {}) => ({ id, name, kind, x0, y0, x1, y1, doors, ...extra });
const core = f => [
  r(`K${f}1`, 'Bed lifts', 'core', XW, 14.7, 29, 17.7, [[25.1, 17.7, 1.6], [27.7, 17.7, 1.6]], { lifts: [25.1, 27.7] }),
  r(`K${f}2`, 'Toilets', 'core', XW, 12, 30, 14.7, [[XW, 13.3, 1]], { wet: 4 }),
  r(`K${f}3`, 'Main stairs', 'core', XW, 9.3, 30, 12, [[XW, 10.6, 1.4]], { stairs: 'x' }),
  r(`K${f}4`, 'Riser', 'core', 29, 14.7, 30, 17.7, [[29.5, 17.7, 0.8]]),
  r(`K${f}6`, 'Staff stairs', 'core', 63, YS, 70, 9.6, [[63, 7.8, 1.4]].concat(f === 1 ? [[70, 7.8, 1.4]] : []), { stairs: 'x' }),
];
// A nurse station is a counter that is open to the corridor (front), with a drug room and a store behind it.
const station = (f, no, name) => [
  r(`${f}-NS`, name, 'staff', 28, YN, 35, 23.5, [[31.5, YN, 5.4]], { front: true }),
  r(`${f}-DRG`, `Drug room ${no}`, 'support', 28, 23.5, 31.5, 27, [[30.85, 23.5, 1.1]], { blind: true }),
  r(`${f}-SUP`, `Supply store ${no}`, 'support', 31.5, 23.5, 35, 27, [[34.35, 23.5, 1.1]]),
];
const corridors = f => [
  r(`H${f}N`, 'North corridor', 'corridor', 21, 17.7, 63, YN, f === 1 ? [[44, 17.7, 1.8]] : []), r(`H${f}S`, 'South corridor', 'corridor', 21, YS, 63, 9.3, f === 1 ? [[32, 9.3, 1.8]] : []),   // two doors to the garden, one in each smoke compartment
  r(`H${f}W`, 'West corridor', 'corridor', 21, 9.3, XW, 17.7), r(`H${f}E`, 'East corridor', 'corridor', XE, 9.3, 63, 17.7),
];
// Wall pieces that are left out: [x0,y0,x1,y1]
const openCommon = [[21, 9.3, XW, 9.3], [21, 17.7, XW, 17.7], [XE, 9.3, 63, 9.3], [XE, 17.7, 63, 17.7]];

const floors = [
  { n: 1, name: 'Floor 1', use: 'Public entrance, emergency and private rooms (A)', rooms: [
    ...corridors(1), ...core(1),
    r('K15', 'Server room', 'support', 54, 9.3, XE, 17.7, [[XE, 13.5, 1]], { secure: true }),
    r('F1-LOB', 'Lobby and waiting', 'public', 0, YS, 21, YN),
    r('F1-ENT', 'Entrance hall', 'public', 0, 0, 7, YS, [[3.5, 0, 2.4]]),
    r('F1-BIL', 'Billing and records', 'staff', 7, 0, 14, YS, [[7.8, YS, 1]]),
    r('F1-CAF', 'Cafe', 'public', 14, 0, 21, YS, [[17.5, YS, 1.8]]),
    r('F1-C1', 'Clinic 1 - Pediatrics', 'clinical', 0, YN, 7, 27, [[6.15, YN, 1.1]]),
    r('F1-C2', 'Clinic 2 - Internal medicine', 'clinical', 7, YN, 14, 27, [[13.15, YN, 1.1]]),
    r('F1-PHA', 'Pharmacy', 'support', 14, YN, 21, 27, [[20.15, YN, 1.1]]),
    // Toilets of the lobby and the clinics, away from the stairs. Fans take the air out, so they have no window.
    r('F1-WCW', 'WC for women', 'core', 21, YN, 23.6, 27, [[21.75, YN, 1]], { blind: true }),
    r('F1-WCM', 'WC for men', 'core', 23.6, YN, 25.8, 27, [[24.25, YN, 1]], { blind: true }),
    r('F1-WCA', 'Accessible WC', 'core', 25.8, YN, 28, 27, [[27.2, YN, 1.1]], { blind: true }),
    ...station('F1', 'A', 'Nurse station'),
    r('A-104', 'A-104', 'ward', 35, YN, 42, 27, [[37, YN, 1.3]], { beds: 2, db: 'General', bath: 1 }),
    r('A-103', 'A-103', 'ward', 42, YN, 49, 27, [[45, YN, 1.3]], { beds: 2, db: 'General', bath: 1 }),
    r('A-102', 'A-102', 'ward', 49, YN, 56, 27, [[53, YN, 1.3]], { beds: 1, db: 'Private', bath: 1 }),
    r('A-101', 'A-101', 'ward', 56, YN, 63, 27, [[61, YN, 1.3]], { beds: 1, db: 'Private', bath: 1 }),
    r('F1-STO', 'Clean store', 'support', 63, 17.7, 70, 27, [[63, 19, 1.3]]),
    r('F1-ELE', 'Electrical room', 'support', 63, 13.6, 70, 17.7, [[70, 15.6, 1.6]]),
    r('F1-SVC', 'Service entrance', 'support', 63, 9.6, 70, 11.4, [[63, 10.5, 1.5], [70, 10.5, 1.5]]),   // goods come in and waste goes out here, away from the public side
    r('F1-STF', 'Staff room', 'staff', 63, 11.4, 70, 13.6, [[63, 12.5, 1]]),
    // No windows from radiology to resuscitation: radiation, clean rooms, privacy and less heat from the south sun.
    r('F1-RAD', 'Radiology', 'clinical', 21, 0, 28, YS, [[23.2, YS, 1.4]], { blind: true }),
    r('F1-TRE', 'Treatment and dressing room', 'clinical', 28, 0, 35, YS, [[29.2, YS, 1.3], [35, 3.4, 1.6]], { blind: true }),   // a door to the emergency; sterile sets stand here
    r('F1-ER', 'Emergency', 'critical', 35, 0, 49, YS, [[43.4, YS, 1.8], [49, 3.4, 1.6]], { bays: 4, blind: true }),
    r('F1-TRI', 'Triage and ambulance hall', 'critical', 49, 0, 56, YS, [[52.5, 0, 2.4], [52.5, YS, 1.6]]),
    r('F1-RES', 'Resuscitation', 'critical', 56, 0, 63, YS, [[56, 3.4, 1.6], [59.5, YS, 1.4]], { bays: 2, blind: true }),
    r('F1-WAS', 'Waste holding', 'support', 63, 0, 70, YS, [[70, 3, 1.4]]),
  ], open: [...openCommon, [21, YS, 21, 9.3], [21, 17.7, 21, YN], [21, 10.2, 21, 13.2], [1.5, YS, 5.5, YS]] },
  { n: 2, name: 'Floor 2', use: 'Intensive care, wards and laboratory (B)', rooms: [
    ...corridors(2), ...core(2),
    r('K25', 'Network room', 'support', 57, 9.3, XE, 17.7, [[XE, 13.5, 1]], { secure: true }),
    r('K27', 'Linen store', 'support', 54, 9.3, 57, 17.7, [[55, 9.3, 1]]),
    r('F2-LOU', 'Family and relatives lounge', 'public', 0, YS, 21, YN),
    r('F2-ECG', 'ECG and echo', 'clinical', 0, 0, 7, YS, [[6.15, YS, 1.1]]),
    r('F2-CAR', 'Cardiology clinic', 'clinical', 7, 0, 14, YS, [[7.85, YS, 1.1]]),
    r('F2-SAM', 'Sample collection', 'clinical', 14, 0, 21, YS, [[20.15, YS, 1.1]]),
    r('F2-MEE', 'Meeting room', 'staff', 0, YN, 7, 27, [[6.2, YN, 1]]),
    r('F2-DOC', 'Doctors office', 'staff', 7, YN, 14, 27, [[13.2, YN, 1]]),
    r('F2-PRA', 'Prayer room', 'public', 14, YN, 21, 27, [[20.2, YN, 1]]),
    // Isolation suite: the air goes from the corridor to the anteroom, the room and the ensuite, and never back.
    r('F2-CLN', 'Cleaner room', 'support', 21, YN, 23.45, 23.5, [[22.2, YN, 1]]),
    r('F2-ANT', 'Anteroom', 'ward', 23.45, YN, 25.9, 23.5, [[24.7, YN, 1.3]], { pressure: -5 }),
    r('F2-ENS', 'Ensuite', 'ward', 25.9, YN, 28, 23.5, [[27, 23.5, 1]], { pressure: -15 }),
    r('F2-ISO', 'Isolation room', 'ward', 21, 23.5, 28, 27, [[24.7, 23.5, 1.3]], { beds: 1, iso: true, pressure: -10 }),
    ...station('F2', 'ICU', 'ICU nurse station'),
    r('B-201', 'B-201', 'critical', 35, YN, 42, 27, [[39, YN, 1.5]], { beds: 1, db: 'ICU' }),
    r('B-202', 'B-202', 'critical', 42, YN, 49, 27, [[47, YN, 1.5]], { beds: 1, db: 'ICU' }),
    // Rooms B-203 and B-204 have 6 beds in the database: two bays of 3, each with its own bathroom.
    r('B-203A', 'B-203 bay A', 'ward', 49, YN, 56, 27, [[50.5, YN, 1.3]], { beds: 3, db: 'Ward', bath: 1 }),
    r('B-203B', 'B-203 bay B', 'ward', 56, YN, 63, 27, [[57, YN, 1.3]], { beds: 3, db: 'Ward', bath: 1 }),
    r('B-204A', 'B-204 bay A', 'ward', 63, 9.6, 70, 18.3, [[63, 13.7, 1.3]], { beds: 3, db: 'Ward', bath: 1 }),
    r('B-204B', 'B-204 bay B', 'ward', 63, 18.3, 70, 27, [[63, 19.4, 1.3]], { beds: 3, db: 'Ward', bath: 1 }),
    r('F2-LAB', 'Laboratory', 'clinical', 21, 0, 35, YS, [[26.6, YS, 1.3]], { benches: 3 }),
    r('F2-BLO', 'Blood bank', 'support', 35, 0, 42, YS, [[41.15, YS, 1.1]]),
    r('F2-DIR', 'Dirty utility', 'support', 42, 0, 44.5, YS, [[43.25, YS, 1.1]]),
    r('F2-UTI', 'Clean utility', 'support', 44.5, 0, 46.8, YS, [[45.65, YS, 1.1]]),
    r('F2-MED', 'Drug room', 'support', 46.8, 0, 49, YS, [[47.9, YS, 1]]),
    r('F2-RST', 'Doctors on call', 'staff', 49, 0, 56, YS, [[55.2, YS, 1]]),
    r('F2-WNS', 'Ward nurse station', 'staff', 56, 2.6, 61.3, YS, [[58.65, YS, 4.2]], { front: true }),
    r('F2-WSU', 'Supply store B', 'support', 56, 0, 61.3, 2.6, [[60.7, 2.6, 1]]),
    r('F2-EQU', 'Equipment store', 'support', 61.3, 0, 70, YS, [[62.1, YS, 1.1]]),
  ], open: [...openCommon, [21, YS, 21, 9.3], [21, 17.7, 21, YN], [21, 10.2, 21, 13.2]] },
  { n: 3, name: 'Floor 3', use: 'Operating rooms, recovery and administration (C)', rooms: [
    ...corridors(3), ...core(3),
    r('K35', 'Network room', 'support', 57, 9.3, XE, 17.7, [[XE, 13.5, 1]], { secure: true }),
    r('K37', 'Drug store', 'support', 54, 9.3, 57, 17.7, [[55, 9.3, 1]]),
    r('F3-TER', 'Roof garden (open)', 'public', 0, YS, 14, YN, [], { garden: true }),
    r('F3-LOB', 'Administration lobby', 'public', 14, YS, 21, YN, [[14, 13.5, 1.8]]),
    // The roof garden closes the west end, so the two large rooms there reach 1.6 m past it to have a door to the lobby.
    r('F3-ADM', 'Administration', 'staff', 0, 0, 15.6, YS, [[14.9, YS, 1.1]]),
    r('F3-MEE', 'Board room', 'staff', 15.6, 0, 22, YS, [[16.4, YS, 1]]),
    r('F3-DIR', 'Hospital director', 'staff', 22, 0, 28, YS, [[27.2, YS, 1]]),
    r('F3-TRA', 'Training room', 'staff', 0, YN, 15.6, 27, [[14.9, YN, 1.1]]),
    r('F3-ITO', 'IT office', 'staff', 15.6, YN, 21, 27, [[20.2, YN, 1]]),
    r('F3-CHA', 'Staff changing', 'support', 21, YN, 28, 27, [[27.2, YN, 1]]),
    r('F3-REC', 'Recovery', 'critical', 28, YN, 35, 27, [[31.5, YN, 1.6]], { bays: 2 }),
    r('C-301', 'C-301', 'critical', 35, YN, 42, 27, [[40.9, YN, 1.6]], { or: true, db: 'Operation' }),
    r('F3-SCR', 'Scrub and sterile store', 'support', 42, YN, 49, 27, [[42.85, YN, 1.1], [42, 23.5, 1.1], [49, 23.5, 1.1]]),
    r('C-302', 'C-302', 'critical', 49, YN, 56, 27, [[51, YN, 1.6]], { or: true, db: 'Operation' }),
    r('C-303', 'C-303', 'ward', 56, YN, 63, 27, [[61, YN, 1.3]], { beds: 2, db: 'General', bath: 1 }),
    r('F3-DAY', 'Day room', 'public', 63, 17.7, 70, 27, [[63, 19, 1.3]]),
    r('C-304', 'C-304', 'ward', 63, 9.6, 70, 17.7, [[63, 12.7, 1.3]], { beds: 1, db: 'Private', bath: 1 }),
    r('F3-CSS', 'Sterile services', 'support', 28, 0, 42, YS, [[31, YS, 1.4], [39, YS, 1.4]]),
    r('F3-HR', 'Staff affairs', 'staff', 42, 0, 49, YS, [[48.2, YS, 1]]),
    r('F3-FIN', 'Finance', 'staff', 49, 0, 56, YS, [[49.8, YS, 1]]),
    r('F3-SRG', 'Surgeons office', 'staff', 56, 0, 61.3, YS, [[56.8, YS, 1]]),
    r('F3-EQU', 'Equipment store', 'support', 61.3, 0, 70, YS, [[62.1, YS, 1.1]]),
  ], open: [...openCommon, [21, YS, 21, 9.3], [21, 17.7, 21, YN], [21, 10.2, 21, 13.2]] },
];

const courtyard = { x0: 30, y0: 9.3, x1: 54, y1: 17.7 };

// Plant on the roof: [name, x0, y0, x1, y1, height]
const roofUnits = [['AHU-3', 38, 21, 43, 25, 1.8], ['AHU-2', 47, 21, 52, 25, 1.8], ['AHU-1', 56, 21, 61, 25, 1.8], ['CH-1', 14.8, 21.5, 19.3, 24.5, 2.2], ['CH-2', 7.8, 21.5, 12.3, 24.5, 2.2], ['EF-1', 23.6, 23.2, 25, 24.6, 1.4], ['Lift head', XW, 14.7, 30, 17.7, 2.6], ['Stair head', XW, 9.3, 30, 12, 2.7]];
// Solar panels: tables of 2.3 x 1.8 m on the south and east roof, and two roofs over the visitor parking.
const solar = [];
for (let x = 15; x < 67; x += 2.6) for (const y of [1.2, 4]) solar.push([x, y, x + 2.3, y + 1.8]);
for (let x = 56; x < 67; x += 2.6) for (const y of [9.9, 12.7, 15.5]) solar.push([x, y, x + 2.3, y + 1.8]);
// Parking roofs in metres of the site plan (C-01), where the building stands at 28,30: [x0, y0, x1, y1]. low, high = height of the south and the north edge above the ground.
// Glass with solar cells: the two windows of floor 1 in the south, and the roofs over both entrances: [name, x0, y0, x1, y1, underside, top]. Sheet E-06.
const solarGlass = { windows: [10.5, 17.5], roofs: [['Main entrance', 0.5, -2.6, 6.5, 0, 3, 3.3], ['Ambulance entrance', 48, -5, 57, 0, 3.3, 3.6]] };
/** The cells in a pane of w x h metres, as [x, y, size] from its corner. A cell is 0.182 m; the free glass between the cells is as large as the cells. */
const solarCells = (w, h) => { const c = 0.182, p = 0.257, nx = Math.floor((w - 0.08) / p), ny = Math.floor((h - 0.08) / p), o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.push([(w - nx * p + p - c) / 2 + i * p, (h - ny * p + p - c) / 2 + j * p, c]); return o; };
const canopy = { low: 2.6, high: 3.2, roofs: [[19, 1.5, 94, 6.5], [19, 12.9, 94, 17.9]] };

// Walking routes of app/src/hms/db/sql/04_map.sql, drawn on the plan. Same names as the corridor table.
const N = 19, S = 8, Wc = 22.3, Ec = 61.7;
const places = {
  'Main entrance': [1, 3.5, 0], 'Reception': [1, 7.3, 11.7], 'Pharmacy': [1, 20.15, YN], 'Emergency': [1, 43.4, S],
  'A-101': [1, 61, N], 'A-102': [1, 53, N], 'A-103': [1, 45, N], 'A-104': [1, 37, N], 'Elevator F1': [1, 25, N],
  'Elevator F2': [2, 25, N], 'Laboratory': [2, 26.6, S], 'B-201': [2, 39, N], 'B-202': [2, 47, N], 'B-203': [2, 57, N], 'B-204': [2, Ec, 13.7], 'Stairs F2': [2, Ec, 7.8],
  'Elevator F3': [3, 25, N], 'C-301': [3, 40.9, N], 'C-302': [3, 51, N], 'C-303': [3, 61, N], 'C-304': [3, Ec, 12.7], 'Stairs F3': [3, Ec, 7.8],
};
const via = {
  'Main entrance|Reception': [[3.5, 11.7]], 'Reception|Emergency': [[Wc, 11.7], [Wc, S]], 'Reception|Elevator F1': [[Wc, 11.7], [Wc, N]],
  'Reception|Pharmacy': [[20.15, 11.7]], 'Emergency|A-101': [[Ec, S], [Ec, N]], 'Emergency|Elevator F1': [[Wc, S], [Wc, N]],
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
  d('Clinic-PC1', 'pc', 1, 2, 25, 'F1-C1', 30, 'Fa0/6'), d('Clinic-PC2', 'pc', 1, 9, 25, 'F1-C2', 30, 'Fa0/7'), d('ER-PC', 'pc', 1, 47.5, 5.4, 'F1-ER', 30, 'Fa0/8'), d('Rad-PC', 'pc', 1, 26.5, 4.8, 'F1-RAD', 30, 'Fa0/9'),
  d('HMS-DB', 'server', 1, 55.2, 12.5, 'K15', 70, 'Fa0/10', 10), d('DHCP-DNS', 'server', 1, 55.2, 11.4, 'K15', 70, 'Fa0/11', 11),
  d('WLC1', 'wlc', 1, 55.2, 13.6, 'K15', 80, 'Fa0/12', 2), d('LAP1', 'ap', 1, 13, 15.5, 'F1-LOB', 80, 'Fa0/13'), d('LAP2', 'ap', 1, 37, 19, 'H1N', 80, 'Fa0/14'), d('LAP3', 'ap', 1, 58, 8, 'H1S', 80, 'Fa0/15'),
  d('Doctor-Tab1', 'tablet', 1, 39, 3, 'F1-ER', 80),
  d('R2', 'router', 2, 58, 15.8, 'K25'), d('S2', 'switch', 2, 58, 14.4, 'K25'),
  d('Lab-PC', 'pc', 2, 23, 4.8, 'F2-LAB', 40, 'Fa0/1'), d('Lab-PRN', 'printer', 2, 33.5, 4.8, 'F2-LAB', 40, 'Fa0/2', 5),
  d('ICU-PC', 'pc', 2, 30.4, 21.8, 'F2-NS', 50, 'Fa0/3'), d('Ward-PC1', 'pc', 2, 57.1, 5.6, 'F2-WNS', 50, 'Fa0/4'), d('Ward-PC2', 'pc', 2, 60.2, 5.6, 'F2-WNS', 50, 'Fa0/5'), d('Ward-PRN', 'printer', 2, 58.65, 4.5, 'F2-WNS', 50, 'Fa0/6', 5),
  d('WLC2', 'wlc', 2, 58, 13, 'K25', 85, 'Fa0/7', 2), d('LAP4', 'ap', 2, 13, 13.5, 'F2-LOU', 85, 'Fa0/8'), d('LAP5', 'ap', 2, 37, 8, 'H2S', 85, 'Fa0/9'), d('LAP6', 'ap', 2, 56, 19, 'H2N', 85, 'Fa0/10'),
  d('Doctor-Tab2', 'tablet', 2, 43.5, 24, 'B-202', 85), d('Nurse-LT', 'laptop', 2, 55, 24, 'B-203A', 85),
  d('R3', 'router', 3, 58, 15.8, 'K35'), d('S3', 'switch', 3, 58, 14.4, 'K35'),
  d('Admin-PC', 'pc', 3, 9.4, 1.9, 'F3-ADM', 60, 'Fa0/1'), d('Admin-LT', 'laptop', 3, 11.75, 1.9, 'F3-ADM', 60, 'Fa0/2'), d('Admin-PRN', 'printer', 3, 14.25, 1.9, 'F3-ADM', 60, 'Fa0/3', 5), d('IT-PC', 'pc', 3, 17, 24, 'F3-ITO', 60, 'Fa0/4'),
  d('OR-PC1', 'pc', 3, 36, 21.5, 'C-301', 65, 'Fa0/5'), d('OR-PC2', 'pc', 3, 55, 21.5, 'C-302', 65, 'Fa0/6'),
  d('WLC3', 'wlc', 3, 58, 13, 'K35', 90, 'Fa0/7', 2), d('LAP7', 'ap', 3, 17.5, 13.5, 'F3-LOB', 90, 'Fa0/8'), d('LAP8', 'ap', 3, 38, 19, 'H3N', 90, 'Fa0/9'), d('LAP9', 'ap', 3, 58, 8, 'H3S', 90, 'Fa0/10'),
  d('Surgeon-Tab', 'tablet', 3, 60, 3, 'F3-SRG', 90),
];
// Smart devices of floor 1, on their own network. Each one stands in its real place.
// They are apart from the lists above because packet-tracer.js builds the network without them.
const smartVlans = { 75: ['IoT', 1] };
const smart = [
  d('IoT-GW', 'gateway', 1, 55.2, 10.3, 'K15', 75, 'Fa0/16', 10), d('SR-Door', 'door', 1, 59.4, 13.5, 'K15', 75, 'Fa0/17', 11), d('SR-Reader', 'reader', 1, 61, 12.3, 'H1E', 75, 'Fa0/18', 12),
  d('SR-Smoke', 'smoke', 1, 57, 15.4, 'K15', 75, 'Fa0/19', 13), d('Siren-F1', 'siren', 1, 61.6, 16.4, 'H1E', 75, 'Fa0/20', 14),
  d('Cam-Main', 'camera', 1, 5.6, 2.6, 'F1-ENT', 75, 'Fa0/21', 21), d('Cam-ER', 'camera', 1, 54.6, 2.6, 'F1-TRI', 75, 'Fa0/22', 22), d('Cam-Service', 'camera', 1, 64.3, 10.9, 'F1-SVC', 75, 'Fa0/23', 23),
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
    if (m.blind || blind.test(m.name) || m.garden) continue;
    const mid = (a, b) => { const o = []; for (let p = a; p < b - 4; p += 7) o.push(p + Math.min(7, b - p) / 2); return o; };
    // west and east walls: one window between two columns, two where they stand 8.4 m apart
    const bays = (a, b) => { const p = [a, ...GY.filter(y => y > a && y < b), b], o = []; p.slice(1).forEach((q, i) => { const l = q - p[i], c = (q + p[i]) / 2; if (l >= 8.2) o.push(c - 2.1, c + 2.1); else if (l > 4.2) o.push(c); }); return o; };
    if (m.y0 === 0 && m.x1 - m.x0 < 4) res.push({ x: (m.x0 + m.x1) / 2, y: 0, w: 1.2, h: true });
    if (m.y0 === 0) for (const x of mid(m.x0, m.x1)) if (!m.doors.some(k => k[1] === 0 && Math.abs(k[0] - x) < 2)) res.push({ x, y: 0, w: m.or ? 1.5 : 3.6, h: true });
    if (m.y1 === D) for (const x of mid(m.x0, m.x1)) res.push({ x, y: D, w: m.or ? 1.5 : 3.6, h: true });
    if (m.x0 === 0) for (const y of bays(m.y0, m.y1)) res.push({ x: 0, y, w: 3.6, h: false });
    if (m.x1 === W) for (const y of bays(m.y0, m.y1)) if (!m.doors.some(k => k[0] === W)) res.push({ x: W, y, w: 3, h: false });
  }
  // courtyard glass stands between the columns; the garden doors of floor 1 take the place of a window
  for (const x of [32.5, 36.85, 40.15, 43.85, 47.15, 51.5]) for (const y of [9.3, 17.7]) if (!f.rooms.some(m => m.doors.some(k => k[1] === y && Math.abs(k[0] - x) < 1.5 + k[2] / 2))) res.push({ x, y, w: 3, h: true });
  if (f.n === 1) for (const w of res) if (w.h && w.y === 0 && solarGlass.windows.includes(w.x)) w.pv = true;
  return res;
}
/** Columns stand on every crossing of the grid. The core walls stand in for the two columns of grid 5 between rows C and D. */
const columns = GX.flatMap((x, i) => GY.map((y, j) => ({ x, y, i, j }))).filter(c => !(c.i === 4 && (c.j === 2 || c.j === 3)));
/** Which way a door swings from its wall: +1 to the north or east. Into its room, and a door in an outside wall opens outwards, the way people leave. */
const swing = (m, [x, y]) => { const h = y === m.y0 || y === m.y1, into = h ? (y === m.y0 ? 1 : -1) : (x === m.x0 ? 1 : -1); return (h ? y === 0 || y === D : x === 0 || x === W) ? -into : into; };
/** The side of a single door that carries the hinges: -1 west or south, 1 east or north. The side of the nearest corner, so that the open leaf lies against the side wall. */
const hinge = (m, [x, y]) => { const h = y === m.y0 || y === m.y1; return (h ? m.x1 + m.x0 - 2 * x : m.y1 + m.y0 - 2 * y) < -0.01 ? 1 : -1; };
/** The leaves of a swing door: [side of the hinges, width]. An open front has none. A 1.30 m door has a 0.90 m leaf for daily use, on the side of the corner, and a 0.40 m leaf that opens for a bed. Wider doors have two equal leaves. */
const leaves = (m, [x, y, w]) => { const s = hinge(m, [x, y]); return m.front ? [] : w <= 1.25 ? [[s, w]] : w === 1.3 ? [[s, 0.9], [-s, 0.4]] : [[-1, w / 2], [1, w / 2]]; };
for (const f of floors) for (const m of f.rooms) for (const k of m.doors) k[3] = leaves(m, k);   // the 3D models read the leaves from here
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
  // No column in a door or a window, and no room that is reached only through the stairs or through another room (suites excepted).
  for (const f of floors) {
    const holes = f.rooms.flatMap(m => m.doors.map(([x, y, w]) => ({ n: `the door of ${m.id}`, x, y, w, h: y === m.y0 || y === m.y1 }))).concat(windows(f).map(o => ({ ...o, n: 'a window' })));
    for (const c of columns) for (const o of holes) { const a = o.h ? c.x - o.x : c.y - o.y, b = o.h ? c.y - o.y : c.x - o.x; if (Math.abs(b) < 0.3 && Math.abs(a) < o.w / 2 + 0.24) out.push(`floor ${f.n}: the column at ${c.x},${c.y} stands in ${o.n} at ${o.x},${o.y}`); }
    const free = m => m.kind === 'corridor' || /Lobby|lobby|lounge|garden/.test(m.name);
    for (const m of f.rooms) if (!free(m) && !/F2-(ISO|ENS|WSU)|F1-ENT|-(DRG|SUP)$/.test(m.id)) {
      const ok = m.doors.some(([x, y]) => x === 0 || x === W || y === 0 || y === D || f.rooms.some(k => free(k) && !k.garden && k !== m && x >= k.x0 && x <= k.x1 && y >= k.y0 && y <= k.y1));
      if (!ok) out.push(`floor ${f.n}: ${m.id} has no door to a corridor, a lobby or the outside`);
    }
  }
  // Limits taken from hospital design guides: 2.45 m clear corridors and at most 4 beds in a room.
  for (const f of floors) for (const m of f.rooms) {
    const w = Math.min(m.x1 - m.x0, m.y1 - m.y0) - WALL;
    if (m.kind === 'corridor' && w < 2.45) out.push(`floor ${f.n}: ${m.name} is ${w.toFixed(2)} m clear, 2.45 m is needed`);
    // A single door in the long wall of a room stands next to a corner. Rooms with a card reader have it in the middle, on the line of the racks.
    if (!/core|corridor/.test(m.kind) && !m.secure) for (const [x, y, dw] of m.doors) if (dw <= 1.25 && (y === m.y0 || y === m.y1) && Math.min(x - m.x0, m.x1 - x) - dw / 2 > 0.8) out.push(`floor ${f.n}: the door of ${m.id} is far from the corner`);
    if (m.beds > 4) out.push(`floor ${f.n}: ${m.id} has ${m.beds} beds, 4 is the limit`);
  }
  for (const v of [...devices, ...smart]) {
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
/** Where the sink of a room stands along the corridor wall: near the west corner, or the east one when a door is there. */
const sinkX = m => { const at = x => m.doors.some(d => (d[1] === m.y0 || d[1] === m.y1) && Math.abs(d[0] - x) < d[2] / 2 + 0.2), w = m.x0 + 0.8, e = m.x1 - 0.8; return at(w) && !at(e) ? e : w; };
module.exports = { W, D, STOREY, WALL, EXT, GX, GY, floors, courtyard, roofUnits, solar, canopy, solarGlass, solarCells, places, route, length, vlans, devices, smartVlans, smart, cableLength, walls, windows, columns, swing, hinge, leaves, sinkX, area, check };
if (require.main === module) { const c = check(); console.log(c.problems.length ? c.problems.join('\n') : `plan is consistent; ${c.map.length} map distances checked`); console.log('longest cable', Math.max(...[...devices, ...smart].filter(v => v.port).map(cableLength)), 'm'); process.exitCode = c.problems.length ? 1 : 0; }
