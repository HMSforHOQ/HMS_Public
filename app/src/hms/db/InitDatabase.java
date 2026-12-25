package hms.db;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import hms.util.PasswordUtil;

/**
 * Creates the HMS database objects and loads the sample data.
 *
 *   java -cp "out;lib/*" hms.db.InitDatabase           create missing objects, seed an empty database
 *   java -cp "out;lib/*" hms.db.InitDatabase --reset   drop everything first (all data is lost)
 */
public final class InitDatabase {

    /** Demo accounts: person_id, username, initial password, role. The first sign-in asks for a new password. */
    private static final Object[][] ACCOUNTS = {
        {11, "dr_ahmed",   "doctor123",    "Doctor"},
        {12, "dr_sara",    "doctor123",    "Doctor"},
        {13, "dr_khalid",  "doctor123",    "Doctor"},
        {14, "dr_maha",    "doctor123",    "Doctor"},
        {15, "nurse_huda", "nurse123",     "Nurse"},
        {16, "nurse_majed","nurse123",     "Nurse"},
        {17, "reception",  "reception123", "Receptionist"},
        {18, "pharmacist", "pharma123",    "Pharmacist"},
        {19, "lab_tech",   "lab123",       "LabTechnician"},
        {20, "admin",      "admin123",     "Administrator"}
    };

    private InitDatabase() {}

    public static void main(String[] args) {
        boolean reset = args.length > 0 && "--reset".equals(args[0]);
        try {
            String result = initialize(reset);
            System.out.println(result);
        } catch (Exception ex) {
            System.out.println("Database initialization failed: " + ex.getMessage());
            ex.printStackTrace();
            System.exit(1);
        }
    }

    /** True when the HMS tables exist. */
    public static boolean isInitialized() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             ResultSet rs = conn.getMetaData().getTables(conn.getCatalog(), null, "user_account", null)) {
            return rs.next();
        }
    }

    public static String initialize(boolean reset) throws Exception {
        try (Connection conn = DatabaseConnection.getConnection(); Statement stmt = conn.createStatement()) {
            stmt.execute("SET @app_user = 'setup'");
            if (reset) {
                SqlScriptRunner.run(conn, SqlScriptRunner.loadBundled("00_drop.sql"));
            }
            int statements = SqlScriptRunner.run(conn, SqlScriptRunner.loadBundled("01_schema.sql"));
            upgradeOlderDatabase(conn, stmt);
            statements += SqlScriptRunner.run(conn, SqlScriptRunner.loadBundled("02_routines.sql"));

            boolean seeded = false;
            try (ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM person")) {
                rs.next();
                if (rs.getInt(1) == 0) {
                    statements += SqlScriptRunner.run(conn, SqlScriptRunner.loadBundled("03_seed.sql"));
                    createAccounts(conn);
                    seeded = true;
                }
            }
            try (ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM corridor")) {
                rs.next();
                if (rs.getInt(1) == 0) {
                    statements += SqlScriptRunner.run(conn, SqlScriptRunner.loadBundled("04_map.sql"));
                }
            }
            return "Database ready: " + statements + " statements executed"
                    + (seeded ? ", sample data and demo accounts loaded." : ", existing data kept.");
        }
    }

    /** CREATE TABLE IF NOT EXISTS does not change a table that is already there, so new columns are added here. */
    private static void upgradeOlderDatabase(Connection conn, Statement stmt) throws SQLException {
        if (!hasColumn(conn, "mfa_secret")) {
            stmt.execute("ALTER TABLE user_account ADD COLUMN mfa_secret VARCHAR(255) NULL, "
                    + "ADD COLUMN mfa_last_step BIGINT NOT NULL DEFAULT 0");
        }
        if (!hasColumn(conn, "must_change")) {
            stmt.execute("ALTER TABLE user_account MODIFY COLUMN mfa_secret VARCHAR(255) NULL, "
                    + "ADD COLUMN locked_until DATETIME NULL, ADD COLUMN must_change BOOLEAN NOT NULL DEFAULT FALSE");
            try (PreparedStatement find = conn.prepareStatement("SELECT password_hash FROM user_account WHERE username = ?");
                 PreparedStatement mark = conn.prepareStatement("UPDATE user_account SET must_change = TRUE WHERE username = ?")) {
                for (Object[] account : ACCOUNTS) {              // demo passwords that nobody changed
                    find.setString(1, (String) account[1]);
                    try (ResultSet rs = find.executeQuery()) {
                        if (rs.next() && PasswordUtil.verify(((String) account[2]).toCharArray(), rs.getString(1))) {
                            mark.setString(1, (String) account[1]);
                            mark.executeUpdate();
                        }
                    }
                }
            }
        }
    }

    private static boolean hasColumn(Connection conn, String column) throws SQLException {
        try (ResultSet rs = conn.getMetaData().getColumns(conn.getCatalog(), null, "user_account", column)) {
            return rs.next();
        }
    }

    private static void createAccounts(Connection conn) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO user_account (person_id, username, password_hash, role, must_change) VALUES (?, ?, ?, ?, TRUE)")) {
            for (Object[] account : ACCOUNTS) {
                ps.setInt(1, (Integer) account[0]);
                ps.setString(2, (String) account[1]);
                ps.setString(3, PasswordUtil.hash(((String) account[2]).toCharArray()));
                ps.setString(4, (String) account[3]);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }
}
