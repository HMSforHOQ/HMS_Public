# HMS - Hospital Management System

**Care. Data. Control.** One hospital, designed from the database up to the building: a desktop application, its MySQL database, the network that carries it, and the building it runs in.

**[Visit the interactive site](https://hmsforhoq.github.io/HMS_Public/)** to try the triage queue, the hospital map, the network and the 3D model in your browser, nothing to install. A short guided tour shows the main points, in English or [Arabic](https://hmsforhoq.github.io/HMS_Public/?lang=ar).

![Dashboard](media/screenshots/dashboard.png)

| | |
|---|---|
| **Application** | Java 21 Swing, 12 screens, 6 staff roles |
| **Database** | MySQL 8: 25 tables, 17 triggers, 8 procedures and functions, 5 views |
| **Tests** | 189 automated checks, 171 of them end to end on a real database |
| **Network** | 3 floors, 12 VLANs, OSPF and RIPv2, wireless with WPA2, tested in Cisco Packet Tracer |
| **Building** | 33 drawing sheets and an interactive 3D model, all made from the same data |

> Student project with sample data only. Not for real patients, and the drawings are not for construction.

## Highlights

### Security
Salted PBKDF2 passwords (600,000 rounds), optional two-step sign-in, account lockout, encrypted backups (AES-256-GCM) and an audit log that refuses changes. The code was reviewed against OWASP ASVS 5.0, and the review lists what was fixed **and what is still open**: [security review](app/SECURITY_REVIEW.md).

### Data structures that do real work
A heap for the triage queue, an AVL tree for free appointment times, a trie for patient search and Dijkstra for the shortest way to a room, written from scratch. With 32,000 items they were 195 to 1,103 times faster than a plain list: [report with benchmarks](docs/HMS_Data_Structures_Report.pdf).

| Emergency triage | Wards and rooms |
|---|---|
| ![Triage](media/screenshots/triage.png) | ![Wards](media/screenshots/nurse.png) |

### Hospital network
VLANs per department, routing between floors, an access list that protects the database server, and a hybrid cloud design on AWS: [network report](docs/HMS_Network_Report.pdf).

Floor 1 also has eight smart devices (cameras, smoke detector, siren, server room door) on a network of their own. Four attacks were tried in the simulation, and the defences stopped all of them. The first design, without the smart devices: [topology](diagrams/network/network_topology.png).

[![Floor 1 with every network device in its room](diagrams/network/network_3d_floor1.webp)](diagrams/network/network_3d.webp)

### Building and 3D model
Architectural, ways of people and goods, structural, electrical, mechanical, civil, fire and network sheets: [all 33 sheets (PDF)](diagrams/building/HMS_Building_Drawings.pdf). They include a climate study for Qatif and solar panels on the roof and over the parking, about 190 kW, and solar cells in the glass of two windows and both entrance roofs. The [3D model](https://hmsforhoq.github.io/HMS_Public/diagrams/building/3d/) opens in the browser, shows the network and finds the shortest way between two rooms. A [second model](https://hmsforhoq.github.io/HMS_Public/diagrams/building/systems/) shows what is inside the walls: structure, power, air, water, gases, network and fire safety.

[![3D model](media/screenshots/building_3d.jpg)](https://hmsforhoq.github.io/HMS_Public/diagrams/building/3d/)

### Hospital robots
Six simulated robots deliver medicine and samples, disinfect rooms, guide visitors, carry linen, and make rounds: [send one in your browser](https://hmsforhoq.github.io/HMS_Public/diagrams/robots/). They plan their way on the same building data as the 3D model, call the lift, and stop for people. Their 3D shapes are for display, not plans to build from.

They were not tested on real machines.

### Arduino models
Six small models to build with an Arduino Uno: [water](arduino/water/README.md), [energy](arduino/energy/README.md), [medical gases](arduino/gases/README.md), [medicine fridge](arduino/fridge/README.md), [nurse call](arduino/nurse_call/README.md) and [plant watering](arduino/watering/README.md). Each has the program, wiring and parts. [Try them in 3D](https://hmsforhoq.github.io/HMS_Public/arduino/): the board, breadboard and wires are shown as you would build them, and run the real program. The [control room](https://hmsforhoq.github.io/HMS_Public/arduino/control.html) runs all six at the same time and shows their alarms. Tested in the simulator, not on a real board yet.

### Analysis and design
[Use cases](diagrams/analysis/use_case_diagram.png), [data flow](diagrams/analysis/dfd_level1.png), [appointment process](diagrams/analysis/bpmn1_appointment.png), [billing process](diagrams/analysis/bpmn2_dispense_billing.png), [class hierarchy](diagrams/uml/class_hierarchy.png)

## Try it

JDK 21, MySQL 8.0.31 or newer, and PowerShell:

```powershell
$env:DATABASE_URL = 'mysql://root:YOUR_PASSWORD@localhost:3306/hms'   # the database must exist
.\run.ps1 -Setup
.\run.ps1
```

Demo accounts, settings, tests and project layout are in the [guide](docs/GUIDE.md).

## About this project

HMS began as a university course project in 2026. This version was rebuilt and extended afterwards, with AI assistance (Claude Code).

By **Hashim ALQassab**: [portfolio](https://hoqsyber.github.io/portfolio/), [LinkedIn](https://www.linkedin.com/in/hashimalqassab).
