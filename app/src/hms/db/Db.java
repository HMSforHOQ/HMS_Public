package hms.db;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import javax.swing.table.DefaultTableModel;

import hms.exception.HmsException;
import hms.util.Session;

/**
 * JDBC helper used by every screen and DAO.
 *  - Every statement is a PreparedStatement: user input is never concatenated into SQL.
 *  - Every connection tells MySQL who the HMS user is (@app_user), so the audit triggers can log it.
 *  - {@link #transaction} runs several statements as one unit: all succeed or all are rolled back.
 */
public final class Db {
    private Db() {}

    /** Work done inside a transaction. */
    @FunctionalInterface
    public interface TransactionWork<T> {
        T run(Connection conn) throws SQLException, HmsException;
    }

    public static Connection open() throws SQLException {
        Connection conn = DatabaseConnection.getConnection();
        try (PreparedStatement ps = conn.prepareStatement("SET @app_user = ?")) {
            ps.setString(1, Session.isLoggedIn() ? Session.username() : "system");
            ps.execute();
        }
        return conn;
    }

    public static List<Object[]> query(String sql, Object... params) throws SQLException {
        try (Connection conn = open()) {
            return query(conn, sql, params);
        }
    }

    public static List<Object[]> query(Connection conn, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = prepare(conn, sql, false, params); ResultSet rs = ps.executeQuery()) {
            return readAll(rs);
        }
    }

    /** Runs a query and also returns the column labels as the first element. */
    public static List<Object[]> queryWithHeader(String sql, Object... params) throws SQLException {
        try (Connection conn = open();
             PreparedStatement ps = prepare(conn, sql, false, params);
             ResultSet rs = ps.executeQuery()) {
            ResultSetMetaData meta = rs.getMetaData();
            Object[] header = new Object[meta.getColumnCount()];
            for (int i = 0; i < header.length; i++) {
                header[i] = meta.getColumnLabel(i + 1);
            }
            List<Object[]> rows = readAll(rs);
            rows.add(0, header);
            return rows;
        }
    }

    public static Object scalar(String sql, Object... params) throws SQLException {
        List<Object[]> rows = query(sql, params);
        return rows.isEmpty() ? null : rows.get(0)[0];
    }

    public static Object scalar(Connection conn, String sql, Object... params) throws SQLException {
        List<Object[]> rows = query(conn, sql, params);
        return rows.isEmpty() ? null : rows.get(0)[0];
    }

    public static int count(String sql, Object... params) throws SQLException {
        Object value = scalar(sql, params);
        return value == null ? 0 : ((Number) value).intValue();
    }

    public static int update(String sql, Object... params) throws SQLException {
        try (Connection conn = open()) {
            return update(conn, sql, params);
        }
    }

    public static int update(Connection conn, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = prepare(conn, sql, false, params)) {
            return ps.executeUpdate();
        }
    }

    public static long insert(String sql, Object... params) throws SQLException {
        try (Connection conn = open()) {
            return insert(conn, sql, params);
        }
    }

    public static long insert(Connection conn, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = prepare(conn, sql, true, params)) {
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                return keys.next() ? keys.getLong(1) : -1;
            }
        }
    }

    /** Calls a stored procedure that returns a result set, e.g. "{CALL sp_doctor_schedule(?, ?)}". */
    public static List<Object[]> callWithHeader(String call, Object... params) throws SQLException {
        try (Connection conn = open(); CallableStatement cs = conn.prepareCall(call)) {
            for (int i = 0; i < params.length; i++) {
                cs.setObject(i + 1, params[i]);
            }
            try (ResultSet rs = cs.executeQuery()) {
                ResultSetMetaData meta = rs.getMetaData();
                Object[] header = new Object[meta.getColumnCount()];
                for (int i = 0; i < header.length; i++) {
                    header[i] = meta.getColumnLabel(i + 1);
                }
                List<Object[]> rows = readAll(rs);
                rows.add(0, header);
                return rows;
            }
        }
    }

    /** Runs work in one transaction: commit if it finishes, roll back on any exception. */
    public static <T> T transaction(TransactionWork<T> work) throws SQLException, HmsException {
        try (Connection conn = open()) {
            boolean oldAutoCommit = conn.getAutoCommit();
            conn.setAutoCommit(false);
            try {
                T result = work.run(conn);
                conn.commit();
                return result;
            } catch (SQLException | HmsException | RuntimeException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(oldAutoCommit);
            }
        }
    }

    /** Replaces the rows of a table model with the result of a query. */
    public static void fillModel(DefaultTableModel model, String sql, Object... params) throws SQLException {
        List<Object[]> rows = query(sql, params);
        model.setRowCount(0);
        for (Object[] row : rows) {
            model.addRow(row);
        }
    }

    private static List<Object[]> readAll(ResultSet rs) throws SQLException {
        int columns = rs.getMetaData().getColumnCount();
        List<Object[]> rows = new ArrayList<>();
        while (rs.next()) {
            Object[] row = new Object[columns];
            for (int i = 0; i < columns; i++) {
                row[i] = rs.getObject(i + 1);
            }
            rows.add(row);
        }
        return rows;
    }

    private static PreparedStatement prepare(Connection conn, String sql, boolean keys, Object... params)
            throws SQLException {
        PreparedStatement ps = keys ? conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)
                                    : conn.prepareStatement(sql);
        for (int i = 0; i < params.length; i++) {
            ps.setObject(i + 1, params[i]);
        }
        return ps;
    }
}
