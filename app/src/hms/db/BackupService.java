package hms.db;

import java.io.BufferedWriter;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.Cipher;
import javax.crypto.CipherOutputStream;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import hms.exception.HmsException;
import hms.exception.ValidationException;
import hms.util.PasswordUtil;

/**
 * Backup and recovery.
 * A backup is a list of SQL statements for every HMS table, encrypted with a password (AES-256-GCM).
 * The encryption also detects a changed or incomplete file, so only a real backup is ever restored.
 * Restore replays it inside ONE transaction: if any row fails, nothing changes. The audit log is never
 * replaced: entries of the backup that are missing are added to it.
 *
 * File: "HMSBAK1\n", salt (16 bytes), rounds (4), nonce (12), encrypted statements.
 */
public final class BackupService {
    /** Parents before children, so a restore never breaks a foreign key. */
    public static final String[] TABLES = {
        "person", "person_phone", "department", "staff", "doctor", "nurse", "receptionist", "pharmacist",
        "lab_technician", "administrator", "room", "patient", "appointment", "medical_record", "attachment",
        "medication", "prescription", "prescription_item", "surgery", "bill", "lab_request",
        "triage_case", "corridor", "user_account", "audit_log"
    };
    public static final String EXTENSION = "hmsbak";
    public static final int MIN_PASSWORD = 12;
    private static final byte[] MAGIC = "HMSBAK1\n".getBytes(StandardCharsets.US_ASCII);
    private static final int HEADER_BYTES = MAGIC.length + 16 + 4 + 12;
    private static final int ROUNDS = 600_000;
    private static final int MAX_ROUNDS = 10_000_000;             // a false file must not keep the program busy for hours
    private static final String RESTORED_AUDIT = "restored_audit_log";
    private static final Pattern ALLOWED = Pattern.compile("(?:DELETE FROM|INSERT INTO) (\\w+)\\b.*"
            + "|SET FOREIGN_KEY_CHECKS = [01]|SET @hms_restore = (?:1|NULL)", Pattern.DOTALL);
    private static final int ROWS_PER_INSERT = 100;
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private BackupService() {}

    /** Writes the backup file and returns the number of rows saved. An older file is replaced only when all went well. */
    public static int backup(File file, char[] password) throws SQLException, IOException, HmsException {
        if (password.length < MIN_PASSWORD) {
            throw new ValidationException("Password", "The backup password must have at least " + MIN_PASSWORD + " characters.");
        }
        int totalRows = 0;
        Path target = file.toPath().toAbsolutePath();
        Path unfinished = target.resolveSibling(target.getFileName() + ".part");
        try {
            try (Connection conn = Db.open(); Writer out = encryptTo(unfinished, password)) {
                out.write("-- HMS backup created " + LocalDateTime.now().format(DATE_TIME) + "\n");
                out.write("SET FOREIGN_KEY_CHECKS = 0;\nSET @hms_restore = 1;\n\n");
                for (String table : TABLES) {
                    totalRows += writeTable(conn, table, out);
                }
                out.write("SET @hms_restore = NULL;\nSET FOREIGN_KEY_CHECKS = 1;\n");
            }
            AuditLogger.log("database", null, "BACKUP", totalRows + " rows saved to " + file.getName());
            Files.move(unfinished, target, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(unfinished);
        }
        return totalRows;
    }

    /** Replaces the HMS data with the content of a backup file, in one transaction. */
    public static int restore(File file, char[] password) throws SQLException, IOException, HmsException {
        List<String> statements = SqlScriptRunner.split(decrypt(file.toPath(), password));
        for (String sql : statements) {
            Matcher m = ALLOWED.matcher(sql);
            if (!m.matches() || m.group(1) != null && !m.group(1).equals(RESTORED_AUDIT)
                    && !Arrays.asList(TABLES).contains(m.group(1))) {
                throw new HmsException("This backup contains a statement that HMS does not write. Nothing was restored.");
            }
        }
        Db.transaction(conn -> {
            try (Statement stmt = conn.createStatement()) {
                stmt.execute("CREATE TEMPORARY TABLE " + RESTORED_AUDIT + " LIKE audit_log");
                SqlScriptRunner.run(conn, statements);
                stmt.execute("INSERT INTO audit_log (table_name, record_id, action, username, details, logged_at) "
                        + "SELECT table_name, record_id, action, username, details, logged_at FROM " + RESTORED_AUDIT + " r "
                        + "WHERE NOT EXISTS (SELECT 1 FROM audit_log a WHERE a.logged_at = r.logged_at AND a.action = r.action "
                        + "AND a.table_name = r.table_name AND a.record_id <=> r.record_id AND a.username <=> r.username "
                        + "AND a.details <=> r.details) ORDER BY log_id");
                stmt.execute("DROP TEMPORARY TABLE " + RESTORED_AUDIT);
                stmt.execute("SET @hms_restore = NULL");
                stmt.execute("SET FOREIGN_KEY_CHECKS = 1");
            }
            return null;
        });
        AuditLogger.tryLog("database", null, "RESTORE", "Restored from " + file.getName());
        return statements.size();
    }

    /** A writer whose text reaches the file encrypted. The file is complete only after close(). */
    public static Writer encryptTo(Path file, char[] password) throws IOException {
        byte[] salt = new byte[16];
        byte[] nonce = new byte[12];
        SecureRandom random = new SecureRandom();
        random.nextBytes(salt);
        random.nextBytes(nonce);
        byte[] header = ByteBuffer.allocate(HEADER_BYTES).put(MAGIC).put(salt).putInt(ROUNDS).put(nonce).array();
        Cipher cipher;
        try {
            cipher = cipher(Cipher.ENCRYPT_MODE, header, password);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("AES-GCM is not available in this JDK.", ex);
        }
        OutputStream out = Files.newOutputStream(file);
        out.write(header);
        return new BufferedWriter(new OutputStreamWriter(new CipherOutputStream(out, cipher), StandardCharsets.UTF_8));
    }

    public static String decrypt(Path file, char[] password) throws IOException, HmsException {
        byte[] all = Files.readAllBytes(file);
        if (all.length < HEADER_BYTES || !Arrays.equals(Arrays.copyOf(all, MAGIC.length), MAGIC)) {
            throw new HmsException("This file is not an encrypted HMS backup. "
                    + "Backups of older versions (.sql) cannot be checked, so HMS does not restore them; see the README.");
        }
        try {
            byte[] plain = cipher(Cipher.DECRYPT_MODE, Arrays.copyOf(all, HEADER_BYTES), password)
                    .doFinal(all, HEADER_BYTES, all.length - HEADER_BYTES);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (GeneralSecurityException ex) {
            throw new HmsException("The password is wrong, or the file was changed or is incomplete. Nothing was restored.");
        }
    }

    private static Cipher cipher(int mode, byte[] header, char[] password) throws GeneralSecurityException {
        ByteBuffer in = ByteBuffer.wrap(header, MAGIC.length, HEADER_BYTES - MAGIC.length);
        byte[] salt = new byte[16];
        byte[] nonce = new byte[12];
        in.get(salt);
        int rounds = in.getInt();
        in.get(nonce);
        if (rounds < 1 || rounds > MAX_ROUNDS) {
            throw new GeneralSecurityException("Unexpected number of rounds.");
        }
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(mode, new SecretKeySpec(PasswordUtil.derive(password, salt, rounds), "AES"), new GCMParameterSpec(128, nonce));
        cipher.updateAAD(header);
        return cipher;
    }

    private static int writeTable(Connection conn, String table, Writer out) throws SQLException, IOException {
        List<String> columns = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(
                // Not "EXTRA NOT LIKE '%GENERATED%'": that also skips every DEFAULT CURRENT_TIMESTAMP column
                // (EXTRA = DEFAULT_GENERATED), so a restore replaced all those dates with today.
                "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() "
                + "AND TABLE_NAME = ? AND GENERATION_EXPRESSION = '' ORDER BY ORDINAL_POSITION")) {
            ps.setString(1, table);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    columns.add(rs.getString(1));
                }
            }
        }
        String into = table;
        if ("audit_log".equals(table)) {
            into = RESTORED_AUDIT;                                // see restore(): the log itself is never emptied
        } else {
            out.write("DELETE FROM " + table + ";\n");
        }
        if (columns.isEmpty()) {
            return 0;
        }
        String columnList = String.join(", ", columns);
        int rows = 0;
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT " + columnList + " FROM " + table)) {
            StringBuilder batch = new StringBuilder();
            int inBatch = 0;
            while (rs.next()) {
                batch.append(inBatch == 0 ? "INSERT INTO " + into + " (" + columnList + ") VALUES\n  (" : ",\n  (");
                for (int i = 1; i <= columns.size(); i++) {
                    if (i > 1) {
                        batch.append(", ");
                    }
                    batch.append(literal(rs.getObject(i)));
                }
                batch.append(')');
                rows++;
                if (++inBatch == ROWS_PER_INSERT) {
                    out.write(batch.append(";\n").toString());
                    batch.setLength(0);
                    inBatch = 0;
                }
            }
            if (inBatch > 0) {
                out.write(batch.append(";\n").toString());
            }
        }
        out.write("\n");
        return rows;
    }

    static String literal(Object value) {
        if (value == null) {
            return "NULL";
        }
        if (value instanceof Boolean) {
            return ((Boolean) value) ? "1" : "0";
        }
        if (value instanceof Number) {
            return value.toString();
        }
        if (value instanceof byte[]) {
            StringBuilder hex = new StringBuilder("X'");
            for (byte b : (byte[]) value) {
                hex.append(String.format("%02X", b));
            }
            return hex.append('\'').toString();
        }
        String text;
        if (value instanceof LocalDateTime) {
            text = ((LocalDateTime) value).format(DATE_TIME);
        } else if (value instanceof java.sql.Timestamp) {
            text = ((java.sql.Timestamp) value).toLocalDateTime().format(DATE_TIME);
        } else if (value instanceof LocalDate || value instanceof LocalTime) {
            text = value.toString();
        } else {
            text = value.toString();
        }
        return "'" + text.replace("\\", "\\\\").replace("'", "''") + "'";
    }
}
