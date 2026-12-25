package hms.dao;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import hms.db.Db;
import hms.exception.DataAccessException;
import hms.exception.HmsException;
import hms.exception.ValidationException;
import hms.model.Administrator;
import hms.model.Doctor;
import hms.model.LabTechnician;
import hms.model.Nurse;
import hms.model.Pharmacist;
import hms.model.Receptionist;
import hms.model.Role;
import hms.model.Staff;
import hms.util.PasswordUtil;

/**
 * Loads and saves the Staff class hierarchy.
 * One query joins staff with every subclass table, and {@link #create} builds the right subclass
 * object (factory method): this is where the EERD specialization meets Java inheritance.
 */
public class StaffDao {

    private static final String SELECT_ALL =
        "SELECT s.staff_id, pe.person_id, pe.first_name, pe.last_name, pe.email, pe.gender, pe.date_of_birth, "
      + "       s.hire_date, s.salary, s.staff_type, ua.username, COALESCE(ua.is_active, 1), "
      + "       d.doctor_id, d.dept_id, dep.dept_name, d.supervisor_id, d.license_number, d.specialization, d.available_days, "
      + "       n.shift_type, n.license_number, r.desk_number, ph.license_number, lt.labtech_id, lt.lab_section, a.access_level, "
      + "       (SELECT GROUP_CONCAT(phone ORDER BY phone) FROM person_phone pp WHERE pp.person_id = pe.person_id) "
      + "FROM staff s "
      + "JOIN person pe ON pe.person_id = s.person_id "
      + "LEFT JOIN user_account ua ON ua.person_id = pe.person_id "
      + "LEFT JOIN doctor d ON d.staff_id = s.staff_id "
      + "LEFT JOIN department dep ON dep.dept_id = d.dept_id "
      + "LEFT JOIN nurse n ON n.staff_id = s.staff_id "
      + "LEFT JOIN receptionist r ON r.staff_id = s.staff_id "
      + "LEFT JOIN pharmacist ph ON ph.staff_id = s.staff_id "
      + "LEFT JOIN lab_technician lt ON lt.staff_id = s.staff_id "
      + "LEFT JOIN administrator a ON a.staff_id = s.staff_id ";

    public List<Staff> findAll() {
        try {
            List<Staff> result = new ArrayList<>();
            for (Object[] row : Db.query(SELECT_ALL + "ORDER BY s.staff_type, pe.last_name")) {
                result.add(map(row));
            }
            return result;
        } catch (SQLException ex) {
            throw new DataAccessException("load the staff list", ex);
        }
    }

    public Staff findByPerson(int personId) {
        try {
            List<Object[]> rows = Db.query(SELECT_ALL + "WHERE pe.person_id = ?", personId);
            return rows.isEmpty() ? null : map(rows.get(0));
        } catch (SQLException ex) {
            throw new DataAccessException("load the staff member", ex);
        }
    }

    /** Factory method: picks the subclass from the discriminator column. */
    public static Staff create(Role role) {
        switch (role) {
            case DOCTOR:         return new Doctor();
            case NURSE:          return new Nurse();
            case RECEPTIONIST:   return new Receptionist();
            case PHARMACIST:     return new Pharmacist();
            case LAB_TECHNICIAN: return new LabTechnician();
            case ADMINISTRATOR:  return new Administrator();
            default: throw new IllegalArgumentException("Unknown role " + role);
        }
    }

    private Staff map(Object[] r) {
        Role role = Role.fromDb((String) r[9]);
        Staff s = create(role);
        s.setStaffId(((Number) r[0]).intValue());
        s.setPersonId(((Number) r[1]).intValue());
        s.setFirstName((String) r[2]);
        s.setLastName((String) r[3]);
        s.setEmail((String) r[4]);
        s.setGender(((String) r[5]).charAt(0));
        s.setDateOfBirth(toDate(r[6]));
        s.setHireDate(toDate(r[7]));
        s.setSalary((BigDecimal) r[8]);
        s.setUsername((String) r[10]);
        s.setActive(r[11] != null && ((Number) toNumber(r[11])).intValue() == 1);
        if (r[26] != null) {
            for (String phone : r[26].toString().split(",")) {
                s.addPhone(phone);
            }
        }
        if (s instanceof Doctor) {
            Doctor d = (Doctor) s;
            d.setDoctorId(((Number) r[12]).intValue());
            d.setDepartmentId(((Number) r[13]).intValue());
            d.setDepartmentName((String) r[14]);
            d.setSupervisorId(r[15] == null ? null : ((Number) r[15]).intValue());
            d.setLicenseNumber((String) r[16]);
            d.setSpecialization((String) r[17]);
            d.setAvailableDays((String) r[18]);
        } else if (s instanceof Nurse) {
            ((Nurse) s).setShiftType((String) r[19]);
            ((Nurse) s).setLicenseNumber((String) r[20]);
        } else if (s instanceof Receptionist) {
            ((Receptionist) s).setDeskNumber((String) r[21]);
        } else if (s instanceof Pharmacist) {
            ((Pharmacist) s).setLicenseNumber((String) r[22]);
        } else if (s instanceof LabTechnician) {
            ((LabTechnician) s).setLabTechId(r[23] == null ? 0 : ((Number) r[23]).intValue());
            ((LabTechnician) s).setLabSection((String) r[24]);
        } else if (s instanceof Administrator) {
            ((Administrator) s).setAccessLevel((String) r[25]);
        }
        return s;
    }

    /**
     * Adds a staff member with a login account in ONE transaction:
     * person -> person_phone -> staff -> subclass table -> user_account.
     */
    public int insert(Staff s, String username, char[] password) throws SQLException, HmsException {
        s.validate();
        if (username == null || !username.matches("[A-Za-z0-9_.]{3,50}")) {
            throw new ValidationException("Username", "Username must be 3-50 letters, digits, '_' or '.'.");
        }
        String hash = PasswordUtil.hash(password);
        return Db.transaction(conn -> {
            long personId = Db.insert(conn,
                "INSERT INTO person (first_name, last_name, email, gender, date_of_birth) VALUES (?, ?, ?, ?, ?)",
                s.getFirstName(), s.getLastName(), s.getEmail(), String.valueOf(s.getGender()),
                Date.valueOf(s.getDateOfBirth()));
            for (String phone : s.getPhones()) {
                Db.update(conn, "INSERT INTO person_phone (person_id, phone, phone_type) VALUES (?, ?, 'Mobile')",
                        personId, phone);
            }
            long staffId = Db.insert(conn,
                "INSERT INTO staff (person_id, hire_date, salary, staff_type) VALUES (?, ?, ?, ?)",
                personId, Date.valueOf(s.getHireDate()), s.getSalary(), s.getRole().dbValue());
            insertSubclass(conn, s, staffId);
            Db.update(conn, "INSERT INTO user_account (person_id, username, password_hash, role, must_change) VALUES (?, ?, ?, ?, TRUE)",
                    personId, username, hash, s.getRole().dbValue());
            s.setPersonId((int) personId);
            s.setStaffId((int) staffId);
            return (int) staffId;
        });
    }

    private void insertSubclass(Connection conn, Staff s, long staffId) throws SQLException {
        if (s instanceof Doctor) {
            Doctor d = (Doctor) s;
            Db.update(conn, "INSERT INTO doctor (staff_id, dept_id, supervisor_id, license_number, specialization, available_days) "
                    + "VALUES (?, ?, ?, ?, ?, ?)", staffId, d.getDepartmentId(), d.getSupervisorId(),
                    d.getLicenseNumber(), d.getSpecialization(), d.getAvailableDays());
        } else if (s instanceof Nurse) {
            Db.update(conn, "INSERT INTO nurse (staff_id, shift_type, license_number) VALUES (?, ?, ?)",
                    staffId, ((Nurse) s).getShiftType(), ((Nurse) s).getLicenseNumber());
        } else if (s instanceof Receptionist) {
            Db.update(conn, "INSERT INTO receptionist (staff_id, desk_number) VALUES (?, ?)",
                    staffId, ((Receptionist) s).getDeskNumber());
        } else if (s instanceof Pharmacist) {
            Db.update(conn, "INSERT INTO pharmacist (staff_id, license_number) VALUES (?, ?)",
                    staffId, ((Pharmacist) s).getLicenseNumber());
        } else if (s instanceof LabTechnician) {
            Db.update(conn, "INSERT INTO lab_technician (staff_id, lab_section) VALUES (?, ?)",
                    staffId, ((LabTechnician) s).getLabSection());
        } else if (s instanceof Administrator) {
            Db.update(conn, "INSERT INTO administrator (staff_id, access_level) VALUES (?, ?)",
                    staffId, ((Administrator) s).getAccessLevel());
        }
    }

    public void setActive(int personId, boolean active) throws SQLException {
        Db.update("UPDATE user_account SET is_active = ?, failed_attempts = 0, locked_until = NULL WHERE person_id = ?",
                active, personId);
    }

    /** The administrator knows this password, so the owner has to choose a new one at the next sign-in. */
    public void resetPassword(int personId, char[] newPassword) throws SQLException {
        Db.update("UPDATE user_account SET password_hash = ?, failed_attempts = 0, locked_until = NULL, must_change = TRUE "
                + "WHERE person_id = ?",
                PasswordUtil.hash(newPassword), personId);
    }

    /** For a staff member who lost their phone. They can sign in with the password and set it up again. */
    public void resetTwoStep(int personId) throws SQLException {
        Db.update("UPDATE user_account SET mfa_secret = NULL WHERE person_id = ?", personId);
        hms.db.AuditLogger.log("user_account", Db.scalar("SELECT user_id FROM user_account WHERE person_id = ?", personId),
                "MFA_OFF", "Two-step sign-in reset by an administrator");
    }

    public void updateSalary(int staffId, BigDecimal salary) throws SQLException {
        Db.update("UPDATE staff SET salary = ? WHERE staff_id = ?", salary, staffId);
    }

    static LocalDate toDate(Object value) {
        if (value == null) return null;
        if (value instanceof LocalDate) return (LocalDate) value;
        if (value instanceof java.sql.Date) return ((java.sql.Date) value).toLocalDate();
        return LocalDate.parse(value.toString().substring(0, 10));
    }

    private static Object toNumber(Object value) {
        return value instanceof Boolean ? (((Boolean) value) ? 1 : 0) : value;
    }
}
