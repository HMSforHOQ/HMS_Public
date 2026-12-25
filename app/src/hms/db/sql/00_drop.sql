-- =====================================================================
--  HMS - Drop every HMS object (used only by "InitDatabase --reset")
-- =====================================================================
SET FOREIGN_KEY_CHECKS = 0;

DROP VIEW IF EXISTS v_patient_profile;
DROP VIEW IF EXISTS v_staff_directory;
DROP VIEW IF EXISTS v_doctor_schedule;
DROP VIEW IF EXISTS v_unpaid_bills;
DROP VIEW IF EXISTS v_low_stock;

DROP TABLE IF EXISTS corridor;
DROP TABLE IF EXISTS triage_case;
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS user_account;
DROP TABLE IF EXISTS lab_request;
DROP TABLE IF EXISTS bill;
DROP TABLE IF EXISTS surgery;
DROP TABLE IF EXISTS prescription_item;
DROP TABLE IF EXISTS prescription;
DROP TABLE IF EXISTS medication;
DROP TABLE IF EXISTS attachment;
DROP TABLE IF EXISTS medical_record;
DROP TABLE IF EXISTS appointment;
DROP TABLE IF EXISTS patient;
DROP TABLE IF EXISTS room;
DROP TABLE IF EXISTS administrator;
DROP TABLE IF EXISTS lab_technician;
DROP TABLE IF EXISTS pharmacist;
DROP TABLE IF EXISTS receptionist;
DROP TABLE IF EXISTS nurse;
DROP TABLE IF EXISTS doctor;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS department;
DROP TABLE IF EXISTS person_phone;
DROP TABLE IF EXISTS person;

SET FOREIGN_KEY_CHECKS = 1;
