-- =====================================================================
--  HMS - 05_limited_user.sql : a database account for daily use
--
--  Run it ONCE in MySQL Workbench as an administrator of the server, with the HMS database selected
--  (USE hms;). Replace CHANGE_THIS_PASSWORD first and do not save the real password in this file.
--  Then use  mysql://hms_app:...@host:3306/hms  as DATABASE_URL on every HMS computer.
--
--  The account can work with the HMS data only. It cannot change tables or triggers, cannot see other
--  databases, and can add audit entries but not change or delete them.
--  "Set up database" needs the administrator account, because it creates tables. Run this file again after it
--  when a new version adds tables.
-- =====================================================================
CREATE USER IF NOT EXISTS 'hms_app'@'%' IDENTIFIED BY 'CHANGE_THIS_PASSWORD';

GRANT SELECT, EXECUTE, CREATE TEMPORARY TABLES ON * TO 'hms_app'@'%';
GRANT INSERT ON audit_log TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON person TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON person_phone TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON department TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON staff TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON doctor TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON nurse TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON receptionist TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON pharmacist TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON lab_technician TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON administrator TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON room TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON patient TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON appointment TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON medical_record TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON attachment TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON medication TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON prescription TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON prescription_item TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON surgery TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON bill TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON lab_request TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON triage_case TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON corridor TO 'hms_app'@'%';
GRANT INSERT, UPDATE, DELETE ON user_account TO 'hms_app'@'%';
