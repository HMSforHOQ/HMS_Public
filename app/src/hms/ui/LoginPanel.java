package hms.ui;

import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Font;
import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.GridLayout;
import java.awt.Insets;
import java.sql.SQLException;
import java.util.Arrays;

import javax.swing.JButton;
import javax.swing.JCheckBox;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTextField;
import javax.swing.SwingWorker;
import javax.swing.border.EmptyBorder;

import hms.dao.UserDao;
import hms.db.InitDatabase;
import hms.exception.DataAccessException;
import hms.exception.HmsException;
import hms.util.ErrorLog;
import hms.util.HtmlNotes;

/** Brand panel on the left, sign-in form on the right. The role is read from the account, never chosen. */
public class LoginPanel extends JPanel {
    private static final long serialVersionUID = 1L;

    private final JTextField username = Theme.limitedField(22, 50);
    private final JPasswordField password = Theme.passwordField(22);
    private final JTextField code = Theme.digitsField(22, 6);
    private final JLabel codeLabel = Theme.label("6-digit code from your authenticator app");
    private final JLabel message = new JLabel(" ");
    private final JButton signIn = Theme.primary("Sign in");
    private final Runnable onSuccess;

    public LoginPanel(Runnable onSuccess) {
        super(new GridLayout(1, 2));
        this.onSuccess = onSuccess;
        username.getDocument().addDocumentListener(new javax.swing.event.DocumentListener() {
            @Override public void insertUpdate(javax.swing.event.DocumentEvent e) { askForCode(false); }
            @Override public void removeUpdate(javax.swing.event.DocumentEvent e) { askForCode(false); }
            @Override public void changedUpdate(javax.swing.event.DocumentEvent e) { }
        });
        add(brandPanel());
        add(formPanel());
    }

    private JPanel brandPanel() {
        JPanel p = new JPanel(new GridBagLayout());
        p.setBackground(Theme.NAVY);
        GridBagConstraints c = new GridBagConstraints();
        c.gridx = 0;
        if (Theme.logoIcon(170) != null) {
            p.add(new JLabel(Theme.logoIcon(170)), c);
        }
        c.gridy = 1;
        c.insets = new Insets(18, 0, 0, 0);
        JLabel name = new JLabel("HMS");
        name.setFont(new Font(Theme.FONT, Font.BOLD, 54));
        name.setForeground(Color.WHITE);
        p.add(name, c);
        c.gridy = 2;
        c.insets = new Insets(4, 0, 0, 0);
        JLabel tag = new JLabel(Theme.TAGLINE);
        tag.setFont(new Font(Theme.FONT, Font.PLAIN, 20));
        tag.setForeground(Theme.TEAL);
        p.add(tag, c);
        c.gridy = 3;
        c.insets = new Insets(26, 0, 0, 0);
        JLabel line = new JLabel("Hospital Management System");
        line.setFont(Theme.BODY);
        line.setForeground(Theme.GRAY);
        p.add(line, c);
        return p;
    }

    private JPanel formPanel() {
        JPanel outer = new JPanel(new GridBagLayout());
        outer.setBackground(Theme.SURFACE);
        JPanel form = new JPanel(new GridBagLayout());
        form.setBackground(Theme.WHITE);
        form.setBorder(new EmptyBorder(36, 40, 36, 40));

        GridBagConstraints c = new GridBagConstraints();
        c.gridx = 0;
        c.fill = GridBagConstraints.HORIZONTAL;
        c.anchor = GridBagConstraints.WEST;
        JLabel title = new JLabel("Welcome back");
        title.setFont(Theme.H1);
        title.setForeground(Theme.NAVY);
        form.add(title, c);
        c.gridy = 1;
        form.add(Theme.muted("Sign in with your staff account."), c);
        c.gridy = 2;
        c.insets = new Insets(24, 0, 4, 0);
        form.add(Theme.label("Username"), c);
        c.gridy = 3;
        c.insets = new Insets(0, 0, 0, 0);
        form.add(username, c);
        c.gridy = 4;
        c.insets = new Insets(14, 0, 4, 0);
        form.add(Theme.label("Password"), c);
        c.gridy = 5;
        c.insets = new Insets(0, 0, 0, 0);
        form.add(password, c);
        JCheckBox show = new JCheckBox("Show password");
        show.setOpaque(false);
        show.setFont(Theme.SMALL);
        char echo = password.getEchoChar();
        show.addActionListener(e -> password.setEchoChar(show.isSelected() ? (char) 0 : echo));
        c.gridy = 6;
        c.insets = new Insets(4, 0, 0, 0);
        form.add(show, c);
        c.gridy = 7;
        c.insets = new Insets(10, 0, 4, 0);
        form.add(codeLabel, c);
        c.gridy = 8;
        c.insets = new Insets(0, 0, 0, 0);
        form.add(code, c);
        askForCode(false);
        c.gridy = 9;
        c.insets = new Insets(10, 0, 0, 0);
        message.setFont(Theme.SMALL);
        message.setForeground(Theme.DANGER_DARK);
        form.add(message, c);
        c.gridy = 10;
        c.insets = new Insets(10, 0, 0, 0);
        form.add(signIn, c);
        JButton setup = Theme.button("Set up database (first run)", Theme.WHITE, Theme.MUTED);
        setup.setFont(Theme.SMALL);
        c.gridy = 11;
        c.insets = new Insets(16, 0, 0, 0);
        form.add(setup, c);

        signIn.addActionListener(e -> signIn());
        password.addActionListener(e -> signIn());
        code.addActionListener(e -> signIn());
        username.addActionListener(e -> password.requestFocusInWindow());
        setup.addActionListener(e -> setupDatabase());

        outer.add(form);
        JPanel wrapper = new JPanel(new BorderLayout());
        wrapper.add(outer, BorderLayout.CENTER);
        return wrapper;
    }

    /** The code field appears only after the password of an account with two-step sign-in was accepted. */
    private void askForCode(boolean ask) {
        codeLabel.setVisible(ask);
        code.setVisible(ask);
        code.setText("");
        revalidate();
    }

    private void signIn() {
        String user = username.getText();
        char[] pass = password.getPassword();
        String typedCode = code.isVisible() ? code.getText() : null;
        signIn.setEnabled(false);
        message.setForeground(Theme.MUTED);
        message.setText("Signing in...");
        new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() throws Exception {
                try {
                    new UserDao().login(user, pass, typedCode);
                } finally {
                    Arrays.fill(pass, '\0');            // do not keep the password in memory
                }
                return null;
            }

            @Override
            protected void done() {
                signIn.setEnabled(true);
                try {
                    get();
                    message.setText(" ");
                    password.setText("");
                    askForCode(false);
                    onSuccess.run();
                } catch (java.util.concurrent.ExecutionException ex) {
                    Throwable cause = ex.getCause();
                    if (cause instanceof hms.exception.MfaRequiredException) {
                        message.setText(cause.getMessage());
                        askForCode(true);
                        code.requestFocusInWindow();
                        return;
                    }
                    message.setForeground(Theme.DANGER_DARK);
                    int sqlError = cause instanceof SQLException ? ((SQLException) cause).getErrorCode() : 0;
                    if (sqlError == 1146 || sqlError == 1054) {        // missing table, missing column
                        message.setText("The HMS tables are missing or older than this version. Use \"Set up database\".");
                    } else {
                        message.setText(html(cause));
                    }
                    if (code.isVisible()) {
                        code.selectAll();
                        code.requestFocusInWindow();
                        return;
                    }
                    password.selectAll();
                    password.requestFocusInWindow();
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                }
            }
        }.execute();
    }

    private void setupDatabase() {
        if (!Theme.confirm(this, "Create any missing HMS tables, procedures and views?\n"
                + "Sample data and demo accounts are loaded only into an empty database.")) {
            return;
        }
        message.setForeground(Theme.MUTED);
        message.setText("Setting up the database...");
        new SwingWorker<String, Void>() {
            @Override
            protected String doInBackground() throws Exception {
                return InitDatabase.initialize(false);
            }

            @Override
            protected void done() {
                try {
                    message.setForeground(Theme.TEAL_DARK);
                    message.setText("<html>" + HtmlNotes.escape(get()) + "</html>");
                } catch (java.util.concurrent.ExecutionException ex) {
                    message.setForeground(Theme.DANGER_DARK);
                    message.setText(html(ex.getCause()));
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                }
            }
        }.execute();
    }

    /** The message for a problem, wrapped to the width of the form. Technical texts only go to the error log. */
    private static String html(Throwable cause) {
        String text;
        if (cause instanceof HmsException) {
            text = cause.getMessage();
        } else {
            ErrorLog.write("sign-in screen", cause);
            text = cause instanceof SQLException ? DataAccessException.friendly((SQLException) cause)
                    : "Something went wrong. The details are in " + ErrorLog.FOLDER + ".";
            text = Character.toUpperCase(text.charAt(0)) + text.substring(1);
        }
        return "<html><div style='width:230px'>" + HtmlNotes.escape(text) + "</div></html>";
    }
}
