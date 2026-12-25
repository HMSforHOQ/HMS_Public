package hms.db;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Runs .sql files the same way MySQL Workbench does, including DELIMITER changes
 * (needed for procedures, functions and triggers), comments and quoted strings.
 */
public final class SqlScriptRunner {
    private SqlScriptRunner() {}

    /** Loads a script that ships with the app (hms/db/sql/...). */
    public static String loadBundled(String name) throws IOException {
        try (InputStream in = SqlScriptRunner.class.getResourceAsStream("sql/" + name)) {
            if (in != null) {
                return new String(in.readAllBytes(), StandardCharsets.UTF_8);
            }
        }
        // Fallback when resources were not copied next to the classes (e.g. running from an IDE).
        for (String base : new String[] {"hms/db/sql/", "app/src/hms/db/sql/", "../hms/db/sql/"}) {
            Path path = Paths.get(base + name);
            if (Files.exists(path)) {
                return Files.readString(path, StandardCharsets.UTF_8);
            }
        }
        throw new IOException("SQL script not found: " + name);
    }

    public static int run(Connection conn, String script) throws SQLException {
        return run(conn, split(script));
    }

    public static int run(Connection conn, List<String> statements) throws SQLException {
        try (Statement stmt = conn.createStatement()) {
            for (String sql : statements) {
                try {
                    stmt.execute(sql);
                } catch (SQLException ex) {
                    String preview = sql.length() > 120 ? sql.substring(0, 120) + "..." : sql;
                    throw new SQLException(ex.getMessage() + "\n  in: " + preview, ex.getSQLState(), ex.getErrorCode(), ex);
                }
            }
        }
        return statements.size();
    }

    /** Splits a script into statements, honouring DELIMITER, quotes and comments. */
    public static List<String> split(String script) {
        List<String> result = new ArrayList<>();
        String delimiter = ";";
        StringBuilder current = new StringBuilder();
        String[] lines = script.replace("\r", "").split("\n", -1);
        boolean inBlockComment = false;

        for (String rawLine : lines) {
            String trimmed = rawLine.trim();
            if (!inBlockComment && current.toString().isBlank() && trimmed.toUpperCase().startsWith("DELIMITER ")) {
                delimiter = trimmed.substring(10).trim();
                continue;
            }
            char quote = 0;
            for (int i = 0; i < rawLine.length(); i++) {
                char c = rawLine.charAt(i);
                if (inBlockComment) {
                    if (c == '*' && i + 1 < rawLine.length() && rawLine.charAt(i + 1) == '/') {
                        inBlockComment = false;
                        i++;
                    }
                    continue;
                }
                if (quote != 0) {
                    current.append(c);
                    if (c == '\\' && i + 1 < rawLine.length()) {
                        current.append(rawLine.charAt(++i));
                    } else if (c == quote) {
                        quote = 0;
                    }
                    continue;
                }
                if (c == '\'' || c == '"' || c == '`') {
                    quote = c;
                    current.append(c);
                    continue;
                }
                if (c == '-' && i + 1 < rawLine.length() && rawLine.charAt(i + 1) == '-') {
                    break;                                   // line comment
                }
                if (c == '#') {
                    break;
                }
                if (c == '/' && i + 1 < rawLine.length() && rawLine.charAt(i + 1) == '*') {
                    inBlockComment = true;
                    i++;
                    continue;
                }
                if (rawLine.startsWith(delimiter, i)) {
                    String sql = current.toString().trim();
                    if (!sql.isEmpty()) {
                        result.add(sql);
                    }
                    current.setLength(0);
                    i += delimiter.length() - 1;
                    continue;
                }
                current.append(c);
            }
            current.append('\n');
        }
        String tail = current.toString().trim();
        if (!tail.isEmpty()) {
            result.add(tail);
        }
        return result;
    }
}
