package hms.dao;

import java.math.BigDecimal;
import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.Date;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

import hms.db.Db;
import hms.exception.DataAccessException;
import hms.exception.NotFoundException;
import hms.exception.ValidationException;
import hms.model.Address;
import hms.model.EmergencyContact;
import hms.model.Patient;

/** Reads patients from v_patient_profile and registers them through sp_register_patient. */
public class PatientDao {

    private static final String SELECT =
        "SELECT v.patient_id, v.person_id, pe.first_name, pe.last_name, pe.email, pe.gender, pe.date_of_birth, "
      + "       v.phones, pa.blood_type, pa.insurance_number, pa.street, pa.city, pa.zip_code, "
      + "       pa.emg_name, pa.emg_phone, v.room_number, v.balance "
      + "FROM v_patient_profile v "
      + "JOIN patient pa ON pa.patient_id = v.patient_id "
      + "JOIN person pe ON pe.person_id = v.person_id ";

    public List<Patient> search(String text) {
        String like = "%" + (text == null ? "" : text.trim()) + "%";
        try {
            List<Patient> result = new ArrayList<>();
            for (Object[] row : Db.query(SELECT
                    + "WHERE v.full_name LIKE ? OR v.phones LIKE ? OR pa.insurance_number LIKE ? "
                    + "   OR CAST(v.patient_id AS CHAR) = ? ORDER BY v.patient_id",
                    like, like, like, text == null ? "" : text.trim())) {
                result.add(map(row));
            }
            return result;
        } catch (SQLException ex) {
            throw new DataAccessException("search patients", ex);
        }
    }

    public Patient findById(int patientId) throws NotFoundException {
        try {
            List<Object[]> rows = Db.query(SELECT + "WHERE v.patient_id = ?", patientId);
            if (rows.isEmpty()) {
                throw new NotFoundException("Patient", patientId);
            }
            return map(rows.get(0));
        } catch (SQLException ex) {
            throw new DataAccessException("load the patient", ex);
        }
    }

    /** Calls the stored procedure, which inserts person + phone + patient in one transaction. */
    public int register(Patient p) throws ValidationException, SQLException {
        p.validate();
        try (Connection conn = Db.open();
             CallableStatement cs = conn.prepareCall("{CALL sp_register_patient(?,?,?,?,?,?,?,?,?,?,?,?,?,?)}")) {
            Address a = p.getAddress();
            EmergencyContact e = p.getEmergencyContact();
            cs.setString(1, p.getFirstName());
            cs.setString(2, p.getLastName());
            cs.setString(3, String.valueOf(p.getGender()));
            cs.setDate(4, Date.valueOf(p.getDateOfBirth()));
            cs.setString(5, p.getEmail());
            cs.setString(6, p.getPrimaryPhone());
            cs.setString(7, p.getBloodType());
            cs.setString(8, p.getInsuranceNumber());
            cs.setString(9, a == null ? null : a.getCity());
            cs.setString(10, a == null ? null : a.getStreet());
            cs.setString(11, a == null ? null : a.getZipCode());
            cs.setString(12, e == null ? null : e.getName());
            cs.setString(13, e == null ? null : e.getPhone());
            cs.registerOutParameter(14, Types.INTEGER);
            cs.execute();
            int id = cs.getInt(14);
            p.setPatientId(id);
            for (int i = 1; i < p.getPhones().size(); i++) {      // extra phones (multi-valued attribute)
                Db.update(conn, "INSERT INTO person_phone (person_id, phone, phone_type) "
                        + "SELECT person_id, ?, 'Home' FROM patient WHERE patient_id = ?", p.getPhones().get(i), id);
            }
            return id;
        }
    }

    public void update(Patient p) throws ValidationException, SQLException {
        p.validate();
        Address a = p.getAddress();
        EmergencyContact e = p.getEmergencyContact();
        try {
            Db.transaction(conn -> {
                Db.update(conn, "UPDATE person SET first_name = ?, last_name = ?, email = ?, gender = ?, date_of_birth = ? "
                        + "WHERE person_id = ?", p.getFirstName(), p.getLastName(), p.getEmail(),
                        String.valueOf(p.getGender()), Date.valueOf(p.getDateOfBirth()), p.getPersonId());
                Db.update(conn, "UPDATE patient SET blood_type = ?, insurance_number = ?, city = ?, street = ?, zip_code = ?, "
                        + "emg_name = ?, emg_phone = ? WHERE patient_id = ?", p.getBloodType(), p.getInsuranceNumber(),
                        a == null ? null : a.getCity(), a == null ? null : a.getStreet(), a == null ? null : a.getZipCode(),
                        e == null ? null : e.getName(), e == null ? null : e.getPhone(), p.getPatientId());
                Db.update(conn, "DELETE FROM person_phone WHERE person_id = ?", p.getPersonId());
                for (String phone : p.getPhones()) {
                    Db.update(conn, "INSERT INTO person_phone (person_id, phone) VALUES (?, ?)", p.getPersonId(), phone);
                }
                return null;
            });
        } catch (ValidationException | SQLException ex) {
            throw ex;
        } catch (hms.exception.HmsException ex) {
            throw new ValidationException(ex.getMessage());
        }
    }

    private Patient map(Object[] r) {
        Patient p = new Patient();
        p.setPatientId(((Number) r[0]).intValue());
        p.setPersonId(((Number) r[1]).intValue());
        p.setFirstName((String) r[2]);
        p.setLastName((String) r[3]);
        p.setEmail((String) r[4]);
        p.setGender(((String) r[5]).charAt(0));
        p.setDateOfBirth(StaffDao.toDate(r[6]));
        if (r[7] != null) {
            for (String phone : r[7].toString().split(",")) {
                p.addPhone(phone.trim());
            }
        }
        p.setBloodType((String) r[8]);
        p.setInsuranceNumber((String) r[9]);
        try {
            p.setAddress(new Address((String) r[10], (String) r[11], (String) r[12]));
            p.setEmergencyContact(new EmergencyContact((String) r[13], (String) r[14]));
        } catch (ValidationException ex) {
            // Stored data that no longer passes the rules is still shown; the Data Quality screen reports it.
            p.setEmergencyContact(null);
        }
        p.setRoomNumber((String) r[15]);
        p.setBalance((BigDecimal) r[16]);
        return p;
    }
}
