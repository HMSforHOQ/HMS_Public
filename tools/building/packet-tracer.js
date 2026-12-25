// Writes the Packet Tracer job from building.js: devices, cables, addresses and router/switch commands.
// Use: node packet-tracer.js <folder>   -> <folder>/network.js, run by packet-tracer-runner.js inside Packet Tracer.
const fs = require('fs'), path = require('path'), B = require('./building');
const V = f => Object.entries(B.vlans).filter(([, v]) => v[1] === f).map(([id, v]) => [+id, v[0]]);
const DNS = '192.168.70.11', MASK = '255.255.255.0', KEY = 'Hms-Lab-2026', LAB = 'HmsLab2026';       // lab passwords, used only in the simulation
const base = n => ['enable', 'configure terminal', 'no ip domain-lookup', `hostname ${n.replace('-', '')}`, 'service password-encryption', `enable secret ${LAB}`, 'banner motd # Hospital staff only #'];
const ssh = ['ip domain-name hms.lab', `username admin secret ${LAB}`, 'crypto key generate rsa general-keys modulus 1024', 'ip ssh version 2', 'line vty 0 4', 'login local', 'transport input ssh', 'exec-timeout 10 0', 'line console 0', 'login local', 'logging synchronous', 'exit'];
const serial = (p, ip, dce, txt) => [`interface ${p}`, `description ${txt}`, `ip address ${ip} 255.255.255.252`, ...(dce ? ['clock rate 64000'] : []), 'no shutdown', 'exit'];
const subs = f => ['interface GigabitEthernet0/0', 'no shutdown', ...V(f).flatMap(([id, n]) => [`interface GigabitEthernet0/0.${id}`, `description ${n}`, `encapsulation dot1Q ${id}`, `ip address 192.168.${id}.1 ${MASK}`, ...(id === 70 ? [] : [`ip helper-address ${DNS}`])]), 'interface GigabitEthernet0/0.99', 'encapsulation dot1Q 99 native', 'exit'];
const quiet = f => V(f).map(([id]) => `passive-interface GigabitEthernet0/0.${id}`);
const ospf = (id, f, links) => ['router ospf 1', `router-id ${id}`, ...(f ? V(f).map(([v]) => `network 192.168.${v}.0 0.0.0.255 area 0`) : []), ...links.map(l => `network ${l} 0.0.0.3 area 0`), ...(f ? quiet(f) : [])];
const rip = ['router rip', 'version 2', 'no auto-summary', 'network 10.0.0.0'];
const done = ['end', 'write memory'];
const commands = {
  R1: [...base('R1'), ...ssh, ...subs(1), ...serial('Serial0/0/0', '10.0.12.1', 1, 'to R2 floor 2'), ...serial('Serial0/0/1', '10.0.14.1', 1, 'to R4-Edge'), ...ospf('1.1.1.1', 1, ['10.0.12.0', '10.0.14.0']), 'exit',
    'ip access-list extended PROTECT-DB', 'permit tcp 192.168.0.0 0.0.255.255 host 192.168.70.10 eq 3306', 'permit icmp any any', 'deny ip any host 192.168.70.10', 'permit ip any any', 'exit', 'interface GigabitEthernet0/0.70', 'ip access-group PROTECT-DB out', ...done],
  R2: [...base('R2'), ...ssh, ...subs(2), ...serial('Serial0/0/0', '10.0.12.2', 0, 'to R1 floor 1'), ...serial('Serial0/0/1', '10.0.23.1', 1, 'to R3 floor 3'), ...ospf('2.2.2.2', 2, ['10.0.12.0']), 'redistribute rip subnets', 'exit', ...rip, 'passive-interface Serial0/0/0', 'redistribute ospf 1 metric 3', 'default-information originate', ...done],
  R3: [...base('R3'), ...ssh, ...subs(3), ...serial('Serial0/0/0', '10.0.23.2', 0, 'to R2 floor 2'), ...rip, ...V(3).map(([v]) => `network 192.168.${v}.0`), ...quiet(3), ...done],
  'R4-Edge': [...base('R4-Edge'), ...ssh, ...serial('Serial0/0/0', '10.0.14.2', 0, 'to R1 floor 1'), ...serial('Serial0/0/1', '203.0.113.2', 0, 'to the Internet'), 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', ...ospf('4.4.4.4', 0, ['10.0.14.0']), 'default-information originate', 'exit',
    'ip access-list standard HOSPITAL', 'permit 192.168.0.0 0.0.255.255', 'exit', 'ip nat inside source list HOSPITAL interface Serial0/0/1 overload', 'interface Serial0/0/0', 'ip nat inside', 'interface Serial0/0/1', 'ip nat outside', ...done],
  ISP: ['enable', 'configure terminal', 'no ip domain-lookup', 'hostname ISP', ...serial('Serial0/0/0', '203.0.113.1', 1, 'to the hospital'), ...done],
};
for (const f of [1, 2, 3]) {
  const wired = B.devices.filter(v => v.floor === f && v.port), last = wired.length;
  commands['S' + f] = [...base('S' + f), 'ip domain-name hms.lab', ...V(f).flatMap(([id, n]) => [`vlan ${id}`, `name ${n}`]), 'vlan 99', 'name Native', 'exit',
    ...wired.flatMap(v => [`interface ${v.port.replace('Fa', 'FastEthernet')}`, `description ${v.name}`, 'switchport mode access', `switchport access vlan ${v.vlan}`, 'spanning-tree portfast']),
    `interface range FastEthernet0/${last + 1} - 24`, 'shutdown', 'interface GigabitEthernet0/2', 'shutdown', 'interface GigabitEthernet0/1', `description trunk to R${f}`, 'switchport mode trunk', 'switchport trunk native vlan 99', `switchport trunk allowed vlan ${[...V(f).map(v => v[0]), 99].join(',')}`, ...done];
}
// Place on the logical view: one panel per floor, same place as on the plan.
const PX = 28, PY = 24, left = 60, top = f => 150 + (f - 1) * 780, X = x => Math.round(left + x * PX), Y = (f, y) => Math.round(top(f) + (27 - y) * PY);
const spread = { 'R4-Edge': [57, 30], R1: [48.5, 14.5], S1: [55, 14.5], WLC1: [61, 14.5], 'HMS-DB': [55, 21], 'DHCP-DNS': [61, 21] };
for (const f of [2, 3]) { spread['R' + f] = [48.5, 13.5]; spread['S' + f] = [55, 13.5]; spread['WLC' + f] = [61.5, 13.5]; }
const at = v => { const [x, y] = spread[v.name] || [v.x, v.y]; return [X(x), Y(v.floor, y)]; };
const MODEL = { router: [0, '2911'], switch: [1, '2960-24TT'], pc: [8, 'PC-PT'], server: [9, 'Server-PT'], printer: [10, 'Printer-PT'], laptop: [18, 'Laptop-PT'], tablet: [19, 'TabletPC-PT'], wlc: [41, 'WLC-PT'], ap: [44, 'LAP-PT'] };
const devices = B.devices.map(v => ({ name: v.name, kind: v.type, type: MODEL[v.type][0], model: MODEL[v.type][1], pos: at(v), vlan: v.vlan, fixed: v.fixed, port: v.port && v.port.replace('Fa', 'FastEthernet'), floor: v.floor }));
// Move icons that would cover each other: at least 92 across or 76 down.
for (let k = 0; k < 300; k++) for (const a of devices) for (const b of devices) {
  if (a === b || a.floor !== b.floor || a.name > b.name) continue;
  const dx = b.pos[0] - a.pos[0], dy = b.pos[1] - a.pos[1];
  if (Math.abs(dx) < 92 && Math.abs(dy) < 76) { const s = dx < 0 || (dx === 0 && a.name > b.name) ? -1 : 1; a.pos[0] -= 4 * s; b.pos[0] += 4 * s; }
}
devices.push({ name: 'ISP', kind: 'router', type: 0, model: '2911', pos: [X(70) + 110, Y(1, 21)], floor: 1 });
const job = { devices, commands, key: KEY, dns: DNS, serial: [['R1', 'Serial0/0/0', 'R2', 'Serial0/0/0'], ['R2', 'Serial0/0/1', 'R3', 'Serial0/0/0'], ['R1', 'Serial0/0/1', 'R4-Edge', 'Serial0/0/0'], ['ISP', 'Serial0/0/0', 'R4-Edge', 'Serial0/0/1']],
  pools: Object.keys(B.vlans).filter(v => v !== '70').map(Number), floors: B.floors.map(b => ({ f: b.n, x: left, y: top(b.n) - 32, title: `Floor ${b.n}   ` + V(b.n).map(([id, n]) => `VLAN ${id} ${n}`).join('   '),
    walls: B.walls(b).map(w => [X(w.x0), Y(b.n, w.y0), X(w.x1), Y(b.n, w.y1), w.ext ? 3 : 1]) })) };
if (require.main === module) { const out = process.argv[2]; fs.writeFileSync(path.join(out, 'network.js'), 'var JOB = ' + JSON.stringify(job, null, 1) + ';\n'); console.log(devices.length, 'devices,', Object.keys(commands).length, 'command lists'); }
module.exports = { job, commands };
