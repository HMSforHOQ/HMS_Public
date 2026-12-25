# HMS guide: setup, structure and security

**Care. Data. Control.** A Java Swing desktop application on MySQL. A student project with sample data only: do not use it for real patients.

## Run it

Requirements: JDK 21 or newer, MySQL 8.0.31 or newer (INTERSECT / EXCEPT are used), PowerShell.

```powershell
$env:DATABASE_URL = 'mysql://root:YOUR_PASSWORD@localhost:3306/hms'   # the database must exist
.\run.ps1 -Setup      # first time: tables, procedures, triggers, views and sample data
.\run.ps1             # start the application
```

**Updating from an older version:** press *Set up database* on the sign-in screen (or run `.\run.ps1 -Setup`) once. It adds the new tables and columns and keeps your data.

Settings are environment variables:

| Variable | Needed | Meaning |
|---|---|---|
| `DATABASE_URL` | always | Address, user and password of the database |
| `DB_SSL_CA` | for a server on another computer with its own certificate | Path of the certificate (`.pem`) of the authority that signed the server's certificate |
| `HMS_SECRET_KEY` | for two-step sign-in | At least 32 random characters, the same on every HMS computer. It encrypts the two-step keys. Keep a copy: without it, two-step sign-in has to be reset for every account |

A random key for this Windows user (open a new terminal afterwards):

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Environment]::SetEnvironmentVariable('HMS_SECRET_KEY', [Convert]::ToBase64String($b), 'User')
```

**Server on another computer.** HMS connects only if the server proves its identity. The MySQL administrator can copy `ca.pem` from the data folder of the server. For a hosted server without a download, `openssl s_client -starttls mysql -connect HOST:PORT -showcerts` prints the certificates; save the last one as `.pem`, on a network you trust. For a quick test only, `?sslMode=REQUIRED` at the end of `DATABASE_URL` skips the check.

**Database account.** Use an administrator account only for the setup. For daily use, create the limited account in `app/src/hms/db/sql/05_limited_user.sql`.

The connection is read **only** from `DATABASE_URL` (or `DB_USER` / `DB_PASSWORD`). Never write a password into a file of this project.

In VS Code: *Run and Debug* -> **Launch HMS** (set `DATABASE_URL` in your environment first).

### Demo accounts (created by the setup)

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `admin123` |
| Doctor | `dr_ahmed`, `dr_sara`, `dr_khalid`, `dr_maha` | `doctor123` |
| Nurse | `nurse_huda`, `nurse_majed` | `nurse123` |
| Receptionist | `reception` | `reception123` |
| Pharmacist | `pharmacist` | `pharma123` |
| Lab technician | `lab_tech` | `lab123` |

These passwords work once: the first sign-in asks for a new one. Before a class demo, sign in with each account you need and set its password.

### Test

`.\test.ps1` runs `app/test/DsTest.java` (18 checks, no database needed) and `app/test/AppTest.java` (171 checks). AppTest **drops all HMS tables first**, so use a throw-away local database only.

## Project layout

```
app/                    The program
  src/hms/              Java source (packages below)
  test/                 AppTest (end to end), DsTest (data structures), DsBenchmark (timing)
  lib/                  MySQL connector and JSON jars
diagrams/               All diagrams, by type (every image has an editable .drawio next to it)
  uml/                  Class hierarchy
  analysis/             BPMN, context diagram, DFD, use cases
  building/             Hospital building: architectural, structural, electrical, mechanical, civil and network sheets, 3D model
  network/              Network topology, AWS architecture
  data-structures/      Hospital map, benchmark charts
docs/                   This guide, the network report and the data structures report
index.html, site/       Project website (GitHub Pages)
media/                  logo/, brand/ (BRAND.md: colours, type, components), screenshots/
tools/building/         Building data, and the scripts that make its sheets, 3D model and network job
```

Java packages in `app/src/hms/`:

```
model/        Person -> Patient | Staff -> ClinicalStaff (Doctor, Nurse), TechnicalStaff (Pharmacist, LabTechnician),
              OfficeStaff (Receptionist, Administrator); StaffRegister (sorted array of Staff)
ds/           Own data structures: heap, AVL tree, hash table, trie, weighted graph, stack
exception/    HmsException (checked) -> Validation / Authentication (-> MfaRequired) / NotFound; DataAccess, BusinessRule (unchecked)
dao/          StaffDao, PatientDao, UserDao, TriageDao, HospitalMap, DoctorCalendar,
              QueryCatalog (18 queries + 8 data-quality rules + 8 security rules)
db/           Db (JDBC + transactions), SqlScriptRunner, InitDatabase, BackupService, AuditLogger
db/sql/       00_drop.sql, 01_schema.sql, 02_routines.sql, 03_seed.sql, 04_map.sql  (also runnable in MySQL Workbench)
util/         PasswordUtil (PBKDF2), Totp (one-time codes), Session, Validators, ExportUtils (CSV/JSON), MediaUtils (images/audio)
ui/           MainFrame, Theme (brand), SidebarPanel, LoginPanel, Screen (role access), components/, screens/
ui/assets/    logo.png bundled with the program
```

## Where to find things

### Data structures

| Structure (`hms.ds`) | Feature |
|---|---|
| Heap, stack | **Emergency Triage**: most urgent patient first, undo the last call |
| AVL tree | **Reception -> Book**: *Next free time* of a doctor |
| Trie | Patient search while typing (booking, triage) |
| Weighted graph (Dijkstra), hash table | **Wards & Rooms -> Find a route**, nearest free room in triage (sample distances) |

### Security and privacy

| Control | Where |
|---|---|
| Two-step sign-in (TOTP, RFC 6238), optional | **My Profile**; an administrator can reset it for a lost phone |
| Security monitor (8 rules) | **Administration -> Security monitor** |
| Sign-out after 10 idle minutes | `MainFrame` |
| Log of opened patient files and exports | `audit_log`, actions `VIEW` and `EXPORT` |

### Object-oriented design

| Feature | Where |
|---|---|
| Superclass / subclass hierarchy | `hms.model`: abstract `Person`, abstract `Staff`, 3 abstract groups, 6 staff subclasses |
| Browse and search the hierarchy | **Staff Directory** screen (JTree + search, polymorphic details) |
| Polymorphism, abstract methods, factory | `getRole()`, `getResponsibilities()`, `getRoleDetails()`, `StaffDao.create(Role)` |
| Data import / export | CSV + JSON export on every table, patient CSV import (all-or-nothing) |
| Professional appearance | Brand theme, logo, sidebar navigation, signed-in status, dashboard with KPI cards and chart |
| Rich content | Rich-text doctor notes (HTML), X-ray images and WAV audio stored as BLOBs, image viewer, audio player |
| Data access, DDL/DML, login with roles | `hms.db`, `db/sql`, `UserDao.login`, `Screen` role table |
| Error handling | Field limits (`Theme.digitsField`, `limitedField`), `Validators`, checked + unchecked exceptions, `Theme.error` |

### Database

| Feature | Where |
|---|---|
| EERD mapping (specialization, weak entity, 1:1, 1:N, M:N, recursive) | `01_schema.sql` header lists each one |
| Composite, multi-valued, derived attributes | patient address and emergency contact; `person_phone`; `bill.total` (generated) and `fn_age` |
| Constraints | PK/FK, UNIQUE, CHECK, ENUM, NOT NULL in `01_schema.sql` |
| Functions, procedures, triggers, views | `02_routines.sql` (4 functions, 4 procedures, 17 triggers, 5 views) |
| Transactions | `sp_register_patient`, `sp_dispense_prescription`, `Db.transaction` (staff, prescriptions, records, import, restore) |
| Backup and recovery | Administration -> Backup & restore (`BackupService`) |
| 15+ advanced queries | Reports & SQL screen (`QueryCatalog.QUERIES`, 18 queries + 2 procedure calls) |
| Admin vs limited users, user profile | `Screen` role table, My Profile screen |
| ~10 records per table | `03_seed.sql` |

## Security notes

See [app/SECURITY_REVIEW.md](../app/SECURITY_REVIEW.md) for the full list of findings and what is still open.

- Passwords are stored as salted PBKDF2 hashes (600,000 rounds); older ones are renewed at the next sign-in. Common passwords are refused.
- Two-step keys are encrypted when `HMS_SECRET_KEY` is set. Without it they are stored as they are.
- 5 wrong passwords or codes lock the account for 15 minutes. An administrator can unlock it earlier.
- Backups (`.hmsbak`) are encrypted with a password that cannot be recovered. Backups of older versions (`.sql`) are not restored by HMS, because they cannot be checked. If you need one, a database administrator drops the trigger `trg_audit_no_delete`, runs the file in MySQL Workbench, and then runs `.\run.ps1 -Setup`.
- Audit entries cannot be changed or deleted, also not by a restore.
- Technical error details are in `.hms` in your user folder, not in the messages.
- Every query uses `PreparedStatement`; every change to patients, bills, medication and accounts is written to `audit_log` with the HMS username.
