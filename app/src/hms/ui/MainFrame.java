package hms.ui;

import java.awt.BorderLayout;
import java.awt.CardLayout;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JPasswordField;

import hms.dao.UserDao;
import hms.ui.components.FormPanel;
import hms.util.Session;

/** Application window: login card, sidebar and one card per screen. Run this class to start HMS. */
public class MainFrame extends JFrame {
    private static final long serialVersionUID = 1L;
    private static final String LOGIN = "login";
    private static final int IDLE_MINUTES = 10;

    private final CardLayout cards = new CardLayout();
    private final JPanel content = new JPanel(cards);
    private final SidebarPanel sidebar;
    private final Map<Screen, HmsScreen> screens = new EnumMap<>(Screen.class);

    public MainFrame() {
        super("HMS - Hospital Management System");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setMinimumSize(new Dimension(1200, 760));
        if (Theme.logo() != null) {
            setIconImage(Theme.logo());
        }
        sidebar = new SidebarPanel(this::open, () -> logout("LOGOUT"));
        content.setBackground(Theme.SURFACE);
        content.add(new LoginPanel(this::onLogin), LOGIN);

        setLayout(new BorderLayout());
        add(sidebar, BorderLayout.WEST);
        add(content, BorderLayout.CENTER);
        sidebar.setVisible(false);
        cards.show(content, LOGIN);
        setLocationRelativeTo(null);
        watchForIdle();
    }

    private void onLogin() {
        if (Session.mustChangePassword() && !chooseOwnPassword()) {
            if (Session.isLoggedIn()) {                  // false when the idle timer already signed out
                logout("LOGOUT");
            }
            return;
        }
        List<Screen> allowed = Screen.forRole(Session.role());
        sidebar.showFor(Session.displayName(), Session.role(), allowed);
        sidebar.setVisible(true);
        open(allowed.get(0));
    }

    /** The first password was chosen by the setup or an administrator. Cancel signs out. */
    private boolean chooseOwnPassword() {
        JPasswordField current = Theme.passwordField(18);
        JPasswordField fresh = Theme.passwordField(18);
        JPasswordField repeat = Theme.passwordField(18);
        FormPanel form = new FormPanel(1);
        form.addRow(new JLabel("<html>Somebody else knows your current password.<br>Choose your own before you continue.</html>"));
        form.add("Current password", current).add("New password", fresh).add("Repeat new password", repeat)
            .addRow(Theme.muted("At least 8 characters with letters and digits; 15 is safer."));
        while (Session.isLoggedIn() && JOptionPane.showConfirmDialog(this, form, "Choose a new password",
                JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE) == JOptionPane.OK_OPTION) {
            char[] a = current.getPassword();
            char[] b = fresh.getPassword();
            char[] c = repeat.getPassword();
            try {
                new UserDao().changePassword(a, b, c);
                return true;
            } catch (Exception ex) {
                Theme.error(this, ex);
            } finally {
                Arrays.fill(a, '\0');
                Arrays.fill(b, '\0');
                Arrays.fill(c, '\0');
            }
        }
        return false;
    }

    /** Opens a screen after checking the role again, so a screen can never be reached without permission. */
    public void open(Screen screen) {
        if (!Session.isLoggedIn() || Session.mustChangePassword() || !screen.allows(Session.role())) {
            Theme.info(this, "You do not have permission to open " + screen.label() + ".");
            return;
        }
        HmsScreen panel = screens.get(screen);
        if (panel == null) {
            panel = screen.create();                 // created on first use, after login
            screens.put(screen, panel);
            content.add(panel, screen.name());
        }
        cards.show(content, screen.name());
        sidebar.setActive(screen);
        panel.refreshData();
    }

    /** Signs the user out when nobody touches the mouse or keyboard, so an open screen is not left on a ward. */
    private void watchForIdle() {
        javax.swing.Timer idle = new javax.swing.Timer(IDLE_MINUTES * 60_000, e -> {
            if (Session.isLoggedIn()) {
                for (java.awt.Window dialog : getOwnedWindows()) {
                    dialog.dispose();                    // an open form may show patient data
                }
                logout("TIMEOUT");
                Theme.info(this, "You were signed out after " + IDLE_MINUTES + " minutes without activity.");
            }
        });
        idle.setRepeats(false);
        idle.start();
        java.awt.Toolkit.getDefaultToolkit().addAWTEventListener(e -> idle.restart(),
                java.awt.AWTEvent.KEY_EVENT_MASK | java.awt.AWTEvent.MOUSE_EVENT_MASK
                | java.awt.AWTEvent.MOUSE_MOTION_EVENT_MASK | java.awt.AWTEvent.MOUSE_WHEEL_EVENT_MASK);
    }

    private void logout(String reason) {
        new UserDao().logout(reason);
        for (HmsScreen panel : screens.values()) {
            content.remove(panel);                   // nothing of the previous user stays in memory
        }
        screens.clear();
        sidebar.setVisible(false);
        cards.show(content, LOGIN);
    }

    public static void main(String[] args) {
        // Show numbers as 1,234.50 even on Arabic Windows (labels and menus keep the system language).
        java.util.Locale.setDefault(java.util.Locale.Category.FORMAT, java.util.Locale.US);
        Theme.install();
        EventQueue.invokeLater(() -> {
            MainFrame frame = new MainFrame();
            frame.setExtendedState(JFrame.MAXIMIZED_BOTH);
            frame.setVisible(true);
        });
    }
}
