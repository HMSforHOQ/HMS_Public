package hms.ui.screens;

import java.awt.BorderLayout;
import java.awt.GridLayout;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import javax.swing.JPanel;

import hms.db.Db;
import hms.ui.HmsScreen;
import hms.ui.Theme;
import hms.ui.components.BarChart;
import hms.ui.components.DataTable;
import hms.ui.components.KpiCard;
import hms.util.Session;

/** Key figures, revenue for the last six months and the next appointments. */
public class DashboardPanel extends HmsScreen {
    private static final long serialVersionUID = 1L;

    private final KpiCard patients = new KpiCard("Patients", "profile");
    private final KpiCard today = new KpiCard("Appointments today", "calendar");
    private final KpiCard beds = new KpiCard("Bed occupancy", "nurse");
    private final KpiCard revenue = new KpiCard("Revenue this month (SAR)", "money");
    private final BarChart chart = new BarChart();
    private final DataTable upcoming = new DataTable("No upcoming appointments",
            "Date & time", "Patient", "Doctor", "Type", "Status");

    /** Data loaded in the background. */
    private static final class Snapshot {
        int patients;
        int newPatients;
        int today;
        int scheduled;
        int occupied;
        int rooms;
        double revenue;
        int pendingBills;
        List<String> months = new ArrayList<>();
        List<Double> monthly = new ArrayList<>();
        List<Object[]> upcoming;
    }

    public DashboardPanel() {
        super("Dashboard", "Hospital overview - " + Theme.TAGLINE);
        JPanel kpis = new JPanel(new GridLayout(1, 4, 16, 0));
        kpis.setOpaque(false);
        kpis.add(patients);
        kpis.add(today);
        kpis.add(beds);
        kpis.add(revenue);

        JPanel lower = new JPanel(new java.awt.GridBagLayout());
        lower.setOpaque(false);
        java.awt.GridBagConstraints c = new java.awt.GridBagConstraints();
        c.fill = java.awt.GridBagConstraints.BOTH;
        c.weighty = 1;
        JPanel revenueCard = card("Revenue - last 6 months (SAR)", chart);
        JPanel nextCard = card("Next appointments", upcoming);
        revenueCard.setPreferredSize(new java.awt.Dimension(1, 1));       // the weights alone share the width
        nextCard.setPreferredSize(new java.awt.Dimension(1, 1));
        c.weightx = 0.36;
        lower.add(revenueCard, c);
        c.weightx = 0.64;
        c.insets = new java.awt.Insets(0, 16, 0, 0);
        lower.add(nextCard, c);

        body().add(kpis, BorderLayout.NORTH);
        body().add(lower, BorderLayout.CENTER);
    }

    @Override
    public void refreshData() {
        Integer doctorId = Session.doctorId();
        load(() -> {
            Snapshot s = new Snapshot();
            s.patients = Db.count("SELECT COUNT(*) FROM patient");
            s.newPatients = Db.count("SELECT COUNT(*) FROM patient WHERE registered_at >= CURDATE() - INTERVAL 30 DAY");
            String mine = doctorId == null ? "" : " AND doctor_id = " + doctorId.intValue();
            s.today = Db.count("SELECT COUNT(*) FROM appointment WHERE DATE(appt_datetime) = CURDATE()" + mine);
            s.scheduled = Db.count("SELECT COUNT(*) FROM appointment WHERE status = 'Scheduled' AND appt_datetime >= NOW()" + mine);
            s.occupied = Db.count("SELECT COUNT(*) FROM patient WHERE room_id IS NOT NULL");
            s.rooms = Db.count("SELECT COALESCE(SUM(capacity), 0) FROM room WHERE type <> 'Operation' AND status <> 'Maintenance'");
            Object rev = Db.scalar("SELECT COALESCE(SUM(total), 0) FROM bill WHERE status = 'Paid' "
                    + "AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')");
            s.revenue = ((Number) rev).doubleValue();
            s.pendingBills = Db.count("SELECT COUNT(*) FROM bill WHERE status = 'Pending'");
            LocalDate first = LocalDate.now().withDayOfMonth(1).minusMonths(5);
            for (int i = 0; i < 6; i++) {
                LocalDate m = first.plusMonths(i);
                s.months.add(m.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
                Object v = Db.scalar("SELECT COALESCE(SUM(total), 0) FROM bill WHERE status = 'Paid' "
                        + "AND paid_at >= ? AND paid_at < ?", m, m.plusMonths(1));
                s.monthly.add(((Number) v).doubleValue());
            }
            s.upcoming = Db.query("SELECT DATE_FORMAT(appt_datetime, '%Y-%m-%d %H:%i'), patient_name, doctor_name, type, status "
                    + "FROM v_doctor_schedule WHERE appt_datetime >= NOW() AND status = 'Scheduled'"
                    + (doctorId == null ? "" : " AND doctor_id = ?")
                    + " ORDER BY appt_datetime LIMIT 15", doctorId == null ? new Object[0] : new Object[] {doctorId});
            return s;
        }, s -> {
            patients.setValue(String.valueOf(s.patients), s.newPatients + " registered in the last 30 days");
            today.setValue(String.valueOf(s.today), s.scheduled + " scheduled ahead" + (doctorId == null ? "" : " for you"));
            int pct = s.rooms == 0 ? 0 : Math.round(100f * s.occupied / s.rooms);
            beds.setValue(pct + "%", s.occupied + " of " + s.rooms + " beds in use");
            revenue.setValue(String.format("%,.0f", s.revenue), s.pendingBills + " bills still pending");
            chart.setData(s.months, s.monthly, "No paid bills in the last 6 months");
            upcoming.setRows(s.upcoming);
        });
    }
}
