package hms.dao;

import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.Locale;

import hms.db.Db;
import hms.ds.AvlTreeMap;

/** A doctor's scheduled appointments ordered by time, used to suggest the next free slot. */
public class DoctorCalendar {
    private static final int MINUTES = 30;
    private static final LocalTime OPENS = LocalTime.of(8, 0);
    private static final LocalTime LAST_SLOT = LocalTime.of(15, 30);

    private final AvlTreeMap<LocalDateTime, Boolean> booked = new AvlTreeMap<>();
    private final String days;

    /** @param days the working days, e.g. "Sun-Tue-Thu"; empty means every day */
    public DoctorCalendar(String days) {
        this.days = days == null ? "" : days;
    }

    /** Cancelled appointments count too: the UNIQUE (doctor, time) rule still blocks their exact time. */
    public static DoctorCalendar load(int doctorId) throws SQLException {
        DoctorCalendar c = new DoctorCalendar((String) Db.scalar("SELECT available_days FROM doctor WHERE doctor_id = ?", doctorId));
        for (Object[] r : Db.query("SELECT appt_datetime FROM appointment WHERE doctor_id = ? "
                + "AND appt_datetime >= CURDATE()", doctorId)) {
            c.book(r[0] instanceof java.sql.Timestamp ts ? ts.toLocalDateTime() : (LocalDateTime) r[0]);
        }
        return c;
    }

    public void book(LocalDateTime when) {
        booked.put(when, true);
    }

    /** Free when the appointments just before and just after are at least 30 minutes away. */
    public boolean isFree(LocalDateTime when) {
        LocalDateTime before = booked.floorKey(when);
        LocalDateTime after = booked.ceilingKey(when);
        return (before == null || !before.isAfter(when.minusMinutes(MINUTES)))
            && (after == null || !after.isBefore(when.plusMinutes(MINUTES)));
    }

    /** First free slot after the given time within the next 60 days, or null. */
    public LocalDateTime nextFree(LocalDateTime from) {
        for (LocalDate day = from.toLocalDate(); day.isBefore(from.toLocalDate().plusDays(60)); day = day.plusDays(1)) {
            if (!worksOn(day)) {
                continue;
            }
            for (LocalTime t = OPENS; !t.isAfter(LAST_SLOT); t = t.plusMinutes(MINUTES)) {
                LocalDateTime slot = day.atTime(t);
                if (slot.isAfter(from) && isFree(slot)) {
                    return slot;
                }
            }
        }
        return null;
    }

    private boolean worksOn(LocalDate day) {
        return days.isBlank() || days.contains(day.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
    }
}
