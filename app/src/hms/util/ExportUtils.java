package hms.util;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

import javax.swing.JTable;
import javax.swing.table.TableModel;

import org.json.JSONArray;
import org.json.JSONObject;

import hms.exception.ValidationException;

/** Data import / export: CSV (opens in Excel) and JSON. */
public final class ExportUtils {
    private ExportUtils() {}

    /** Writes the rows the user currently sees (after sorting / filtering) to a UTF-8 CSV file. */
    public static int exportCsv(JTable table, File file) throws IOException {
        TableModel model = table.getModel();
        int rows = 0;
        try (BufferedWriter out = Files.newBufferedWriter(file.toPath(), StandardCharsets.UTF_8)) {
            out.write('﻿');                                  // BOM so Excel shows Arabic correctly
            List<String> header = new ArrayList<>();
            for (int c = 0; c < model.getColumnCount(); c++) {
                header.add(model.getColumnName(c));
            }
            out.write(toCsvLine(header));
            for (int viewRow = 0; viewRow < table.getRowCount(); viewRow++) {
                int row = table.convertRowIndexToModel(viewRow);
                List<String> cells = new ArrayList<>();
                for (int c = 0; c < model.getColumnCount(); c++) {
                    Object value = model.getValueAt(row, c);
                    cells.add(value == null ? "" : value.toString());
                }
                out.write(toCsvLine(cells));
                rows++;
            }
        }
        return rows;
    }

    /** Writes the visible rows as a JSON array of objects (column name = key). */
    public static int exportJson(JTable table, File file) throws IOException {
        TableModel model = table.getModel();
        JSONArray array = new JSONArray();
        for (int viewRow = 0; viewRow < table.getRowCount(); viewRow++) {
            int row = table.convertRowIndexToModel(viewRow);
            JSONObject object = new JSONObject();
            for (int c = 0; c < model.getColumnCount(); c++) {
                Object value = model.getValueAt(row, c);
                object.put(model.getColumnName(c), value == null ? JSONObject.NULL : value.toString());
            }
            array.put(object);
        }
        Files.writeString(file.toPath(), array.toString(2), StandardCharsets.UTF_8);
        return array.length();
    }

    /**
     * Reads a CSV file. The first line must contain the expected columns (in any order).
     * Returns one String[] per data row, ordered like {@code expectedColumns}.
     */
    public static List<String[]> importCsv(File file, String... expectedColumns) throws IOException, ValidationException {
        List<String[]> result = new ArrayList<>();
        try (BufferedReader in = Files.newBufferedReader(file.toPath(), StandardCharsets.UTF_8)) {
            String headerLine = in.readLine();
            if (headerLine == null) {
                throw new ValidationException("The file is empty.");
            }
            List<String> header = parseLine(headerLine.replace("﻿", ""));
            int[] index = new int[expectedColumns.length];
            for (int i = 0; i < expectedColumns.length; i++) {
                index[i] = indexOfIgnoreCase(header, expectedColumns[i]);
                if (index[i] < 0) {
                    throw new ValidationException("Missing column \"" + expectedColumns[i] + "\" in the first line.");
                }
            }
            String line;
            int lineNo = 1;
            while ((line = in.readLine()) != null) {
                lineNo++;
                if (line.isBlank()) {
                    continue;
                }
                List<String> cells = parseLine(line);
                String[] row = new String[expectedColumns.length];
                for (int i = 0; i < index.length; i++) {
                    if (index[i] >= cells.size()) {
                        throw new ValidationException("Line " + lineNo + " has too few columns.");
                    }
                    row[i] = cells.get(index[i]).trim();
                }
                result.add(row);
            }
        }
        return result;
    }

    private static int indexOfIgnoreCase(List<String> list, String wanted) {
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i).trim().equalsIgnoreCase(wanted)) {
                return i;
            }
        }
        return -1;
    }

    static String toCsvLine(List<String> cells) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                sb.append(',');
            }
            String cell = cells.get(i);
            if (cell.matches("^[=+\\-@].*")) {
                cell = "'" + cell;                               // stop spreadsheet formula injection
            }
            if (cell.contains(",") || cell.contains("\"") || cell.contains("\n") || cell.contains("\r")) {
                cell = "\"" + cell.replace("\"", "\"\"") + "\"";
            }
            sb.append(cell);
        }
        return sb.append("\r\n").toString();
    }

    static List<String> parseLine(String line) {
        List<String> cells = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (quoted) {
                if (c == '"' && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else if (c == '"') {
                    quoted = false;
                } else {
                    current.append(c);
                }
            } else if (c == '"') {
                quoted = true;
            } else if (c == ',') {
                cells.add(current.toString());
                current.setLength(0);
            } else {
                current.append(c);
            }
        }
        cells.add(current.toString());
        return cells;
    }
}
