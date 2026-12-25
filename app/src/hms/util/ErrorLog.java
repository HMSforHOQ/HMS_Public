package hms.util;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.logging.FileHandler;
import java.util.logging.Level;
import java.util.logging.Logger;
import java.util.logging.SimpleFormatter;

/**
 * Technical details of errors, kept on this computer in [user folder]/.hms.
 * The user only sees a short message, because database texts reveal how the system is built.
 */
public final class ErrorLog {
    public static final Path FOLDER = Path.of(System.getProperty("user.home"), ".hms");
    private static final Logger LOG = Logger.getLogger("hms");

    static {
        LOG.setUseParentHandlers(false);
        try {
            Files.createDirectories(FOLDER);
            FileHandler file = new FileHandler(FOLDER.resolve("hms-%g.log").toString(), 1_000_000, 3, true);
            file.setFormatter(new SimpleFormatter());
            file.setEncoding("UTF-8");
            LOG.addHandler(file);
        } catch (IOException ex) {
            LOG.setUseParentHandlers(true);             // no file: at least the console
        }
    }

    private ErrorLog() {}

    public static void write(String action, Throwable ex) {
        LOG.log(Level.WARNING, action, ex);
    }
}
