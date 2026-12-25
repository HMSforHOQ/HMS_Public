package hms.ui.components;

import java.awt.Color;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;

import javax.swing.AbstractButton;
import javax.swing.JComponent;
import javax.swing.plaf.basic.BasicButtonUI;

import hms.ui.Theme;

/** Paints every HMS button the same way on every Windows theme: rounded, with hover, pressed, focus and disabled states. */
public final class HmsButtonUI extends BasicButtonUI {
    /** Client property with the outline colour, for buttons on a white background. */
    public static final String OUTLINE = "hms.outline";

    @Override
    public void paint(Graphics g, JComponent c) {
        AbstractButton b = (AbstractButton) c;
        Graphics2D g2 = (Graphics2D) g.create();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        int w = b.getWidth() - 1;
        int h = b.getHeight() - 1;
        Color outline = (Color) b.getClientProperty(OUTLINE);
        Color bg = b.getBackground();
        if (!b.isEnabled()) {
            bg = Theme.NEUTRAL_TINT;
        } else if (b.getModel().isPressed()) {
            bg = Theme.mix(bg, Theme.NAVY, 0.18f);
        } else if (b.getModel().isRollover()) {
            bg = Theme.mix(bg, Theme.isDark(bg) ? Color.WHITE : Theme.NAVY, 0.08f);
        }
        g2.setColor(bg);
        g2.fillRoundRect(0, 0, w, h, Theme.RADIUS, Theme.RADIUS);
        if (outline != null) {
            g2.setColor(outline);
            g2.drawRoundRect(0, 0, w, h, Theme.RADIUS, Theme.RADIUS);
        }
        if (b.isFocusOwner()) {
            g2.setColor(Theme.isDark(bg) ? Color.WHITE : Theme.NAVY);
            g2.drawRoundRect(2, 2, w - 4, h - 4, Theme.RADIUS - 2, Theme.RADIUS - 2);
        }
        g2.dispose();
        super.paint(g, c);
    }

    @Override
    protected void paintButtonPressed(Graphics g, AbstractButton b) {
        // the pressed state is painted above
    }
}
