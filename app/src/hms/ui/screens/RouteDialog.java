package hms.ui.screens;

import java.awt.Component;

import javax.swing.JComboBox;
import javax.swing.JLabel;
import javax.swing.JOptionPane;

import hms.dao.HospitalMap;
import hms.ds.WeightedGraph.Route;
import hms.exception.BusinessRuleException;
import hms.ui.Theme;
import hms.ui.components.FormPanel;

/** Shortest walking route between two places of the hospital. */
final class RouteDialog {
    private RouteDialog() {}

    static void show(Component parent) throws Exception {
        HospitalMap map = new HospitalMap();
        String[] places = map.places().toArray(new String[0]);
        if (places.length == 0) {
            throw new BusinessRuleException("The hospital map is empty. Run the database setup once.");
        }
        JComboBox<String> from = Theme.combo(places);
        JComboBox<String> to = Theme.combo(places);
        JLabel result = new JLabel();
        result.setFont(Theme.BODY);
        Runnable update = () -> {
            Route<String> r = map.route((String) from.getSelectedItem(), (String) to.getSelectedItem());
            result.setText("<html><div style='width:360px'>"
                    + (r == null ? "There is no route between these places." : HospitalMap.describe(r)) + "</div></html>");
        };
        from.setSelectedItem("Emergency");
        to.setSelectedItem("C-304");
        from.addActionListener(e -> update.run());
        to.addActionListener(e -> update.run());
        update.run();
        result.setPreferredSize(new java.awt.Dimension(480, 70));
        FormPanel form = new FormPanel(1);
        form.add("From", from).add("To", to).addRow(result);
        JOptionPane.showMessageDialog(parent, form, "Shortest route", JOptionPane.PLAIN_MESSAGE);
    }
}
