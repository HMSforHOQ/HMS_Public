package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.Font;
import java.time.LocalDate;
import java.util.Arrays;

import javax.swing.JButton;
import javax.swing.JLabel;
import javax.swing.JList;
import javax.swing.JPanel;
import javax.swing.JSplitPane;
import javax.swing.JTextArea;
import javax.swing.ListSelectionModel;

import hms.dao.QueryCatalog;
import hms.dao.QueryCatalog.NamedQuery;
import hms.db.Db;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.DataTable;

/** Runs the catalogue of advanced SQL queries and stored procedures and shows the SQL next to the result. */
public class QueriesPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final JList<NamedQuery> list;
    private final JTextArea sql = new JTextArea(7, 40);
    private final JLabel feature = new JLabel(" ");
    private final JPanel resultBox = new JPanel(new BorderLayout());

    public QueriesPanel() {
        super("Reports & SQL", "Advanced queries, views, functions and stored procedures");
        NamedQuery[] items = QueryCatalog.QUERIES.toArray(new NamedQuery[0]);
        NamedQuery[] withProcs = Arrays.copyOf(items, items.length + 2);
        withProcs[items.length] = new NamedQuery("P1  Monthly revenue (stored procedure)", "CALL sp_monthly_revenue(year)",
                "CALL sp_monthly_revenue(" + LocalDate.now().getYear() + ")");
        withProcs[items.length + 1] = new NamedQuery("P2  Dr. Ahmed's schedule tomorrow (stored procedure)",
                "CALL sp_doctor_schedule(doctor, day)", "CALL sp_doctor_schedule(1, CURDATE() + INTERVAL 1 DAY)");
        list = new JList<>(withProcs);
        list.setFont(Theme.BODY);
        list.setFixedCellHeight(28);
        list.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        list.addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting()) run();
        });

        sql.setEditable(false);
        sql.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 13));
        sql.setBackground(Theme.NAVY);
        sql.setForeground(Theme.TEAL);
        sql.setCaretColor(Theme.TEAL);
        feature.setFont(Theme.BODY_BOLD);
        feature.setForeground(Theme.TEAL_DARK);
        JButton rerun = Theme.secondary("Run again");
        rerun.addActionListener(e -> run());

        JPanel top = new JPanel(new BorderLayout(0, 6));
        top.setOpaque(false);
        JPanel featureRow = new JPanel(new BorderLayout());
        featureRow.setOpaque(false);
        featureRow.add(feature, BorderLayout.WEST);
        featureRow.add(rerun, BorderLayout.EAST);
        top.add(featureRow, BorderLayout.NORTH);
        top.add(Theme.scroll(sql), BorderLayout.CENTER);
        resultBox.setOpaque(false);

        JPanel right = new JPanel(new BorderLayout(0, 12));
        right.setOpaque(false);
        right.add(card("SQL", top), BorderLayout.NORTH);
        right.add(card("Result", resultBox), BorderLayout.CENTER);

        JSplitPane split = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT, card("Queries", Theme.scroll(list)), right);
        split.setResizeWeight(0.3);
        split.setBorder(null);
        body().add(split, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        if (list.getSelectedIndex() < 0) {
            list.setSelectedIndex(0);
        } else {
            run();
        }
    }

    private void run() {
        NamedQuery q = list.getSelectedValue();
        if (q == null) {
            return;
        }
        feature.setText("Feature: " + q.feature());
        sql.setText(q.sql());
        sql.setCaretPosition(0);
        load(() -> q.sql().startsWith("CALL") ? Db.callWithHeader(q.sql()) : Db.queryWithHeader(q.sql()), rows -> {
            Object[] header = rows.remove(0);
            String[] columns = Arrays.stream(header).map(Object::toString).toArray(String[]::new);
            DataTable table = new DataTable("The query returned no rows", columns);
            table.setRows(rows);
            resultBox.removeAll();
            resultBox.add(table);
            resultBox.revalidate();
            resultBox.repaint();
        });
    }
}
