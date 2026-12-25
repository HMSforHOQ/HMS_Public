package hms.exception;

import java.sql.SQLException;

/**
 * Unchecked: the database could not be reached or rejected a statement.
 * Wraps SQLException and turns MySQL error codes into messages a user can act on.
 */
public class DataAccessException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public DataAccessException(String action, SQLException cause) {
        super("Could not " + action + ": " + friendly(cause), cause);
    }

    public static String friendly(SQLException ex) {
        switch (ex.getErrorCode()) {
            case 1062: return "this value already exists (duplicate entry).";
            case 1451: return "this record is still used by other records.";
            case 1452: return "a referenced record does not exist.";
            case 3819: return "a value is outside the allowed range (" + constraintName(ex) + ").";
            case 1644: return ex.getMessage();                      // SIGNAL from a trigger / procedure
            case 1406: return "a value is too long for its field.";
            case hms.db.DatabaseConnection.SETUP_ERROR: return ex.getMessage();
            case 0:    return "the database server is not reachable. Check your connection.";
            case 1045: return "the database refused the user name or password in DATABASE_URL.";
            case 1044: case 1142: case 1143: case 1227: case 1370:
                return "the database account in DATABASE_URL is not allowed to do this.";
            // Other texts describe tables and statements, so they only go to the error log.
            default:   return "the database refused the request (error " + ex.getErrorCode() + "). "
                    + "The details are in " + hms.util.ErrorLog.FOLDER + ".";
        }
    }

    private static String constraintName(SQLException ex) {
        String msg = ex.getMessage();
        int start = msg.indexOf('\'');
        int end = msg.indexOf('\'', start + 1);
        return start >= 0 && end > start ? msg.substring(start + 1, end) : "check constraint";
    }
}
