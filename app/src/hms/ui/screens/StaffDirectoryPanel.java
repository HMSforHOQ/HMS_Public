package hms.ui.screens;

import java.awt.BorderLayout;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import javax.swing.JComboBox;
import javax.swing.JEditorPane;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JSplitPane;
import javax.swing.JTextField;
import javax.swing.JTree;
import javax.swing.event.DocumentEvent;
import javax.swing.event.DocumentListener;
import javax.swing.tree.DefaultMutableTreeNode;
import javax.swing.tree.DefaultTreeModel;
import javax.swing.tree.TreePath;

import hms.dao.StaffDao;
import hms.model.Doctor;
import hms.model.Role;
import hms.model.Staff;
import hms.model.StaffRegister;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.util.Session;

/**
 * Browse and search the class hierarchy Person -> Staff -> ClinicalStaff, TechnicalStaff, OfficeStaff -> the six roles.
 * Each node is a real Java object; the details pane calls the overridden methods polymorphically.
 */
public class StaffDirectoryPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final StaffDao dao = new StaffDao();
    private final DefaultMutableTreeNode root = new DefaultMutableTreeNode("Person");
    private final JTree tree = new JTree(root);
    private final JTextField search = Theme.field(20);
    private final JEditorPane details = new JEditorPane("text/html", "");
    private final JLabel count = Theme.muted("");
    private final JComboBox<Object> role = Theme.combo(roleChoices());
    private StaffRegister all = new StaffRegister();

    public StaffDirectoryPanel() {
        super("Staff Directory", "Person → Staff → three groups → six job roles: browse the class hierarchy or search");
        tree.setFont(Theme.BODY);
        tree.setRowHeight(24);
        Theme.plainText(tree.getCellRenderer());
        tree.addTreeSelectionListener(e -> showDetails());
        details.setEditable(false);
        search.getDocument().addDocumentListener(new DocumentListener() {
            @Override public void insertUpdate(DocumentEvent e) { rebuild(); }
            @Override public void removeUpdate(DocumentEvent e) { rebuild(); }
            @Override public void changedUpdate(DocumentEvent e) { rebuild(); }
        });

        JPanel left = new JPanel(new BorderLayout(0, 8));
        left.setOpaque(false);
        JPanel searchRow = new JPanel(new BorderLayout(8, 0));
        searchRow.setOpaque(false);
        searchRow.add(Theme.label("Search"), BorderLayout.WEST);
        searchRow.add(search, BorderLayout.CENTER);
        searchRow.add(role, BorderLayout.EAST);
        searchRow.add(count, BorderLayout.SOUTH);
        role.addActionListener(e -> rebuild());
        left.add(searchRow, BorderLayout.NORTH);
        left.add(Theme.scroll(tree), BorderLayout.CENTER);

        JSplitPane split = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT, card("Hierarchy", left), card("Details", Theme.scroll(details)));
        split.setResizeWeight(0.4);
        split.setBorder(null);
        body().add(split, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        load(dao::findAll, list -> {
            all = new StaffRegister();
            list.forEach(all::add);
            rebuild();
        });
    }

    private void rebuild() {
        Role only = role.getSelectedItem() instanceof Role r ? r : null;
        Staff[] found = all.search(search.getText(), only);
        root.removeAllChildren();
        DefaultMutableTreeNode staffNode = new DefaultMutableTreeNode("Staff (abstract)");
        root.add(new DefaultMutableTreeNode("Patient  - see Reception"));
        root.add(staffNode);
        Map<String, DefaultMutableTreeNode> groups = new LinkedHashMap<>();
        for (Role r : Role.values()) {
            DefaultMutableTreeNode roleNode = new DefaultMutableTreeNode(r.label() + " (subclass)");
            for (Staff s : found) {
                if (s.getRole() == r) {
                    roleNode.add(new DefaultMutableTreeNode(s));
                }
            }
            if (only == null || only == r) {
                String group = StaffDao.create(r).getClass().getSuperclass().getSimpleName() + " (abstract)";
                groups.computeIfAbsent(group, DefaultMutableTreeNode::new).add(roleNode);
            }
        }
        groups.values().forEach(staffNode::add);
        ((DefaultTreeModel) tree.getModel()).reload();
        for (int i = 0; i < tree.getRowCount(); i++) {
            tree.expandRow(i);
        }
        count.setText(found.length + " of " + all.size() + " staff shown");
        details.setText("<html><body style='font-family:Segoe UI;padding:8px'><p style='color:#5B6470'>"
                + "Select a person to see their details.</p></body></html>");
    }

    private void showDetails() {
        TreePath path = tree.getSelectionPath();
        if (path == null) {
            return;
        }
        Object value = ((DefaultMutableTreeNode) path.getLastPathComponent()).getUserObject();
        if (!(value instanceof Staff)) {
            return;
        }
        Staff s = (Staff) value;
        boolean admin = Session.is(Role.ADMINISTRATOR);
        StringBuilder html = new StringBuilder("<html><body style='font-family:Segoe UI;font-size:11pt;padding:8px'>");
        html.append("<h2 style='color:#091420;margin:0'>").append(esc(s instanceof Doctor ? "Dr. " + s.getFullName() : s.getFullName()))
            .append("</h2><p style='color:#00A589;margin-top:2px'><b>").append(esc(s.getCategory()))
            .append("</b> &nbsp; <span style='color:#5B6470'>class ").append(s.getClass().getSimpleName())
            .append(superclasses(s.getClass())).append("</span></p>");
        html.append("<p><i>").append(esc(s.getResponsibilities())).append("</i></p><table cellpadding='4'>");
        row(html, "Unit", s.getUnitPath());
        row(html, "Age", String.valueOf(s.getAge()));
        row(html, "Gender", s.getGender() == 'M' ? "Male" : "Female");
        row(html, "Email", s.getEmail());
        row(html, "Phones", String.join(", ", s.getPhones()));
        row(html, "Hired", s.getHireDate() + " (" + s.getYearsOfService() + " years)");
        for (String[] pair : s.getRoleDetails()) {
            row(html, pair[0], pair[1]);
        }
        if (admin) {                                     // salaries and accounts only for administrators
            row(html, "Salary", String.format("%,.2f SAR", s.getSalary()));
            row(html, "Username", s.getUsername());
            row(html, "Account", s.isActive() ? "Active" : "Disabled");
        }
        html.append("</table></body></html>");
        details.setText(html.toString());
        details.setCaretPosition(0);
    }

    /** " extends ClinicalStaff extends Staff extends Person", read from the real class. */
    private static String superclasses(Class<?> type) {
        StringBuilder chain = new StringBuilder();
        for (Class<?> c = type.getSuperclass(); c != Object.class; c = c.getSuperclass()) {
            chain.append(" extends ").append(c.getSimpleName());
        }
        return chain.toString();
    }

    private static Object[] roleChoices() {
        List<Object> choices = new ArrayList<>(List.of(Role.values()));
        choices.add(0, "All roles");
        return choices.toArray();
    }

    private static void row(StringBuilder html, String label, String value) {
        html.append("<tr><td style='color:#5B6470'>").append(esc(label)).append("</td><td><b>")
            .append(esc(value == null || value.isEmpty() ? "-" : value)).append("</b></td></tr>");
    }

    private static String esc(String s) {
        return hms.util.HtmlNotes.escape(s);
    }
}
