package hms.dao;

import java.util.List;

/**
 * The advanced SQL queries required by CIS 235 (shown with their SQL on the Queries screen).
 * Each one demonstrates a named SQL feature. INTERSECT / EXCEPT need MySQL 8.0.31 or later.
 */
public final class QueryCatalog {

    /** A query shown on the Queries screen. */
    public static final class NamedQuery {
        private final String title;
        private final String feature;
        private final String sql;

        public NamedQuery(String title, String feature, String sql) {
            this.title = title;
            this.feature = feature;
            this.sql = sql;
        }

        public String title() { return title; }
        public String feature() { return feature; }
        public String sql() { return sql; }

        @Override
        public String toString() {
            return title;
        }
    }

    private QueryCatalog() {}

    public static final List<NamedQuery> QUERIES = List.of(
        new NamedQuery("Q1  Everyone in the hospital (patients and staff)", "UNION",
            "SELECT CONCAT(pe.first_name, ' ', pe.last_name) AS name, 'Patient' AS category\n"
          + "FROM patient pa JOIN person pe ON pe.person_id = pa.person_id\n"
          + "UNION\n"
          + "SELECT CONCAT(pe.first_name, ' ', pe.last_name), s.staff_type\n"
          + "FROM staff s JOIN person pe ON pe.person_id = s.person_id\n"
          + "ORDER BY category, name"),

        new NamedQuery("Q2  Patients who have both an appointment and a prescription", "INTERSECT",
            "SELECT patient_id FROM appointment\n"
          + "INTERSECT\n"
          + "SELECT patient_id FROM prescription\n"
          + "ORDER BY patient_id"),

        new NamedQuery("Q3  Patients who never had a medical record", "EXCEPT",
            "SELECT patient_id FROM patient\n"
          + "EXCEPT\n"
          + "SELECT patient_id FROM medical_record\n"
          + "ORDER BY patient_id"),

        new NamedQuery("Q4  Cities our patients come from", "DISTINCT",
            "SELECT DISTINCT city\nFROM patient\nWHERE city IS NOT NULL\nORDER BY city"),

        new NamedQuery("Q5  Revenue per payment method (paid bills)", "SUM / COUNT / AVG + GROUP BY",
            "SELECT payment_method, COUNT(*) AS bills, SUM(total) AS revenue, ROUND(AVG(total), 2) AS average_bill\n"
          + "FROM bill\nWHERE status = 'Paid'\nGROUP BY payment_method\nORDER BY revenue DESC"),

        new NamedQuery("Q6  Doctors with more than 2 appointments", "GROUP BY + HAVING",
            "SELECT d.doctor_id, CONCAT('Dr. ', pe.first_name, ' ', pe.last_name) AS doctor, COUNT(a.appt_id) AS appointments\n"
          + "FROM doctor d\nJOIN staff s ON s.staff_id = d.staff_id\nJOIN person pe ON pe.person_id = s.person_id\n"
          + "JOIN appointment a ON a.doctor_id = d.doctor_id\n"
          + "GROUP BY d.doctor_id, pe.first_name, pe.last_name\nHAVING COUNT(a.appt_id) > 2\nORDER BY appointments DESC"),

        new NamedQuery("Q7  Medications prescribed in an active prescription", "IN (subquery)",
            "SELECT code, name, stock_quantity\nFROM medication\n"
          + "WHERE medication_id IN (SELECT pi.medication_id\n"
          + "                        FROM prescription_item pi JOIN prescription p ON p.prescription_id = pi.prescription_id\n"
          + "                        WHERE p.status = 'Active')\nORDER BY name"),

        new NamedQuery("Q8  Bills between 300 and 1000 SAR", "BETWEEN",
            "SELECT bill_id, patient_id, description, amount, total, status\nFROM bill\n"
          + "WHERE amount BETWEEN 300 AND 1000\nORDER BY amount"),

        new NamedQuery("Q9  Patients without an emergency contact", "IS NULL",
            "SELECT pa.patient_id, CONCAT(pe.first_name, ' ', pe.last_name) AS patient\n"
          + "FROM patient pa JOIN person pe ON pe.person_id = pa.person_id\nWHERE pa.emg_phone IS NULL"),

        new NamedQuery("Q10 Rooms that are not available", "NOT",
            "SELECT room_number, type, status, floor\nFROM room\nWHERE NOT status = 'Available'\nORDER BY floor, room_number"),

        new NamedQuery("Q11 Medications whose name contains 'mg'", "LIKE",
            "SELECT code, name, price\nFROM medication\nWHERE name LIKE '%mg%'\nORDER BY price DESC"),

        new NamedQuery("Q12 Doctors with their supervisor", "Self join (recursive relationship)",
            "SELECT CONCAT(p1.first_name, ' ', p1.last_name) AS doctor,\n"
          + "       COALESCE(CONCAT(p2.first_name, ' ', p2.last_name), '-') AS supervisor\n"
          + "FROM doctor d\nJOIN staff s1 ON s1.staff_id = d.staff_id JOIN person p1 ON p1.person_id = s1.person_id\n"
          + "LEFT JOIN doctor sup ON sup.doctor_id = d.supervisor_id\n"
          + "LEFT JOIN staff s2 ON s2.staff_id = sup.staff_id LEFT JOIN person p2 ON p2.person_id = s2.person_id"),

        new NamedQuery("Q13 Departments with their manager and doctor count", "LEFT JOIN + COUNT",
            "SELECT dep.dept_name, COALESCE(fn_full_name(ms.person_id), '-') AS manager, COUNT(d.doctor_id) AS doctors\n"
          + "FROM department dep\nLEFT JOIN doctor m ON m.doctor_id = dep.manager_id\nLEFT JOIN staff ms ON ms.staff_id = m.staff_id\n"
          + "LEFT JOIN doctor d ON d.dept_id = dep.dept_id\nGROUP BY dep.dept_id, dep.dept_name, ms.person_id\nORDER BY doctors DESC"),

        new NamedQuery("Q14 Patients older than the average patient age", "Function + nested subquery",
            "SELECT patient_id, full_name, age\nFROM v_patient_profile\n"
          + "WHERE age > (SELECT AVG(age) FROM v_patient_profile)\nORDER BY age DESC"),

        new NamedQuery("Q15 Medications never prescribed", "NOT EXISTS (correlated)",
            "SELECT m.code, m.name\nFROM medication m\n"
          + "WHERE NOT EXISTS (SELECT 1 FROM prescription_item pi WHERE pi.medication_id = m.medication_id)"),

        new NamedQuery("Q16 Most expensive bill of each patient", "MAX + correlated subquery",
            "SELECT b.patient_id, fn_full_name(pa.person_id) AS patient, b.description, b.total\nFROM bill b\n"
          + "JOIN patient pa ON pa.patient_id = b.patient_id\n"
          + "WHERE b.total = (SELECT MAX(b2.total) FROM bill b2 WHERE b2.patient_id = b.patient_id)\nORDER BY b.total DESC"),

        new NamedQuery("Q17 Patient balance (stored function)", "Stored function fn_patient_balance",
            "SELECT patient_id, full_name, fn_patient_balance(patient_id) AS balance\n"
          + "FROM v_patient_profile\nWHERE fn_patient_balance(patient_id) > 0\nORDER BY balance DESC"),

        new NamedQuery("Q18 Patients per blood type", "CASE + GROUP BY",
            "SELECT COALESCE(blood_type, 'Unknown') AS blood_type, COUNT(*) AS patients,\n"
          + "       CASE WHEN blood_type LIKE 'O-' THEN 'Universal donor'\n"
          + "            WHEN blood_type LIKE 'AB+' THEN 'Universal recipient' ELSE '' END AS note\n"
          + "FROM patient\nGROUP BY blood_type\nORDER BY patients DESC")
    );

    /** Data quality rules (CIS 306): each query lists the records that break the rule. */
    public static final List<NamedQuery> QUALITY_RULES = List.of(
        new NamedQuery("Patients without any phone number", "Completeness",
            "SELECT pa.patient_id, fn_full_name(pa.person_id) AS patient FROM patient pa\n"
          + "WHERE NOT EXISTS (SELECT 1 FROM person_phone ph WHERE ph.person_id = pa.person_id)"),
        new NamedQuery("Patients without an emergency contact", "Completeness",
            "SELECT patient_id, fn_full_name(person_id) AS patient FROM patient WHERE emg_phone IS NULL"),
        new NamedQuery("Persons without an email address", "Completeness",
            "SELECT person_id, CONCAT(first_name, ' ', last_name) AS name FROM person WHERE email IS NULL"),
        new NamedQuery("Possible duplicate persons (same name and birth date)", "Uniqueness",
            "SELECT first_name, last_name, date_of_birth, COUNT(*) AS copies FROM person\n"
          + "GROUP BY first_name, last_name, date_of_birth HAVING COUNT(*) > 1"),
        new NamedQuery("Past appointments still marked Scheduled", "Timeliness",
            "SELECT appt_id, patient_id, doctor_id, appt_datetime FROM appointment\n"
          + "WHERE status = 'Scheduled' AND appt_datetime < NOW()"),
        new NamedQuery("Bills pending for more than 30 days", "Timeliness",
            "SELECT bill_id, patient_name, total, days_open FROM v_unpaid_bills WHERE days_open > 30"),
        new NamedQuery("Medications at or below reorder level", "Validity",
            "SELECT code, name, stock_quantity, reorder_level FROM v_low_stock"),
        new NamedQuery("Occupied rooms with no patient", "Consistency",
            "SELECT r.room_number FROM room r WHERE r.status = 'Occupied'\n"
          + "AND NOT EXISTS (SELECT 1 FROM patient p WHERE p.room_id = r.room_id)")
    );

    /** Security monitoring rules (CYS 313): each query lists what an administrator should look at. */
    public static final List<NamedQuery> SECURITY_RULES = List.of(
        new NamedQuery("Administrators without two-step sign-in", "Authentication",
            "SELECT username, role, last_login FROM user_account\n"
          + "WHERE role = 'Administrator' AND is_active AND mfa_secret IS NULL"),
        new NamedQuery("Accounts with 3 or more wrong passwords or codes in 24 hours", "Authentication",
            "SELECT ua.username, ua.role, COUNT(*) AS failures, MAX(al.logged_at) AS last_failure\n"
          + "FROM audit_log al JOIN user_account ua ON ua.user_id = al.record_id\n"
          + "WHERE al.table_name = 'user_account' AND al.action = 'LOGIN_FAIL' AND al.logged_at >= NOW() - INTERVAL 24 HOUR\n"
          + "GROUP BY ua.user_id, ua.username, ua.role HAVING COUNT(*) >= 3"),
        new NamedQuery("Unknown usernames tried 5 or more times in one hour", "Authentication",
            "SELECT DATE_FORMAT(logged_at, '%Y-%m-%d %H:00') AS hour_start, COUNT(*) AS attempts FROM audit_log\n"
          + "WHERE action = 'LOGIN_FAIL' AND record_id IS NULL AND logged_at >= NOW() - INTERVAL 7 DAY\n"
          + "GROUP BY hour_start HAVING COUNT(*) >= 5"),
        new NamedQuery("Locked accounts", "Authentication",
            "SELECT username, role, locked_until FROM user_account WHERE locked_until > NOW()"),
        new NamedQuery("Active accounts not used for 90 days", "Access control",
            "SELECT username, role, last_login FROM user_account\n"
          + "WHERE is_active AND last_login < NOW() - INTERVAL 90 DAY"),
        new NamedQuery("Sign-ins between midnight and 5 am (last 7 days)", "Monitoring",
            "SELECT username, logged_at, details FROM audit_log\n"
          + "WHERE action = 'LOGIN' AND HOUR(logged_at) < 5 AND logged_at >= NOW() - INTERVAL 7 DAY"),
        new NamedQuery("Users who opened more than 30 patient files in one day", "Privacy",
            "SELECT username, DATE(logged_at) AS day_opened, COUNT(DISTINCT record_id) AS patients FROM audit_log\n"
          + "WHERE action = 'VIEW' AND table_name = 'medical_record' AND logged_at >= NOW() - INTERVAL 7 DAY\n"
          + "GROUP BY username, day_opened HAVING COUNT(DISTINCT record_id) > 30"),
        new NamedQuery("Data exports and backups (last 7 days)", "Privacy",
            "SELECT username, logged_at, action, details FROM audit_log\n"
          + "WHERE action IN ('EXPORT', 'BACKUP') AND logged_at >= NOW() - INTERVAL 7 DAY ORDER BY log_id DESC")
    );
}
