# Hospital building

A three-floor hospital, 70 x 27 m, drawn to fit the rooms and walking distances in the HMS database.
Student concept design. It is not for construction: a licensed engineer must check it before any use.

| Folder | Sheets |
|---|---|
| `architectural/` | A-00 cover and list of sheets, A-01 to A-03 floor plans, A-04 south elevation and section, A-05 roof, A-06 wall section and ceiling space, A-07 window screens, A-08 courtyard garden, A-09 climate: heat, humidity, wind and sound |
| `routes/` | R-01 to R-03 ways of visitors, patients, staff, clean goods and waste |
| `civil/` | C-01 site plan, levels and drainage |
| `structural/` | S-01 foundations, S-02 floor framing |
| `mechanical/` | M-01 to M-03 air conditioning, water and medical gases, M-04 medical gas diagram |
| `electrical/` | E-01 to E-03 lighting and power, E-04 single line diagram, E-05 solar power, E-06 glass with solar cells |
| `fire/` | F-01 to F-03 fire walls, smoke barrier, ways out, sprinklers and detectors |
| `network/` | N-01 to N-03 network points, cables and access points, N-04 riser diagram |
| `3d/index.html` | Interactive 3D model. Open it in a browser; it works without internet |
| `systems/index.html` | 3D model of what is inside the walls, for all eight disciplines. Click a part to see its data and its sheet |

`HMS_Building_Drawings.pdf` has all 33 sheets on A3.

## Changes after the review of an architect

- A treatment and dressing room stands next to the emergency, with a door between them. Radiology is half as large as before.
- Radiology, treatment, emergency and resuscitation have no windows. All other windows are fixed and do not open.
- Nurse stations are open counters on the corridor, with a drug room and a supply store.
- Visitors have their own toilets beside the clinics.
- Solar panels cover more of the roof and two roofs over the parking: about 190 kW.
- Two south windows and the roofs over both entrances have solar cells in the glass: about 7 kW more.

The climate and solar figures are first estimates. The sheets name the values that are assumptions.

## One source

`tools/building/building.js` holds the rooms, doors and network devices, `design.js` the window screens, the garden and the ways, and `climate.js` the solar power, the heat loads and the sound limits for a site in Qatif. `mech.js` and `parts.js` hold the ducts, pipes, structure, power, sprinklers and site. The sheets, the 3D models and the Packet Tracer job are made from it. Its check also covers the clear corridor width (2.45 m or more), the beds in a room (4 or fewer), columns standing in doors or windows, single doors far from a corner, and that every room has a door to a corridor, a lobby or the outside.

```powershell
cd tools\building
npm install
node building.js                      # checks the plan and the walking distances
node design.js                        # checks the screens, the garden, the logo and the ways
node fire.js                          # checks the ways out, hose cabinets and smoke compartments
node climate.js                       # solar power, heat and humidity; checks the solar tables
node drawings.js sheets.html          # 33 SVG sheets, and one HTML file to print as a PDF
node build3d.js                       # 3d/index.html
node build-systems.js                 # systems/index.html
node thumbs.js                        # small pictures of the sheets for the website, needs Microsoft Edge
node packet-tracer.js <folder>        # devices, addresses and commands for Packet Tracer
```

## Network simulation

`packet-tracer.js` writes the devices, addresses and commands, and `packet-tracer-runner.js` builds the network from them in a script module inside Cisco Packet Tracer 9.0 (Extensions > Scripting). The wireless settings are made by hand; the steps are in the runner. The `.pkt` file that the sheets mention is not in this repository. The smart devices of floor 1 (VLAN 75) are a separate list in `building.js` (`smart`); they are on sheets N-01 and N-04 and in the 3D model. Results: [network report](../../docs/HMS_Network_Report.pdf).

## Projects looked at for ideas

Only ideas were used, such as the courtyard and the separate public and emergency sides. The plan is original.

- [Hospitals and health centers: 50 floor plan examples](https://www.archdaily.com/900366/hospitals-and-health-centers-50-floor-plan-examples)
- [Hisham A. Alsager Cardiological Hospital, Kuwait](https://www.archdaily.com/780753/hospital-cardiologico-hisham-a-alsager-agi-architects)
- [Subacute Hospital of Mollet](https://www.archdaily.com/477799/subacute-hospital-of-mollet-mario-corea-arquitectura)
- [Meander Medical Center](https://www.archdaily.com/506479/meander-medical-center-atelierpro)
