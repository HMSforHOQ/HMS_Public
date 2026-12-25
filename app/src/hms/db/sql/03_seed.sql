-- =====================================================================
--  HMS - 03_seed.sql : sample data (at least 10 rows in the main tables)
--  Dates are relative to today so the dashboard always shows live data.
--  Login accounts are created by InitDatabase (passwords must be hashed in Java).
-- =====================================================================
SET FOREIGN_KEY_CHECKS = 0;

-- ---------- Persons: 1-10 patients, 11-20 staff ----------
INSERT INTO person (person_id, first_name, last_name, email, gender, date_of_birth) VALUES
(1,  'Aisha',    'Kareem',     'aisha.kareem@mail.com',   'F', '1994-03-12'),
(2,  'Omar',     'Nasser',     'omar.nasser@mail.com',    'M', '1980-07-22'),
(3,  'Lina',     'Fahad',      NULL,                      'F', '1998-01-30'),
(4,  'Salim',    'Al-Harbi',   'salim.harbi@mail.com',    'M', '1973-11-10'),
(5,  'Faisal',   'Salem',      'faisal.salem@mail.com',   'M', '1995-06-18'),
(6,  'Noura',    'Al-Qahtani', 'noura.q@mail.com',        'F', '2001-09-05'),
(7,  'Yousef',   'Al-Dosari',  NULL,                      'M', '1966-02-14'),
(8,  'Reem',     'Al-Shehri',  'reem.shehri@mail.com',    'F', '1989-12-01'),
(9,  'Turki',    'Al-Mutairi', 'turki.m@mail.com',        'M', '2010-04-20'),
(10, 'Hessa',    'Al-Otaibi',  'hessa.otaibi@mail.com',   'F', '1958-08-08'),
(11, 'Ahmed',    'Al-Zahrani', 'dr.ahmed@hms.sa',         'M', '1978-05-03'),
(12, 'Sara',     'Hassan',     'dr.sara@hms.sa',          'F', '1985-10-17'),
(13, 'Khalid',   'Al-Ghamdi',  'dr.khalid@hms.sa',        'M', '1982-01-25'),
(14, 'Maha',     'Al-Anazi',   'dr.maha@hms.sa',          'F', '1990-06-11'),
(15, 'Huda',     'Ahmad',      'huda.nurse@hms.sa',       'F', '1992-03-09'),
(16, 'Majed',    'Al-Subaie',  'majed.nurse@hms.sa',      'M', '1993-07-29'),
(17, 'Fatimah',  'Al-Saeed',   'reception@hms.sa',        'F', '1996-02-02'),
(18, 'Bandar',   'Al-Rashid',  'pharmacy@hms.sa',         'M', '1987-09-19'),
(19, 'Ruba',     'Al-Harthi',  'lab@hms.sa',              'F', '1991-04-04'),
(20, 'Nasser',   'Al-Saleh',   'admin@hms.sa',            'M', '1999-01-01');

-- ---------- Phones (multi-valued: some persons have two) ----------
INSERT INTO person_phone (person_id, phone, phone_type) VALUES
(1, '0551234567', 'Mobile'), (1, '0138001122', 'Home'),
(2, '0567654321', 'Mobile'),
(3, '0501112233', 'Mobile'),
(4, '0509876543', 'Mobile'), (4, '0138004455', 'Work'),
(5, '0501234567', 'Mobile'),
(6, '0544321987', 'Mobile'),
(8, '0533445566', 'Mobile'),
(9, '0599887766', 'Mobile'),
(10,'0522113344', 'Mobile'), (10, '0138009988', 'Home'),
(11,'0505555555', 'Work'), (12,'0506666666', 'Work'), (13,'0507771111', 'Work'), (14,'0507772222', 'Work'),
(15,'0507777777', 'Mobile'), (16,'0508881111', 'Mobile'), (17,'0508882222', 'Work'),
(18,'0508883333', 'Work'), (19,'0508884444', 'Work'), (20,'0508885555', 'Mobile');

-- ---------- Departments (manager set after doctors exist) ----------
INSERT INTO department (dept_id, dept_name, location) VALUES
(1, 'Cardiology',        'Building A - Floor 2'),
(2, 'Pediatrics',        'Building B - Floor 1'),
(3, 'General Surgery',   'Building C - Floor 3'),
(4, 'Internal Medicine', 'Building A - Floor 1'),
(5, 'Emergency',         'Building A - Ground'),
(6, 'Radiology',         'Building B - Basement');

-- ---------- Staff and subclasses ----------
INSERT INTO staff (staff_id, person_id, hire_date, salary, staff_type) VALUES
(1, 11, '2015-03-01', 32000.00, 'Doctor'),
(2, 12, '2018-07-15', 26000.00, 'Doctor'),
(3, 13, '2016-09-10', 30000.00, 'Doctor'),
(4, 14, '2021-01-20', 21000.00, 'Doctor'),
(5, 15, '2019-09-10',  9500.00, 'Nurse'),
(6, 16, '2022-02-01',  8800.00, 'Nurse'),
(7, 17, '2020-05-05',  7500.00, 'Receptionist'),
(8, 18, '2017-11-11', 14000.00, 'Pharmacist'),
(9, 19, '2019-03-03', 12000.00, 'LabTechnician'),
(10,20, '2023-08-01', 18000.00, 'Administrator');

INSERT INTO doctor (doctor_id, staff_id, dept_id, supervisor_id, license_number, specialization, available_days) VALUES
(1, 1, 1, NULL, 'SCFHS-DR-1001', 'Cardiologist',       'Sun-Tue-Thu'),
(2, 2, 2, NULL, 'SCFHS-DR-1002', 'Pediatrician',       'Mon-Wed'),
(3, 3, 3, NULL, 'SCFHS-DR-1003', 'General Surgeon',    'Sun-Mon-Wed'),
(4, 4, 4, 1,    'SCFHS-DR-1004', 'Internal Medicine',  'Sun-Thu');

UPDATE department SET manager_id = 1 WHERE dept_id = 1;
UPDATE department SET manager_id = 2 WHERE dept_id = 2;
UPDATE department SET manager_id = 3 WHERE dept_id = 3;

INSERT INTO nurse (nurse_id, staff_id, shift_type, license_number) VALUES
(1, 5, 'Morning', 'SCFHS-NR-2233'),
(2, 6, 'Night',   'SCFHS-NR-2234');
INSERT INTO receptionist (receptionist_id, staff_id, desk_number) VALUES (1, 7, 'D-01');
INSERT INTO pharmacist (pharmacist_id, staff_id, license_number) VALUES (1, 8, 'SCFHS-PH-3301');
INSERT INTO lab_technician (labtech_id, staff_id, lab_section) VALUES (1, 9, 'Hematology');
INSERT INTO administrator (admin_id, staff_id, access_level) VALUES (1, 10, 'Full');

-- ---------- Rooms ----------
INSERT INTO room (room_id, room_number, type, status, capacity, floor) VALUES
(1,  'A-101', 'Private',   'Occupied',    1, 1),
(2,  'A-102', 'Private',   'Available',   1, 1),
(3,  'A-103', 'General',   'Occupied',    2, 1),
(4,  'A-104', 'General',   'Available',   2, 1),
(5,  'B-201', 'ICU',       'Occupied',    1, 2),
(6,  'B-202', 'ICU',       'Available',   1, 2),
(7,  'B-203', 'Ward',      'Available',   6, 2),
(8,  'B-204', 'Ward',      'Maintenance', 6, 2),
(9,  'C-301', 'Operation', 'Available',   1, 3),
(10, 'C-302', 'Operation', 'Available',   1, 3),
(11, 'C-303', 'General',   'Available',   2, 3),
(12, 'C-304', 'Private',   'Available',   1, 3);

-- ---------- Patients (address and emergency contact are composite attributes) ----------
INSERT INTO patient (patient_id, person_id, room_id, blood_type, insurance_number, city, street, zip_code, emg_name, emg_phone) VALUES
(1,  1,  1,    'A+',  'INS-1001', 'Dammam',  'King Saud St',      '32241', 'Kareem Ali',     '0509999999'),
(2,  2,  5,    'O-',  'INS-1002', 'Khobar',  'Prince Turki St',   '34426', 'Mona Nasser',    '0508888888'),
(3,  3,  NULL, 'B+',  'INS-1003', 'Dammam',  'Al-Faisaliyah Rd',  '32272', NULL,             NULL),
(4,  4,  3,    'AB+', 'INS-1004', 'Riyadh',  'Olaya St',          '12211', 'Nora Al-Harbi',  '0507777000'),
(5,  5,  NULL, 'O+',  'INS-1005', 'Makkah',  'Ibrahim Al-Khalil', '24231', 'Salem Faisal',   '0500001111'),
(6,  6,  NULL, 'A-',  NULL,       'Jubail',  'Jubail Industrial', '35514', 'Fahad Al-Qahtani','0500002222'),
(7,  7,  3,    'B-',  'INS-1007', 'Qatif',   'Al-Quds St',        '32611', NULL,             NULL),
(8,  8,  NULL, 'O+',  'INS-1008', 'Riyadh',  'Tahlia St',         '12241', 'Saad Al-Shehri', '0500003333'),
(9,  9,  NULL, 'A+',  NULL,       'Dhahran', 'University Rd',     '31261', 'Hamad Al-Mutairi','0500004444'),
(10, 10, NULL, 'AB-', 'INS-1010', 'Hofuf',   'King Abdullah Rd',  '36361', 'Sultan Al-Otaibi','0500005555');

-- ---------- Medications ----------
INSERT INTO medication (medication_id, code, name, stock_quantity, price, reorder_level) VALUES
(1,  'M-001', 'Paracetamol 500mg',   200,   5.00, 50),
(2,  'M-002', 'Amoxicillin 250mg',   150,  12.00, 40),
(3,  'M-003', 'Atenolol 50mg',        80,  18.50, 30),
(4,  'M-004', 'Ibuprofen 400mg',     300,   7.25, 60),
(5,  'M-005', 'Insulin Pen',          12, 110.00, 20),
(6,  'M-006', 'Saline 500ml',        210,  12.00, 50),
(7,  'M-007', 'Omeprazole 20mg',      95,  15.75, 30),
(8,  'M-008', 'Salbutamol Inhaler',   18,  32.00, 25),
(9,  'M-009', 'Metformin 500mg',     140,   9.50, 40),
(10, 'M-010', 'Azithromycin 250mg',   60,  28.00, 20);

SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Appointments (past ones completed/cancelled, future ones scheduled) ----------
INSERT INTO appointment (patient_id, doctor_id, appt_datetime, type, status, notes) VALUES
(1, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 20 DAY), '09:30:00'), 'Checkup',      'Completed', 'Blood pressure review'),
(2, 2, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 15 DAY), '10:00:00'), 'Consultation', 'Completed', NULL),
(3, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 10 DAY), '11:00:00'), 'Follow-up',    'Cancelled', 'Patient travelling'),
(4, 4, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY),  '08:30:00'), 'Checkup',      'Completed', NULL),
(5, 3, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY),  '13:00:00'), 'Consultation', 'Completed', 'Pre-surgery assessment'),
(1, 1, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY),  '09:00:00'), 'Follow-up',    'Scheduled', NULL),
(6, 2, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY),  '10:30:00'), 'Checkup',      'Scheduled', NULL),
(8, 4, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY),  '11:15:00'), 'Consultation', 'Scheduled', NULL),
(9, 2, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 3 DAY),  '09:45:00'), 'Checkup',      'Scheduled', 'School vaccination'),
(10,1, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 3 DAY),  '12:00:00'), 'Follow-up',    'Scheduled', NULL),
(7, 4, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 4 DAY),  '08:00:00'), 'Checkup',      'Scheduled', NULL),
(2, 1, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 5 DAY),  '14:00:00'), 'Emergency',    'Scheduled', NULL);

-- ---------- Medical records (weak entity: record_no is numbered by trigger) ----------
INSERT INTO medical_record (patient_id, record_no, doctor_id, record_date, temperature, pulse, diagnosis, treatment) VALUES
(1,  0, 1, DATE_SUB(NOW(), INTERVAL 20 DAY), 37.0, 82,  'Hypertension',          'Atenolol 50mg daily, low-salt diet'),
(2,  0, 2, DATE_SUB(NOW(), INTERVAL 15 DAY), 38.4, 96,  'Influenza',             'Rest, fluids, paracetamol'),
(4,  0, 4, DATE_SUB(NOW(), INTERVAL 5 DAY),  36.9, 110, 'Heart arrhythmia',      'Beta blockers, cardiology referral'),
(5,  0, 3, DATE_SUB(NOW(), INTERVAL 2 DAY),  37.2, 78,  'Acute appendicitis',    'Appendectomy scheduled'),
(1,  0, 1, DATE_SUB(NOW(), INTERVAL 3 DAY),  36.8, 76,  'Hypertension follow-up','Continue current medication'),
(7,  0, 4, DATE_SUB(NOW(), INTERVAL 8 DAY),  37.5, 88,  'Type 2 diabetes',       'Metformin 500mg twice daily'),
(8,  0, 4, DATE_SUB(NOW(), INTERVAL 12 DAY), 37.1, 72,  'Gastritis',             'Omeprazole 20mg'),
(9,  0, 2, DATE_SUB(NOW(), INTERVAL 30 DAY), 38.9, 120, 'Asthma attack',         'Salbutamol inhaler'),
(10, 0, 1, DATE_SUB(NOW(), INTERVAL 40 DAY), 36.7, 90,  'Coronary artery disease','Bypass surgery'),
(6,  0, 2, DATE_SUB(NOW(), INTERVAL 7 DAY),  37.8, 84,  'Tonsillitis',           'Azithromycin 250mg');

-- ---------- Prescriptions and items (N-to-M) ----------
INSERT INTO prescription (prescription_id, patient_id, doctor_id, issue_date, status) VALUES
(1, 1,  1, DATE_SUB(NOW(), INTERVAL 20 DAY), 'Dispensed'),
(2, 2,  2, DATE_SUB(NOW(), INTERVAL 15 DAY), 'Dispensed'),
(3, 4,  4, DATE_SUB(NOW(), INTERVAL 5 DAY),  'Active'),
(4, 7,  4, DATE_SUB(NOW(), INTERVAL 8 DAY),  'Active'),
(5, 8,  4, DATE_SUB(NOW(), INTERVAL 12 DAY), 'Dispensed'),
(6, 9,  2, DATE_SUB(NOW(), INTERVAL 30 DAY), 'Dispensed'),
(7, 6,  2, DATE_SUB(NOW(), INTERVAL 7 DAY),  'Active'),
(8, 1,  1, DATE_SUB(NOW(), INTERVAL 3 DAY),  'Active'),
(9, 10, 1, DATE_SUB(NOW(), INTERVAL 40 DAY), 'Cancelled'),
(10,5,  3, DATE_SUB(NOW(), INTERVAL 2 DAY),  'Active');

INSERT INTO prescription_item (prescription_id, medication_id, dosage, quantity) VALUES
(1, 3, '1 tablet daily',        30), (1, 1, 'As needed',  20),
(2, 1, '2 tablets every 6h',    16), (2, 2, '1 capsule 3x daily', 21),
(3, 3, '1 tablet daily',        60),
(4, 9, '1 tablet twice daily',  60),
(5, 7, '1 capsule before meal', 28),
(6, 8, '2 puffs when needed',    1),
(7, 10,'1 tablet daily',         3), (7, 1, 'As needed', 10),
(8, 3, '1 tablet daily',        30),
(9, 4, '1 tablet 3x daily',     15),
(10,1, '2 tablets every 6h',    12), (10, 2, '1 capsule 3x daily', 15);

-- ---------- Surgeries ----------
INSERT INTO surgery (surgery_id, patient_id, doctor_id, room_id, surgery_type, surgery_date, outcome, cost) VALUES
(1, 10, 3, 9,  'Coronary bypass',  DATE_SUB(NOW(), INTERVAL 35 DAY), 'Successful',  45000.00),
(2, 2,  3, 9,  'Appendectomy',     DATE_SUB(NOW(), INTERVAL 14 DAY), 'Successful',   8000.00),
(3, 5,  3, 10, 'Appendectomy',     DATE_ADD(NOW(), INTERVAL 2 DAY),  NULL,           8000.00),
(4, 4,  3, 10, 'Pacemaker implant',DATE_ADD(NOW(), INTERVAL 6 DAY),  NULL,          30000.00);

-- ---------- Bills (total = amount + 15% VAT, computed by MySQL) ----------
INSERT INTO bill (patient_id, surgery_id, description, amount, bill_date, status, payment_method, paid_at) VALUES
(1,  NULL, 'Consultation',          500.00, DATE_SUB(NOW(), INTERVAL 20 DAY), 'Paid',     'Card',      DATE_SUB(NOW(), INTERVAL 20 DAY)),
(2,  2,    'Appendectomy',         8000.00, DATE_SUB(NOW(), INTERVAL 14 DAY), 'Paid',     'Insurance', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(2,  NULL, 'Consultation',          350.00, DATE_SUB(NOW(), INTERVAL 15 DAY), 'Pending',  NULL,        NULL),
(3,  NULL, 'Follow-up visit',       200.00, DATE_SUB(NOW(), INTERVAL 10 DAY), 'Cancelled',NULL,        NULL),
(4,  NULL, 'ECG and consultation',  750.00, DATE_SUB(NOW(), INTERVAL 5 DAY),  'Pending',  NULL,        NULL),
(5,  NULL, 'Pre-surgery tests',     420.00, DATE_SUB(NOW(), INTERVAL 2 DAY),  'Pending',  NULL,        NULL),
(7,  NULL, 'Diabetes clinic',       300.00, DATE_SUB(NOW(), INTERVAL 8 DAY),  'Paid',     'Cash',      DATE_SUB(NOW(), INTERVAL 8 DAY)),
(8,  NULL, 'Endoscopy',            1800.00, DATE_SUB(NOW(), INTERVAL 12 DAY), 'Paid',     'Online',    DATE_SUB(NOW(), INTERVAL 11 DAY)),
(9,  NULL, 'Emergency visit',       650.00, DATE_SUB(NOW(), INTERVAL 30 DAY), 'Paid',     'Insurance', DATE_SUB(NOW(), INTERVAL 29 DAY)),
(10, 1,    'Coronary bypass',     45000.00, DATE_SUB(NOW(), INTERVAL 35 DAY), 'Pending',  NULL,        NULL),
(6,  NULL, 'Consultation',          250.00, DATE_SUB(NOW(), INTERVAL 7 DAY),  'Pending',  NULL,        NULL);

-- ---------- Lab requests ----------
INSERT INTO lab_request (patient_id, doctor_id, labtech_id, test_name, priority, status, requested_at, result_text, completed_at) VALUES
(1, 1, 1,    'Lipid profile',      'Normal', 'Completed', DATE_SUB(NOW(), INTERVAL 20 DAY), 'LDL 3.1 mmol/L (borderline)', DATE_SUB(NOW(), INTERVAL 19 DAY)),
(2, 2, 1,    'CBC',                'Urgent', 'Completed', DATE_SUB(NOW(), INTERVAL 15 DAY), 'WBC 12.4 (high)',             DATE_SUB(NOW(), INTERVAL 15 DAY)),
(4, 4, NULL, 'Cardiac enzymes',    'Urgent', 'Pending',   DATE_SUB(NOW(), INTERVAL 1 DAY),  NULL, NULL),
(5, 3, NULL, 'Blood group & cross-match','Urgent','Pending', DATE_SUB(NOW(), INTERVAL 1 DAY), NULL, NULL),
(7, 4, NULL, 'HbA1c',              'Normal', 'Pending',   DATE_SUB(NOW(), INTERVAL 2 DAY),  NULL, NULL),
(8, 4, 1,    'H. pylori test',     'Normal', 'Completed', DATE_SUB(NOW(), INTERVAL 12 DAY), 'Negative',                    DATE_SUB(NOW(), INTERVAL 11 DAY)),
(9, 2, 1,    'Chest X-ray review', 'Normal', 'Completed', DATE_SUB(NOW(), INTERVAL 30 DAY), 'No consolidation',            DATE_SUB(NOW(), INTERVAL 30 DAY)),
(10,1, NULL, 'Lipid profile',      'Normal', 'Pending',   DATE_SUB(NOW(), INTERVAL 3 DAY),  NULL, NULL),
(6, 2, 1,    'Throat swab',        'Normal', 'Completed', DATE_SUB(NOW(), INTERVAL 7 DAY),  'Group A strep positive',      DATE_SUB(NOW(), INTERVAL 6 DAY)),
(3, 1, NULL, 'Thyroid panel',      'Normal', 'Pending',   NOW(), NULL, NULL);

-- ---------- Emergency triage (level 1 = most urgent) ----------
INSERT INTO triage_case (patient_id, level, complaint, arrived_at) VALUES
(3,  4, 'Sprained ankle',              DATE_SUB(NOW(), INTERVAL 95 MINUTE)),
(5,  3, 'Abdominal pain',              DATE_SUB(NOW(), INTERVAL 70 MINUTE)),
(6,  2, 'Chest pain',                  DATE_SUB(NOW(), INTERVAL 20 MINUTE)),
(8,  3, 'High fever',                  DATE_SUB(NOW(), INTERVAL 45 MINUTE)),
(9,  5, 'Prescription refill request', DATE_SUB(NOW(), INTERVAL 120 MINUTE));
