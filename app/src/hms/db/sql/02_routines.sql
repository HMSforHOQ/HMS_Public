-- =====================================================================
--  HMS - 02_routines.sql : functions, stored procedures, triggers, views
--  Runs in MySQL Workbench as-is, and through the app's SqlScriptRunner.
--
--  The application sets two session variables on every connection:
--    @app_user     the signed-in HMS username (written into audit_log)
--    @hms_restore  1 only while a backup is being restored (triggers then skip checks)
-- =====================================================================

-- ======================== FUNCTIONS ========================
DROP FUNCTION IF EXISTS fn_age;
DROP FUNCTION IF EXISTS fn_patient_age;
DROP FUNCTION IF EXISTS fn_patient_balance;
DROP FUNCTION IF EXISTS fn_full_name;

DELIMITER $$

-- Derived attribute: age in years from a date of birth
CREATE FUNCTION fn_age(p_dob DATE) RETURNS INT
    NOT DETERMINISTIC NO SQL
BEGIN
    RETURN TIMESTAMPDIFF(YEAR, p_dob, CURDATE());
END$$

CREATE FUNCTION fn_patient_age(p_patient_id INT) RETURNS INT
    NOT DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_age INT;
    SELECT fn_age(pe.date_of_birth) INTO v_age
    FROM patient pa JOIN person pe ON pe.person_id = pa.person_id
    WHERE pa.patient_id = p_patient_id;
    RETURN v_age;
END$$

-- Amount the patient still owes (pending bills, VAT included)
CREATE FUNCTION fn_patient_balance(p_patient_id INT) RETURNS DECIMAL(12,2)
    NOT DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_total DECIMAL(12,2);
    SELECT COALESCE(SUM(total), 0) INTO v_total
    FROM bill WHERE patient_id = p_patient_id AND status = 'Pending';
    RETURN v_total;
END$$

CREATE FUNCTION fn_full_name(p_person_id INT) RETURNS VARCHAR(101)
    NOT DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_name VARCHAR(101);
    SELECT CONCAT(first_name, ' ', last_name) INTO v_name FROM person WHERE person_id = p_person_id;
    RETURN v_name;
END$$

DELIMITER ;

-- ======================== STORED PROCEDURES ========================
DROP PROCEDURE IF EXISTS sp_register_patient;
DROP PROCEDURE IF EXISTS sp_dispense_prescription;
DROP PROCEDURE IF EXISTS sp_doctor_schedule;
DROP PROCEDURE IF EXISTS sp_monthly_revenue;

DELIMITER $$

-- Registers a patient in ONE transaction: person + phone + patient.
-- If any insert fails, everything is rolled back.
CREATE PROCEDURE sp_register_patient(
    IN  p_first_name  VARCHAR(50),
    IN  p_last_name   VARCHAR(50),
    IN  p_gender      CHAR(1),
    IN  p_dob         DATE,
    IN  p_email       VARCHAR(100),
    IN  p_phone       VARCHAR(15),
    IN  p_blood_type  VARCHAR(3),
    IN  p_insurance   VARCHAR(50),
    IN  p_city        VARCHAR(50),
    IN  p_street      VARCHAR(100),
    IN  p_zip         VARCHAR(10),
    IN  p_emg_name    VARCHAR(100),
    IN  p_emg_phone   VARCHAR(15),
    OUT p_patient_id  INT)
BEGIN
    DECLARE v_person_id INT;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
        INSERT INTO person (first_name, last_name, email, gender, date_of_birth)
        VALUES (p_first_name, p_last_name, NULLIF(p_email, ''), p_gender, p_dob);
        SET v_person_id = LAST_INSERT_ID();

        INSERT INTO person_phone (person_id, phone, phone_type) VALUES (v_person_id, p_phone, 'Mobile');

        INSERT INTO patient (person_id, blood_type, insurance_number, city, street, zip_code, emg_name, emg_phone)
        VALUES (v_person_id, NULLIF(p_blood_type, ''), NULLIF(p_insurance, ''), NULLIF(p_city, ''),
                NULLIF(p_street, ''), NULLIF(p_zip, ''), NULLIF(p_emg_name, ''), NULLIF(p_emg_phone, ''));
        SET p_patient_id = LAST_INSERT_ID();
    COMMIT;
END$$

-- Dispenses a whole prescription in ONE transaction.
-- Fails (and changes nothing) if the prescription is not active or any item is out of stock.
CREATE PROCEDURE sp_dispense_prescription(IN p_prescription_id INT)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_short  INT;
    DECLARE v_msg    VARCHAR(500);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
        SELECT status INTO v_status FROM prescription
        WHERE prescription_id = p_prescription_id FOR UPDATE;

        IF v_status IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Prescription not found.';
        END IF;
        IF v_status <> 'Active' THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only active prescriptions can be dispensed.';
        END IF;

        SELECT COUNT(*), GROUP_CONCAT(CONCAT(m.name, ' (need ', pi.quantity, ', have ', m.stock_quantity, ')')
                                      SEPARATOR '; ')
        INTO v_short, v_msg
        FROM prescription_item pi JOIN medication m ON m.medication_id = pi.medication_id
        WHERE pi.prescription_id = p_prescription_id AND m.stock_quantity < pi.quantity;
        IF v_short > 0 THEN
            SET v_msg = LEFT(CONCAT('Not enough stock: ', v_msg), 128);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
        END IF;

        UPDATE medication m JOIN prescription_item pi ON pi.medication_id = m.medication_id
        SET m.stock_quantity = m.stock_quantity - pi.quantity
        WHERE pi.prescription_id = p_prescription_id;

        UPDATE prescription SET status = 'Dispensed' WHERE prescription_id = p_prescription_id;
    COMMIT;
END$$

CREATE PROCEDURE sp_doctor_schedule(IN p_doctor_id INT, IN p_day DATE)
BEGIN
    SELECT a.appt_id, TIME(a.appt_datetime) AS appt_time, a.type, a.status,
           CONCAT(pe.first_name, ' ', pe.last_name) AS patient_name
    FROM appointment a
    JOIN patient pa ON pa.patient_id = a.patient_id
    JOIN person  pe ON pe.person_id  = pa.person_id
    WHERE a.doctor_id = p_doctor_id AND DATE(a.appt_datetime) = p_day
    ORDER BY a.appt_datetime;
END$$

CREATE PROCEDURE sp_monthly_revenue(IN p_year INT)
BEGIN
    SELECT MONTH(paid_at) AS month_no, COUNT(*) AS paid_bills, SUM(total) AS revenue
    FROM bill
    WHERE status = 'Paid' AND YEAR(paid_at) = p_year
    GROUP BY MONTH(paid_at)
    ORDER BY month_no;
END$$

DELIMITER ;

-- ======================== TRIGGERS ========================
DROP TRIGGER IF EXISTS trg_record_number;
DROP TRIGGER IF EXISTS trg_appointment_check;
DROP TRIGGER IF EXISTS trg_bill_paid;
DROP TRIGGER IF EXISTS trg_patient_room_bi;
DROP TRIGGER IF EXISTS trg_patient_room_bu;
DROP TRIGGER IF EXISTS trg_patient_audit_ai;
DROP TRIGGER IF EXISTS trg_patient_audit_au;
DROP TRIGGER IF EXISTS trg_patient_audit_ad;
DROP TRIGGER IF EXISTS trg_bill_audit_au;
DROP TRIGGER IF EXISTS trg_medication_audit_au;
DROP TRIGGER IF EXISTS trg_account_audit_au;
DROP TRIGGER IF EXISTS trg_record_audit_ai;
DROP TRIGGER IF EXISTS trg_bill_audit_ai;
DROP TRIGGER IF EXISTS trg_medication_audit_ai;
DROP TRIGGER IF EXISTS trg_account_audit_ai;
DROP TRIGGER IF EXISTS trg_audit_no_update;
DROP TRIGGER IF EXISTS trg_audit_no_delete;

DELIMITER $$

-- Weak entity: number each patient's records 1, 2, 3, ... (partial key)
CREATE TRIGGER trg_record_number BEFORE INSERT ON medical_record
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL OR NEW.record_no IS NULL OR NEW.record_no = 0 THEN
        SET NEW.record_no = (SELECT COALESCE(MAX(record_no), 0) + 1
                             FROM medical_record WHERE patient_id = NEW.patient_id);
    END IF;
END$$

-- Semantic integrity: no new scheduled appointments in the past,
-- and a patient cannot have two appointments at the same time.
CREATE TRIGGER trg_appointment_check BEFORE INSERT ON appointment
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        IF NEW.status = 'Scheduled' AND NEW.appt_datetime < NOW() THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Appointments cannot be scheduled in the past.';
        END IF;
        IF EXISTS (SELECT 1 FROM appointment
                   WHERE patient_id = NEW.patient_id AND appt_datetime = NEW.appt_datetime
                     AND status = 'Scheduled') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The patient already has an appointment at this time.';
        END IF;
    END IF;
END$$

-- A bill can only become Paid with a payment method; record when it was paid.
CREATE TRIGGER trg_bill_paid BEFORE UPDATE ON bill
FOR EACH ROW
BEGIN
    IF NEW.status = 'Paid' AND OLD.status <> 'Paid' THEN
        IF NEW.payment_method IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A payment method is required to mark a bill as paid.';
        END IF;
        SET NEW.paid_at = NOW();
    END IF;
    IF OLD.status = 'Paid' AND NEW.status <> 'Paid' AND @hms_restore IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A paid bill cannot be changed back.';
    END IF;
END$$

-- Keep room status in step with the patients placed in it.
CREATE TRIGGER trg_patient_room_bi BEFORE INSERT ON patient
FOR EACH ROW
BEGIN
    IF NEW.room_id IS NOT NULL AND @hms_restore IS NULL THEN
        IF (SELECT status FROM room WHERE room_id = NEW.room_id) = 'Maintenance' THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This room is under maintenance.';
        END IF;
    END IF;
END$$

CREATE TRIGGER trg_patient_room_bu BEFORE UPDATE ON patient
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL AND NOT (NEW.room_id <=> OLD.room_id) THEN
        IF NEW.room_id IS NOT NULL THEN
            IF (SELECT status FROM room WHERE room_id = NEW.room_id) = 'Maintenance' THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This room is under maintenance.';
            END IF;
            IF (SELECT COUNT(*) FROM patient WHERE room_id = NEW.room_id)
               >= (SELECT capacity FROM room WHERE room_id = NEW.room_id) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This room is already full.';
            END IF;
            UPDATE room SET status = 'Occupied' WHERE room_id = NEW.room_id;
        END IF;
        IF OLD.room_id IS NOT NULL
           AND (SELECT COUNT(*) FROM patient WHERE room_id = OLD.room_id AND patient_id <> OLD.patient_id) = 0 THEN
            UPDATE room SET status = 'Available' WHERE room_id = OLD.room_id AND status = 'Occupied';
        END IF;
    END IF;
END$$

-- ---- Audit trail (data governance) ----
CREATE TRIGGER trg_patient_audit_ai AFTER INSERT ON patient
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('patient', NEW.patient_id, 'INSERT', COALESCE(@app_user, CURRENT_USER()),
                CONCAT('Registered patient ', fn_full_name(NEW.person_id)));
    END IF;
END$$

CREATE TRIGGER trg_patient_audit_au AFTER UPDATE ON patient
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('patient', NEW.patient_id, 'UPDATE', COALESCE(@app_user, CURRENT_USER()),
                CONCAT('Room ', COALESCE(OLD.room_id, '-'), ' -> ', COALESCE(NEW.room_id, '-'),
                       '; city ', COALESCE(OLD.city, '-'), ' -> ', COALESCE(NEW.city, '-')));
    END IF;
END$$

CREATE TRIGGER trg_patient_audit_ad AFTER DELETE ON patient
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('patient', OLD.patient_id, 'DELETE', COALESCE(@app_user, CURRENT_USER()),
                CONCAT('Deleted patient record of person ', OLD.person_id));
    END IF;
END$$

CREATE TRIGGER trg_bill_audit_ai AFTER INSERT ON bill
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('bill', NEW.bill_id, 'INSERT', COALESCE(@app_user, CURRENT_USER()),
                CONCAT('Patient ', NEW.patient_id, ': ', NEW.description, ', total ', NEW.total));
    END IF;
END$$

CREATE TRIGGER trg_medication_audit_ai AFTER INSERT ON medication
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('medication', NEW.medication_id, 'INSERT', COALESCE(@app_user, CURRENT_USER()),
                CONCAT(NEW.code, ' ', NEW.name, ': stock ', NEW.stock_quantity, ', price ', NEW.price));
    END IF;
END$$

CREATE TRIGGER trg_account_audit_ai AFTER INSERT ON user_account
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('user_account', NEW.user_id, 'INSERT', COALESCE(@app_user, CURRENT_USER()),
                CONCAT('New account ', NEW.username, ' (', NEW.role, ')'));
    END IF;
END$$

CREATE TRIGGER trg_bill_audit_au AFTER UPDATE ON bill
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL AND NOT (OLD.status <=> NEW.status) THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('bill', NEW.bill_id, 'UPDATE', COALESCE(@app_user, CURRENT_USER()),
                CONCAT('Status ', OLD.status, ' -> ', NEW.status, ', total ', NEW.total));
    END IF;
END$$

CREATE TRIGGER trg_medication_audit_au AFTER UPDATE ON medication
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL AND NOT (OLD.stock_quantity <=> NEW.stock_quantity AND OLD.price <=> NEW.price) THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('medication', NEW.medication_id, 'UPDATE', COALESCE(@app_user, CURRENT_USER()),
                CONCAT(NEW.name, ': stock ', OLD.stock_quantity, ' -> ', NEW.stock_quantity,
                       ', price ', OLD.price, ' -> ', NEW.price));
    END IF;
END$$

CREATE TRIGGER trg_account_audit_au AFTER UPDATE ON user_account
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL AND NOT (OLD.role <=> NEW.role AND OLD.is_active <=> NEW.is_active
                                     AND OLD.password_hash <=> NEW.password_hash) THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('user_account', NEW.user_id, 'UPDATE', COALESCE(@app_user, CURRENT_USER()),
                CONCAT(NEW.username, ': role ', OLD.role, ' -> ', NEW.role,
                       ', active ', OLD.is_active, ' -> ', NEW.is_active,
                       IF(OLD.password_hash <> NEW.password_hash, ', password changed', '')));
    END IF;
END$$

-- The audit log only grows, also during a restore
CREATE TRIGGER trg_audit_no_update BEFORE UPDATE ON audit_log
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Audit entries cannot be changed.';
END$$

CREATE TRIGGER trg_audit_no_delete BEFORE DELETE ON audit_log
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Audit entries cannot be deleted.';
END$$

CREATE TRIGGER trg_record_audit_ai AFTER INSERT ON medical_record
FOR EACH ROW
BEGIN
    IF @hms_restore IS NULL THEN
        INSERT INTO audit_log (table_name, record_id, action, username, details)
        VALUES ('medical_record', CONCAT(NEW.patient_id, '-', NEW.record_no), 'INSERT',
                COALESCE(@app_user, CURRENT_USER()), CONCAT('Diagnosis: ', LEFT(NEW.diagnosis, 80)));
    END IF;
END$$

DELIMITER ;

-- ======================== VIEWS ========================
CREATE OR REPLACE VIEW v_patient_profile AS
SELECT pa.patient_id,
       pe.person_id,
       CONCAT(pe.first_name, ' ', pe.last_name)               AS full_name,
       pe.gender,
       pe.date_of_birth,
       fn_age(pe.date_of_birth)                                AS age,
       pe.email,
       (SELECT GROUP_CONCAT(ph.phone ORDER BY ph.phone SEPARATOR ', ')
          FROM person_phone ph WHERE ph.person_id = pe.person_id) AS phones,
       pa.blood_type,
       pa.insurance_number,
       CONCAT_WS(', ', pa.street, pa.city, pa.zip_code)        AS address,
       pa.emg_name,
       pa.emg_phone,
       r.room_number,
       fn_patient_balance(pa.patient_id)                       AS balance
FROM patient pa
JOIN person pe ON pe.person_id = pa.person_id
LEFT JOIN room r ON r.room_id = pa.room_id;

CREATE OR REPLACE VIEW v_staff_directory AS
SELECT s.staff_id,
       pe.person_id,
       CONCAT(pe.first_name, ' ', pe.last_name) AS full_name,
       s.staff_type,
       pe.gender,
       pe.email,
       (SELECT GROUP_CONCAT(ph.phone SEPARATOR ', ') FROM person_phone ph WHERE ph.person_id = pe.person_id) AS phones,
       s.hire_date,
       s.salary,
       d.doctor_id,
       d.specialization,
       dep.dept_name,
       ua.username,
       ua.role,
       ua.is_active,
       ua.last_login
FROM staff s
JOIN person pe ON pe.person_id = s.person_id
LEFT JOIN doctor d       ON d.staff_id = s.staff_id
LEFT JOIN department dep ON dep.dept_id = d.dept_id
LEFT JOIN user_account ua ON ua.person_id = pe.person_id;

CREATE OR REPLACE VIEW v_doctor_schedule AS
SELECT a.appt_id,
       a.doctor_id,
       CONCAT('Dr. ', dp.first_name, ' ', dp.last_name) AS doctor_name,
       a.patient_id,
       CONCAT(pp.first_name, ' ', pp.last_name)          AS patient_name,
       a.appt_datetime,
       a.type,
       a.status
FROM appointment a
JOIN doctor  d  ON d.doctor_id  = a.doctor_id
JOIN staff   s  ON s.staff_id   = d.staff_id
JOIN person  dp ON dp.person_id = s.person_id
JOIN patient pa ON pa.patient_id = a.patient_id
JOIN person  pp ON pp.person_id = pa.person_id;

CREATE OR REPLACE VIEW v_unpaid_bills AS
SELECT b.bill_id, b.patient_id, fn_full_name(pa.person_id) AS patient_name,
       b.description, b.amount, b.total, b.bill_date,
       DATEDIFF(CURDATE(), DATE(b.bill_date)) AS days_open
FROM bill b JOIN patient pa ON pa.patient_id = b.patient_id
WHERE b.status = 'Pending';

CREATE OR REPLACE VIEW v_low_stock AS
SELECT medication_id, code, name, stock_quantity, reorder_level
FROM medication
WHERE stock_quantity <= reorder_level;
