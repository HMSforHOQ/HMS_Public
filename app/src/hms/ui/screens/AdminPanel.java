package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.CardLayout;
import java.awt.GridLayout;
import java.io.File;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JFileChooser;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTabbedPane;
import javax.swing.JTextField;
import javax.swing.filechooser.FileNameExtensionFilter;

import hms.dao.QueryCatalog;
import hms.dao.QueryCatalog.NamedQuery;
import hms.dao.StaffDao;
import hms.db.BackupService;
import hms.db.Db;
import hms.exception.BusinessRuleException;
import hms.exception.ValidationException;
import hms.model.Administrator;
import hms.model.Doctor;
import hms.model.LabTechnician;
import hms.model.Nurse;
import hms.model.Pharmacist;
import hms.model.Receptionist;
import hms.model.Role;
import hms.model.Staff;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.util.Session;
import hms.util.Validators;

/** Administrator: staff accounts, departments, audit log, data quality and backup / restore. */
public class AdminPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final StaffDao staffDao = new StaffDao();
    private final DataTable staff = new DataTable("No staff",
            "Person", "Staff", "Name", "Role", "Department", "Username", "Account", "Last login", "Salary", "Two-step");
    private final DataTable departments = new DataTable("No departments",
            "ID", "Department", "Location", "Manager", "Doctors");
    private final DataTable audit = new DataTable("Audit log is empty",
            "When", "User", "Action", "Table", "Record", "Details");

    public AdminPanel() {
        super("Administration", "Accounts, departments, governance and recovery");

        JButton add = Theme.primary("Add staff member");
        JButton toggle = Theme.secondary("Enable / disable");
        JButton reset = Theme.secondary("Reset password");
        JButton salary = Theme.secondary("Change salary");
        add.addActionListener(e -> attempt(this::addStaff));
        toggle.addActionListener(e -> attempt(this::toggleAccount));
        reset.addActionListener(e -> attempt(this::resetPassword));
        salary.addActionListener(e -> attempt(this::changeSalary));
        staff.addTool(add);
        staff.addTool(toggle);
        staff.addTool(reset);
        staff.addTool(salary);
        JButton resetTwoStep = Theme.secondary("Reset two-step");
        resetTwoStep.addActionListener(e -> attempt(this::resetTwoStep));
        staff.addTool(resetTwoStep);

        JButton addDept = Theme.primary("Add department");
        JButton manager = Theme.secondary("Set manager");
        addDept.addActionListener(e -> attempt(this::addDepartment));
        manager.addActionListener(e -> attempt(this::setManager));
        departments.addTool(addDept);
        departments.addTool(manager);

        RulesPane quality = new RulesPane(QueryCatalog.QUALITY_RULES, "Needs attention", "Records that break the selected rule");
        RulesPane security = new RulesPane(QueryCatalog.SECURITY_RULES, "Review", "Details of the selected rule");

        JTabbedPane tabs = Theme.tabs();
        tabs.setFont(Theme.BODY_BOLD);
        tabs.addTab("Users & staff", card(null, staff));
        tabs.addTab("Departments", card(null, departments));
        tabs.addTab("Audit log", card(null, audit));
        tabs.addTab("Data quality", card(null, quality));
        tabs.addTab("Security monitor", card(null, security));
        tabs.addTab("Backup & restore", card(null, backupPane()));
        tabs.addChangeListener(e -> {
            if (tabs.getSelectedIndex() == 3) quality.run();
            if (tabs.getSelectedIndex() == 4) security.run();
        });
        body().add(tabs, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT person_id, staff_id, full_name, staff_type, COALESCE(dept_name, ''), COALESCE(username, '-'), "
                   + "IF(is_active, 'Active', 'Disabled'), COALESCE(DATE_FORMAT(last_login, '%Y-%m-%d %H:%i'), 'never'), salary, "
                   + "(SELECT IF(ua.mfa_secret IS NULL, 'Off', 'On') FROM user_account ua WHERE ua.person_id = v.person_id) "
                   + "FROM v_staff_directory v ORDER BY staff_type, full_name"),
            Db.query("SELECT dep.dept_id, dep.dept_name, dep.location, COALESCE(CONCAT('Dr. ', fn_full_name(ms.person_id)), '-'), "
                   + "(SELECT COUNT(*) FROM doctor d WHERE d.dept_id = dep.dept_id) FROM department dep "
                   + "LEFT JOIN doctor m ON m.doctor_id = dep.manager_id LEFT JOIN staff ms ON ms.staff_id = m.staff_id "
                   + "ORDER BY dep.dept_name"),
            Db.query("SELECT DATE_FORMAT(logged_at, '%Y-%m-%d %H:%i:%s'), username, action, table_name, "
                   + "COALESCE(record_id, ''), COALESCE(details, '') FROM audit_log ORDER BY logged_at DESC, log_id DESC LIMIT 500")
        }, data -> {
            staff.setRows(ReceptionPanel.cast(data[0]));
            departments.setRows(ReceptionPanel.cast(data[1]));
            audit.setRows(ReceptionPanel.cast(data[2]));
        });
    }

    // ---------- staff ----------
    /** One dialog for every role: the role-specific fields change with the selected subclass. */
    private void addStaff() throws Exception {
        JTextField first = Theme.limitedField(14, 50);
        JTextField last = Theme.limitedField(14, 50);
        JComboBox<String> gender = Theme.combo(new String[] {"M", "F"});
        JTextField dob = Theme.limitedField(10, 10);
        JTextField phone = Theme.digitsField(12, 15);
        JTextField email = Theme.limitedField(18, 100);
        JTextField hired = Theme.limitedField(10, 10);
        hired.setText(LocalDate.now().toString());
        JTextField salaryField = Theme.decimalField(10);
        JComboBox<Role> role = Theme.combo(Role.values());
        JTextField username = Theme.limitedField(14, 50);
        JPasswordField password = Theme.passwordField(14);

        List<Object[]> depts = Db.query("SELECT dept_id, dept_name FROM department ORDER BY dept_name");
        JComboBox<String> dept = Theme.combo(depts.stream().map(r -> (String) r[1]).toArray(String[]::new));
        JTextField license = Theme.limitedField(14, 50);
        JTextField nurseLicense = Theme.limitedField(14, 50);
        JTextField pharmLicense = Theme.limitedField(14, 50);
        JTextField specialization = Theme.limitedField(14, 100);
        JTextField days = Theme.limitedField(14, 100);
        JComboBox<String> shift = Theme.combo(Nurse.SHIFTS);
        JTextField desk = Theme.limitedField(6, 10);
        JTextField section = Theme.limitedField(14, 50);
        JComboBox<String> access = Theme.combo(new String[] {"Full", "Limited"});

        CardLayout roleCards = new CardLayout();
        JPanel roleFields = new JPanel(roleCards);
        roleFields.add(new FormPanel(2).add("Department", dept).add("License no.", license)
                .add("Specialization", specialization).add("Available days", days), Role.DOCTOR.name());
        roleFields.add(new FormPanel(2).add("Shift", shift).add("License no.", nurseLicense), Role.NURSE.name());
        roleFields.add(new FormPanel(2).add("Desk", desk), Role.RECEPTIONIST.name());
        roleFields.add(new FormPanel(2).add("License no.", pharmLicense), Role.PHARMACIST.name());
        roleFields.add(new FormPanel(2).add("Lab section", section), Role.LAB_TECHNICIAN.name());
        roleFields.add(new FormPanel(2).add("Access level", access), Role.ADMINISTRATOR.name());
        role.addActionListener(e -> roleCards.show(roleFields, ((Role) role.getSelectedItem()).name()));
        roleCards.show(roleFields, Role.ADMINISTRATOR.name());

        FormPanel form = new FormPanel(2);
        form.add("First name", first).add("Last name", last).add("Gender", gender).add("Date of birth", dob)
            .add("Phone", phone).add("Email", email).add("Hire date", hired).add("Salary (SAR)", salaryField)
            .add("Role", role).add("Username", username).add("Initial password", password)
            .addRow(roleFields);
        formDialog("Add staff member", form, () -> {
            Role r = (Role) role.getSelectedItem();
            Staff s = StaffDao.create(r);                    // factory picks the subclass
            s.setFirstName(Validators.required(first.getText(), "First name", 50));
            s.setLastName(Validators.required(last.getText(), "Last name", 50));
            s.setGender(((String) gender.getSelectedItem()).charAt(0));
            s.setDateOfBirth(Validators.birthDate(dob.getText()));
            s.addPhone(Validators.phone(phone.getText(), "Phone"));
            s.setEmail(Validators.email(email.getText()));
            s.setHireDate(Validators.date(hired.getText(), "Hire date"));
            s.setSalary(Validators.money(salaryField.getText(), "Salary", true));
            if (s instanceof Doctor) {
                Doctor d = (Doctor) s;
                if (dept.getSelectedIndex() < 0) throw new ValidationException("Create a department first.");
                d.setDepartmentId(((Number) depts.get(dept.getSelectedIndex())[0]).intValue());
                d.setLicenseNumber(Validators.required(license.getText(), "License no.", 50));
                d.setSpecialization(Validators.optional(specialization.getText(), 100, "Specialization"));
                d.setAvailableDays(Validators.optional(days.getText(), 100, "Available days"));
            } else if (s instanceof Nurse) {
                ((Nurse) s).setShiftType((String) shift.getSelectedItem());
                ((Nurse) s).setLicenseNumber(Validators.optional(nurseLicense.getText(), 50, "License no."));
            } else if (s instanceof Receptionist) {
                ((Receptionist) s).setDeskNumber(Validators.optional(desk.getText(), 10, "Desk"));
            } else if (s instanceof Pharmacist) {
                ((Pharmacist) s).setLicenseNumber(Validators.optional(pharmLicense.getText(), 50, "License no."));
            } else if (s instanceof LabTechnician) {
                ((LabTechnician) s).setLabSection(Validators.optional(section.getText(), 50, "Lab section"));
            } else if (s instanceof Administrator) {
                ((Administrator) s).setAccessLevel((String) access.getSelectedItem());
            }
            char[] pass = password.getPassword();
            Validators.password(pass, username.getText());
            int id = staffDao.insert(s, username.getText().trim(), pass);
            java.util.Arrays.fill(pass, '\0');
            Theme.info(this, s.getCategory() + " " + s.getFullName() + " added (staff #" + id + "). They can sign in as "
                    + username.getText().trim() + " and will choose their own password.");
            refreshData();
        });
    }

    private int selectedPerson() throws ValidationException {
        Object id = staff.selected(0);
        if (id == null) {
            throw new ValidationException("Select a staff member first.");
        }
        return ((Number) id).intValue();
    }

    private void toggleAccount() throws Exception {
        int person = selectedPerson();
        if (person == Session.personId()) {
            throw new BusinessRuleException("You cannot disable your own account.");
        }
        boolean active = "Active".equals(staff.selected(6));
        if (Theme.confirm(this, (active ? "Disable" : "Enable") + " the account of " + staff.selected(2) + "?")) {
            staffDao.setActive(person, !active);
            refreshData();
        }
    }

    private void resetPassword() throws Exception {
        int person = selectedPerson();
        JPasswordField field = Theme.passwordField(16);
        if (JOptionPane.showConfirmDialog(this, new Object[] {"New password for " + staff.selected(2) + ":", field},
                "Reset password", JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            char[] pass = field.getPassword();
            Validators.password(pass, String.valueOf(staff.selected(5)));
            staffDao.resetPassword(person, pass);
            java.util.Arrays.fill(pass, '\0');
            Theme.info(this, "Password reset. The account is unlocked, and the owner chooses a new password at the next sign-in.");
            refreshData();
        }
    }

    private void resetTwoStep() throws Exception {
        int person = selectedPerson();
        if (!"On".equals(staff.selected(9))) {
            throw new BusinessRuleException("Two-step sign-in is not on for this account.");
        }
        if (Theme.confirm(this, "Turn off two-step sign-in for " + staff.selected(2) + "?\n"
                + "Check who is asking first: attackers pretend to be staff who lost their phone.")) {
            staffDao.resetTwoStep(person);
            refreshData();
        }
    }

    private void changeSalary() throws Exception {
        selectedPerson();
        String text = JOptionPane.showInputDialog(this, "New monthly salary for " + staff.selected(2) + " (SAR):",
                staff.selected(8));
        if (text != null) {
            BigDecimal value = Validators.money(text.trim(), "Salary", true);
            staffDao.updateSalary(((Number) staff.selected(1)).intValue(), value);
            refreshData();
        }
    }

    // ---------- departments ----------
    private void addDepartment() throws Exception {
        JTextField name = Theme.limitedField(20, 100);
        JTextField location = Theme.limitedField(20, 100);
        FormPanel form = new FormPanel(1);
        form.add("Name", name).add("Location", location);
        if (JOptionPane.showConfirmDialog(this, form, "Add department", JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            Db.update("INSERT INTO department (dept_name, location) VALUES (?, ?)",
                    Validators.required(name.getText(), "Name", 100), Validators.optional(location.getText(), 100, "Location"));
            refreshData();
        }
    }

    /** 1-to-1: a doctor can manage at most one department (UNIQUE manager_id). */
    private void setManager() throws Exception {
        Object dept = departments.selected(0);
        if (dept == null) {
            throw new ValidationException("Select a department first.");
        }
        List<Object[]> doctors = Db.query("SELECT d.doctor_id, CONCAT('Dr. ', fn_full_name(s.person_id), ' - ', "
                + "COALESCE(d.specialization, '')) FROM doctor d JOIN staff s ON s.staff_id = d.staff_id "
                + "WHERE d.dept_id = ? ORDER BY 2", dept);
        if (doctors.isEmpty()) {
            throw new BusinessRuleException("This department has no doctors yet.");
        }
        JComboBox<String> who = Theme.combo(doctors.stream().map(r -> (String) r[1]).toArray(String[]::new));
        if (JOptionPane.showConfirmDialog(this, who, "Manager of " + departments.selected(1),
                JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            Db.update("UPDATE department SET manager_id = ? WHERE dept_id = ?", doctors.get(who.getSelectedIndex())[0], dept);
            refreshData();
        }
    }

    // ---------- data quality and security monitor ----------
    /** A list of rules with the number of matching records; selecting a rule lists them below. */
    private final class RulesPane extends JPanel {
        private static final long serialVersionUID = 1L;
        private final List<NamedQuery> rules;
        private final String problem;
        private final DataTable table = new DataTable("", "Rule", "Area", "Records", "Status");
        private final JPanel detail = new JPanel(new BorderLayout());

        RulesPane(List<NamedQuery> rules, String problem, String detailTitle) {
            super(new GridLayout(2, 1, 0, 12));
            this.rules = rules;
            this.problem = problem;
            setOpaque(false);
            detail.setOpaque(false);
            JButton check = Theme.primary("Run checks");
            check.addActionListener(e -> run());
            table.addTool(check);
            table.table().getColumnModel().getColumn(0).setPreferredWidth(420);        // the rule names are long
            table.table().getSelectionModel().addListSelectionListener(e -> {
                if (!e.getValueIsAdjusting()) showSelected();
            });
            add(table);
            add(card(detailTitle, detail));
        }

        void run() {
            load(() -> {
                List<Object[]> rows = new ArrayList<>();
                for (NamedQuery rule : rules) {
                    int n = Db.count("SELECT COUNT(*) FROM (" + rule.sql() + ") t");
                    rows.add(new Object[] {rule.title(), rule.feature(), n, n == 0 ? "OK" : problem});
                }
                return rows;
            }, table::setRows);
        }

        private void showSelected() {
            Object title = table.selected(0);
            for (NamedQuery rule : rules) {
                if (rule.title().equals(title)) {
                    load(() -> Db.queryWithHeader(rule.sql()), rows -> {
                        Object[] header = rows.remove(0);
                        String[] cols = java.util.Arrays.stream(header).map(Object::toString).toArray(String[]::new);
                        DataTable t = new DataTable("Nothing found", cols);
                        t.setRows(rows);
                        detail.removeAll();
                        detail.add(t);
                        detail.revalidate();
                        detail.repaint();
                    });
                }
            }
        }
    }

    // ---------- backup ----------
    private JPanel backupPane() {
        JButton backup = Theme.primary("Create backup...");
        JButton restore = Theme.danger("Restore from backup...");
        backup.addActionListener(e -> attempt(this::backup));
        restore.addActionListener(e -> attempt(this::restore));
        JLabel text = new JLabel("<html><div style='width:520px'>"
                + "<b>Backup</b> saves every HMS table (including attachments) to an encrypted file that you can keep off-site. "
                + "<b>Without its password the file cannot be opened by anyone</b>, so keep the password in a safe place, "
                + "not next to the file.<br><br><b>Restore</b> replaces <u>all</u> current data with the file's content; the audit log stays. "
                + "It runs inside one transaction: if anything fails, the database is left exactly as it was."
                + "</div></html>");
        text.setFont(Theme.BODY);
        FormPanel p = new FormPanel(1);
        p.addRow(text);
        p.addRow(ReceptionPanel.buttons(backup, restore));
        JPanel wrap = new JPanel(new BorderLayout());
        wrap.setOpaque(false);
        wrap.add(p, BorderLayout.NORTH);
        return wrap;
    }

    private void backup() throws Exception {
        JFileChooser chooser = new JFileChooser();
        chooser.setFileFilter(new FileNameExtensionFilter("HMS backup", BackupService.EXTENSION));
        chooser.setSelectedFile(new File("hms-backup-" + LocalDate.now() + "." + BackupService.EXTENSION));
        if (chooser.showSaveDialog(this) != JFileChooser.APPROVE_OPTION) {
            return;
        }
        File file = chooser.getSelectedFile();
        if (!file.getName().endsWith("." + BackupService.EXTENSION)) {
            file = new File(file.getParentFile(), file.getName() + "." + BackupService.EXTENSION);
        }
        File target = file;
        if (target.exists() && !Theme.confirm(this, target.getName() + " already exists. Replace it?")) {
            return;
        }
        JPasswordField password = Theme.passwordField(20);
        JPasswordField repeat = Theme.passwordField(20);
        FormPanel form = new FormPanel(1);
        form.add("Backup password", password).add("Repeat password", repeat)
            .addRow(Theme.muted("At least " + BackupService.MIN_PASSWORD + " characters. It cannot be recovered."));
        formDialog("Encrypt the backup", form, () -> {
            char[] typed = password.getPassword();
            if (!java.util.Arrays.equals(typed, repeat.getPassword())) {
                throw new ValidationException("Password", "The two passwords do not match.");
            }
            if (typed.length < BackupService.MIN_PASSWORD) {
                throw new ValidationException("Password", "Use at least " + BackupService.MIN_PASSWORD + " characters.");
            }
            load(() -> {
                try {
                    return BackupService.backup(target, typed);
                } finally {
                    java.util.Arrays.fill(typed, '\0');
                }
            }, rows -> {
                Theme.info(this, rows + " rows saved to " + target.getName() + ".");
                refreshData();
            });
        });
    }

    private void restore() throws Exception {
        JFileChooser chooser = new JFileChooser();
        chooser.setFileFilter(new FileNameExtensionFilter("HMS backup", BackupService.EXTENSION));
        if (chooser.showOpenDialog(this) != JFileChooser.APPROVE_OPTION) {
            return;
        }
        File file = chooser.getSelectedFile();
        JPasswordField password = Theme.passwordField(20);
        JTextField answer = Theme.limitedField(20, 10);
        FormPanel form = new FormPanel(1);
        form.addRow(new JLabel("Restoring replaces ALL current data."));
        form.add("Password of this backup", password).add("Type RESTORE to continue", answer);
        if (JOptionPane.showConfirmDialog(this, form, "Restore " + file.getName(), JOptionPane.OK_CANCEL_OPTION,
                JOptionPane.WARNING_MESSAGE) != JOptionPane.OK_OPTION || !"RESTORE".equals(answer.getText().trim())) {
            return;
        }
        char[] typed = password.getPassword();
        load(() -> {
            try {
                return BackupService.restore(file, typed);
            } finally {
                java.util.Arrays.fill(typed, '\0');
            }
        }, n -> {
            Theme.info(this, "Database restored from " + file.getName() + " (" + n + " statements).\n"
                    + "Sign out and in again if your own account changed.");
            refreshData();
        });
    }
}
