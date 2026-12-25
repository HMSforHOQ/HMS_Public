package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Cursor;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.util.List;

import javax.swing.BorderFactory;
import javax.swing.JComboBox;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.border.EmptyBorder;

import hms.db.Db;
import hms.exception.BusinessRuleException;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;

/** Nurse: room board by floor, admit / discharge / transfer patients and mark rooms for maintenance. */
public class NursePanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final JPanel board = new WrappingPanel(new GridLayout(0, 6, 10, 10));
    private final DataTable admitted = new DataTable("No admitted patients",
            "Patient ID", "Patient", "Age", "Blood", "Room", "Type", "Floor");
    private final JLabel legend = Theme.muted("");

    public NursePanel() {
        super("Wards & Rooms", "Click a room to admit, discharge or change its status");
        javax.swing.JButton route = Theme.secondary("Find a route");
        route.addActionListener(e -> attempt(() -> RouteDialog.show(this)));
        addHeaderAction(route);
        board.setOpaque(false);
        JPanel boardBox = new JPanel(new BorderLayout(0, 8));
        boardBox.setOpaque(false);
        JPanel keys = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
        keys.setOpaque(false);
        keys.add(key("Available", Theme.TEAL_DARK));
        keys.add(key("Occupied", Theme.NAVY_LIGHT));
        keys.add(key("Maintenance", Theme.WARNING_DARK));
        keys.add(legend);
        boardBox.add(keys, BorderLayout.NORTH);
        boardBox.add(Theme.scroll(board), BorderLayout.CENTER);

        JPanel grid = new JPanel(new GridLayout(2, 1, 0, 16));
        grid.setOpaque(false);
        grid.add(card("Room board", boardBox));
        grid.add(card("Admitted patients", admitted));
        body().add(grid, BorderLayout.CENTER);
    }

    /** Panel that always fits the viewport width, so the tiles wrap instead of scrolling sideways. */
    private static final class WrappingPanel extends JPanel implements javax.swing.Scrollable {
        private static final long serialVersionUID = 1L;

        WrappingPanel(java.awt.LayoutManager layout) {
            super(layout);
        }

        @Override public java.awt.Dimension getPreferredScrollableViewportSize() { return getPreferredSize(); }
        @Override public int getScrollableUnitIncrement(java.awt.Rectangle r, int o, int d) { return 16; }
        @Override public int getScrollableBlockIncrement(java.awt.Rectangle r, int o, int d) { return r.height; }
        @Override public boolean getScrollableTracksViewportWidth() { return true; }
        @Override public boolean getScrollableTracksViewportHeight() { return false; }
    }

    private static JLabel key(String text, Color color) {
        JLabel l = new JLabel("■ " + text);
        l.setForeground(color);
        l.setFont(Theme.BODY_BOLD);
        return l;
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT r.room_id, r.room_number, r.type, r.status, r.capacity, r.floor, "
                   + "(SELECT COUNT(*) FROM patient p WHERE p.room_id = r.room_id), "
                   + "(SELECT GROUP_CONCAT(fn_full_name(p.person_id) SEPARATOR ', ') FROM patient p WHERE p.room_id = r.room_id) "
                   + "FROM room r ORDER BY r.floor, r.room_number"),
            Db.query("SELECT v.patient_id, v.full_name, v.age, v.blood_type, r.room_number, r.type, r.floor "
                   + "FROM v_patient_profile v JOIN room r ON r.room_number = v.room_number ORDER BY r.floor, r.room_number")
        }, data -> {
            List<Object[]> rooms = ReceptionPanel.cast(data[0]);
            board.removeAll();
            int free = 0;
            for (Object[] room : rooms) {
                board.add(tile(room));
                if ("Available".equals(room[3])) free++;
            }
            legend.setText("  " + free + " of " + rooms.size() + " rooms available");
            board.revalidate();
            board.repaint();
            admitted.setRows(ReceptionPanel.cast(data[1]));
        });
    }

    private JPanel tile(Object[] room) {
        String status = (String) room[3];
        Color bg = "Available".equals(status) ? Theme.TEAL_TINT : "Maintenance".equals(status) ? Theme.WARNING_TINT : Theme.NAVY_LIGHT;
        Color fg = Theme.isDark(bg) ? Color.WHITE : Theme.NAVY;
        Color edge = "Available".equals(status) ? Theme.TEAL_DARK : "Maintenance".equals(status) ? Theme.WARNING_DARK : Theme.NAVY;
        JPanel t = new JPanel(new BorderLayout());
        t.setBackground(bg);
        t.setBorder(new EmptyBorder(10, 12, 10, 12));
        t.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        JLabel number = new JLabel(room[1] + "  •  F" + room[5]);
        number.setFont(Theme.H2);
        number.setForeground(fg);
        JLabel info = new JLabel("<html>" + hms.util.HtmlNotes.escape(String.valueOf(room[2])) + " • " + room[6] + "/" + room[4] + "<br>"
                + (room[7] == null ? status : hms.util.HtmlNotes.escape((String) room[7])) + "</html>");
        info.setFont(Theme.SMALL);
        info.setForeground(fg);
        t.add(number, BorderLayout.NORTH);
        t.add(info, BorderLayout.CENTER);
        t.setToolTipText(room[1] + " - " + status);
        t.setBorder(BorderFactory.createCompoundBorder(BorderFactory.createLineBorder(edge), new EmptyBorder(10, 12, 10, 12)));
        t.setFocusable(true);                                  // Tab reaches the tile, Enter opens it
        t.getAccessibleContext().setAccessibleName("Room " + room[1] + ", " + status);
        t.getInputMap().put(javax.swing.KeyStroke.getKeyStroke("ENTER"), "open");
        t.getActionMap().put("open", new javax.swing.AbstractAction() {
            private static final long serialVersionUID = 1L;

            @Override
            public void actionPerformed(java.awt.event.ActionEvent e) {
                attempt(() -> roomActions(room));
            }
        });
        t.addFocusListener(new java.awt.event.FocusListener() {
            private void outline(int width) {
                t.setBorder(BorderFactory.createCompoundBorder(BorderFactory.createLineBorder(edge, width),
                        new EmptyBorder(11 - width, 13 - width, 11 - width, 13 - width)));
            }

            @Override public void focusGained(java.awt.event.FocusEvent e) { outline(3); }
            @Override public void focusLost(java.awt.event.FocusEvent e) { outline(1); }
        });
        t.addMouseListener(new MouseAdapter() {
            @Override
            public void mouseClicked(MouseEvent e) {
                attempt(() -> roomActions(room));
            }
        });
        return t;
    }

    private void roomActions(Object[] room) throws Exception {
        int roomId = ((Number) room[0]).intValue();
        String status = (String) room[3];
        int occupants = ((Number) room[6]).intValue();
        int capacity = ((Number) room[4]).intValue();
        String[] options = "Maintenance".equals(status)
                ? new String[] {"Mark available", "Close"}
                : occupants == 0 ? new String[] {"Admit patient", "Mark maintenance", "Close"}
                : occupants < capacity ? new String[] {"Admit patient", "Discharge patient", "Close"}
                : new String[] {"Discharge patient", "Close"};
        int choice = JOptionPane.showOptionDialog(this, "Room " + room[1] + " (" + room[2] + ", " + status + ", "
                + occupants + "/" + capacity + ")", "Room " + room[1], JOptionPane.DEFAULT_OPTION,
                JOptionPane.PLAIN_MESSAGE, null, options, options[0]);
        if (choice < 0) {
            return;
        }
        switch (options[choice]) {
            case "Admit patient":
                admit(roomId, (String) room[1]);
                break;
            case "Discharge patient":
                discharge(roomId);
                break;
            case "Mark maintenance":
                Db.update("UPDATE room SET status = 'Maintenance' WHERE room_id = ? "
                        + "AND NOT EXISTS (SELECT 1 FROM patient WHERE room_id = ?)", roomId, roomId);
                break;
            case "Mark available":
                Db.update("UPDATE room SET status = 'Available' WHERE room_id = ?", roomId);
                break;
            default:
                return;
        }
        refreshData();
    }

    private void admit(int roomId, String roomNumber) throws Exception {
        List<Object[]> waiting = Db.query("SELECT patient_id, CONCAT('#', patient_id, ' ', full_name) FROM v_patient_profile "
                + "WHERE room_number IS NULL ORDER BY full_name");
        if (waiting.isEmpty()) {
            throw new BusinessRuleException("Every registered patient already has a room.");
        }
        JComboBox<String> who = Theme.combo(waiting.stream().map(r -> (String) r[1]).toArray(String[]::new));
        if (JOptionPane.showConfirmDialog(this, who, "Admit to room " + roomNumber, JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            // The trigger checks capacity and maintenance, and marks the room occupied.
            Db.update("UPDATE patient SET room_id = ? WHERE patient_id = ?", roomId, waiting.get(who.getSelectedIndex())[0]);
        }
    }

    private void discharge(int roomId) throws Exception {
        List<Object[]> inRoom = Db.query("SELECT patient_id, fn_full_name(person_id) FROM patient WHERE room_id = ?", roomId);
        JComboBox<String> who = Theme.combo(inRoom.stream().map(r -> (String) r[1]).toArray(String[]::new));
        if (JOptionPane.showConfirmDialog(this, who, "Discharge patient", JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION
                && Theme.confirm(this, "Discharge " + who.getSelectedItem() + "?")) {
            Db.update("UPDATE patient SET room_id = NULL WHERE patient_id = ?", inRoom.get(who.getSelectedIndex())[0]);
        }
    }
}
