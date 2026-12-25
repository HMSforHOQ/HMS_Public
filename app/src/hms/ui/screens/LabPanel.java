package hms.ui.screens;

import java.awt.BorderLayout;

import javax.swing.JButton;
import javax.swing.JPanel;
import javax.swing.JTextArea;

import hms.db.Db;
import hms.exception.BusinessRuleException;
import hms.exception.ValidationException;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.util.Session;
import hms.util.Validators;
import hms.ui.components.DataTable;

/** Lab technician: pending requests (urgent first) and entering results. */
public class LabPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final DataTable pending = new DataTable("No pending requests",
            "ID", "Requested", "Patient", "Test", "Priority", "Doctor");
    private final DataTable done = new DataTable("No completed tests",
            "ID", "Completed", "Patient", "Test", "Result", "Technician");
    private final JTextArea result = new JTextArea(3, 40);

    public LabPanel() {
        super("Laboratory", "Process test requests and record results");
        result.setFont(Theme.BODY);
        result.setLineWrap(true);
        result.setWrapStyleWord(true);
        JButton save = Theme.primary("Save result");
        save.addActionListener(e -> attempt(this::saveResult));

        JPanel entry = new JPanel(new BorderLayout(0, 8));
        entry.setOpaque(false);
        entry.add(Theme.muted("Select a request above, type the result, then save."), BorderLayout.NORTH);
        entry.add(Theme.scroll(result), BorderLayout.CENTER);
        entry.add(ReceptionPanel.buttons(save), BorderLayout.SOUTH);

        // Both tables share the free height; the result box keeps its own height.
        // (Before, the result box took the whole top half and the pending table got 0 px.)
        JPanel pendingCard = card("Pending requests", pending);
        JPanel doneCard = card("Completed tests", done);
        pendingCard.setPreferredSize(new java.awt.Dimension(200, 160));
        doneCard.setPreferredSize(new java.awt.Dimension(200, 160));
        JPanel col = new JPanel(new java.awt.GridBagLayout());
        col.setOpaque(false);
        java.awt.GridBagConstraints g = new java.awt.GridBagConstraints();
        g.gridx = 0;
        g.weightx = 1;
        g.fill = java.awt.GridBagConstraints.BOTH;
        g.gridy = 0;
        g.weighty = 1;
        col.add(pendingCard, g);
        g.gridy = 1;
        g.weighty = 0;
        g.insets = new java.awt.Insets(12, 0, 12, 0);
        col.add(card("Result", entry), g);
        g.gridy = 2;
        g.weighty = 1;
        g.insets = new java.awt.Insets(0, 0, 0, 0);
        col.add(doneCard, g);
        body().add(col, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT lr.request_id, DATE_FORMAT(lr.requested_at, '%Y-%m-%d %H:%i'), fn_full_name(pa.person_id), "
                   + "lr.test_name, lr.priority, CONCAT('Dr. ', fn_full_name(s.person_id)) FROM lab_request lr "
                   + "JOIN patient pa ON pa.patient_id = lr.patient_id JOIN doctor d ON d.doctor_id = lr.doctor_id "
                   + "JOIN staff s ON s.staff_id = d.staff_id WHERE lr.status = 'Pending' "
                   + "ORDER BY lr.priority = 'Urgent' DESC, lr.requested_at"),
            Db.query("SELECT lr.request_id, DATE_FORMAT(lr.completed_at, '%Y-%m-%d %H:%i'), fn_full_name(pa.person_id), "
                   + "lr.test_name, lr.result_text, COALESCE(fn_full_name(s.person_id), '-') FROM lab_request lr "
                   + "JOIN patient pa ON pa.patient_id = lr.patient_id LEFT JOIN lab_technician lt ON lt.labtech_id = lr.labtech_id "
                   + "LEFT JOIN staff s ON s.staff_id = lt.staff_id WHERE lr.status = 'Completed' "
                   + "ORDER BY lr.completed_at DESC LIMIT 200")
        }, data -> {
            pending.setRows(ReceptionPanel.cast(data[0]));
            done.setRows(ReceptionPanel.cast(data[1]));
        });
    }

    private void saveResult() throws Exception {
        Object id = pending.selected(0);
        if (id == null) {
            throw new ValidationException("Select a pending request first.");
        }
        String text = Validators.required(result.getText(), "Result", 2000);
        int changed = Db.update("UPDATE lab_request SET status = 'Completed', result_text = ?, completed_at = NOW(), "
                + "labtech_id = ? WHERE request_id = ? AND status = 'Pending'", text, Session.labTechId(), id);
        if (changed == 0) {
            throw new BusinessRuleException("This request was already completed by someone else.");
        }
        result.setText("");
        refreshData();
    }
}
