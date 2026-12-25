package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.Component;
import java.awt.FlowLayout;
import java.awt.Window;

import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JDialog;
import javax.swing.JPanel;
import javax.swing.JTextField;
import javax.swing.SwingUtilities;
import javax.swing.border.EmptyBorder;

import hms.dao.PatientDao;
import hms.exception.ValidationException;
import hms.model.Address;
import hms.model.EmergencyContact;
import hms.model.Patient;
import hms.ui.Theme;
import hms.ui.components.FormPanel;
import hms.util.Validators;

/** Register a new patient or edit an existing one. Every field is limited to its database size. */
public class PatientDialog extends JDialog {
    private static final long serialVersionUID = 1L;

    private final JTextField first = Theme.limitedField(14, 50);
    private final JTextField last = Theme.limitedField(14, 50);
    private final JComboBox<String> gender = Theme.combo(new String[] {"M", "F"});
    private final JTextField dob = Theme.limitedField(10, 10);
    private final JTextField phone = Theme.digitsField(12, 15);
    private final JTextField phone2 = Theme.digitsField(12, 15);
    private final JTextField email = Theme.limitedField(18, 100);
    private final JComboBox<String> blood = Theme.combo(new String[] {"", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"});
    private final JTextField insurance = Theme.limitedField(12, 50);
    private final JTextField street = Theme.limitedField(14, 100);
    private final JTextField city = Theme.limitedField(12, 50);
    private final JTextField zip = Theme.digitsField(6, 5);
    private final JTextField emgName = Theme.limitedField(14, 100);
    private final JTextField emgPhone = Theme.digitsField(12, 15);

    private final Patient editing;
    private boolean saved;

    private PatientDialog(Window owner, Patient existing) {
        super(owner, existing == null ? "Register patient" : "Edit patient #" + existing.getPatientId(),
                ModalityType.APPLICATION_MODAL);
        this.editing = existing;
        dob.setToolTipText("yyyy-mm-dd, e.g. 1995-04-30");

        FormPanel form = new FormPanel(2);
        form.add("First name *", first).add("Last name *", last)
            .add("Gender *", gender).add("Date of birth *", dob)
            .add("Mobile *", phone).add("Second phone", phone2)
            .add("Email", email).add("Blood type", blood)
            .add("Insurance no.", insurance).add("Zip code", zip)
            .add("Street", street).add("City", city)
            .add("Emergency contact", emgName).add("Emergency phone", emgPhone);

        JButton save = Theme.primary(existing == null ? "Register" : "Save changes");
        JButton cancel = Theme.secondary("Cancel");
        save.addActionListener(e -> save());
        cancel.addActionListener(e -> dispose());
        JPanel buttons = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));
        buttons.setOpaque(false);
        buttons.add(cancel);
        buttons.add(save);

        JPanel content = new JPanel(new BorderLayout(0, 16));
        content.setBackground(Theme.WHITE);
        content.setBorder(new EmptyBorder(20, 24, 20, 24));
        content.add(Theme.muted("Fields marked * are required. Dates use the format yyyy-mm-dd."), BorderLayout.NORTH);
        content.add(form, BorderLayout.CENTER);
        content.add(buttons, BorderLayout.SOUTH);
        setContentPane(content);
        getRootPane().setDefaultButton(save);
        if (existing != null) {
            fill(existing);
        }
        pack();
        setLocationRelativeTo(owner);
    }

    /** Shows the dialog; returns true when the patient was saved. */
    public static boolean show(Component parent, Patient existing) {
        PatientDialog d = new PatientDialog(SwingUtilities.getWindowAncestor(parent), existing);
        d.setVisible(true);
        return d.saved;
    }

    private void fill(Patient p) {
        first.setText(p.getFirstName());
        last.setText(p.getLastName());
        gender.setSelectedItem(String.valueOf(p.getGender()));
        dob.setText(p.getDateOfBirth().toString());
        if (!p.getPhones().isEmpty()) phone.setText(p.getPhones().get(0));
        if (p.getPhones().size() > 1) phone2.setText(p.getPhones().get(1));
        email.setText(p.getEmail());
        blood.setSelectedItem(p.getBloodType() == null ? "" : p.getBloodType());
        insurance.setText(p.getInsuranceNumber());
        if (p.getAddress() != null) {
            street.setText(p.getAddress().getStreet());
            city.setText(p.getAddress().getCity());
            zip.setText(p.getAddress().getZipCode());
        }
        if (p.getEmergencyContact() != null) {
            emgName.setText(p.getEmergencyContact().getName());
            emgPhone.setText(p.getEmergencyContact().getPhone());
        }
    }

    private Patient read() throws ValidationException {
        Patient p = editing != null ? editing : new Patient();
        p.setFirstName(Validators.required(first.getText(), "First name", 50));
        p.setLastName(Validators.required(last.getText(), "Last name", 50));
        p.setGender(((String) gender.getSelectedItem()).charAt(0));
        p.setDateOfBirth(Validators.birthDate(dob.getText()));
        p.setEmail(Validators.email(email.getText()));
        java.util.List<String> phones = new java.util.ArrayList<>();   // multi-valued attribute
        phones.add(Validators.phone(phone.getText(), "Mobile"));
        if (!phone2.getText().isBlank()) {
            phones.add(Validators.phone(phone2.getText(), "Second phone"));
        }
        p.setPhones(phones);
        p.setBloodType((String) blood.getSelectedItem());
        p.setInsuranceNumber(insurance.getText());
        p.setAddress(new Address(street.getText(), city.getText(), zip.getText()));
        p.setEmergencyContact(new EmergencyContact(emgName.getText(), emgPhone.getText()));
        return p;
    }

    private void save() {
        try {
            Patient p = read();
            PatientDao dao = new PatientDao();
            if (editing == null) {
                int id = dao.register(p);
                Theme.info(this, "Patient registered with ID " + id + ".");
            } else {
                dao.update(p);
            }
            saved = true;
            dispose();
        } catch (Exception ex) {
            Theme.error(this, ex);
        }
    }
}
