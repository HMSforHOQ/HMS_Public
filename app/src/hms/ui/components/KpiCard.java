package hms.ui.components;

import java.awt.BorderLayout;
import java.awt.Font;

import javax.swing.BorderFactory;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.border.EmptyBorder;

import hms.ui.Theme;

/** Dashboard key figure: a caption, a big number a short note and an icon. */
public class KpiCard extends JPanel {
    private static final long serialVersionUID = 1L;
    private final JLabel value = new JLabel("-");
    private final JLabel note = Theme.muted(" ");

    public KpiCard(String caption, String icon) {
        super(new BorderLayout(0, 4));
        setBackground(Theme.WHITE);
        setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(Theme.BORDER),
                new EmptyBorder(12, 16, 12, 16)));
        JLabel title = Theme.muted(caption);
        title.setFont(Theme.SMALL.deriveFont(Font.BOLD));
        value.setFont(new Font(Theme.FONT, Font.BOLD, 28));
        value.setForeground(Theme.NAVY);
        add(title, BorderLayout.NORTH);
        add(value, BorderLayout.CENTER);
        add(note, BorderLayout.SOUTH);
        JLabel picture = new JLabel(Icons.of(icon, 26));
        picture.setForeground(Theme.TEAL_DARK);
        add(picture, BorderLayout.EAST);
    }

    public void setValue(String text, String noteText) {
        value.setText(text);
        note.setText(noteText == null || noteText.isEmpty() ? " " : noteText);
    }
}
