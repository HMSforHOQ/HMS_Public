package hms.ui;

import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.JButton;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.SwingConstants;
import javax.swing.border.EmptyBorder;

import hms.model.Role;
import hms.ui.components.Icons;

/** Navy navigation bar: logo, one button per allowed screen, and the signed-in user with a log-out button. */
public class SidebarPanel extends JPanel {
    private static final long serialVersionUID = 1L;
    
    private final JPanel nav = new JPanel();
    private final JLabel userName = new JLabel();
    private final JLabel userRole = new JLabel();
    private final Map<Screen, JButton> buttons = new EnumMap<>(Screen.class);
    private final Consumer<Screen> onOpen;

    public SidebarPanel(Consumer<Screen> onOpen, Runnable onLogout) {
        super(new BorderLayout());
        this.onOpen = onOpen;
        setBackground(Theme.NAVY);
        setPreferredSize(new Dimension(240, 0));

        JPanel brand = new JPanel(new BorderLayout(10, 0));
        brand.setOpaque(false);
        brand.setBorder(new EmptyBorder(22, 20, 22, 20));
        if (Theme.logoIcon(42) != null) {
            brand.add(new JLabel(Theme.logoIcon(42)), BorderLayout.WEST);
        }
        JPanel names = new JPanel(new BorderLayout());
        names.setOpaque(false);
        JLabel title = new JLabel("HMS");
        title.setFont(new Font(Theme.FONT, Font.BOLD, 22));
        title.setForeground(Color.WHITE);
        JLabel tag = new JLabel(Theme.TAGLINE);
        tag.setFont(Theme.SMALL);
        tag.setForeground(Theme.TEAL);
        names.add(title, BorderLayout.NORTH);
        names.add(tag, BorderLayout.SOUTH);
        brand.add(names, BorderLayout.CENTER);

        nav.setOpaque(false);
        nav.setLayout(new BoxLayout(nav, BoxLayout.Y_AXIS));
        nav.setBorder(new EmptyBorder(4, 12, 4, 12));

        JPanel user = new JPanel(new BorderLayout(0, 8));
        user.setBackground(Theme.NAVY_LIGHT);
        user.setBorder(new EmptyBorder(14, 20, 16, 20));
        userName.setForeground(Color.WHITE);
        userName.setFont(Theme.BODY_BOLD);
        userRole.setForeground(Theme.GRAY);
        userRole.setFont(Theme.SMALL);
        JPanel who = new JPanel(new BorderLayout());
        who.setOpaque(false);
        JLabel status = new JLabel("● Signed in");
        status.setFont(Theme.SMALL);
        status.setForeground(Theme.TEAL);
        who.add(status, BorderLayout.NORTH);
        who.add(userName, BorderLayout.CENTER);
        who.add(userRole, BorderLayout.SOUTH);
        JButton logout = Theme.button("Log out", Theme.NAVY, Color.WHITE);
        logout.addActionListener(e -> {
            if (Theme.confirm(this, "Log out of HMS?")) {
                onLogout.run();
            }
        });
        user.add(who, BorderLayout.CENTER);
        user.add(logout, BorderLayout.SOUTH);

        add(brand, BorderLayout.NORTH);
        add(nav, BorderLayout.CENTER);
        add(user, BorderLayout.SOUTH);
    }

    public void showFor(String displayName, Role role, List<Screen> allowed) {
        userName.setText(displayName);
        userRole.setText(role.label());
        nav.removeAll();
        buttons.clear();
        for (Screen screen : allowed) {
            JButton b = Theme.button(screen.label(), Theme.NAVY, Theme.NAV_TEXT);
            b.setIcon(Icons.of(screen.name().toLowerCase(java.util.Locale.ROOT), 18));
            b.setIconTextGap(12);
            b.setHorizontalAlignment(SwingConstants.LEFT);
            b.setFont(Theme.BODY);
            b.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
            b.setAlignmentX(LEFT_ALIGNMENT);
            b.setBorder(new EmptyBorder(10, 14, 10, 14));
            b.addActionListener(e -> onOpen.accept(screen));
            buttons.put(screen, b);
            nav.add(b);
            nav.add(Box.createVerticalStrut(4));
        }
        nav.revalidate();
        nav.repaint();
    }

    public void setActive(Screen active) {
        buttons.forEach((screen, b) -> {
            boolean on = screen == active;
            b.setBackground(on ? Theme.TEAL : Theme.NAVY);
            b.setForeground(on ? Theme.NAVY : Theme.NAV_TEXT);
            b.setFont(on ? Theme.BODY_BOLD : Theme.BODY);
        });
    }
}
