package hms.dao;

import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import hms.db.AuditLogger;
import hms.db.Db;
import hms.ds.HeapPriorityQueue;
import hms.ds.LinkedStack;
import hms.exception.BusinessRuleException;

/**
 * Emergency triage. The waiting patients are kept in a heap ordered by level (1 = most urgent)
 * and then by arrival time, so the next patient is always at the root.
 */
public class TriageDao {
    public static final String[] LEVELS =
        {"1 - Resuscitation", "2 - Emergent", "3 - Urgent", "4 - Less urgent", "5 - Non-urgent"};

    /** One waiting patient. */
    public record Case(int id, int patientId, String patient, int level, String complaint, LocalDateTime arrived) {}

    private static final Comparator<Case> URGENT_FIRST =
        Comparator.comparingInt(Case::level).thenComparing(Case::arrived).thenComparingInt(Case::id);

    private final LinkedStack<Integer> called = new LinkedStack<>();

    private HeapPriorityQueue<Case, Case> waiting() throws SQLException {
        HeapPriorityQueue<Case, Case> queue = new HeapPriorityQueue<>(URGENT_FIRST);
        for (Object[] r : Db.query("SELECT t.triage_id, t.patient_id, fn_full_name(p.person_id), t.level, t.complaint, t.arrived_at "
                + "FROM triage_case t JOIN patient p ON p.patient_id = t.patient_id WHERE t.status = 'Waiting'")) {
            LocalDateTime arrived = r[5] instanceof java.sql.Timestamp ts ? ts.toLocalDateTime() : (LocalDateTime) r[5];
            Case c = new Case(((Number) r[0]).intValue(), ((Number) r[1]).intValue(), (String) r[2],
                    ((Number) r[3]).intValue(), (String) r[4], arrived);
            queue.insert(c, c);
        }
        return queue;
    }

    /** The waiting patients in the order they will be called. */
    public List<Case> inOrder() throws SQLException {
        HeapPriorityQueue<Case, Case> queue = waiting();
        List<Case> list = new ArrayList<>();
        while (!queue.isEmpty()) {
            list.add(queue.removeMin().value());
        }
        return list;
    }

    public void add(int patientId, int level, String complaint) throws SQLException {
        if (Db.count("SELECT COUNT(*) FROM triage_case WHERE patient_id = ? AND status = 'Waiting'", patientId) > 0) {
            throw new BusinessRuleException("This patient is already waiting.");
        }
        long id = Db.insert("INSERT INTO triage_case (patient_id, level, complaint) VALUES (?, ?, ?)", patientId, level, complaint);
        AuditLogger.tryLog("triage_case", id, "INSERT", "Patient " + patientId + " at level " + level);
    }

    public void changeLevel(int id, int level) throws SQLException {
        change(id, "level = " + level, "Level changed to " + level);
    }

    public void markLeft(int id) throws SQLException {
        change(id, "status = 'Left'", "Left before being called");
    }

    private void change(int id, String assignment, String logged) throws SQLException {
        if (Db.update("UPDATE triage_case SET " + assignment + " WHERE triage_id = ? AND status = 'Waiting'", id) == 0) {
            throw new BusinessRuleException("This patient is no longer waiting.");
        }
        AuditLogger.tryLog("triage_case", id, "UPDATE", logged);
    }

    /** Calls the most urgent patient. If another nurse called them first, the next one is tried. */
    public Case callNext() throws SQLException {
        HeapPriorityQueue<Case, Case> queue = waiting();
        while (!queue.isEmpty()) {
            Case next = queue.removeMin().value();
            if (Db.update("UPDATE triage_case SET status = 'Called', called_at = NOW() "
                    + "WHERE triage_id = ? AND status = 'Waiting'", next.id()) == 1) {
                called.push(next.id());
                AuditLogger.tryLog("triage_case", next.id(), "UPDATE", "Called " + next.patient());
                return next;
            }
        }
        throw new BusinessRuleException("Nobody is waiting.");
    }

    /** Puts the last patient called from this screen back in the queue, at their original arrival time. */
    public void undoCall() throws SQLException {
        if (called.isEmpty()) {
            throw new BusinessRuleException("There is no call to undo.");
        }
        int id = called.pop();
        int changed = Db.update("UPDATE triage_case t SET t.status = 'Waiting', t.called_at = NULL "
                + "WHERE t.triage_id = ? AND t.status = 'Called'", id);
        if (changed == 0) {
            throw new BusinessRuleException("This call can no longer be undone.");
        }
        AuditLogger.tryLog("triage_case", id, "UPDATE", "Call undone, waiting again");
    }
}
