package hms.ui;

import java.awt.Color;
import java.awt.Component;
import java.awt.Cursor;
import java.awt.Font;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.Image;
import java.awt.RenderingHints;
import java.net.URL;
import java.sql.SQLException;

import javax.imageio.ImageIO;
import javax.swing.AbstractButton;
import javax.swing.BorderFactory;
import javax.swing.ImageIcon;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPasswordField;
import javax.swing.JScrollPane;
import javax.swing.JTabbedPane;
import javax.swing.JTable;
import javax.swing.JTextField;
import javax.swing.ListSelectionModel;
import javax.swing.UIManager;
import javax.swing.border.Border;
import javax.swing.border.EmptyBorder;
import javax.swing.table.DefaultTableCellRenderer;
import javax.swing.table.DefaultTableModel;
import javax.swing.text.AbstractDocument;
import javax.swing.text.AttributeSet;
import javax.swing.text.BadLocationException;
import javax.swing.text.DocumentFilter;

import hms.exception.AuthenticationException;
import hms.exception.BusinessRuleException;
import hms.exception.DataAccessException;
import hms.exception.NotFoundException;
import hms.exception.ValidationException;
import hms.ui.components.HmsButtonUI;

/**
 * HMS brand identity: "Care. Data. Control."
 * Deep Navy #091420, Teal #00C9A7, Off-White surface, Gray #8A8F98 (rules in media/brand/BRAND.md).
 *
 * Fill colours (TEAL, WARNING, DANGER) are for areas; text on white uses TEAL_DARK, WARNING_DARK, DANGER_DARK
 * and MUTED, which all have a contrast of at least 4.5:1.
 */
public final class Theme {
    public static final Color NAVY = Color.decode("#091420");
    public static final Color NAVY_LIGHT = Color.decode("#13243A");
    public static final Color TEAL = Color.decode("#00C9A7");
    public static final Color TEAL_DARK = Color.decode("#007A66");
    public static final Color SURFACE = Color.decode("#F4F6F8");
    public static final Color WHITE = Color.WHITE;
    public static final Color GRAY = Color.decode("#8A8F98");
    public static final Color TEXT = Color.decode("#0F1B2A");
    public static final Color BORDER = Color.decode("#DCE1E7");
    /** Outline of fields and secondary buttons: 3:1 on white, so the control can be seen. */
    public static final Color OUTLINE = Color.decode("#8C95A1");
    public static final Color DANGER = Color.decode("#E5484D");
    public static final Color WARNING = Color.decode("#F5A524");
    public static final Color WARNING_DARK = Color.decode("#8A5300");
    public static final Color DANGER_DARK = Color.decode("#C4262E");
    public static final Color MUTED = Color.decode("#5B6470");
    public static final Color NAV_TEXT = Color.decode("#C9D3E0");
    public static final Color TEAL_TINT = Color.decode("#D5F7F0");
    public static final Color WARNING_TINT = Color.decode("#FFF1D6");
    public static final Color DANGER_TINT = Color.decode("#FDE7E8");
    public static final Color NEUTRAL_TINT = Color.decode("#EAEEF3");

    private static final Color STRIPE = Color.decode("#FAFBFC");

    /** Corner radius of buttons, fields and status labels. */
    public static final int RADIUS = 8;

    public static final String FONT = "Segoe UI";
    public static final Font H1 = new Font(FONT, Font.BOLD, 24);
    public static final Font H2 = new Font(FONT, Font.BOLD, 16);
    public static final Font BODY = new Font(FONT, Font.PLAIN, 13);
    public static final Font BODY_BOLD = new Font(FONT, Font.BOLD, 13);
    public static final Font SMALL = new Font(FONT, Font.PLAIN, 12);

    public static final String TAGLINE = "Care. Data. Control.";

    private static Image logo;

    private Theme() {}

    public static void install() {
        try {
            UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
        } catch (ReflectiveOperationException | javax.swing.UnsupportedLookAndFeelException ex) {
            // The default look and feel is fine.
        }
        UIManager.put("OptionPane.messageFont", BODY);
        UIManager.put("OptionPane.buttonFont", BODY_BOLD);
        UIManager.put("ToolTip.font", SMALL);
        for (String part : new String[] {"List", "Tree"}) {
            UIManager.put(part + ".selectionBackground", new javax.swing.plaf.ColorUIResource(TEAL_TINT));
            UIManager.put(part + ".selectionForeground", new javax.swing.plaf.ColorUIResource(NAVY));
        }
    }

    /** The HMS logo from hms/ui/assets/logo.png, or null if it is missing. */
    public static Image logo() {
        if (logo == null) {
            URL url = Theme.class.getResource("assets/logo.png");
            try {
                if (url != null) {
                    logo = ImageIO.read(url);
                } else {
                    for (String path : new String[] {"hms/ui/assets/logo.png", "app/src/hms/ui/assets/logo.png"}) {
                        if (new java.io.File(path).exists()) {
                            logo = ImageIO.read(new java.io.File(path));
                            break;
                        }
                    }
                }
            } catch (java.io.IOException ex) {
                return null;
            }
        }
        return logo;
    }

    public static ImageIcon logoIcon(int size) {
        Image image = logo();
        return image == null ? null : new ImageIcon(image.getScaledInstance(size, size, Image.SCALE_SMOOTH));
    }

    // ---------- component factories ----------
    public static JButton primary(String text) {
        return button(text, TEAL, NAVY);
    }

    public static JButton secondary(String text) {
        JButton b = button(text, WHITE, TEXT);
        b.putClientProperty(HmsButtonUI.OUTLINE, OUTLINE);
        return b;
    }

    public static JButton danger(String text) {
        return button(text, DANGER_DARK, WHITE);
    }

    public static JButton button(String text, Color bg, Color fg) {
        JButton b = new JButton(text);
        style(b, bg, fg);
        return b;
    }

    public static void style(AbstractButton b, Color bg, Color fg) {
        b.setUI(new HmsButtonUI());
        b.setRolloverEnabled(true);
        b.setFocusPainted(false);
        b.setOpaque(false);
        b.setBackground(bg);
        b.setForeground(fg);
        b.setFont(BODY_BOLD);
        b.setBorder(new EmptyBorder(9, 16, 9, 16));
        b.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
    }

    public static JLabel label(String text) {
        JLabel l = new JLabel(text);
        l.setFont(BODY_BOLD);
        l.setForeground(TEXT);
        return l;
    }

    public static JLabel muted(String text) {
        JLabel l = new JLabel(text);
        l.setFont(SMALL);
        l.setForeground(MUTED);
        return l;
    }

    public static Border fieldBorder() {
        return BorderFactory.createCompoundBorder(BorderFactory.createLineBorder(BORDER), new EmptyBorder(6, 8, 6, 8));
    }

    /** Rounded field outline that turns teal while the field has the keyboard focus. */
    private static final class FocusBorder extends EmptyBorder {
        private static final long serialVersionUID = 1L;

        FocusBorder(JTextField field) {
            super(7, 9, 7, 9);
            field.addFocusListener(new java.awt.event.FocusListener() {
                @Override public void focusGained(java.awt.event.FocusEvent e) { field.repaint(); }
                @Override public void focusLost(java.awt.event.FocusEvent e) { field.repaint(); }
            });
        }

        @Override
        public void paintBorder(Component c, Graphics g, int x, int y, int w, int h) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            boolean focus = c.isFocusOwner();
            g2.setColor(focus ? TEAL_DARK : OUTLINE);
            g2.setStroke(new java.awt.BasicStroke(focus ? 2f : 1f));
            int inset = focus ? 1 : 0;
            g2.drawRoundRect(x + inset, y + inset, w - 1 - 2 * inset, h - 1 - 2 * inset, RADIUS, RADIUS);
            g2.dispose();
        }
    }

    public static JTextField field(int columns) {
        JTextField f = new JTextField(columns);
        f.setFont(BODY);
        f.setBorder(new FocusBorder(f));
        return f;
    }

    public static JPasswordField passwordField(int columns) {
        JPasswordField f = new JPasswordField(columns);
        f.setFont(BODY);
        f.setBorder(new FocusBorder(f));
        return f;
    }

    /** Text field limited to digits (IDs, phones, quantities) and a maximum length. */
    public static JTextField digitsField(int columns, int maxLength) {
        JTextField f = field(columns);
        ((AbstractDocument) f.getDocument()).setDocumentFilter(new NumberFilter(false, maxLength));
        return f;
    }

    /** Text field for amounts or vitals: digits with at most one '.' and two decimals. */
    public static JTextField decimalField(int columns) {
        JTextField f = field(columns);
        ((AbstractDocument) f.getDocument()).setDocumentFilter(new NumberFilter(true, 12));
        return f;
    }

    /** Text field that refuses input longer than maxLength (matches the VARCHAR size). */
    public static JTextField limitedField(int columns, int maxLength) {
        JTextField f = field(columns);
        ((AbstractDocument) f.getDocument()).setDocumentFilter(new LengthFilter(maxLength));
        return f;
    }

    public static <T> JComboBox<T> combo(T[] items) {
        JComboBox<T> c = new JComboBox<>(items);
        c.setFont(BODY);
        c.setBackground(WHITE);
        plainText(c.getRenderer());
        return c;
    }

    /** Lists, menus and trees show a name such as "&lt;html>..." as it is typed, never as HTML. */
    public static void plainText(Object renderer) {
        if (renderer instanceof javax.swing.JComponent) {
            ((javax.swing.JComponent) renderer).putClientProperty("html.disable", Boolean.TRUE);
        }
    }

    public static DefaultTableModel readOnlyModel(String... columns) {
        return new DefaultTableModel(columns, 0) {
            private static final long serialVersionUID = 1L;

            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };
    }

    public static JTable table(DefaultTableModel model) {
        JTable t = new JTable(model);
        t.setRowHeight(32);
        t.setFont(BODY);
        t.setShowVerticalLines(false);
        t.setGridColor(BORDER);
        t.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        t.setSelectionBackground(TEAL_TINT);
        t.setSelectionForeground(TEXT);
        t.setAutoCreateRowSorter(true);
        t.setFillsViewportHeight(true);
        t.getTableHeader().setDefaultRenderer(new HeaderRenderer());
        t.getTableHeader().setReorderingAllowed(false);
        DefaultTableCellRenderer renderer = new StatusRenderer();
        t.setDefaultRenderer(Object.class, renderer);
        return t;
    }

    /** Column widths in proportion to their content, so dates and names are not cut off while others have room. */
    public static void fitColumns(JTable t) {
        for (int c = 0; c < t.getColumnCount(); c++) {
            Component head = t.getTableHeader().getDefaultRenderer()
                    .getTableCellRendererComponent(t, t.getColumnName(c), false, false, -1, c);
            int width = head.getPreferredSize().width + 14;                       // room for the sort arrow
            for (int r = 0; r < Math.min(t.getRowCount(), 100); r++) {
                width = Math.max(width, t.prepareRenderer(t.getCellRenderer(r, c), r, c).getPreferredSize().width + 6);
            }
            t.getColumnModel().getColumn(c).setPreferredWidth(Math.min(width, 420));
            Object first = t.getRowCount() == 0 ? null : t.getValueAt(0, c);
            // dates and status words lose their meaning when cut, so these columns never get narrower
            boolean whole = first != null && (first.toString().matches("\\d{4}-\\d\\d-\\d\\d.{0,9}")
                    || t.getColumnName(c).startsWith("Date") || t.getColumnName(c).equals("Status"));
            t.getColumnModel().getColumn(c).setMinWidth(whole ? width : 15);
        }
    }

    /** Tabs in the brand style: plain text, the open tab in navy with a teal line. */
    public static JTabbedPane tabs() {
        JTabbedPane tabs = new JTabbedPane();
        tabs.setUI(new javax.swing.plaf.basic.BasicTabbedPaneUI() {
            @Override
            protected void installDefaults() {
                super.installDefaults();
                tabInsets = new java.awt.Insets(8, 14, 8, 14);
                selectedTabPadInsets = new java.awt.Insets(0, 0, 0, 0);
                tabAreaInsets = new java.awt.Insets(0, 0, 0, 0);
                contentBorderInsets = new java.awt.Insets(1, 0, 0, 0);
            }

            @Override
            protected void paintTabBackground(Graphics g, int place, int i, int x, int y, int w, int h, boolean on) { }

            @Override
            protected void paintTabBorder(Graphics g, int place, int i, int x, int y, int w, int h, boolean on) {
                if (on) {
                    g.setColor(TEAL);
                    g.fillRect(x + 8, y + h - 3, w - 16, 3);
                }
            }

            @Override
            protected void paintText(Graphics g, int place, Font font, java.awt.FontMetrics fm, int i, String title,
                                     java.awt.Rectangle r, boolean on) {
                ((Graphics2D) g).setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
                g.setFont(font);
                g.setColor(on ? NAVY : MUTED);
                g.drawString(title, r.x, r.y + fm.getAscent());
            }

            @Override
            protected void paintContentBorder(Graphics g, int place, int selected) {
                int y = calculateTabAreaHeight(place, runCount, maxTabHeight);
                g.setColor(BORDER);
                g.fillRect(0, y, tabPane.getWidth(), 1);
            }

            @Override
            protected void paintFocusIndicator(Graphics g, int place, java.awt.Rectangle[] rects, int i,
                                               java.awt.Rectangle icon, java.awt.Rectangle text, boolean on) {
                if (on && tabPane.isFocusOwner()) {
                    g.setColor(NAVY);
                    g.drawRect(rects[i].x + 4, rects[i].y + 4, rects[i].width - 9, rects[i].height - 10);
                }
            }

            @Override
            protected int getTabLabelShiftY(int place, int i, boolean on) { return 0; }
        });
        tabs.setFont(BODY_BOLD);
        tabs.setOpaque(false);
        return tabs;
    }

    /** a moved towards b by the given share (0 to 1). */
    public static Color mix(Color a, Color b, float share) {
        return new Color(Math.round(a.getRed() + (b.getRed() - a.getRed()) * share),
                Math.round(a.getGreen() + (b.getGreen() - a.getGreen()) * share),
                Math.round(a.getBlue() + (b.getBlue() - a.getBlue()) * share));
    }

    /** WCAG contrast between two colours, from 1 to 21. Text needs 4.5, outlines of controls need 3. */
    public static double contrast(Color a, Color b) {
        double x = luminance(a);
        double y = luminance(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }

    private static double luminance(Color c) {
        double[] rgb = {c.getRed() / 255.0, c.getGreen() / 255.0, c.getBlue() / 255.0};
        for (int i = 0; i < 3; i++) {
            rgb[i] = rgb[i] <= 0.04045 ? rgb[i] / 12.92 : Math.pow((rgb[i] + 0.055) / 1.055, 2.4);
        }
        return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    }

    public static boolean isDark(Color c) {
        return c.getRed() * 299 + c.getGreen() * 587 + c.getBlue() * 114 < 128_000;
    }

    public static JScrollPane scroll(Component c) {
        JScrollPane s = new JScrollPane(c);
        s.setBorder(BorderFactory.createLineBorder(BORDER));
        s.getViewport().setBackground(WHITE);
        s.getVerticalScrollBar().setUnitIncrement(16);
        return s;
    }

    // ---------- messages ----------
    public static void info(Component parent, String message) {
        JOptionPane.showMessageDialog(parent, message, "HMS", JOptionPane.INFORMATION_MESSAGE);
    }

    public static boolean confirm(Component parent, String message) {
        // centre on the window, not on the (small) component that asked
        Component owner = parent == null ? null : javax.swing.SwingUtilities.getWindowAncestor(parent);
        return JOptionPane.showConfirmDialog(owner != null ? owner : parent, message, "Please confirm",
                JOptionPane.YES_NO_OPTION, JOptionPane.WARNING_MESSAGE) == JOptionPane.YES_OPTION;
    }

    /** The message of a business rule raised by the database (SQLSTATE 45000), or null. */
    public static String ruleFromDatabase(Throwable ex) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof SQLException && "45000".equals(((SQLException) t).getSQLState())) {
                return t.getMessage();
            }
        }
        return null;
    }

    /** One place that turns every kind of exception into a clear message for the user. */
    public static void error(Component parent, Throwable ex) {
        if (!(ex instanceof hms.exception.HmsException || ex instanceof BusinessRuleException)) {
            hms.util.ErrorLog.write("shown to the user", ex);
        }
        String title;
        int type = JOptionPane.WARNING_MESSAGE;
        String message = ex.getMessage();
        if (ex instanceof ValidationException) {
            title = "Please check your input";
        } else if (ex instanceof AuthenticationException) {
            title = "Sign-in problem";
        } else if (ex instanceof NotFoundException) {
            title = "Not found";
        } else if (ex instanceof BusinessRuleException) {
            title = "Not allowed";
        } else if (ruleFromDatabase(ex) != null) {         // SIGNAL SQLSTATE '45000' in a procedure or trigger
            title = "Not allowed";
            message = ruleFromDatabase(ex);
        } else if (ex instanceof DataAccessException) {
            title = "Database error";
            type = JOptionPane.ERROR_MESSAGE;
        } else if (ex instanceof SQLException) {
            title = "Database error";
            message = DataAccessException.friendly((SQLException) ex);
            type = JOptionPane.ERROR_MESSAGE;
        } else if (ex instanceof java.io.IOException) {
            title = "File error";
            type = JOptionPane.ERROR_MESSAGE;
        } else {
            title = "Unexpected error";
            message = "Something went wrong and the action was stopped.\nThe details are in "
                    + hms.util.ErrorLog.FOLDER + ".";
            type = JOptionPane.ERROR_MESSAGE;
        }
        if (java.awt.GraphicsEnvironment.isHeadless()) {
            System.err.println("[" + title + "] " + message);    // automated tests have no screen
            return;
        }
        JOptionPane.showMessageDialog(parent, message, title, type);
    }

    /** Column titles, with an arrow on the column the table is sorted by. */
    private static final class HeaderRenderer extends DefaultTableCellRenderer {
        private static final long serialVersionUID = 1L;

        @Override
        public Component getTableCellRendererComponent(JTable table, Object value, boolean selected, boolean focus,
                                                       int row, int column) {
            super.getTableCellRendererComponent(table, value, false, false, row, column);
            String text = String.valueOf(value);
            if (table.getRowSorter() != null && !table.getRowSorter().getSortKeys().isEmpty()) {
                javax.swing.RowSorter.SortKey key = table.getRowSorter().getSortKeys().get(0);
                if (key.getColumn() == table.convertColumnIndexToModel(column)
                        && key.getSortOrder() != javax.swing.SortOrder.UNSORTED) {
                    text += key.getSortOrder() == javax.swing.SortOrder.ASCENDING ? " \u25B2" : " \u25BC";
                }
            }
            setText(text);
            setToolTipText(String.valueOf(value));
            setFont(BODY_BOLD);
            setForeground(MUTED);
            setBackground(SURFACE);
            setHorizontalAlignment(isMoney(table, column) ? RIGHT : LEFT);
            setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createMatteBorder(0, 0, 1, 0, BORDER), new EmptyBorder(8, 10, 8, 10)));
            return this;
        }
    }

    /** Amounts come from DECIMAL columns; they are aligned right so the digits line up. */
    private static boolean isMoney(JTable table, int column) {
        return table.getRowCount() > 0 && table.getValueAt(0, column) instanceof java.math.BigDecimal;
    }

    /** Shows status words (Paid, Pending, Completed, ...) as coloured labels inside tables. The word itself always stays. */
    private static final class StatusRenderer extends DefaultTableCellRenderer {
        private static final long serialVersionUID = 1L;
        private Color tint;

        StatusRenderer() {
            putClientProperty("html.disable", Boolean.TRUE);      // text from the database is never read as HTML
        }

        @Override
        public Component getTableCellRendererComponent(JTable table, Object value, boolean selected, boolean focus,
                                                       int row, int column) {
            super.getTableCellRendererComponent(table, value, selected, focus, row, column);
            setHorizontalAlignment(isMoney(table, column) ? RIGHT : LEFT);
            String full = value == null ? "" : value.toString();        // full text when the column cuts it off
            setToolTipText(full.isEmpty() ? null : full.startsWith("<") ? " " + full : full);   // a tooltip reads HTML too
            tint = null;
            Color text = TEXT;
            switch (full) {
                case "Paid": case "Completed": case "OK": case "Available": case "Dispensed": case "Active":
                    tint = TEAL_TINT;
                    text = TEAL_DARK;
                    break;
                case "Pending": case "Low stock": case "Needs attention": case "Urgent": case "Maintenance":
                    tint = WARNING_TINT;
                    text = WARNING_DARK;
                    break;
                case "Cancelled": case "Disabled": case "Out of stock":
                    tint = DANGER_TINT;
                    text = DANGER_DARK;
                    break;
                case "Scheduled": case "Occupied":
                    tint = NEUTRAL_TINT;
                    break;
                default:
            }
            setForeground(text);
            setBackground(selected ? TEAL_TINT : row % 2 == 0 ? WHITE : STRIPE);
            setBorder(new EmptyBorder(0, tint == null ? 10 : 18, 0, tint == null ? 10 : 18));
            return this;
        }

        @Override
        protected void paintComponent(Graphics g) {
            if (tint == null) {
                super.paintComponent(g);
                return;
            }
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setColor(getBackground());
            g2.fillRect(0, 0, getWidth(), getHeight());
            java.awt.FontMetrics fm = g2.getFontMetrics(getFont());
            int w = Math.min(getWidth() - 12, fm.stringWidth(getText()) + 16);
            g2.setColor(tint);
            g2.fillRoundRect(10, (getHeight() - 22) / 2, w, 22, RADIUS, RADIUS);
            g2.dispose();
            setOpaque(false);
            super.paintComponent(g);
            setOpaque(true);
        }
    }

    /** Keeps only digits (and one '.' with two decimals when allowed). Checks the whole resulting text. */
    static final class NumberFilter extends DocumentFilter {
        private final boolean decimal;
        private final int maxLength;

        NumberFilter(boolean decimal, int maxLength) {
            this.decimal = decimal;
            this.maxLength = maxLength;
        }

        @Override
        public void insertString(FilterBypass fb, int offset, String text, AttributeSet attr) throws BadLocationException {
            replace(fb, offset, 0, text, attr);
        }

        @Override
        public void replace(FilterBypass fb, int offset, int length, String text, AttributeSet attrs) throws BadLocationException {
            String current = fb.getDocument().getText(0, fb.getDocument().getLength());
            String next = current.substring(0, offset) + (text == null ? "" : text) + current.substring(offset + length);
            if (accept(next)) {
                super.replace(fb, offset, length, text, attrs);
            }
        }

        @Override
        public void remove(FilterBypass fb, int offset, int length) throws BadLocationException {
            String current = fb.getDocument().getText(0, fb.getDocument().getLength());
            if (accept(current.substring(0, offset) + current.substring(offset + length))) {
                super.remove(fb, offset, length);
            }
        }

        private boolean accept(String text) {
            if (text.length() > maxLength) {
                return false;
            }
            return decimal ? text.matches("\\d*(\\.\\d{0,2})?") : text.matches("\\d*");
        }
    }

    static final class LengthFilter extends DocumentFilter {
        private final int max;

        LengthFilter(int max) {
            this.max = max;
        }

        @Override
        public void insertString(FilterBypass fb, int offset, String text, AttributeSet attr) throws BadLocationException {
            replace(fb, offset, 0, text, attr);
        }

        @Override
        public void replace(FilterBypass fb, int offset, int length, String text, AttributeSet attrs) throws BadLocationException {
            int newLength = fb.getDocument().getLength() - length + (text == null ? 0 : text.length());
            if (newLength <= max) {
                super.replace(fb, offset, length, text, attrs);
            }
        }
    }
}
