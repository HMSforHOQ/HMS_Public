-- =====================================================================
--  HMS - Hospital Management System
--  01_schema.sql : tables mapped from the EERD (CIS 235 Milestone 2)
--
--  EERD concepts shown in this schema
--   * Specialization (disjoint, total):  person -> patient / staff
--                                        staff  -> doctor / nurse / receptionist /
--                                                  pharmacist / lab_technician / administrator
--   * Strong entities ......... person, department, room, medication, ...
--   * Weak entity ............. medical_record  (PK = patient_id + record_no)
--   * 1-to-1 relationships .... person - user_account, department.manager - doctor
--   * 1-to-N relationships .... department - doctor, patient - appointment, ...
--   * N-to-M relationship ..... prescription - medication  (prescription_item)
--   * Recursive relationship .. doctor.supervisor_id -> doctor
--   * Total participation ..... every doctor works in a department (NOT NULL)
--   * Partial participation ... a patient may or may not occupy a room (NULL)
--   * Composite attribute ..... patient address  (city, street, zip_code)
--   * Multi-valued attribute .. person phones    (person_phone table)
--   * Computed (derived) ...... bill.total (generated column), age (fn_age)
-- =====================================================================
SET FOREIGN_KEY_CHECKS = 0;

-- ---------- PERSON (superclass of patient and staff) ----------
CREATE TABLE IF NOT EXISTS person (
    person_id      INT AUTO_INCREMENT PRIMARY KEY,
    first_name     VARCHAR(50)  NOT NULL,
    last_name      VARCHAR(50)  NOT NULL,
    email          VARCHAR(100) NULL UNIQUE,
    gender         ENUM('M','F') NOT NULL,
    date_of_birth  DATE         NOT NULL,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_person_dob   CHECK (date_of_birth >= '1900-01-01'),
    CONSTRAINT chk_person_email CHECK (email IS NULL OR email LIKE '%_@_%._%')
) ENGINE = InnoDB;

-- ---------- PERSON_PHONE (multi-valued attribute of person) ----------
CREATE TABLE IF NOT EXISTS person_phone (
    person_id   INT          NOT NULL,
    phone       VARCHAR(15)  NOT NULL,
    phone_type  ENUM('Mobile','Home','Work') NOT NULL DEFAULT 'Mobile',
    PRIMARY KEY (person_id, phone),
    CONSTRAINT fk_phone_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE CASCADE,
    CONSTRAINT chk_phone_digits CHECK (phone REGEXP '^[0-9]{10,15}$')
) ENGINE = InnoDB;

-- ---------- DEPARTMENT (managed by one doctor: 1-to-1) ----------
CREATE TABLE IF NOT EXISTS department (
    dept_id     INT AUTO_INCREMENT PRIMARY KEY,
    dept_name   VARCHAR(100) NOT NULL UNIQUE,
    location    VARCHAR(100),
    manager_id  INT NULL UNIQUE,
    CONSTRAINT fk_dept_manager FOREIGN KEY (manager_id) REFERENCES doctor(doctor_id) ON DELETE SET NULL
) ENGINE = InnoDB;

-- ---------- STAFF (subclass of person, superclass of the job roles) ----------
CREATE TABLE IF NOT EXISTS staff (
    staff_id    INT AUTO_INCREMENT PRIMARY KEY,
    person_id   INT NOT NULL UNIQUE,
    hire_date   DATE NOT NULL,
    salary      DECIMAL(10,2) NOT NULL DEFAULT 0,
    staff_type  ENUM('Doctor','Nurse','Receptionist','Pharmacist','LabTechnician','Administrator') NOT NULL,
    CONSTRAINT fk_staff_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE CASCADE,
    CONSTRAINT chk_staff_salary CHECK (salary >= 0)
) ENGINE = InnoDB;

-- ---------- STAFF SUBCLASSES (one per team member) ----------
CREATE TABLE IF NOT EXISTS doctor (
    doctor_id       INT AUTO_INCREMENT PRIMARY KEY,
    staff_id        INT NOT NULL UNIQUE,
    dept_id         INT NOT NULL,
    supervisor_id   INT NULL,
    license_number  VARCHAR(50) NOT NULL UNIQUE,
    specialization  VARCHAR(100),
    available_days  VARCHAR(100),
    CONSTRAINT fk_doctor_staff      FOREIGN KEY (staff_id)      REFERENCES staff(staff_id) ON DELETE CASCADE,
    CONSTRAINT fk_doctor_dept       FOREIGN KEY (dept_id)       REFERENCES department(dept_id),
    CONSTRAINT fk_doctor_supervisor FOREIGN KEY (supervisor_id) REFERENCES doctor(doctor_id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS nurse (
    nurse_id        INT AUTO_INCREMENT PRIMARY KEY,
    staff_id        INT NOT NULL UNIQUE,
    shift_type      ENUM('Morning','Evening','Night') NOT NULL DEFAULT 'Morning',
    license_number  VARCHAR(50) UNIQUE,
    CONSTRAINT fk_nurse_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS receptionist (
    receptionist_id INT AUTO_INCREMENT PRIMARY KEY,
    staff_id        INT NOT NULL UNIQUE,
    desk_number     VARCHAR(10),
    CONSTRAINT fk_recep_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS pharmacist (
    pharmacist_id   INT AUTO_INCREMENT PRIMARY KEY,
    staff_id        INT NOT NULL UNIQUE,
    license_number  VARCHAR(50) UNIQUE,
    CONSTRAINT fk_pharm_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS lab_technician (
    labtech_id   INT AUTO_INCREMENT PRIMARY KEY,
    staff_id     INT NOT NULL UNIQUE,
    lab_section  VARCHAR(50),
    CONSTRAINT fk_labtech_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS administrator (
    admin_id      INT AUTO_INCREMENT PRIMARY KEY,
    staff_id      INT NOT NULL UNIQUE,
    access_level  ENUM('Full','Limited') NOT NULL DEFAULT 'Full',
    CONSTRAINT fk_admin_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------- ROOM ----------
CREATE TABLE IF NOT EXISTS room (
    room_id      INT AUTO_INCREMENT PRIMARY KEY,
    room_number  VARCHAR(10) NOT NULL UNIQUE,
    type         ENUM('General','Private','ICU','Ward','Operation') NOT NULL DEFAULT 'General',
    status       ENUM('Available','Occupied','Maintenance') NOT NULL DEFAULT 'Available',
    capacity     INT NOT NULL DEFAULT 1,
    floor        INT NOT NULL DEFAULT 1,
    CONSTRAINT chk_room_capacity CHECK (capacity BETWEEN 1 AND 10)
) ENGINE = InnoDB;

-- ---------- PATIENT (subclass of person) ----------
CREATE TABLE IF NOT EXISTS patient (
    patient_id        INT AUTO_INCREMENT PRIMARY KEY,
    person_id         INT NOT NULL UNIQUE,
    room_id           INT NULL,
    blood_type        ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NULL,
    insurance_number  VARCHAR(50) NULL UNIQUE,
    -- composite attribute: address
    city              VARCHAR(50),
    street            VARCHAR(100),
    zip_code          VARCHAR(10),
    -- composite attribute: emergency contact
    emg_name          VARCHAR(100),
    emg_phone         VARCHAR(15),
    registered_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_patient_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE CASCADE,
    CONSTRAINT fk_patient_room   FOREIGN KEY (room_id)   REFERENCES room(room_id) ON DELETE SET NULL,
    CONSTRAINT chk_patient_zip   CHECK (zip_code IS NULL OR zip_code REGEXP '^[0-9]{5}$'),
    CONSTRAINT chk_patient_emg   CHECK (emg_phone IS NULL OR emg_phone REGEXP '^[0-9]{10,15}$')
) ENGINE = InnoDB;

-- ---------- APPOINTMENT (patient BOOKS, doctor ATTENDS) ----------
CREATE TABLE IF NOT EXISTS appointment (
    appt_id        INT AUTO_INCREMENT PRIMARY KEY,
    patient_id     INT NOT NULL,
    doctor_id      INT NOT NULL,
    appt_datetime  DATETIME NOT NULL,
    type           ENUM('Checkup','Follow-up','Consultation','Emergency') NOT NULL DEFAULT 'Checkup',
    status         ENUM('Scheduled','Completed','Cancelled') NOT NULL DEFAULT 'Scheduled',
    notes          VARCHAR(255),
    CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT fk_appt_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor(doctor_id),
    CONSTRAINT uq_doctor_slot  UNIQUE (doctor_id, appt_datetime)
) ENGINE = InnoDB;

-- ---------- MEDICAL_RECORD (weak entity owned by patient) ----------
CREATE TABLE IF NOT EXISTS medical_record (
    patient_id    INT NOT NULL,
    record_no     INT NOT NULL,
    doctor_id     INT NOT NULL,
    record_date   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    temperature   DECIMAL(4,1) NULL,
    pulse         INT NULL,
    diagnosis     TEXT NOT NULL,
    treatment     TEXT,
    notes_html    MEDIUMTEXT,
    PRIMARY KEY (patient_id, record_no),
    CONSTRAINT fk_record_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT fk_record_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor(doctor_id),
    CONSTRAINT chk_record_temp   CHECK (temperature IS NULL OR temperature BETWEEN 30 AND 45),
    CONSTRAINT chk_record_pulse  CHECK (pulse IS NULL OR pulse BETWEEN 20 AND 250)
) ENGINE = InnoDB;

-- ---------- ATTACHMENT (rich content: X-ray images, audio notes) ----------
CREATE TABLE IF NOT EXISTS attachment (
    attachment_id  INT AUTO_INCREMENT PRIMARY KEY,
    patient_id     INT NOT NULL,
    record_no      INT NOT NULL,
    kind           ENUM('Image','Audio','Document') NOT NULL,
    file_name      VARCHAR(255) NOT NULL,
    mime_type      VARCHAR(100),
    content        MEDIUMBLOB NOT NULL,
    uploaded_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_attachment_record FOREIGN KEY (patient_id, record_no)
        REFERENCES medical_record(patient_id, record_no) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------- MEDICATION ----------
CREATE TABLE IF NOT EXISTS medication (
    medication_id   INT AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(20)  NOT NULL UNIQUE,
    name            VARCHAR(100) NOT NULL,
    stock_quantity  INT NOT NULL DEFAULT 0,
    price           DECIMAL(10,2) NOT NULL,
    reorder_level   INT NOT NULL DEFAULT 20,
    CONSTRAINT chk_med_stock CHECK (stock_quantity >= 0),
    CONSTRAINT chk_med_price CHECK (price > 0)
) ENGINE = InnoDB;

-- ---------- PRESCRIPTION (doctor ISSUES to patient) ----------
CREATE TABLE IF NOT EXISTS prescription (
    prescription_id  INT AUTO_INCREMENT PRIMARY KEY,
    patient_id       INT NOT NULL,
    doctor_id        INT NOT NULL,
    issue_date       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status           ENUM('Active','Dispensed','Cancelled') NOT NULL DEFAULT 'Active',
    CONSTRAINT fk_rx_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT fk_rx_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor(doctor_id)
) ENGINE = InnoDB;

-- ---------- PRESCRIPTION_ITEM (N-to-M bridge: prescription CONTAINS medication) ----------
CREATE TABLE IF NOT EXISTS prescription_item (
    prescription_id  INT NOT NULL,
    medication_id    INT NOT NULL,
    dosage           VARCHAR(50) NOT NULL,
    quantity         INT NOT NULL,
    PRIMARY KEY (prescription_id, medication_id),
    CONSTRAINT fk_item_rx  FOREIGN KEY (prescription_id) REFERENCES prescription(prescription_id) ON DELETE CASCADE,
    CONSTRAINT fk_item_med FOREIGN KEY (medication_id)   REFERENCES medication(medication_id),
    CONSTRAINT chk_item_qty CHECK (quantity > 0)
) ENGINE = InnoDB;

-- ---------- SURGERY (patient UNDERGOES, doctor PERFORMS) ----------
CREATE TABLE IF NOT EXISTS surgery (
    surgery_id    INT AUTO_INCREMENT PRIMARY KEY,
    patient_id    INT NOT NULL,
    doctor_id     INT NOT NULL,
    room_id       INT NULL,
    surgery_type  VARCHAR(100) NOT NULL,
    surgery_date  DATETIME NOT NULL,
    outcome       TEXT,
    cost          DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT fk_surgery_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT fk_surgery_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor(doctor_id),
    CONSTRAINT fk_surgery_room    FOREIGN KEY (room_id)    REFERENCES room(room_id) ON DELETE SET NULL,
    CONSTRAINT chk_surgery_cost   CHECK (cost >= 0)
) ENGINE = InnoDB;

-- ---------- BILL (total is a computed / generated column) ----------
CREATE TABLE IF NOT EXISTS bill (
    bill_id         INT AUTO_INCREMENT PRIMARY KEY,
    patient_id      INT NOT NULL,
    surgery_id      INT NULL,
    description     VARCHAR(150) NOT NULL DEFAULT 'Medical services',
    amount          DECIMAL(10,2) NOT NULL,
    vat_rate        DECIMAL(4,2)  NOT NULL DEFAULT 0.15,
    total           DECIMAL(12,2) GENERATED ALWAYS AS (ROUND(amount * (1 + vat_rate), 2)) STORED,
    bill_date       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status          ENUM('Pending','Paid','Cancelled') NOT NULL DEFAULT 'Pending',
    payment_method  ENUM('Cash','Card','Insurance','Online') NULL,
    paid_at         DATETIME NULL,
    CONSTRAINT fk_bill_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT fk_bill_surgery FOREIGN KEY (surgery_id) REFERENCES surgery(surgery_id) ON DELETE SET NULL,
    CONSTRAINT chk_bill_amount CHECK (amount > 0),
    CONSTRAINT chk_bill_vat    CHECK (vat_rate BETWEEN 0 AND 1)
) ENGINE = InnoDB;

-- ---------- LAB_REQUEST ----------
CREATE TABLE IF NOT EXISTS lab_request (
    request_id    INT AUTO_INCREMENT PRIMARY KEY,
    patient_id    INT NOT NULL,
    doctor_id     INT NOT NULL,
    labtech_id    INT NULL,
    test_name     VARCHAR(100) NOT NULL,
    priority      ENUM('Normal','Urgent') NOT NULL DEFAULT 'Normal',
    status        ENUM('Pending','Completed') NOT NULL DEFAULT 'Pending',
    requested_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    result_text   TEXT,
    completed_at  DATETIME NULL,
    CONSTRAINT fk_lab_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT fk_lab_doctor  FOREIGN KEY (doctor_id)  REFERENCES doctor(doctor_id),
    CONSTRAINT fk_lab_tech    FOREIGN KEY (labtech_id) REFERENCES lab_technician(labtech_id) ON DELETE SET NULL
) ENGINE = InnoDB;

-- ---------- USER_ACCOUNT (1-to-1 with person: login + role) ----------
CREATE TABLE IF NOT EXISTS user_account (
    user_id          INT AUTO_INCREMENT PRIMARY KEY,
    person_id        INT NOT NULL UNIQUE,
    username         VARCHAR(50) NOT NULL UNIQUE,
    password_hash    VARCHAR(255) NOT NULL,
    role             ENUM('Administrator','Doctor','Nurse','Receptionist','Pharmacist','LabTechnician') NOT NULL,
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    failed_attempts  INT NOT NULL DEFAULT 0,
    last_login       DATETIME NULL,
    locked_until     DATETIME NULL,                    -- set after 5 wrong passwords or codes
    must_change      BOOLEAN NOT NULL DEFAULT FALSE,   -- the first password was chosen by somebody else
    mfa_secret       VARCHAR(255) NULL,                -- two-step sign-in is on when this is set (encrypted, see SecretBox)
    mfa_last_step    BIGINT NOT NULL DEFAULT 0,        -- last code used, so a code works only once
    CONSTRAINT fk_account_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------- AUDIT_LOG (data governance: who changed what and when) ----------
CREATE TABLE IF NOT EXISTS audit_log (
    log_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    table_name  VARCHAR(50) NOT NULL,
    record_id   VARCHAR(50),
    action      VARCHAR(20) NOT NULL,
    username    VARCHAR(100),
    details     VARCHAR(500),
    logged_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_time (logged_at)
) ENGINE = InnoDB;

-- ---------- TRIAGE_CASE (emergency arrivals, ordered by level and then arrival) ----------
CREATE TABLE IF NOT EXISTS triage_case (
    triage_id        INT AUTO_INCREMENT PRIMARY KEY,
    patient_id       INT NOT NULL,
    level            TINYINT NOT NULL,
    complaint        VARCHAR(200) NOT NULL,
    arrived_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status           ENUM('Waiting','Called','Left') NOT NULL DEFAULT 'Waiting',
    called_at        DATETIME NULL,
    -- a patient can wait only once at a time (NULLs are ignored by UNIQUE)
    waiting_patient  INT GENERATED ALWAYS AS (IF(status = 'Waiting', patient_id, NULL)) VIRTUAL,
    CONSTRAINT fk_triage_patient FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE CASCADE,
    CONSTRAINT uq_triage_waiting UNIQUE (waiting_patient),
    CONSTRAINT chk_triage_level  CHECK (level BETWEEN 1 AND 5)
) ENGINE = InnoDB;

-- ---------- CORRIDOR (edges of the hospital map; weights in metres) ----------
CREATE TABLE IF NOT EXISTS corridor (
    place_a  VARCHAR(40) NOT NULL,
    place_b  VARCHAR(40) NOT NULL,
    metres   INT NOT NULL,
    PRIMARY KEY (place_a, place_b),
    CONSTRAINT chk_corridor_metres CHECK (metres >= 0)
) ENGINE = InnoDB;

SET FOREIGN_KEY_CHECKS = 1;
