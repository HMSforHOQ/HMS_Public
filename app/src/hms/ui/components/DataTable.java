package hms.ui.components;

import java.awt.BorderLayout;
import java.awt.FlowLayout;
import java.io.File;
import java.util.List;
import java.util.regex.Pattern;

import javax.swing.JButton;
import javax.swing.JFileChooser;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JTable;
import javax.swing.JTextField;
import javax.swing.RowFilter;
import javax.swing.event.DocumentEvent;
import javax.swing.event.DocumentListener;
import javax.swing.filechooser.FileNameExtensionFilter;
import javax.swing.table.DefaultTableModel;
import javax.swing.table.TableModel;
import javax.swing.table.TableRowSorter;

import hms.ui.Theme;
import hms.util.ExportUtils;

/** A table with a live search box, a row counter and CSV / JSON export buttons. */
public class DataTable extends JPanel {
    private static final long serialVersionUID = 1L;

    private final DefaultTableModel model;
    private final JTable table;
    private final JTextField search = Theme.field(14);
    private final JLabel count = Theme.muted("");
    private final JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 6, 0));
    private final TableRowSorter<TableModel> sorter;
    private final String emptyText;

    public DataTable(String emptyText, String... columns) {
        super(new BorderLayout(0, 8));
        setOpaque(false);
        this.emptyText = emptyText;
        model = Theme.readOnlyModel(columns);
        table = Theme.table(model);
        sorter = new TableRowSorter<>(model);
        table.setRowSorter(sorter);
        model.addTableModelListener(e -> updateCount());   // also counts rows added one by one

        search.setToolTipText("Type to filter the rows");
        search.getDocument().addDocumentListener(new DocumentListener() {
            @Override public void insertUpdate(DocumentEvent e) { applyFilter(); }
            @Override public void removeUpdate(DocumentEvent e) { applyFilter(); }
            @Override public void changedUpdate(DocumentEvent e) { applyFilter(); }
        });

        JButton csv = Theme.secondary("Export CSV");
        csv.addActionListener(e -> export(false));
        JButton json = Theme.secondary("Export JSON");
        json.addActionListener(e -> export(true));

        JPanel top = new JPanel(new BorderLayout(0, 8));
        top.setOpaque(false);
        JPanel left = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 0));
        left.setOpaque(false);
        left.add(Theme.label("Search"));
        left.add(search);
        left.add(count);
        right.setOpaque(false);
        right.add(csv);
        right.add(json);
        top.add(left, BorderLayout.WEST);
        top.add(right, BorderLayout.EAST);
        top.addComponentListener(new java.awt.event.ComponentAdapter() {
            @Override
            public void componentResized(java.awt.event.ComponentEvent e) {
                boolean narrow = top.getWidth() < left.getPreferredSize().width + right.getPreferredSize().width + 8;
                Object where = ((BorderLayout) top.getLayout()).getConstraints(right);
                Object wanted = narrow ? BorderLayout.SOUTH : BorderLayout.EAST;
                if (!wanted.equals(where)) {
                    top.remove(right);
                    top.add(right, wanted);
                    ((java.awt.FlowLayout) right.getLayout()).setAlignment(narrow ? FlowLayout.LEFT : FlowLayout.RIGHT);
                    top.revalidate();
                }
            }
        });

        add(top, BorderLayout.NORTH);
        add(Theme.scroll(table), BorderLayout.CENTER);
        updateCount();
    }

    /** Extra buttons placed before the export buttons. */
    public void addTool(java.awt.Component c) {
        right.add(c, right.getComponentCount() - 2);
    }

    public void setRows(List<Object[]> rows) {
        model.setRowCount(0);
        for (Object[] row : rows) {
            model.addRow(row);
        }
        Theme.fitColumns(table);
        updateCount();
    }

    public JTable table() {
        return table;
    }

    public DefaultTableModel model() {
        return model;
    }

    /** Value in the given model column of the selected row, or null when nothing is selected. */
    public Object selected(int column) {
        int view = table.getSelectedRow();
        return view < 0 ? null : model.getValueAt(table.convertRowIndexToModel(view), column);
    }

    private void applyFilter() {
        String text = search.getText().trim();
        sorter.setRowFilter(text.isEmpty() ? null : RowFilter.regexFilter("(?i)" + Pattern.quote(text)));
        updateCount();
    }

    private void updateCount() {
        int visible = table.getRowCount();
        count.setText(model.getRowCount() == 0 ? emptyText
                : visible == model.getRowCount() ? rows(visible) : visible + " of " + rows(model.getRowCount()));
    }

    private static String rows(int n) {
        return n + (n == 1 ? " row" : " rows");
    }

    private void export(boolean json) {
        if (table.getRowCount() == 0) {
            Theme.info(this, "There are no rows to export.");
            return;
        }
        JFileChooser chooser = new JFileChooser();
        chooser.setFileFilter(json ? new FileNameExtensionFilter("JSON file", "json")
                                   : new FileNameExtensionFilter("CSV file (Excel)", "csv"));
        chooser.setSelectedFile(new File(json ? "hms-export.json" : "hms-export.csv"));
        if (chooser.showSaveDialog(this) != JFileChooser.APPROVE_OPTION) {
            return;
        }
        File file = chooser.getSelectedFile();
        String ext = json ? ".json" : ".csv";
        if (!file.getName().toLowerCase().endsWith(ext)) {
            file = new File(file.getParentFile(), file.getName() + ext);
        }
        if (file.exists() && !Theme.confirm(this, file.getName() + " already exists. Replace it?")) {
            return;
        }
        try {
            // Logged first: data does not leave the system when the log cannot be written.
            hms.db.AuditLogger.log("export", null, "EXPORT", table.getRowCount() + " rows (" + model.getColumnName(0) + ", "
                    + model.getColumnName(Math.min(1, model.getColumnCount() - 1)) + ", ...) to " + file.getName());
            int rows = json ? ExportUtils.exportJson(table, file) : ExportUtils.exportCsv(table, file);
            Theme.info(this, rows + " rows exported to " + file.getName() + ".");
        } catch (java.io.IOException | java.sql.SQLException ex) {
            Theme.error(this, ex);
        }
    }
}
