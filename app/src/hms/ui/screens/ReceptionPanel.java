package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.FlowLayout;
import java.io.File;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JFileChooser;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTabbedPane;
import javax.swing.JTextField;
import javax.swing.filechooser.FileNameExtensionFilter;

import hms.dao.DoctorCalendar;
import hms.dao.PatientDao;
import hms.db.AuditLogger;
import hms.db.Db;
import hms.exception.BusinessRuleException;
import hms.exception.ValidationException;
import hms.model.Patient;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.ui.components.PatientPicker;
import hms.util.ExportUtils;
import hms.util.Validators;

/** Receptionist: register and search patients, import a patient list, book and cancel appointments. */
public class ReceptionPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;
    private static final String[] IMPORT_COLUMNS =
        {"first_name", "last_name", "gender", "date_of_birth", "phone", "email", "blood_type", "city"};

    private final DataTable patients = new DataTable("No patients yet",
            "ID", "Name", "Gender", "Age", "Phones", "Blood", "Insurance", "Address", "Room", "Balance (SAR)");
    private final DataTable appointments = new DataTable("No appointments",
            "ID", "Date & time", "Patient", "Doctor", "Type", "Status");

    public ReceptionPanel() {
        super("Reception", "Register patients and manage appointments");

        JButton register = Theme.primary("Register patient");
        JButton edit = Theme.secondary("Edit");
        JButton importCsv = Theme.secondary("Import CSV");
        register.addActionListener(e -> {
            if (PatientDialog.show(this, null)) refreshData();
        });
        edit.addActionListener(e -> attempt(this::editSelected));
        importCsv.addActionListener(e -> attempt(this::importPatients));
        patients.addTool(register);
        patients.addTool(edit);
        patients.addTool(importCsv);

        JButton book = Theme.primary("Book appointment");
        JButton cancel = Theme.danger("Cancel appointment");
        book.addActionListener(e -> attempt(this::book));
        cancel.addActionListener(e -> attempt(this::cancelSelected));
        appointments.addTool(book);
        appointments.addTool(cancel);

        JTabbedPane tabs = Theme.tabs();
        tabs.setFont(Theme.BODY_BOLD);
        tabs.addTab("Patients", card(null, patients));
        tabs.addTab("Appointments", card(null, appointments));
        body().add(tabs, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT patient_id, full_name, gender, age, phones, blood_type, insurance_number, address, "
                   + "room_number, balance FROM v_patient_profile ORDER BY patient_id DESC"),
            Db.query("SELECT appt_id, DATE_FORMAT(appt_datetime, '%Y-%m-%d %H:%i'), patient_name, doctor_name, type, status "
                   + "FROM v_doctor_schedule ORDER BY appt_datetime DESC")
        }, data -> {
            patients.setRows(cast(data[0]));
            appointments.setRows(cast(data[1]));
        });
    }

    @SuppressWarnings("unchecked")
    static List<Object[]> cast(Object o) {
        return (List<Object[]>) o;
    }

    private void editSelected() throws Exception {
        Object id = patients.selected(0);
        if (id == null) {
            throw new ValidationException("Select a patient in the table first.");
        }
        Patient p = new PatientDao().findById(((Number) id).intValue());
        if (PatientDialog.show(this, p)) {
            refreshData();
        }
    }

    /**
     * Imports patients from CSV in ONE transaction: if any line is invalid, nothing is saved
     * and the user is told which line to fix.
     */
    private void importPatients() throws Exception {
        JFileChooser chooser = new JFileChooser();
        chooser.setFileFilter(new FileNameExtensionFilter("CSV file", "csv"));
        chooser.setDialogTitle("Import patients - columns: " + String.join(", ", IMPORT_COLUMNS));
        if (chooser.showOpenDialog(this) != JFileChooser.APPROVE_OPTION) {
            return;
        }
        File file = chooser.getSelectedFile();
        List<String[]> rows = ExportUtils.importCsv(file, IMPORT_COLUMNS);
        if (rows.isEmpty()) {
            throw new ValidationException("The file has no patient rows.");
        }
        List<Patient> list = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            String[] r = rows.get(i);
            try {
                Patient p = new Patient();
                p.setFirstName(r[0]);
                p.setLastName(r[1]);
                p.setGender(r[2].isEmpty() ? ' ' : Character.toUpperCase(r[2].charAt(0)));
                p.setDateOfBirth(Validators.birthDate(r[3]));
                p.addPhone(r[4]);
                p.setEmail(r[5]);
                p.setBloodType(r[6]);
                p.setAddress(new hms.model.Address(null, r[7], null));
                p.validate();
                list.add(p);
            } catch (ValidationException ex) {
                throw new ValidationException("Line " + (i + 2) + ": " + ex.getMessage() + " Nothing was imported.");
            }
        }
        if (!Theme.confirm(this, "Import " + list.size() + " patients from " + file.getName() + "?")) {
            return;
        }
        int count = Db.transaction(conn -> {
            for (Patient p : list) {
                long personId = Db.insert(conn, "INSERT INTO person (first_name, last_name, email, gender, date_of_birth) "
                        + "VALUES (?, ?, ?, ?, ?)", p.getFirstName(), p.getLastName(), p.getEmail(),
                        String.valueOf(p.getGender()), Date.valueOf(p.getDateOfBirth()));
                Db.update(conn, "INSERT INTO person_phone (person_id, phone) VALUES (?, ?)", personId, p.getPrimaryPhone());
                Db.update(conn, "INSERT INTO patient (person_id, blood_type, city) VALUES (?, ?, ?)",
                        personId, p.getBloodType(), p.getAddress().getCity());
            }
            return list.size();
        });
        AuditLogger.tryLog("patient", null, "IMPORT", count + " patients from " + file.getName());
        Theme.info(this, count + " patients imported.");
        refreshData();
    }

    private void book() throws Exception {
        List<Object[]> doctors = Db.query("SELECT doctor_id, CONCAT('Dr. ', first_name, ' ', last_name, ' - ', "
                + "COALESCE(specialization, ''), ' (', COALESCE(available_days, ''), ')') "
                + "FROM doctor d JOIN staff s ON s.staff_id = d.staff_id JOIN person p ON p.person_id = s.person_id "
                + "ORDER BY last_name");
        String[] names = new String[doctors.size()];
        for (int i = 0; i < names.length; i++) {
            names[i] = (String) doctors.get(i)[1];
        }
        Object selectedPatient = patients.selected(0);
        PatientPicker patient = new PatientPicker(selectedPatient == null ? null : ((Number) selectedPatient).intValue());
        JComboBox<String> doctor = Theme.combo(names);
        JTextField date = Theme.limitedField(10, 10);
        date.setText(LocalDate.now().plusDays(1).toString());
        JTextField time = Theme.limitedField(5, 5);
        time.setText("09:00");
        JComboBox<String> type = Theme.combo(new String[] {"Checkup", "Follow-up", "Consultation", "Emergency"});
        JTextField notes = Theme.limitedField(20, 255);
        JButton nextFree = Theme.secondary("Next free time");
        nextFree.addActionListener(e -> attempt(() -> {
            if (doctor.getSelectedIndex() < 0) {
                throw new ValidationException("Doctor", "Choose a doctor.");
            }
            LocalDateTime slot = DoctorCalendar.load(((Number) doctors.get(doctor.getSelectedIndex())[0]).intValue())
                    .nextFree(LocalDateTime.now());
            if (slot == null) {
                throw new BusinessRuleException("This doctor has no free time in the next 60 days.");
            }
            date.setText(slot.toLocalDate().toString());
            time.setText(slot.toLocalTime().toString());
        }));
        FormPanel form = new FormPanel(1);
        form.add("Patient", patient).add("Doctor", doctor).add("Date (yyyy-mm-dd)", date)
            .add("Time (HH:mm)", time).add("", nextFree).add("Type", type).add("Notes", notes);

        formDialog("Book appointment", form, () -> {
            int pid = patient.selectedId();
            if (doctor.getSelectedIndex() < 0) {
                throw new ValidationException("Doctor", "Choose a doctor.");
            }
            int did = ((Number) doctors.get(doctor.getSelectedIndex())[0]).intValue();
            LocalDateTime when = Validators.futureDateTime(date.getText(), time.getText());
            if (Db.count("SELECT COUNT(*) FROM appointment WHERE doctor_id = ? AND status = 'Scheduled' "
                    + "AND ABS(TIMESTAMPDIFF(MINUTE, appt_datetime, ?)) < 30", did, Timestamp.valueOf(when)) > 0) {
                throw new BusinessRuleException("The doctor already has an appointment within 30 minutes of that time.");
            }
            if (Db.count("SELECT COUNT(*) FROM appointment WHERE doctor_id = ? AND DATE(appt_datetime) = ? "
                    + "AND status = 'Scheduled'", did, Date.valueOf(when.toLocalDate())) >= 16) {
                throw new BusinessRuleException("The doctor is fully booked that day (16 appointments).");
            }
            long id = Db.insert("INSERT INTO appointment (patient_id, doctor_id, appt_datetime, type, notes) VALUES (?, ?, ?, ?, ?)",
                    pid, did, Timestamp.valueOf(when), type.getSelectedItem(), Validators.optional(notes.getText(), 255, "Notes"));
            Theme.info(this, "Appointment #" + id + " booked.");
            refreshData();
        });
    }

    private void cancelSelected() throws Exception {
        Object id = appointments.selected(0);
        if (id == null) {
            throw new ValidationException("Select an appointment first.");
        }
        if (!"Scheduled".equals(appointments.selected(5))) {
            throw new BusinessRuleException("Only scheduled appointments can be cancelled.");
        }
        if (Theme.confirm(this, "Cancel appointment #" + id + " for " + appointments.selected(2) + "?")) {
            Db.update("UPDATE appointment SET status = 'Cancelled' WHERE appt_id = ? AND status = 'Scheduled'", id);
            refreshData();
        }
    }

    static JPanel buttons(JButton... list) {
        JPanel p = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        p.setOpaque(false);
        for (JButton b : list) {
            p.add(b);
        }
        return p;
    }
}
