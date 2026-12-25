package hms.ui.components;

import java.awt.BasicStroke;
import java.awt.Component;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.Arc2D;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Path2D;
import java.awt.geom.RoundRectangle2D;
import java.util.Map;

import javax.swing.Icon;

/**
 * The HMS icon set: line icons on a 24 x 24 grid, drawn in the text colour of the component that shows them.
 * Each icon is a list of shapes: l = line through points, c = circle (x y r), r = rounded box (x y w h arc),
 * a = arc (x y w h start extent).
 */
public final class Icons implements Icon {
    private static final Map<String, String> SHAPES = Map.ofEntries(
        Map.entry("dashboard", "r 3 3 7 9 2;r 14 3 7 5 2;r 14 12 7 9 2;r 3 16 7 5 2"),
        Map.entry("reception", "c 9 7 4;a 2 14 14 14 0 180;l 19 8 19 14;l 16 11 22 11"),
        Map.entry("triage", "l 2 12 6 12 9 4 14 20 17 12 22 12"),
        Map.entry("doctor", "r 5 4 14 17 3;r 9 2 6 4 2;l 9 11 15 11;l 9 15 13 15"),
        Map.entry("nurse", "l 3 6 3 19;l 3 16 21 16;l 21 19 21 13;r 10 10 11 6 3;c 6.5 12 1.8"),
        Map.entry("lab", "l 9 3 15 3;l 10 3 10 9 4 20 20 20 14 9 14 3;l 7 15 17 15"),
        Map.entry("pharmacy", "r 3 8 18 8 8;l 12 8 12 16"),
        Map.entry("billing", "l 5 3 5 21 8 19 10 21 12 19 14 21 16 19 19 21 19 3 5 3;l 9 8 15 8;l 9 12 15 12"),
        Map.entry("directory", "c 9 8 3.5;a 3 14 12 12 0 180;c 17 9 2.5;a 13 14 9 10 0 90"),
        Map.entry("queries", "l 4 4 4 20 20 20;l 8 16 8 12;l 12 16 12 8;l 16 16 16 10"),
        Map.entry("admin", "l 12 2 20 5 20 12 12 22 4 12 4 5 12 2;l 9 11 11 13 15 9"),
        Map.entry("profile", "c 12 8 4;a 4 14 16 16 0 180"),
        Map.entry("calendar", "r 3 5 18 16 3;l 3 10 21 10;l 8 3 8 7;l 16 3 16 7"),
        Map.entry("money", "r 2 6 20 12 3;c 12 12 2.5"),
        Map.entry("clock", "c 12 12 9;l 12 7 12 12 15 14"));

    private final String[] shapes;
    private final int size;

    private Icons(String shapes, int size) {
        this.shapes = shapes.split(";");
        this.size = size;
    }

    /** @param name a screen name in lower case, or calendar, money, clock */
    public static Icon of(String name, int size) {
        String shapes = SHAPES.get(name);
        if (shapes == null) {
            throw new IllegalArgumentException("No icon named " + name);
        }
        return new Icons(shapes, size);
    }

    @Override public int getIconWidth() { return size; }
    @Override public int getIconHeight() { return size; }

    @Override
    public void paintIcon(Component c, Graphics g, int x, int y) {
        Graphics2D g2 = (Graphics2D) g.create();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);
        g2.translate(x, y);
        g2.scale(size / 24.0, size / 24.0);
        g2.setColor(c.getForeground());
        g2.setStroke(new BasicStroke(2f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        for (String shape : shapes) {
            String[] p = shape.split(" ");
            double[] v = new double[p.length - 1];
            for (int i = 0; i < v.length; i++) {
                v[i] = Double.parseDouble(p[i + 1]);
            }
            switch (p[0]) {
                case "c": g2.draw(new Ellipse2D.Double(v[0] - v[2], v[1] - v[2], 2 * v[2], 2 * v[2])); break;
                case "r": g2.draw(new RoundRectangle2D.Double(v[0], v[1], v[2], v[3], v[4], v[4])); break;
                case "a": g2.draw(new Arc2D.Double(v[0], v[1], v[2], v[3], v[4], v[5], Arc2D.OPEN)); break;
                default:
                    Path2D line = new Path2D.Double();
                    line.moveTo(v[0], v[1]);
                    for (int i = 2; i < v.length; i += 2) {
                        line.lineTo(v[i], v[i + 1]);
                    }
                    g2.draw(line);
            }
        }
        g2.dispose();
    }
}
