package hms.db;

import java.sql.SQLException;

import hms.util.Session;

/** Writes application-level events (login, backup, import, ...) to audit_log. Table changes are logged by triggers. */
public final class AuditLogger {
    private AuditLogger() {}

    /** Fails when the entry cannot be written, so an action that must leave a trace stops. */
    public static void log(String table, Object recordId, String action, String details) throws SQLException {
        Db.update("INSERT INTO audit_log (table_name, record_id, action, username, details) VALUES (?, ?, ?, ?, ?)",
                table, recordId == null ? null : String.valueOf(recordId), action,
                Session.isLoggedIn() ? Session.username() : "system",
                details == null ? null : details.length() > 500 ? details.substring(0, 500) : details);
    }

    /** For actions that are already done: the user continues and the problem goes to the error log. */
    public static void tryLog(String table, Object recordId, String action, String details) {
        try {
            log(table, recordId, action, details);
        } catch (SQLException ex) {
            hms.util.ErrorLog.write("write the audit entry " + action + " " + table + " " + recordId, ex);
        }
    }
}
