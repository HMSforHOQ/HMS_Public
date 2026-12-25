package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.GridLayout;
import java.util.Arrays;
import java.util.List;

import javax.swing.JButton;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTextField;

import hms.dao.UserDao;
import hms.db.Db;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;
import hms.ui.components.FormPanel;
import hms.util.Session;
import hms.util.Totp;

/** The signed-in user's own profile, recent activity and password change. */
public class ProfilePanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final JLabel name = new JLabel();
    private final JLabel info = new JLabel();
    private final JPasswordField current = Theme.passwordField(18);
    private final JPasswordField fresh = Theme.passwordField(18);
    private final JPasswordField repeat = Theme.passwordField(18);
    private final JLabel twoStepState = new JLabel(" ");
    private final JButton twoStep = Theme.secondary("Two-step sign-in");
    private boolean twoStepOn;
    private final DataTable activity = new DataTable("No activity yet", "When", "Action", "Table", "Details");

    public ProfilePanel() {
        super("My Profile", "Your account details and recent activity");
        name.setFont(Theme.H1);
        name.setForeground(Theme.NAVY);
        info.setFont(Theme.BODY);
        info.setVerticalAlignment(JLabel.TOP);
        JPanel who = new JPanel(new BorderLayout(16, 6));
        who.setOpaque(false);
        if (Theme.logoIcon(64) != null) {
            JLabel logo = new JLabel(Theme.logoIcon(64));
            logo.setVerticalAlignment(JLabel.TOP);
            who.add(logo, BorderLayout.WEST);
        }
        JPanel text = new JPanel(new BorderLayout());
        text.setOpaque(false);
        text.add(name, BorderLayout.NORTH);
        text.add(info, BorderLayout.CENTER);
        who.add(text, BorderLayout.CENTER);

        JButton change = Theme.primary("Change password");
        change.addActionListener(e -> attempt(this::changePassword));
        FormPanel form = new FormPanel(1);
        form.add("Current password", current).add("New password", fresh).add("Repeat new password", repeat)
            .addRow(Theme.muted("At least 8 characters with letters and digits; 15 is safer."))
            .addRow(ReceptionPanel.buttons(change, twoStep))
            .addRow(twoStepState);
        twoStepState.setFont(Theme.SMALL);
        twoStep.addActionListener(e -> attempt(this::changeTwoStep));

        JPanel top = new JPanel(new GridLayout(1, 2, 16, 0));
        top.setOpaque(false);
        top.add(card("Account", who));
        top.add(card("Security", form));
        body().add(top, BorderLayout.NORTH);
        body().add(card("My recent activity (audit log)", activity), BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(() -> new Object[] {
            Db.query("SELECT ua.username, ua.role, pe.email, DATE_FORMAT(ua.last_login, '%Y-%m-%d %H:%i'), "
                   + "(SELECT GROUP_CONCAT(phone SEPARATOR ', ') FROM person_phone WHERE person_id = pe.person_id), "
                   + "fn_age(pe.date_of_birth) FROM user_account ua JOIN person pe ON pe.person_id = ua.person_id "
                   + "WHERE ua.user_id = ?", Session.userId()),
            Db.query("SELECT DATE_FORMAT(logged_at, '%Y-%m-%d %H:%i'), action, table_name, COALESCE(details, '') "
                   + "FROM audit_log WHERE username = ? ORDER BY log_id DESC LIMIT 100", Session.username()),
            new UserDao().hasTwoStep()
        }, data -> {
            twoStepOn = (Boolean) data[2];
            twoStep.setText(twoStepOn ? "Turn off two-step sign-in" : "Turn on two-step sign-in");
            twoStepState.setText(twoStepOn ? "Two-step sign-in is ON: a stolen password alone cannot open your account."
                    : "Two-step sign-in is OFF: anyone who learns your password can sign in as you.");
            twoStepState.setForeground(twoStepOn ? Theme.TEAL_DARK : Theme.DANGER_DARK);
            List<Object[]> me = ReceptionPanel.cast(data[0]);
            name.setText(Session.displayName());
            if (!me.isEmpty()) {
                Object[] r = me.get(0);
                info.setText("<html>" + Session.role().label() + " • @" + r[0] + "<br>"
                        + "Email: " + (r[2] == null ? "-" : hms.util.HtmlNotes.escape((String) r[2])) + " • Phone: " + (r[4] == null ? "-" : hms.util.HtmlNotes.escape((String) r[4]))
                        + " • Age: " + r[5] + "<br><font color='#5B6470'>Signed in: " + r[3] + "</font></html>");
            }
            activity.setRows(ReceptionPanel.cast(data[1]));
        });
    }

    private void changeTwoStep() throws Exception {
        if (twoStepOn) {
            JPasswordField password = Theme.passwordField(16);
            formDialog("Turn off two-step sign-in", new FormPanel(1).add("Your password", password), () -> {
                char[] typed = password.getPassword();
                try {
                    new UserDao().disableTwoStep(typed);
                } finally {
                    Arrays.fill(typed, '\0');
                    password.setText("");
                }
            });
        } else {
            String secret = Totp.newSecret();
            JTextField key = Theme.field(26);
            key.setText(secret.replaceAll("(.{4})(?=.)", "$1 "));
            key.setEditable(false);
            JTextField code = Theme.digitsField(8, 6);
            FormPanel form = new FormPanel(1);
            form.addRow(new JLabel("<html>1. Open your authenticator app and choose <b>Enter a setup key</b>.<br>"
                    + "2. Account name: HMS " + Session.username() + ". Type of key: time based.<br>"
                    + "3. Type the setup key below into the app, then type the 6-digit code it shows.</html>"));
            form.add("Setup key", key).add("Code", code);
            formDialog("Turn on two-step sign-in", form, () -> new UserDao().enableTwoStep(secret, code.getText()));
        }
        refreshData();
    }

    private void changePassword() throws Exception {
        char[] a = current.getPassword();
        char[] b = fresh.getPassword();
        char[] c = repeat.getPassword();
        try {
            new UserDao().changePassword(a, b, c);
            Theme.info(this, "Your password was changed.");
            current.setText("");
            fresh.setText("");
            repeat.setText("");
        } finally {
            Arrays.fill(a, '\0');
            Arrays.fill(b, '\0');
            Arrays.fill(c, '\0');
        }
    }
}
