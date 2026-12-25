package hms.ui;

import java.awt.BorderLayout;
import java.awt.Component;
import java.awt.FlowLayout;
import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.Insets;

import javax.swing.BorderFactory;
import javax.swing.JComponent;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.SwingWorker;
import javax.swing.border.EmptyBorder;

/**
 * Base class of every screen after login (Template Method pattern):
 * the frame calls {@link #refreshData()} each time the screen is opened,
 * and each subclass decides what to load.
 */
public abstract class HmsScreen extends JPanel {
    private static final long serialVersionUID = 1L;

    /** Work that may throw any checked exception; errors are shown with {@link Theme#error}. */
    @FunctionalInterface
    public interface Action {
        void run() throws Exception;
    }

    /**
     * Shows a form and runs {@code submit} on OK. If the input is rejected (validation, not found,
     * business rule), the message is shown and the same form opens again with everything still typed in.
     */
    protected void formDialog(String title, Component form, Action submit) {
        while (javax.swing.JOptionPane.showConfirmDialog(this, form, title, javax.swing.JOptionPane.OK_CANCEL_OPTION,
                javax.swing.JOptionPane.PLAIN_MESSAGE) == javax.swing.JOptionPane.OK_OPTION) {
            try {
                submit.run();
                return;
            } catch (Exception ex) {
                Theme.error(this, ex);
                boolean fixable = ex instanceof hms.exception.HmsException
                        || ex instanceof hms.exception.BusinessRuleException || Theme.ruleFromDatabase(ex) != null;
                if (!fixable) {
                    return;
                }
            }
        }
    }

    private final JPanel body = new JPanel(new BorderLayout(0, 16));
    private final JPanel actions = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));

    protected HmsScreen(String title, String subtitle) {
        super(new BorderLayout());
        setBackground(Theme.SURFACE);

        JPanel header = new JPanel(new BorderLayout());
        header.setBackground(Theme.WHITE);
        header.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(0, 0, 1, 0, Theme.BORDER), new EmptyBorder(16, 24, 16, 24)));
        JPanel titles = new JPanel(new GridBagLayout());
        titles.setOpaque(false);
        GridBagConstraints c = new GridBagConstraints();
        c.gridx = 0;
        c.anchor = GridBagConstraints.WEST;
        JLabel t = new JLabel(title);
        t.setFont(Theme.H1);
        t.setForeground(Theme.NAVY);
        t.setBorder(new EmptyBorder(0, 0, 0, 16));        // the last letter is not cut at any screen scale
        titles.add(t, c);
        c.gridy = 1;
        c.insets = new Insets(2, 0, 0, 0);
        JLabel sub = Theme.muted(subtitle);
        sub.setBorder(new EmptyBorder(0, 0, 0, 16));
        titles.add(sub, c);
        header.add(titles, BorderLayout.WEST);
        actions.setOpaque(false);
        header.add(actions, BorderLayout.EAST);

        body.setOpaque(false);
        body.setBorder(new EmptyBorder(20, 24, 20, 24));
        add(header, BorderLayout.NORTH);
        add(body, BorderLayout.CENTER);
    }

    /** Called by the main frame every time this screen becomes visible. */
    public abstract void refreshData();

    protected JPanel body() {
        return body;
    }

    protected void addHeaderAction(JComponent component) {
        actions.add(component);
    }

    /** Runs a short action on the UI thread and shows any error in a dialog. */
    protected void attempt(Action action) {
        try {
            action.run();
        } catch (Exception ex) {
            Theme.error(this, ex);
        }
    }

    /** Runs slow database work in the background, then updates the UI. */
    protected <T> void load(java.util.concurrent.Callable<T> work, java.util.function.Consumer<T> done) {
        new SwingWorker<T, Void>() {
            @Override
            protected T doInBackground() throws Exception {
                return work.call();
            }

            @Override
            protected void done() {
                try {
                    done.accept(get());
                } catch (java.util.concurrent.ExecutionException ex) {
                    Theme.error(HmsScreen.this, ex.getCause());
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                }
            }
        }.execute();
    }

    /** A white card with a title, used to group content. */
    public static JPanel card(String title, Component content) {
        JPanel p = new JPanel(new BorderLayout(0, 10));
        p.setBackground(Theme.WHITE);
        p.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(Theme.BORDER), new EmptyBorder(14, 16, 14, 16)));
        if (title != null) {
            JLabel l = new JLabel(title);
            l.setFont(Theme.H2);
            l.setForeground(Theme.NAVY);
            p.add(l, BorderLayout.NORTH);
        }
        p.add(content, BorderLayout.CENTER);
        return p;
    }
}
