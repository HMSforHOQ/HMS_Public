package hms.ui.screens;

import java.awt.BorderLayout;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JTextField;

import hms.dao.HospitalMap;
import hms.dao.TriageDao;
import hms.db.Db;
import hms.ds.WeightedGraph.Route;
import hms.exception.ValidationException;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.ui.components.PatientPicker;
import hms.util.Validators;

/** Emergency queue: the most urgent patient first, and the longest waiting first within a level. */
public class TriagePanel extends HmsScreen {
    private static final long serialVersionUID = 1L;
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("MM-dd HH:mm");

    private final transient TriageDao dao = new TriageDao();
    private final DataTable waiting = new DataTable("Nobody is waiting",
            "Case", "Turn", "Level", "Patient", "Complaint", "Arrived", "Waiting (min)");
    private final DataTable called = new DataTable("Nobody was called today",
            "Case", "Called", "Patient", "Level", "Complaint", "Waited (min)");

    public TriagePanel() {
        super("Emergency Triage", "Most urgent first; within a level, first come first served");
        JButton next = Theme.primary("Call next patient");
        JButton undo = Theme.secondary("Undo last call");
        next.addActionListener(e -> attempt(this::callNext));
        undo.addActionListener(e -> attempt(() -> {
            dao.undoCall();
            refreshData();
        }));
        addHeaderAction(undo);
        addHeaderAction(next);

        JButton add = Theme.primary("Add patient");
        JButton level = Theme.secondary("Change level");
        JButton left = Theme.secondary("Patient left");
        add.addActionListener(e -> attempt(this::addPatient));
        level.addActionListener(e -> attempt(this::changeLevel));
        left.addActionListener(e -> attempt(this::patientLeft));
        waiting.addTool(add);
        waiting.addTool(level);
        waiting.addTool(left);

        javax.swing.JPanel grid = new javax.swing.JPanel(new java.awt.GridLayout(2, 1, 0, 16));
        grid.setOpaque(false);
        grid.add(card("Waiting", waiting));
        grid.add(card("Called today", called));
        body().add(grid, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            dao.inOrder(),
            Db.query("SELECT t.triage_id, DATE_FORMAT(t.called_at, '%H:%i'), fn_full_name(p.person_id), t.level, t.complaint, "
                   + "TIMESTAMPDIFF(MINUTE, t.arrived_at, t.called_at) FROM triage_case t "
                   + "JOIN patient p ON p.patient_id = t.patient_id "
                   + "WHERE t.status = 'Called' AND t.called_at >= CURDATE() ORDER BY t.called_at DESC")
        }, data -> {
            List<Object[]> rows = new ArrayList<>();
            for (Object o : (List<?>) data[0]) {
                TriageDao.Case c = (TriageDao.Case) o;
                rows.add(new Object[] {c.id(), rows.size() + 1, TriageDao.LEVELS[c.level() - 1], c.patient(), c.complaint(),
                    c.arrived().format(TIME), Math.max(0, Duration.between(c.arrived(), LocalDateTime.now()).toMinutes())});
            }
            waiting.setRows(rows);
            called.setRows(ReceptionPanel.cast(data[1]));
        });
    }

    private void callNext() throws Exception {
        TriageDao.Case c = dao.callNext();
        refreshData();
        Route<String> room = new HospitalMap().nearestFreeRoom("Emergency");
        Theme.info(this, "Call " + c.patient() + " (level " + c.level() + ", " + c.complaint() + ").\n"
                + (room == null ? "No free room was found." : "Nearest room with a free bed: " + room.end() + "\n"
                        + HospitalMap.describe(room)));
    }

    private void addPatient() throws Exception {
        PatientPicker patient = new PatientPicker(null);
        JComboBox<String> level = Theme.combo(TriageDao.LEVELS);
        level.setSelectedIndex(2);
        JTextField complaint = Theme.limitedField(22, 200);
        FormPanel form = new FormPanel(1);
        form.add("Patient", patient).add("Level", level).add("Complaint", complaint);
        formDialog("Add patient to triage", form, () -> {
            dao.add(patient.selectedId(), level.getSelectedIndex() + 1,
                    Validators.required(complaint.getText(), "Complaint", 200));
            refreshData();
        });
    }

    private int selectedCase() throws ValidationException {
        Object id = waiting.selected(0);
        if (id == null) {
            throw new ValidationException("Select a waiting patient first.");
        }
        return ((Number) id).intValue();
    }

    private void changeLevel() throws Exception {
        int id = selectedCase();
        JComboBox<String> level = Theme.combo(TriageDao.LEVELS);
        level.setSelectedItem(waiting.selected(2));
        formDialog("New level for " + waiting.selected(3), new FormPanel(1).add("Level", level), () -> {
            dao.changeLevel(id, level.getSelectedIndex() + 1);
            refreshData();
        });
    }

    private void patientLeft() throws Exception {
        int id = selectedCase();
        if (Theme.confirm(this, "Remove " + waiting.selected(3) + " from the queue?")) {
            dao.markLeft(id);
            refreshData();
        }
    }
}
