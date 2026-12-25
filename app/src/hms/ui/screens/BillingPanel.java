package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.GridLayout;

import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTextField;

import hms.db.Db;
import hms.exception.BusinessRuleException;
import hms.exception.NotFoundException;
import hms.exception.ValidationException;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.ui.components.KpiCard;
import hms.util.Validators;

/** Billing: issue bills (15% VAT is computed by the database), take payments and cancel bills. */
public class BillingPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final DataTable bills = new DataTable("No bills",
            "Bill", "Date", "Patient ID", "Patient", "Description", "Amount", "Total incl. VAT", "Status", "Method", "Paid at");
    private final KpiCard pending = new KpiCard("Pending (SAR)", "clock");
    private final KpiCard paid = new KpiCard("Collected this month (SAR)", "money");
    private final KpiCard overdue = new KpiCard("Pending over 30 days", "calendar");

    public BillingPanel() {
        super("Billing", "Issue bills and record payments");
        JButton create = Theme.primary("New bill");
        JButton pay = Theme.secondary("Record payment");
        JButton cancel = Theme.danger("Cancel bill");
        create.addActionListener(e -> attempt(this::create));
        pay.addActionListener(e -> attempt(this::pay));
        cancel.addActionListener(e -> attempt(this::cancel));
        bills.addTool(create);
        bills.addTool(pay);
        bills.addTool(cancel);

        JPanel kpis = new JPanel(new GridLayout(1, 3, 16, 0));
        kpis.setOpaque(false);
        kpis.add(pending);
        kpis.add(paid);
        kpis.add(overdue);
        body().add(kpis, BorderLayout.NORTH);
        body().add(card("Bills", bills), BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT b.bill_id, DATE_FORMAT(b.bill_date, '%Y-%m-%d'), b.patient_id, fn_full_name(pa.person_id), "
                   + "b.description, b.amount, b.total, b.status, COALESCE(b.payment_method, ''), "
                   + "COALESCE(DATE_FORMAT(b.paid_at, '%Y-%m-%d'), '') FROM bill b "
                   + "JOIN patient pa ON pa.patient_id = b.patient_id ORDER BY b.bill_date DESC"),
            Db.query("SELECT (SELECT COALESCE(SUM(total), 0) FROM bill WHERE status = 'Pending'), "
                   + "(SELECT COUNT(*) FROM bill WHERE status = 'Pending'), "
                   + "(SELECT COALESCE(SUM(total), 0) FROM bill WHERE status = 'Paid' AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')), "
                   + "(SELECT COUNT(*) FROM v_unpaid_bills WHERE days_open > 30)").get(0)
        }, data -> {
            bills.setRows(ReceptionPanel.cast(data[0]));
            Object[] k = (Object[]) data[1];
            pending.setValue(String.format("%,.2f", ((Number) k[0]).doubleValue()), k[1] + " open bills");
            paid.setValue(String.format("%,.2f", ((Number) k[2]).doubleValue()), "VAT included");
            overdue.setValue(String.valueOf(k[3]), "follow up with these patients");
        });
    }

    private void create() throws Exception {
        JTextField patient = Theme.digitsField(8, 9);
        Object selected = bills.selected(2);
        if (selected != null) {
            patient.setText(selected.toString());
        }
        JComboBox<String> description = Theme.combo(new String[] {"Consultation", "Follow-up visit", "Laboratory tests",
            "Radiology", "Room stay", "Medication", "Emergency visit"});
        description.setEditable(true);
        JTextField amount = Theme.decimalField(10);
        FormPanel form = new FormPanel(1);
        form.add("Patient ID", patient).add("Description", description).add("Amount before VAT (SAR)", amount);
        form.addRow(Theme.muted("15% VAT is added automatically by the database."));
        formDialog("New bill", form, () -> {
            int pid = Validators.intRange(patient.getText(), "Patient ID", 1, Integer.MAX_VALUE);
            if (Db.count("SELECT COUNT(*) FROM patient WHERE patient_id = ?", pid) == 0) {
                throw new NotFoundException("Patient", pid);
            }
            long id = Db.insert("INSERT INTO bill (patient_id, description, amount) VALUES (?, ?, ?)", pid,
                    Validators.required((String) description.getSelectedItem(), "Description", 150),
                    Validators.money(amount.getText(), "Amount", false));
            Theme.info(this, "Bill #" + id + " issued. Total with VAT: "
                    + Db.scalar("SELECT total FROM bill WHERE bill_id = ?", id) + " SAR.");
            refreshData();
        });
    }

    private Object requirePending() throws ValidationException {
        Object id = bills.selected(0);
        if (id == null) {
            throw new ValidationException("Select a bill first.");
        }
        if (!"Pending".equals(bills.selected(7))) {
            throw new BusinessRuleException("Only pending bills can be changed. This bill is " + bills.selected(7) + ".");
        }
        return id;
    }

    private void pay() throws Exception {
        Object id = requirePending();
        JComboBox<String> method = Theme.combo(new String[] {"Cash", "Card", "Insurance", "Online"});
        FormPanel form = new FormPanel(1);
        form.add("Bill", Theme.label("#" + id + "  •  " + bills.selected(3) + "  •  " + bills.selected(6) + " SAR"));
        form.add("Payment method", method);
        if (JOptionPane.showConfirmDialog(this, form, "Record payment", JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            // The trigger sets paid_at and refuses a payment without a method.
            Db.update("UPDATE bill SET status = 'Paid', payment_method = ? WHERE bill_id = ? AND status = 'Pending'",
                    method.getSelectedItem(), id);
            refreshData();
        }
    }

    private void cancel() throws Exception {
        Object id = requirePending();
        if (Theme.confirm(this, "Cancel bill #" + id + " (" + bills.selected(6) + " SAR)? This cannot be undone.")) {
            Db.update("UPDATE bill SET status = 'Cancelled' WHERE bill_id = ? AND status = 'Pending'", id);
            refreshData();
        }
    }
}
