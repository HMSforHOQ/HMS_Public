// Builds the hospital network inside Packet Tracer 9 from JOB (network.js, written by packet-tracer.js).
// Runs in a PT Script Module (Extensions > Scripting). Order: build, wait for the start-up, configure each name in JOB.commands,
// hosts, wireless, separate, step 5, save(path). Old JavaScript only: the module engine has no let, const or arrows.
var HMS = {
  ws: function () { return ipc.appWindow().getActiveWorkspace().getLogicalWorkspace(); },
  dev: function (n) { return ipc.network().getDevice(n); },
  // 1. Devices, serial modules, walls of the plan and cables
  build: function (log) {
    ipc.appWindow().fileNew(false);
    var w = HMS.ws(), D = JOB.devices, i, d, n, up, f, k, l, bad = 0;
    for (i = 0; i < JOB.floors.length; i++) {
      f = JOB.floors[i]; w.addNote(f.x, f.y, 1, f.title);
      for (k = 0; k < f.walls.length; k++) { l = f.walls[k]; w.drawLine(l[0], l[1], l[2], l[3], 0, l[4], 120, 130, 140); }
    }
    for (i = 0; i < D.length; i++) {
      n = w.addDevice(D[i].type, D[i].model, D[i].pos[0], D[i].pos[1]); d = n && HMS.dev(n);
      if (!d) { log('NO DEVICE ' + D[i].name); bad++; continue; }
      d.setName(D[i].name);
      if (D[i].kind === 'router') { d.setPower(false); if (!d.addModule('0/0', 2, 'HWIC-2T')) { log('NO MODULE ' + D[i].name); bad++; } d.setPower(true); }
      if (D[i].kind === 'router' || D[i].kind === 'switch') d.skipBoot();
    }
    function link(a, p, b, q, t) { if (!w.createLink(a, p, b, q, t)) { log('NO LINK ' + a + ' ' + p + ' - ' + b + ' ' + q); bad++; } }
    for (i = 0; i < D.length; i++) if (D[i].port) { up = D[i].kind === 'wlc' || D[i].kind === 'ap' ? 'GigabitEthernet0' : 'FastEthernet0'; link('S' + D[i].floor, D[i].port, D[i].name, up, 8100); }
    for (i = 1; i <= 3; i++) link('S' + i, 'GigabitEthernet0/1', 'R' + i, 'GigabitEthernet0/0', 8100);
    for (i = 0; i < JOB.serial.length; i++) { l = JOB.serial[i]; link(l[0], l[1], l[2], l[3], 8106); }
    log(ipc.network().getDeviceCount() + ' devices, ' + ipc.network().getLinkCount() + ' links, ' + bad + ' problems');
  },
  // 2. Router or switch commands; every refused line is logged
  configure: function (name, log) {
    var d = HMS.dev(name), c = JOB.commands[name], bad = 0, r, i;
    if (d.isBooting()) { log(name + ' is still starting'); return; }
    if (/initial configuration/.test(d.getCommandLine().getPrompt())) { d.getCommandLine().enterCommand('no'); }
    if (d.getCommandLine().getMode() !== 'user') d.getCommandLine().enterCommand('');
    for (i = 0; i < c.length; i++) { r = d.enterCommand(c[i], i === 0 ? 'user' : i === 1 ? 'enable' : ''); if (r.first !== 0 || /% ?(Invalid|Incomplete|Ambiguous|Bad|Error)/i.test(r.second)) { bad++; log(name + ' refused: ' + c[i] + ' -> ' + r.first + ' ' + r.second); } }
    log(name + ': ' + c.length + ' commands, ' + bad + ' refused');
  },
  // 4. Power for the access points, wireless card for the laptop, management address of the controllers
  wireless: function (log) {
    for (var i = 0; i < JOB.devices.length; i++) {
      var v = JOB.devices[i], d = HMS.dev(v.name), p;
      if (v.kind === 'ap') { if (!d.addModule('1', 31, 'ACCESS_POINT_POWER_ADAPTER')) log('NO POWER ' + v.name); }
      if (v.kind === 'laptop' && !v.port) { d.setPower(false); d.removeModule('0'); if (!d.addModule('0', 9, 'Linksys-WPC300N')) log('NO WIRELESS CARD ' + v.name); d.setPower(true); }
      if (v.kind === 'wlc') { p = d.getPort('Vlan1'); p.setIpSubnetMask('192.168.' + v.vlan + '.' + v.fixed, '255.255.255.0'); p.setDefaultGateway('192.168.' + v.vlan + '.1'); p.setPower(true); }
    }
  },
  // Radio waves pass between floors in Packet Tracer only by distance on the map, so each floor gets its own area, 400 m apart (range is 250 m).
  separate: function (log) {
    for (var i = 0; i < JOB.devices.length; i++) {
      var v = JOB.devices[i], o, k = 0;
      if (v.kind !== 'ap' && v.kind !== 'tablet' && !(v.kind === 'laptop' && !v.port)) continue;
      // Moving out ends the old handle, so it is read again every time
      while ((o = HMS.dev(v.name).getPhysicalObject()).getParent().getType() !== 1 && k++ < 6) o.moveOutOfCurrentObject();
      o.moveTo(150 + (v.floor - 1) * 750 + Math.round((v.pos[0] - 60) / 9), 400 + Math.round((v.pos[1] - 150 - (v.floor - 1) * 780) / 9));
      log(v.name + ' in ' + o.getParent().getName() + ' ' + Math.round(o.getGlobalX()) + ',' + Math.round(o.getGlobalY()));
    }
  },
  // 5. By hand, because the script functions for it do not work in 9.0.0:
  //    WLC1, WLC2, WLC3: Config > Wireless LANs > New, name and SSID HMS-Staff, Save.
  //    Doctor-Tab1, Doctor-Tab2, Nurse-LT, Surgeon-Tab: Config > Wireless0, SSID HMS-Staff.
  //    Then the same WPA2-PSK pass phrase with AES in all seven places.
  save: function (path) { ipc.appWindow().fileSaveAsNoPrompt(path, false); },
  // 3. DHCP pools and fixed addresses, then hosts ask for an address
  hosts: function (log) {
    var D = JOB.devices, i, d, p, ip, gw, s = HMS.dev('DHCP-DNS').getProcess('DhcpServerMainProcess').getDhcpServerProcessByPortName('FastEthernet0');
    for (i = 0; i < D.length; i++) {
      if (!D[i].fixed || D[i].kind === 'wlc') continue;
      ip = '192.168.' + D[i].vlan + '.' + D[i].fixed; gw = '192.168.' + D[i].vlan + '.1'; d = HMS.dev(D[i].name); p = d.getPort('FastEthernet0');
      d.setDhcpFlag(false); p.setIpSubnetMask(ip, '255.255.255.0'); d.setDefaultGateway(gw); p.setDnsServerIp(JOB.dns);
    }
    for (i = 0; i < JOB.pools.length; i++) { p = '192.168.' + JOB.pools[i] + '.'; s.addNewPool('VLAN' + JOB.pools[i], p + '1', JOB.dns, p + '21', '255.255.255.0', 200, '0.0.0.0', JOB.pools[i] === 80 || JOB.pools[i] === 85 || JOB.pools[i] === 90 ? p + '2' : '0.0.0.0'); }
    s.setEnable(true);
    log(s.getPoolCount() + ' pools');
    for (i = 0; i < D.length; i++) if (D[i].kind === 'pc' || (D[i].kind === 'laptop' && D[i].port)) HMS.dev(D[i].name).setDhcpFlag(true);
  }
};
