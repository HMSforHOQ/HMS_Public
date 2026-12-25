package hms.ui.components;

import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.Insets;

import javax.swing.JComponent;
import javax.swing.JPanel;

import hms.ui.Theme;

/** Two-column label / field form. Fields can span several columns. */
public class FormPanel extends JPanel {
    private static final long serialVersionUID = 1L;
    private final int columns;
    private int row;
    private int col;

    /** @param columns number of label+field pairs per row */
    public FormPanel(int columns) {
        super(new GridBagLayout());
        this.columns = columns;
        setOpaque(false);
    }

    public FormPanel add(String label, JComponent field) {
        return add(label, field, 1);
    }

    public FormPanel add(String label, JComponent field, int span) {
        if (col + span > columns) {
            nextRow();
        }
        GridBagConstraints c = new GridBagConstraints();
        c.gridy = row;
        c.gridx = col * 2;
        c.anchor = GridBagConstraints.WEST;
        c.insets = new Insets(5, col == 0 ? 0 : 16, 5, 8);
        add(Theme.label(label), c);
        c.gridx = col * 2 + 1;
        c.gridwidth = span * 2 - 1;
        c.weightx = 1;
        c.fill = GridBagConstraints.HORIZONTAL;
        c.insets = new Insets(5, 0, 5, 0);
        keepHeight(field);
        add(field, c);
        col += span;
        if (col >= columns) {
            nextRow();
        }
        return this;
    }

    /** Adds a component on its own full-width row (e.g. a button bar). */
    public FormPanel addRow(JComponent component) {
        if (col > 0) {
            nextRow();
        }
        GridBagConstraints c = new GridBagConstraints();
        c.gridy = row;
        c.gridx = 0;
        c.gridwidth = columns * 2;
        c.weightx = 1;
        c.fill = GridBagConstraints.HORIZONTAL;
        c.insets = new Insets(8, 0, 0, 0);
        add(component, c);
        nextRow();
        return this;
    }

    /**
     * GridBagLayout falls back to minimum sizes when the form is narrower than its preferred width.
     * A scroll pane's minimum height is almost zero, so text areas collapsed to one line.
     * Keep the preferred height and let only the width shrink.
     */
    private static void keepHeight(JComponent field) {
        java.awt.Dimension pref = field.getPreferredSize();
        field.setMinimumSize(new java.awt.Dimension(Math.min(pref.width, 120), pref.height));
    }

    private void nextRow() {
        row++;
        col = 0;
    }
}
