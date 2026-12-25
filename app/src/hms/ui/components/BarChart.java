package hms.ui.components;

import java.awt.Dimension;
import java.awt.FontMetrics;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.util.ArrayList;
import java.util.List;

import javax.swing.JPanel;

import hms.ui.Theme;

/** Simple vertical bar chart drawn with Java2D (no external library). Values are labelled on each bar. */
public class BarChart extends JPanel {
    private static final long serialVersionUID = 1L;
    private final List<String> labels = new ArrayList<>();
    private final List<Double> values = new ArrayList<>();
    private String emptyText = "No data yet";

    public BarChart() {
        setBackground(Theme.WHITE);
        setPreferredSize(new Dimension(420, 220));
    }

    public void setData(List<String> newLabels, List<Double> newValues, String whenEmpty) {
        labels.clear();
        values.clear();
        labels.addAll(newLabels);
        values.addAll(newValues);
        emptyText = whenEmpty;
        repaint();
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2 = (Graphics2D) g.create();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g2.setFont(Theme.SMALL);
        FontMetrics fm = g2.getFontMetrics();
        int w = getWidth();
        int h = getHeight();
        int left = 12;
        int bottom = h - fm.getHeight() - 8;
        int top = fm.getHeight() + 6;

        double max = 0;
        for (double v : values) {
            max = Math.max(max, v);
        }
        if (values.isEmpty() || max <= 0) {
            g2.setColor(Theme.MUTED);
            g2.drawString(emptyText, (w - fm.stringWidth(emptyText)) / 2, h / 2);
            g2.dispose();
            return;
        }

        g2.setColor(Theme.BORDER);
        g2.drawLine(left, bottom, w - left, bottom);
        int n = values.size();
        int slot = (w - 2 * left) / n;
        int barW = Math.max(8, Math.min(48, slot - 16));
        for (int i = 0; i < n; i++) {
            double v = values.get(i);
            int barH = (int) ((bottom - top) * (v / max));
            int x = left + i * slot + (slot - barW) / 2;
            int y = bottom - barH;
            if (barH > 0) {
                g2.setColor(i == n - 1 ? Theme.TEAL : Theme.NAVY_LIGHT);
                g2.fillRoundRect(x, y, barW, barH, 6, 6);
                g2.fillRect(x, y + Math.min(3, barH), barW, Math.max(0, barH - 3));
                String valueText = v >= 1000 ? String.format(java.util.Locale.US, "%.1fk", v / 1000)
                                             : String.format(java.util.Locale.US, "%.0f", v);
                g2.setColor(Theme.TEXT);
                g2.drawString(valueText, x + (barW - fm.stringWidth(valueText)) / 2, y - 4);
            }
            String label = labels.get(i);
            g2.setColor(Theme.MUTED);
            g2.drawString(label, x + (barW - fm.stringWidth(label)) / 2, bottom + fm.getAscent() + 4);
        }
        g2.dispose();
    }
}
