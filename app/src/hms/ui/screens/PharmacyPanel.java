package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.GridLayout;
import java.math.BigDecimal;
import java.sql.CallableStatement;
import java.sql.Connection;

import javax.swing.JButton;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTextField;

import hms.db.Db;
import hms.exception.ValidationException;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.util.Validators;

/** Pharmacist: dispense active prescriptions (stored procedure, one transaction) and manage stock. */
public class PharmacyPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final DataTable queue = new DataTable("No prescriptions waiting",
            "Rx", "Issued", "Patient", "Doctor", "Items");
    private final DataTable stock = new DataTable("No medications",
            "ID", "Code", "Name", "Stock", "Reorder at", "Price (SAR)", "Level");

    public PharmacyPanel() {
        super("Pharmacy", "Dispense prescriptions and keep stock above the reorder level");
        JButton dispense = Theme.primary("Dispense");
        JButton cancel = Theme.danger("Cancel prescription");
        dispense.addActionListener(e -> attempt(this::dispense));
        cancel.addActionListener(e -> attempt(this::cancel));
        queue.addTool(dispense);
        queue.addTool(cancel);

        JButton add = Theme.primary("Add medication");
        JButton restock = Theme.secondary("Restock");
        JButton price = Theme.secondary("Change price");
        add.addActionListener(e -> attempt(this::addMedication));
        restock.addActionListener(e -> attempt(this::restock));
        price.addActionListener(e -> attempt(this::changePrice));
        stock.addTool(add);
        stock.addTool(restock);
        stock.addTool(price);

        JPanel grid = new JPanel(new GridLayout(2, 1, 0, 16));
        grid.setOpaque(false);
        grid.add(card("Active prescriptions", queue));
        grid.add(card("Medication stock", stock));
        body().add(grid, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT p.prescription_id, DATE_FORMAT(p.issue_date, '%Y-%m-%d'), fn_full_name(pa.person_id), "
                   + "CONCAT('Dr. ', fn_full_name(s.person_id)), "
                   + "GROUP_CONCAT(CONCAT(m.name, ' x', pi.quantity, IF(m.stock_quantity < pi.quantity, ' [SHORT]', '')) SEPARATOR '; ') "
                   + "FROM prescription p JOIN patient pa ON pa.patient_id = p.patient_id "
                   + "JOIN doctor d ON d.doctor_id = p.doctor_id JOIN staff s ON s.staff_id = d.staff_id "
                   + "JOIN prescription_item pi ON pi.prescription_id = p.prescription_id "
                   + "JOIN medication m ON m.medication_id = pi.medication_id WHERE p.status = 'Active' "
                   + "GROUP BY p.prescription_id, p.issue_date, pa.person_id, s.person_id ORDER BY p.issue_date"),
            Db.query("SELECT medication_id, code, name, stock_quantity, reorder_level, price, "
                   + "CASE WHEN stock_quantity = 0 THEN 'Out of stock' WHEN stock_quantity <= reorder_level THEN 'Low stock' "
                   + "ELSE 'Available' END FROM medication ORDER BY stock_quantity <= reorder_level DESC, name")
        }, data -> {
            queue.setRows(ReceptionPanel.cast(data[0]));
            stock.setRows(ReceptionPanel.cast(data[1]));
        });
    }

    private Object requireSelection(DataTable table, String what) throws ValidationException {
        Object id = table.selected(0);
        if (id == null) {
            throw new ValidationException("Select " + what + " first.");
        }
        return id;
    }

    /** Calls sp_dispense_prescription: stock check, stock decrease and status change happen together or not at all. */
    private void dispense() throws Exception {
        Object id = requireSelection(queue, "a prescription");
        if (!Theme.confirm(this, "Dispense prescription #" + id + " for " + queue.selected(2) + "?")) {
            return;
        }
        try (Connection conn = Db.open(); CallableStatement cs = conn.prepareCall("{CALL sp_dispense_prescription(?)}")) {
            cs.setObject(1, id);
            cs.execute();
        }
        Theme.info(this, "Prescription #" + id + " dispensed and stock updated.");
        refreshData();
    }

    private void cancel() throws Exception {
        Object id = requireSelection(queue, "a prescription");
        if (Theme.confirm(this, "Cancel prescription #" + id + "? The patient will need a new one.")) {
            Db.update("UPDATE prescription SET status = 'Cancelled' WHERE prescription_id = ? AND status = 'Active'", id);
            refreshData();
        }
    }

    private void addMedication() throws Exception {
        JTextField code = Theme.limitedField(10, 20);
        JTextField name = Theme.limitedField(20, 100);
        JTextField qty = Theme.digitsField(6, 6);
        JTextField price = Theme.decimalField(8);
        JTextField reorder = Theme.digitsField(6, 5);
        reorder.setText("20");
        FormPanel form = new FormPanel(1);
        form.add("Code", code).add("Name", name).add("Initial stock", qty).add("Price (SAR)", price).add("Reorder level", reorder);
        formDialog("Add medication", form, () -> {
            Db.update("INSERT INTO medication (code, name, stock_quantity, price, reorder_level) VALUES (?, ?, ?, ?, ?)",
                    Validators.required(code.getText(), "Code", 20).toUpperCase(), Validators.required(name.getText(), "Name", 100),
                    Validators.intRange(qty.getText(), "Initial stock", 0, 999999), Validators.money(price.getText(), "Price", false),
                    Validators.intRange(reorder.getText(), "Reorder level", 0, 99999));
            refreshData();
        });
    }

    private void restock() throws Exception {
        Object id = requireSelection(stock, "a medication");
        String text = JOptionPane.showInputDialog(this, "Units received for " + stock.selected(2) + ":");
        if (text != null) {
            int units = Validators.intRange(text.trim(), "Units", 1, 100000);
            Db.update("UPDATE medication SET stock_quantity = stock_quantity + ? WHERE medication_id = ?", units, id);
            refreshData();
        }
    }

    private void changePrice() throws Exception {
        Object id = requireSelection(stock, "a medication");
        String text = JOptionPane.showInputDialog(this, "New price for " + stock.selected(2) + " (SAR):", stock.selected(5));
        if (text != null) {
            BigDecimal value = Validators.money(text.trim(), "Price", false);
            Db.update("UPDATE medication SET price = ? WHERE medication_id = ?", value, id);
            refreshData();
        }
    }
}
