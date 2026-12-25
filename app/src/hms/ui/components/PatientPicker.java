package hms.ui.components;

import java.awt.BorderLayout;
import java.sql.SQLException;
import java.util.List;

import javax.swing.DefaultListModel;
import javax.swing.JList;
import javax.swing.JPanel;
import javax.swing.JTextField;
import javax.swing.ListSelectionModel;
import javax.swing.event.DocumentEvent;
import javax.swing.event.DocumentListener;

import hms.db.Db;
import hms.ds.Trie;
import hms.exception.ValidationException;
import hms.ui.Theme;

/** Finds a patient while typing: the start of the first name, last name, ID or phone number. */
public class PatientPicker extends JPanel {
    private static final long serialVersionUID = 1L;
    private static final int SHOWN = 20;

    private record Match(int id, String label) {
        @Override public String toString() { return label; }
    }

    private final transient Trie<Match> index = new Trie<>();
    private final JTextField search = Theme.limitedField(22, 60);
    private final DefaultListModel<Match> found = new DefaultListModel<>();
    private final JList<Match> list = new JList<>(found);

    /** @param selected the patient to start with, or null */
    public PatientPicker(Integer selected) throws SQLException {
        super(new BorderLayout(0, 4));
        setOpaque(false);
        list.setVisibleRowCount(4);
        list.setFont(Theme.BODY);
        Theme.plainText(list.getCellRenderer());
        list.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        search.setToolTipText("Type a name, ID or phone number");
        add(search, BorderLayout.NORTH);
        add(Theme.scroll(list), BorderLayout.CENTER);

        List<Object[]> rows = Db.query("SELECT patient_id, full_name, phones FROM v_patient_profile ORDER BY full_name");
        for (Object[] r : rows) {
            int id = ((Number) r[0]).intValue();
            String name = (String) r[1];
            Match m = new Match(id, name + "  (#" + id + ")");
            index.add(String.valueOf(id), m);
            index.add(name, m);
            for (int space = name.indexOf(' '); space >= 0; space = name.indexOf(' ', space + 1)) {
                index.add(name.substring(space + 1), m);            // "Sara Al-Harbi" is also found by "al-h"
            }
            for (String phone : r[2] == null ? new String[0] : ((String) r[2]).split(", ")) {
                index.add(phone, m);
            }
        }
        search.getDocument().addDocumentListener(new DocumentListener() {
            @Override public void insertUpdate(DocumentEvent e) { suggest(); }
            @Override public void removeUpdate(DocumentEvent e) { suggest(); }
            @Override public void changedUpdate(DocumentEvent e) { suggest(); }
        });
        search.setText(selected == null ? "" : selected.toString());
        suggest();
        for (int i = 0; selected != null && i < found.size(); i++) {
            if (found.get(i).id() == selected) {
                list.setSelectedIndex(i);
            }
        }
    }

    /** Selects automatically only when one patient is left, so a similar name is never picked by accident. */
    private void suggest() {
        found.clear();
        index.startingWith(search.getText(), SHOWN).forEach(found::addElement);
        if (found.size() == 1) {
            list.setSelectedIndex(0);
        }
    }

    public int selectedId() throws ValidationException {
        Match m = list.getSelectedValue();
        if (m == null) {
            throw new ValidationException("Patient", "Type a name and choose the patient from the list.");
        }
        return m.id();
    }
}
