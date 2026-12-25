package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.io.File;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import javax.swing.DefaultListModel;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JEditorPane;
import javax.swing.JFileChooser;
import javax.swing.JLabel;
import javax.swing.JList;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JSplitPane;
import javax.swing.JTabbedPane;
import javax.swing.JTextArea;
import javax.swing.JTextField;
import javax.swing.text.StyledEditorKit;
import javax.swing.text.html.HTMLEditorKit;

import hms.dao.PatientDao;
import hms.db.Db;
import hms.exception.BusinessRuleException;
import hms.exception.ValidationException;
import hms.model.Patient;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.util.HtmlNotes;
import hms.util.MediaUtils;
import hms.util.Session;
import hms.util.Validators;

/** Doctor: today's queue, patient history, new record with rich notes and attachments, prescriptions, lab tests. */
public class DoctorPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final int doctorId;
    private final DataTable queue = new DataTable("No scheduled appointments",
            "Appt", "Date & time", "Patient ID", "Patient", "Type");
    private final JLabel patientTitle = new JLabel("Select a patient from the queue, or open one by ID");
    private final DataTable history = new DataTable("No records", "No.", "Date", "Doctor", "Temp", "Pulse", "Diagnosis", "Treatment");
    private final JEditorPane historyNotes = new JEditorPane("text/html", "");
    private final DataTable attachments = new DataTable("No attachments", "ID", "Record", "Kind", "File", "Uploaded");
    private final JLabel preview = new JLabel("Select an attachment to view or play it", JLabel.CENTER);
    private final DataTable prescriptions = new DataTable("No prescriptions", "Rx", "Issued", "Status", "Items");
    private final DataTable labs = new DataTable("No lab requests", "ID", "Test", "Priority", "Status", "Result");

    private final JTextField temperature = Theme.decimalField(5);
    private final JTextField pulse = Theme.digitsField(5, 3);
    private final JTextField diagnosis = Theme.limitedField(30, 500);
    private final JTextArea treatment = new JTextArea(3, 30);
    private final JEditorPane notes = new JEditorPane();
    private final DefaultListModel<File> pending = new DefaultListModel<>();

    private Patient patient;
    private Integer appointmentId;

    public DoctorPanel() {
        super("My Patients", "Queue, medical records, prescriptions and lab requests");
        Integer id = Session.doctorId();
        if (id == null) {
            throw new BusinessRuleException("This account is not linked to a doctor record.");
        }
        doctorId = id;

        JButton open = Theme.secondary("Open patient by ID");
        open.addActionListener(e -> attempt(() -> {
            String text = JOptionPane.showInputDialog(this, "Patient ID:");
            if (text != null) {
                select(Validators.intRange(text, "Patient ID", 1, Integer.MAX_VALUE), null);
            }
        }));
        queue.addTool(open);
        queue.table().getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting() && queue.selected(2) != null) {
                attempt(() -> select(((Number) queue.selected(2)).intValue(), ((Number) queue.selected(0)).intValue()));
            }
        });

        patientTitle.setFont(Theme.H2);
        patientTitle.setForeground(Theme.NAVY);

        JTabbedPane tabs = Theme.tabs();
        tabs.setFont(Theme.BODY_BOLD);
        tabs.addTab("History", historyTab());
        tabs.addTab("New record", recordTab());
        tabs.addTab("Attachments", attachmentsTab());
        tabs.addTab("Prescriptions", prescriptionsTab());
        tabs.addTab("Lab & surgery", labTab());

        JPanel right = new JPanel(new BorderLayout(0, 10));
        right.setOpaque(false);
        right.add(patientTitle, BorderLayout.NORTH);
        right.add(tabs, BorderLayout.CENTER);

        JPanel queueCard = card("Upcoming queue", queue);
        queueCard.setPreferredSize(new Dimension(470, 0));
        JSplitPane split = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT, queueCard, right);
        right.setMinimumSize(new Dimension(530, 0));       // all five tabs fit on one line
        split.setResizeWeight(0.35);
        split.setBorder(null);
        split.setOpaque(false);
        body().add(split, BorderLayout.CENTER);
    }

    // ---------- tabs ----------
    private JPanel historyTab() {
        historyNotes.setEditable(false);
        history.table().getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting() && history.selected(0) != null && patient != null) {
                attempt(() -> {
                    Object html = Db.scalar("SELECT notes_html FROM medical_record WHERE patient_id = ? AND record_no = ?",
                            patient.getPatientId(), history.selected(0));
                    historyNotes.setText(html == null ? "<i>No notes</i>" : HtmlNotes.clean(html.toString()));
                });
            }
        });
        JPanel p = new JPanel(new GridLayout(2, 1, 0, 10));
        p.setOpaque(false);
        p.add(history);
        JPanel notesBox = card("Doctor's notes (rich text)", Theme.scroll(historyNotes));
        p.add(notesBox);
        return pad(p);
    }

    private JPanel recordTab() {
        treatment.setFont(Theme.BODY);
        treatment.setLineWrap(true);
        treatment.setWrapStyleWord(true);
        notes.setEditorKit(new HTMLEditorKit());
        notes.setText("<html><body style='font-family:Segoe UI;font-size:12pt'></body></html>");
        temperature.setToolTipText("30 - 45 °C");
        pulse.setToolTipText("20 - 250 bpm");

        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT, 4, 0));
        toolbar.setOpaque(false);
        toolbar.add(styleButton("B", new StyledEditorKit.BoldAction()));
        toolbar.add(styleButton("I", new StyledEditorKit.ItalicAction()));
        toolbar.add(styleButton("U", new StyledEditorKit.UnderlineAction()));
        toolbar.add(styleButton("Red", new StyledEditorKit.ForegroundAction("Red", Theme.DANGER_DARK)));
        toolbar.add(styleButton("Large", new StyledEditorKit.FontSizeAction("Large", 18)));
        JPanel editor = new JPanel(new BorderLayout(0, 4));
        editor.setOpaque(false);
        editor.add(toolbar, BorderLayout.NORTH);
        JPanel notesScroll = new JPanel(new BorderLayout());
        notesScroll.add(Theme.scroll(notes));
        notesScroll.setPreferredSize(new Dimension(400, 130));
        editor.add(notesScroll, BorderLayout.CENTER);

        JList<File> files = new JList<>(pending);
        files.setVisibleRowCount(3);
        JButton attach = Theme.secondary("Attach image / audio");
        attach.addActionListener(e -> {
            JFileChooser chooser = new JFileChooser();
            chooser.setFileFilter(new javax.swing.filechooser.FileNameExtensionFilter(
                    "Images, audio, PDF", "png", "jpg", "jpeg", "gif", "bmp", "wav", "aif", "aiff", "au", "pdf"));
            if (chooser.showOpenDialog(this) == JFileChooser.APPROVE_OPTION) {
                File f = chooser.getSelectedFile();
                attempt(() -> {
                    MediaUtils.readAttachment(f);            // refuses a wrong type or size now, not at the end
                    pending.addElement(f);
                });
            }
        });
        JButton remove = Theme.secondary("Remove");
        remove.addActionListener(e -> {
            if (files.getSelectedIndex() >= 0) pending.remove(files.getSelectedIndex());
        });
        JPanel attachRow = new JPanel(new BorderLayout(8, 0));
        attachRow.setOpaque(false);
        attachRow.add(Theme.scroll(files), BorderLayout.CENTER);
        attachRow.add(ReceptionPanel.buttons(attach, remove), BorderLayout.EAST);

        JButton save = Theme.primary("Save record");
        save.addActionListener(e -> attempt(this::saveRecord));

        FormPanel form = new FormPanel(2);
        form.add("Temperature °C", temperature).add("Pulse bpm", pulse)
            .add("Diagnosis *", diagnosis, 2)
            .add("Treatment", Theme.scroll(treatment), 2)
            .add("Notes", editor, 2)
            .add("Attachments", attachRow, 2)
            .addRow(ReceptionPanel.buttons(save));
        JPanel top = new JPanel(new BorderLayout());   // keep the form at the top instead of centred
        top.setOpaque(false);
        top.add(form, BorderLayout.NORTH);
        return pad(top);
    }

    private JButton styleButton(String text, javax.swing.Action action) {
        JButton b = Theme.secondary(text);
        b.addActionListener(action);
        b.setText(text);
        b.setFocusable(false);                 // keep the caret in the notes editor
        return b;
    }

    private JPanel attachmentsTab() {
        JButton view = Theme.secondary("View / play");
        JButton stop = Theme.secondary("Stop audio");
        view.addActionListener(e -> attempt(this::viewAttachment));
        stop.addActionListener(e -> MediaUtils.stop());
        attachments.addTool(view);
        attachments.addTool(stop);
        preview.setForeground(Theme.MUTED);
        JPanel p = new JPanel(new GridLayout(1, 2, 10, 0));
        p.setOpaque(false);
        p.add(attachments);
        p.add(card("Preview", Theme.scroll(preview)));
        return pad(p);
    }

    private JPanel prescriptionsTab() {
        JButton add = Theme.primary("New prescription");
        add.addActionListener(e -> attempt(this::prescribe));
        prescriptions.addTool(add);
        return pad(prescriptions);
    }

    private JPanel labTab() {
        JButton request = Theme.primary("Request lab test");
        request.addActionListener(e -> attempt(this::requestLab));
        JButton surgery = Theme.secondary("Schedule surgery");
        surgery.addActionListener(e -> attempt(this::scheduleSurgery));
        labs.addTool(request);
        labs.addTool(surgery);
        return pad(labs);
    }

    private static JPanel pad(java.awt.Component c) {
        JPanel p = new JPanel(new BorderLayout());
        p.setBackground(Theme.WHITE);
        p.setBorder(new javax.swing.border.EmptyBorder(12, 12, 12, 12));
        p.add(c);
        return p;
    }

    // ---------- data ----------
    @Override
    public void refreshData() {
        load(() -> Db.query("SELECT appt_id, DATE_FORMAT(appt_datetime, '%a %d %b %H:%i'), patient_id, patient_name, type "
                + "FROM v_doctor_schedule WHERE doctor_id = ? AND status = 'Scheduled' "
                + "AND appt_datetime >= CURDATE() ORDER BY appt_datetime", doctorId), queue::setRows);
        if (patient != null) {
            attempt(() -> select(patient.getPatientId(), appointmentId));
        }
    }

    private void select(int patientId, Integer appointment) throws Exception {
        if (patient == null || patient.getPatientId() != patientId) {      // not on every refresh of the same file
            hms.db.AuditLogger.log("medical_record", patientId, "VIEW", "Opened the patient file");
        }
        patient = new PatientDao().findById(patientId);
        appointmentId = appointment;
        patientTitle.setText("<html>" + HtmlNotes.escape(patient.getFullName()) + " &nbsp;<font color='#5B6470' size='3'>#"
                + patient.getPatientId() + " • " + patient.getAge() + " y • "
                + (patient.getGender() == 'M' ? "Male" : "Female")
                + (patient.getBloodType() == null ? "" : " • " + patient.getBloodType())
                + (patient.isAdmitted() ? " • Room " + patient.getRoomNumber() : "") + "</font></html>");
        history.setRows(Db.query("SELECT mr.record_no, DATE_FORMAT(mr.record_date, '%Y-%m-%d'), fn_full_name(s.person_id), "
                + "mr.temperature, mr.pulse, mr.diagnosis, mr.treatment FROM medical_record mr "
                + "JOIN doctor d ON d.doctor_id = mr.doctor_id JOIN staff s ON s.staff_id = d.staff_id "
                + "WHERE mr.patient_id = ? ORDER BY mr.record_no DESC", patientId));
        historyNotes.setText("");
        attachments.setRows(Db.query("SELECT attachment_id, record_no, kind, file_name, DATE_FORMAT(uploaded_at, '%Y-%m-%d') "
                + "FROM attachment WHERE patient_id = ? ORDER BY attachment_id DESC", patientId));
        prescriptions.setRows(Db.query("SELECT p.prescription_id, DATE_FORMAT(p.issue_date, '%Y-%m-%d'), p.status, "
                + "GROUP_CONCAT(CONCAT(m.name, ' x', pi.quantity, ' (', pi.dosage, ')') SEPARATOR '; ') "
                + "FROM prescription p LEFT JOIN prescription_item pi ON pi.prescription_id = p.prescription_id "
                + "LEFT JOIN medication m ON m.medication_id = pi.medication_id WHERE p.patient_id = ? "
                + "GROUP BY p.prescription_id, p.issue_date, p.status ORDER BY p.prescription_id DESC", patientId));
        labs.setRows(Db.query("SELECT request_id, test_name, priority, status, COALESCE(result_text, '') FROM lab_request "
                + "WHERE patient_id = ? ORDER BY request_id DESC", patientId));
    }

    private Patient requirePatient() throws ValidationException {
        if (patient == null) {
            throw new ValidationException("Select a patient first.");
        }
        return patient;
    }

    /** Saves the record, its attachments and completes the appointment in ONE transaction. */
    private void saveRecord() throws Exception {
        Patient p = requirePatient();
        BigDecimal temp = Validators.decimalRange(temperature.getText(), "Temperature", 30, 45);
        Integer bpm = pulse.getText().isBlank() ? null : Validators.intRange(pulse.getText(), "Pulse", 20, 250);
        String diag = Validators.required(diagnosis.getText(), "Diagnosis", 500);
        String treat = Validators.optional(treatment.getText(), 2000, "Treatment");
        String html = HtmlNotes.clean(notes.getText());
        List<byte[]> data = new ArrayList<>();
        for (int i = 0; i < pending.size(); i++) {
            data.add(MediaUtils.readAttachment(pending.get(i)));
        }
        int recordNo = Db.transaction(conn -> {
            Db.update(conn, "INSERT INTO medical_record (patient_id, record_no, doctor_id, temperature, pulse, diagnosis, "
                    + "treatment, notes_html) VALUES (?, 0, ?, ?, ?, ?, ?, ?)", p.getPatientId(), doctorId, temp, bpm,
                    diag, treat, html);
            int no = ((Number) Db.scalar(conn, "SELECT MAX(record_no) FROM medical_record WHERE patient_id = ?",
                    p.getPatientId())).intValue();
            for (int i = 0; i < data.size(); i++) {
                MediaUtils.Type type = MediaUtils.typeOf(data.get(i));
                Db.update(conn, "INSERT INTO attachment (patient_id, record_no, kind, file_name, mime_type, content) "
                        + "VALUES (?, ?, ?, ?, ?, ?)", p.getPatientId(), no, type.kind,
                        pending.get(i).getName(), type.mime, data.get(i));
            }
            if (appointmentId != null) {
                Db.update(conn, "UPDATE appointment SET status = 'Completed' WHERE appt_id = ? AND doctor_id = ?",
                        appointmentId, doctorId);
            }
            return no;
        });
        Theme.info(this, "Record #" + recordNo + " saved" + (data.isEmpty() ? "" : " with " + data.size() + " attachment(s)")
                + (appointmentId != null ? " and the appointment marked completed." : "."));
        temperature.setText("");
        pulse.setText("");
        diagnosis.setText("");
        treatment.setText("");
        notes.setText("<html><body style='font-family:Segoe UI;font-size:12pt'></body></html>");
        pending.clear();
        appointmentId = null;
        refreshData();
    }

    private void viewAttachment() throws Exception {
        Object id = attachments.selected(0);
        if (id == null) {
            throw new ValidationException("Select an attachment first.");
        }
        List<Object[]> rows = Db.query("SELECT file_name, content FROM attachment WHERE attachment_id = ?", id);
        if (rows.isEmpty()) {
            throw new hms.exception.NotFoundException("Attachment", id);
        }
        byte[] content = (byte[]) rows.get(0)[1];
        MediaUtils.Type type = MediaUtils.typeOf(content);            // the content decides, not the stored name
        if (type == null) {
            throw new BusinessRuleException("This file is not a picture, a sound or a PDF, so it was not opened.");
        }
        if ("Image".equals(type.kind)) {
            preview.setText("");
            preview.setIcon(MediaUtils.scaledIcon(content, 520, 420));
        } else if ("Audio".equals(type.kind)) {
            preview.setIcon(null);
            preview.setText("▶ Playing " + rows.get(0)[0]);
            MediaUtils.play(content);
        } else {
            File tmp = File.createTempFile("hms-", "." + type.extensions.get(0));
            tmp.deleteOnExit();
            java.nio.file.Files.write(tmp.toPath(), content);
            java.awt.Desktop.getDesktop().open(tmp);
        }
    }

    /** Builds a prescription with several medications (N-to-M) and saves it in one transaction. */
    private void prescribe() throws Exception {
        Patient p = requirePatient();
        List<Object[]> meds = Db.query("SELECT medication_id, CONCAT(name, '  (stock ', stock_quantity, ')') FROM medication ORDER BY name");
        String[] names = meds.stream().map(r -> (String) r[1]).toArray(String[]::new);
        JComboBox<String> med = Theme.combo(names);
        JTextField dosage = Theme.limitedField(16, 50);
        JTextField qty = Theme.digitsField(5, 4);
        DataTable items = new DataTable("No items yet", "Medication", "Dosage", "Quantity");
        List<Integer> ids = new ArrayList<>();
        JButton add = Theme.secondary("Add item");
        add.addActionListener(e -> {
            try {
                String d = Validators.required(dosage.getText(), "Dosage", 50);
                int q = Validators.intRange(qty.getText(), "Quantity", 1, 1000);
                int mid = ((Number) meds.get(med.getSelectedIndex())[0]).intValue();
                if (ids.contains(mid)) {
                    throw new ValidationException("This medication is already in the prescription.");
                }
                ids.add(mid);
                items.model().addRow(new Object[] {med.getSelectedItem(), d, q});
                dosage.setText("");
                qty.setText("");
            } catch (ValidationException ex) {
                Theme.error(items, ex);
            }
        });
        FormPanel form = new FormPanel(3);
        form.add("Medication", med).add("Dosage", dosage).add("Qty", qty).addRow(ReceptionPanel.buttons(add));
        JPanel panel = new JPanel(new BorderLayout(0, 8));
        panel.add(form, BorderLayout.NORTH);
        items.setPreferredSize(new Dimension(560, 200));
        panel.add(items, BorderLayout.CENTER);
        formDialog("New prescription for " + p.getFullName(), panel, () -> {
            if (ids.isEmpty()) {
                throw new ValidationException("Add at least one medication.");
            }
            long rx = Db.transaction(conn -> {
                long id = Db.insert(conn, "INSERT INTO prescription (patient_id, doctor_id) VALUES (?, ?)", p.getPatientId(), doctorId);
                for (int i = 0; i < ids.size(); i++) {
                    Db.update(conn, "INSERT INTO prescription_item (prescription_id, medication_id, dosage, quantity) VALUES (?, ?, ?, ?)",
                            id, ids.get(i), items.model().getValueAt(i, 1), items.model().getValueAt(i, 2));
                }
                return id;
            });
            Theme.info(this, "Prescription #" + rx + " sent to the pharmacy.");
            select(p.getPatientId(), appointmentId);
        });
    }

    private void requestLab() throws Exception {
        Patient p = requirePatient();
        JComboBox<String> test = Theme.combo(new String[] {"CBC", "Lipid profile", "HbA1c", "Cardiac enzymes",
            "Thyroid panel", "Liver function", "Kidney function", "Urinalysis", "Blood group & cross-match"});
        test.setEditable(true);
        JComboBox<String> priority = Theme.combo(new String[] {"Normal", "Urgent"});
        FormPanel form = new FormPanel(1);
        form.add("Test", test).add("Priority", priority);
        if (JOptionPane.showConfirmDialog(this, form, "Lab request", JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            String name = Validators.required((String) test.getSelectedItem(), "Test", 100);
            Db.update("INSERT INTO lab_request (patient_id, doctor_id, test_name, priority) VALUES (?, ?, ?, ?)",
                    p.getPatientId(), doctorId, name, priority.getSelectedItem());
            select(p.getPatientId(), appointmentId);
        }
    }

    private void scheduleSurgery() throws Exception {
        Patient p = requirePatient();
        List<Object[]> rooms = Db.query("SELECT room_id, room_number FROM room WHERE type = 'Operation' AND status <> 'Maintenance'");
        JComboBox<String> room = Theme.combo(rooms.stream().map(r -> (String) r[1]).toArray(String[]::new));
        JTextField type = Theme.limitedField(20, 100);
        JTextField date = Theme.limitedField(10, 10);
        JTextField time = Theme.limitedField(5, 5);
        time.setText("10:00");
        JTextField cost = Theme.decimalField(10);
        FormPanel form = new FormPanel(1);
        form.add("Surgery", type).add("Operating room", room).add("Date (yyyy-mm-dd)", date).add("Time", time).add("Cost (SAR)", cost);
        if (JOptionPane.showConfirmDialog(this, form, "Schedule surgery", JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.PLAIN_MESSAGE) != JOptionPane.OK_OPTION) {
            return;
        }
        String surgery = Validators.required(type.getText(), "Surgery", 100);
        java.time.LocalDateTime when = Validators.futureDateTime(date.getText(), time.getText());
        BigDecimal amount = Validators.money(cost.getText(), "Cost", false);
        if (room.getSelectedIndex() < 0) {
            throw new ValidationException("No operating room is available.");
        }
        Object roomId = rooms.get(room.getSelectedIndex())[0];
        if (Db.count("SELECT COUNT(*) FROM surgery WHERE room_id = ? AND ABS(TIMESTAMPDIFF(MINUTE, surgery_date, ?)) < 120",
                roomId, java.sql.Timestamp.valueOf(when)) > 0) {
            throw new BusinessRuleException("The operating room is booked within 2 hours of that time.");
        }
        Db.transaction(conn -> {
            long sid = Db.insert(conn, "INSERT INTO surgery (patient_id, doctor_id, room_id, surgery_type, surgery_date, cost) "
                    + "VALUES (?, ?, ?, ?, ?, ?)", p.getPatientId(), doctorId, roomId, surgery, java.sql.Timestamp.valueOf(when), amount);
            Db.update(conn, "INSERT INTO bill (patient_id, surgery_id, description, amount) VALUES (?, ?, ?, ?)",
                    p.getPatientId(), sid, surgery, amount);
            return sid;
        });
        Theme.info(this, "Surgery scheduled and a bill was issued to billing.");
    }
}
