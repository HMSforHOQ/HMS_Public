import java.io.File;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import javax.swing.SwingUtilities;

import hms.dao.DoctorCalendar;
import hms.dao.HospitalMap;
import hms.dao.PatientDao;
import hms.dao.QueryCatalog;
import hms.dao.StaffDao;
import hms.dao.TriageDao;
import hms.dao.UserDao;
import hms.db.BackupService;
import hms.db.DatabaseConnection;
import hms.db.Db;
import hms.db.InitDatabase;
import hms.db.SqlScriptRunner;
import hms.exception.AuthenticationException;
import hms.exception.BusinessRuleException;
import hms.exception.DataAccessException;
import hms.exception.HmsException;
import hms.exception.MfaRequiredException;
import hms.exception.ValidationException;
import hms.model.Address;
import hms.model.Doctor;
import hms.model.EmergencyContact;
import hms.model.Nurse;
import hms.model.Patient;
import hms.model.Role;
import hms.model.Staff;
import hms.ui.HmsScreen;
import hms.ui.Screen;
import hms.ui.Theme;
import hms.util.HtmlNotes;
import hms.util.MediaUtils;
import hms.util.PasswordUtil;
import hms.util.SecretBox;
import hms.util.Session;
import hms.util.Totp;

/**
 * End-to-end test of the HMS data layer and screens against a real MySQL database.
 * Run with test.ps1 (see the README). Every check prints PASS or FAIL.
 */
public class AppTest {
    static int pass, fail;

    static void check(String name, boolean ok) {
        if (ok) pass++; else fail++;
        System.out.println((ok ? "PASS " : "FAIL ") + name);
    }

    interface Body { void run() throws Exception; }

    static void expect(String name, Class<? extends Throwable> type, Body body) {
        try {
            body.run();
            check(name + " (no exception)", false);
        } catch (Throwable t) {
            boolean ok = type.isInstance(t);
            if (!ok) t.printStackTrace();
            check(name + " -> " + t.getClass().getSimpleName() + ": " + t.getMessage(), ok);
        }
    }

    static final char[] OWN = "lamp-River-42".toCharArray();

    static String signInError(String user, String password) throws SQLException {
        try {
            new UserDao().login(user, password.toCharArray());
            return "signed in";
        } catch (AuthenticationException ex) {
            return ex.getMessage();
        }
    }

    /** What the program reads when a file with this name and content is attached. */
    static byte[] attach(String name, String content) throws Exception {
        java.nio.file.Path file = java.nio.file.Files.createTempDirectory("hms").resolve(name);
        java.nio.file.Files.writeString(file, content);
        try {
            return MediaUtils.readAttachment(file.toFile());
        } finally {
            java.nio.file.Files.delete(file);
            java.nio.file.Files.delete(file.getParent());
        }
    }

    static void write(File file, char[] password, String script) throws Exception {
        try (java.io.Writer out = BackupService.encryptTo(file.toPath(), password)) {
            out.write(script);
        }
    }

    public static void main(String[] args) throws Exception {
        // This test DROPS every HMS table first. Never point it at a real database.
        if (!"yes".equals(System.getenv("HMS_TEST_ALLOW_RESET"))) {
            System.out.println("Refusing to run: this test wipes the database in DATABASE_URL.\n"
                    + "Use a throw-away local database and set HMS_TEST_ALLOW_RESET=yes.");
            System.exit(2);
        }
        System.out.println(InitDatabase.initialize(true));
        System.out.println(InitDatabase.initialize(false));
        check("person rows = 20 after second init", Db.count("SELECT COUNT(*) FROM person") == 20);
        check("10 accounts", Db.count("SELECT COUNT(*) FROM user_account") == 10);
        check("bill total computed", new BigDecimal("575.00").compareTo((BigDecimal) Db.scalar("SELECT total FROM bill WHERE bill_id=1")) == 0);
        check("split handles DELIMITER", SqlScriptRunner.split("DELIMITER $$\nCREATE x BEGIN a; b; END$$\nDELIMITER ;\nSELECT ';' ;").size() == 2);

        // ---- login ----
        UserDao users = new UserDao();
        expect("wrong password", AuthenticationException.class, () -> users.login("admin", "nope".toCharArray()));
        expect("injection username", AuthenticationException.class, () -> users.login("' OR '1'='1", "x".toCharArray()));
        check("failed attempt counted", Db.count("SELECT failed_attempts FROM user_account WHERE username='admin'") == 1);
        users.login("admin", "admin123".toCharArray());
        check("admin session role", Session.role() == Role.ADMINISTRATOR);
        check("failed attempts reset", Db.count("SELECT failed_attempts FROM user_account WHERE username='admin'") == 0);
        users.logout();
        for (int i = 0; i < 5; i++) {
            try { users.login("lab_tech", "bad".toCharArray()); } catch (AuthenticationException e) { /* expected */ }
        }
        expect("locked after 5 failures", AuthenticationException.class, () -> users.login("lab_tech", "lab123".toCharArray()));
        check("unknown, wrong and locked give the same answer", signInError("nobody", "x").equals(signInError("lab_tech", "lab123"))
                && signInError("nobody", "x").equals(signInError("pharmacist", "x")));
        Db.update("UPDATE user_account SET locked_until = NOW() - INTERVAL 1 MINUTE WHERE username = 'lab_tech'");
        signInError("lab_tech", "bad");
        check("after the lock the count starts again", Db.count("SELECT failed_attempts FROM user_account WHERE username='lab_tech'") == 1);
        users.login("lab_tech", "lab123".toCharArray());
        check("the lock ends by itself", Session.role() == Role.LAB_TECHNICIAN);
        check("a demo password must be changed", Session.mustChangePassword());
        expect("common password refused", ValidationException.class, () -> users.changePassword("lab123".toCharArray(),
                "P@ssw0rd1".toCharArray(), "P@ssw0rd1".toCharArray()));
        expect("same password refused", ValidationException.class, () -> users.changePassword("lab123".toCharArray(),
                "lab123".toCharArray(), "lab123".toCharArray()));
        users.changePassword("lab123".toCharArray(), OWN, OWN);
        check("own password accepted", !Session.mustChangePassword()
                && Db.count("SELECT COUNT(*) FROM user_account WHERE must_change AND username='lab_tech'") == 0);
        for (int i = 0; i < 5; i++) {
            try { users.changePassword("bad".toCharArray(), OWN, OWN); } catch (AuthenticationException e) { /* expected */ }
        }
        expect("password change is limited to 5 attempts", AuthenticationException.class,
                () -> users.changePassword(OWN, "lamp-River-42-tea".toCharArray(), "lamp-River-42-tea".toCharArray()));
        users.logout();
        Db.update("UPDATE user_account SET must_change = 1, locked_until = NULL WHERE username = 'lab_tech'");
        byte[] salt = new byte[16];
        java.util.Base64.Encoder b64 = java.util.Base64.getEncoder();
        Db.update("UPDATE user_account SET password_hash = ? WHERE username = 'lab_tech'", "pbkdf2$120000$" + b64.encodeToString(salt)
                + "$" + b64.encodeToString(PasswordUtil.derive(OWN, salt, 120_000)));
        users.login("lab_tech", OWN);
        check("an older hash is renewed at sign-in", ((String) Db.scalar(
                "SELECT password_hash FROM user_account WHERE username='lab_tech'")).startsWith("pbkdf2$600000$"));
        users.logout();
        users.login("lab_tech", OWN);
        users.logout();
        users.login("dr_ahmed", "doctor123".toCharArray());
        check("doctor id in session", Session.doctorId() != null && Session.doctorId() == 1);
        users.logout();

        // ---- hierarchy ----
        StaffDao staffDao = new StaffDao();
        List<Staff> staff = staffDao.findAll();
        check("10 staff loaded", staff.size() == 10);
        check("4 Doctor objects", staff.stream().filter(s -> s instanceof Doctor).count() == 4);
        check("2 Nurse objects", staff.stream().filter(s -> s instanceof Nurse).count() == 2);
        check("each role present", staff.stream().map(m -> m.getRole()).distinct().count() == Role.values().length);
        Doctor ahmed = (Doctor) staff.stream().filter(s -> "Ahmed".equals(s.getFirstName())).findFirst().get();
        check("polymorphic summary", ahmed.getSummary().startsWith("Dr. Ahmed"));
        check("doctor department", "Cardiology".equals(ahmed.getDepartmentName()));

        users.login("admin", "admin123".toCharArray());
        Nurse n = (Nurse) StaffDao.create(Role.NURSE);
        n.setFirstName("Test"); n.setLastName("Nurse"); n.setGender('F');
        n.setDateOfBirth(LocalDate.of(1995, 1, 1)); n.setHireDate(LocalDate.now()); n.setSalary(new BigDecimal("9000"));
        n.addPhone("0551112222"); n.setShiftType("Night");
        int nightBefore = Db.count("SELECT COUNT(*) FROM nurse WHERE shift_type='Night'");
        staffDao.insert(n, "nurse_test", "Passw0rd!".toCharArray());
        check("new nurse saved in transaction", Db.count("SELECT COUNT(*) FROM nurse WHERE shift_type='Night'") == nightBefore + 1);
        users.logout();
        users.login("nurse_test", "Passw0rd!".toCharArray());
        check("new nurse can sign in", Session.role() == Role.NURSE);
        users.logout();
        users.login("admin", "admin123".toCharArray());
        expect("duplicate username rolls back", SQLException.class, () -> {
            Nurse m = (Nurse) StaffDao.create(Role.NURSE);
            m.setFirstName("Dup"); m.setLastName("User"); m.setGender('M');
            m.setDateOfBirth(LocalDate.of(1990, 1, 1)); m.setHireDate(LocalDate.now()); m.setSalary(BigDecimal.ONE);
            staffDao.insert(m, "nurse_test", "Passw0rd!".toCharArray());
        });
        check("no orphan person after rollback", Db.count("SELECT COUNT(*) FROM person WHERE first_name='Dup'") == 0);
        expect("under-age staff", ValidationException.class, () -> {
            Nurse m = (Nurse) StaffDao.create(Role.NURSE);
            m.setFirstName("Kid"); m.setLastName("X"); m.setGender('M');
            m.setDateOfBirth(LocalDate.now().minusYears(10)); m.setHireDate(LocalDate.now()); m.setSalary(BigDecimal.ONE);
            m.validate();
        });

        // ---- patients ----
        PatientDao patients = new PatientDao();
        Patient p = new Patient();
        p.setFirstName("Sami"); p.setLastName("Test"); p.setGender('M'); p.setDateOfBirth(LocalDate.of(2000, 5, 5));
        p.addPhone("0559998888"); p.addPhone("0138887777"); p.setBloodType("O+");
        p.setAddress(new Address("King Fahd Rd", "Dammam", "32241"));
        p.setEmergencyContact(new EmergencyContact("Ali Test", "0551231231"));
        int id = patients.register(p);
        Patient loaded = patients.findById(id);
        check("registered via procedure", loaded.getFullName().equals("Sami Test"));
        check("two phones (multi-valued)", loaded.getPhones().size() == 2);
        check("composite address", "Dammam".equals(loaded.getAddress().getCity()));
        check("search by phone", patients.search("0559998888").size() == 1);
        check("audit has admin user", Db.count("SELECT COUNT(*) FROM audit_log WHERE table_name='patient' AND username='admin'") >= 1);
        expect("bad zip", ValidationException.class, () -> new Address("x", "y", "12"));
        expect("emergency name without phone", ValidationException.class, () -> new EmergencyContact("A", ""));
        loaded.setLastName("Tested");
        patients.update(loaded);
        check("update", patients.findById(id).getLastName().equals("Tested"));

        // ---- queries ----
        for (QueryCatalog.NamedQuery q : QueryCatalog.QUERIES) {
            try {
                List<Object[]> rows = Db.queryWithHeader(q.sql());
                check(q.title() + " (" + (rows.size() - 1) + " rows)", rows.size() > 1);
            } catch (SQLException ex) {
                check(q.title() + " " + ex.getMessage(), false);
            }
        }
        for (QueryCatalog.NamedQuery q : QueryCatalog.QUALITY_RULES) {
            check("rule: " + q.title() + " = " + Db.count("SELECT COUNT(*) FROM (" + q.sql() + ") t"), true);
        }
        check("procedure revenue", Db.callWithHeader("CALL sp_monthly_revenue(" + LocalDate.now().getYear() + ")").size() >= 1);
        check("procedure schedule", Db.callWithHeader("CALL sp_doctor_schedule(1, CURDATE() + INTERVAL 1 DAY)").size() >= 2);

        for (QueryCatalog.NamedQuery q : QueryCatalog.SECURITY_RULES) {
            check("security rule: " + q.title() + " = " + Db.count("SELECT COUNT(*) FROM (" + q.sql() + ") t"), true);
        }
        check("failed sign-ins are reported", Db.count("SELECT COUNT(*) FROM (" + QueryCatalog.SECURITY_RULES.get(1).sql() + ") t") == 1);

        // ---- two-step sign-in (CYS 313) ----
        // brand: every text colour can be read on the background it is used on (media/brand/BRAND.md)
        java.awt.Color[][] text = {{Theme.TEXT, Theme.WHITE}, {Theme.MUTED, Theme.SURFACE}, {Theme.TEAL_DARK, Theme.TEAL_TINT},
            {Theme.WARNING_DARK, Theme.WARNING_TINT}, {Theme.DANGER_DARK, Theme.DANGER_TINT}, {Theme.NAVY, Theme.TEAL},
            {Theme.WHITE, Theme.DANGER_DARK}, {Theme.GRAY, Theme.NAVY_LIGHT}, {Theme.NAV_TEXT, Theme.NAVY}};
        boolean readable = true;
        for (java.awt.Color[] pair : text) {
            readable &= Theme.contrast(pair[0], pair[1]) >= 4.5;
        }
        check("brand text colours have a contrast of 4.5 or more", readable);
        javax.swing.JTable html = Theme.table(Theme.readOnlyModel("Name"));
        ((javax.swing.table.DefaultTableModel) html.getModel()).addRow(new Object[] {"<html><img src='http://127.0.0.1/x'>"});
        javax.swing.JComponent cell = (javax.swing.JComponent) html.prepareRenderer(html.getCellRenderer(0, 0), 0, 0);
        check("table cells show HTML from the database as plain text", cell.getClientProperty("html") == null);
        String secret = Totp.newSecret();
        expect("wrong code cannot enable two-step", AuthenticationException.class, () -> users.enableTwoStep(secret, "abc"));
        users.enableTwoStep(secret, Totp.code(secret, Totp.currentStep()));
        String storedKey = (String) Db.scalar("SELECT mfa_secret FROM user_account WHERE username='admin'");
        check("two-step key is encrypted in the database", SecretBox.isSealed(storedKey) && !storedKey.contains(secret));
        expect("the key does not work for another account", java.security.GeneralSecurityException.class,
                () -> SecretBox.open(storedKey, 9999));
        Db.update("UPDATE user_account SET mfa_secret = ? WHERE username = 'admin'", secret);      // as an older version stored it
        check("two-step on", users.hasTwoStep());
        users.logout();
        char[] adminPass = "admin123".toCharArray();
        expect("password alone is not enough", MfaRequiredException.class, () -> users.login("admin", adminPass));
        check("not signed in without the code", !Session.isLoggedIn());
        expect("wrong password never asks for a code", AuthenticationException.class, () -> {
            try { users.login("admin", "bad".toCharArray()); }
            catch (MfaRequiredException e) { throw new IllegalStateException("revealed that the password was right"); }
        });
        expect("used code is refused", AuthenticationException.class,
                () -> users.login("admin", adminPass, Totp.code(secret, Totp.currentStep() - 1)));
        check("both failures counted", Db.count("SELECT failed_attempts FROM user_account WHERE username='admin'") == 2);
        Db.update("UPDATE user_account SET mfa_last_step = 0 WHERE username = 'admin'");
        String good = Totp.code(secret, Totp.currentStep());
        users.login("admin", adminPass, good);
        check("password and code sign in", Session.role() == Role.ADMINISTRATOR);
        check("an older two-step key is encrypted at sign-in", SecretBox.isSealed(
                (String) Db.scalar("SELECT mfa_secret FROM user_account WHERE username='admin'")));
        expect("same code twice", AuthenticationException.class, () -> users.login("admin", adminPass, good));
        expect("turning off needs the password", AuthenticationException.class, () -> users.disableTwoStep("x".toCharArray()));
        users.disableTwoStep(adminPass);
        check("two-step off", !users.hasTwoStep());

        // ---- files, notes, connection, audit log ----
        expect("a program named .pdf is refused", ValidationException.class, () -> attach("x.pdf", "MZ program"));
        expect("a .bat file is refused", ValidationException.class, () -> attach("x.bat", "%PDF-1.7"));
        check("a real PDF is accepted", attach("x.PDF", "%PDF-1.7").length == 8);
        check("a stored program is not opened", MediaUtils.typeOf("MZ program".getBytes()) == null
                && MediaUtils.typeOf(new byte[0]) == null);
        String dirty = "<html><head><style>p{background:url(http://a.b/1)}</style></head><body><p style=\"color:red;background:url(http://a.b/2)\">"
                + "<b>Fever</b> 5 &lt; 6 <font color=\"#ff0000\" size=\"5\">high</font><img src='http://a.b/3'><a href='http://a.b/4'>link</a>"
                + "<script>alert(1)</script><span onclick='x' style='font-size:18pt'>big</span></p></body></html>";
        String cleaned = HtmlNotes.clean(dirty);
        check("notes keep formatting: " + cleaned.replace("\n", " "), cleaned.contains("<b>Fever</b>") && cleaned.contains("&lt; 6")
                && cleaned.contains("color: red") | cleaned.contains("color:red") && cleaned.contains("#ff0000")
                && cleaned.contains("font-size:18pt") && cleaned.contains("link"));
        check("notes lose links, pictures and scripts", !cleaned.matches("(?s).*(http|url|img|href|script|alert|onclick).*"));
        check("cleaning twice changes nothing", HtmlNotes.clean(cleaned).equals(cleaned));
        String remote = "jdbc:mysql://db.example.com:3306/hms?connectTimeout=10000";
        check("a remote server must prove its identity", "VERIFY_IDENTITY".equals(
                DatabaseConnection.tls(remote, null).getProperty("sslMode")));
        check("a name that only starts like localhost is remote", "VERIFY_IDENTITY".equals(
                DatabaseConnection.tls("jdbc:mysql://localhost.evil.com/hms", null).getProperty("sslMode")));
        check("this computer needs no certificate", "PREFERRED".equals(
                DatabaseConnection.tls("jdbc:mysql://localhost:3306/hms", null).getProperty("sslMode")));
        expect("a missing certificate file stops the connection", SQLException.class, () -> DatabaseConnection.tls(remote, "no-such.pem"));
        expect("audit entries cannot be changed", SQLException.class, () -> Db.update("UPDATE audit_log SET username = 'x'"));
        expect("audit entries cannot be deleted", SQLException.class, () -> Db.update("DELETE FROM audit_log"));
        try {
            Db.count("SELECT COUNT(*) FROM no_such_table");
        } catch (SQLException ex) {
            check("database details stay out of messages", !DataAccessException.friendly(ex).contains("no_such_table"));
        }

        // ---- triage, map, calendar ----
        TriageDao triage = new TriageDao();
        List<TriageDao.Case> order = triage.inOrder();
        check("triage order: level, then arrival", order.stream().map(TriageDao.Case::level).toList().equals(List.of(2, 3, 3, 4, 5))
                && order.get(1).patientId() == 5);
        expect("patient cannot wait twice", BusinessRuleException.class, () -> triage.add(6, 1, "again"));
        expect("database also refuses", SQLException.class,
                () -> Db.update("INSERT INTO triage_case (patient_id, level, complaint) VALUES (6, 1, 'x')"));
        check("most urgent called first", triage.callNext().patientId() == 6);
        triage.undoCall();
        check("undo puts the patient back in front", triage.inOrder().get(0).patientId() == 6);
        triage.changeLevel(order.get(4).id(), 1);
        check("new level moves the patient to the front", triage.callNext().patientId() == 9);
        triage.markLeft(order.get(3).id());
        check("three still waiting", triage.inOrder().size() == 3);
        HospitalMap map = new HospitalMap();
        check("every room is on the map", Db.query("SELECT room_number FROM room").stream().allMatch(r -> map.places().contains(r[0])));
        check("shortest route Emergency - C-304", map.route("Emergency", "C-304").length() == 99);
        check("nearest free room is A-102", "A-102".equals(map.nearestFreeRoom("Emergency").end()));
        java.time.LocalDateTime slot = DoctorCalendar.load(1).nextFree(java.time.LocalDateTime.now());
        Db.insert("INSERT INTO appointment (patient_id, doctor_id, appt_datetime) VALUES (1, 1, ?)", java.sql.Timestamp.valueOf(slot));
        check("suggested slot can be booked, then a later one is suggested",
                DoctorCalendar.load(1).nextFree(java.time.LocalDateTime.now()).isAfter(slot));

        // ---- backup / restore ----
        Object oldestBill = Db.scalar("SELECT MIN(bill_date) FROM bill");
        Object oldestAudit = Db.scalar("SELECT CAST(MIN(logged_at) AS CHAR) FROM audit_log");
        File f = File.createTempFile("hms", ".hmsbak");
        char[] key = "blue-kettle-77-train".toCharArray();
        expect("short backup password", ValidationException.class, () -> BackupService.backup(f, "short".toCharArray()));
        int saved = BackupService.backup(f, key);
        byte[] raw = java.nio.file.Files.readAllBytes(f.toPath());
        String visible = new String(raw, java.nio.charset.StandardCharsets.ISO_8859_1);
        check("backup is unreadable without the password", !visible.contains("INSERT") && !visible.contains("Ahmed"));
        expect("wrong backup password", HmsException.class, () -> BackupService.restore(f, "blue-kettle-78-train".toCharArray()));
        int persons = Db.count("SELECT COUNT(*) FROM person");
        int audits = Db.count("SELECT COUNT(*) FROM audit_log");
        int pendingBefore = Db.count("SELECT COUNT(*) FROM bill WHERE status='Pending'");
        Db.update("DELETE FROM bill WHERE status = 'Pending'");
        Db.update("UPDATE medication SET stock_quantity = 0");
        BackupService.restore(f, key);
        check("backup rows " + saved, saved > 100);
        check("pending bills restored", Db.count("SELECT COUNT(*) FROM bill WHERE status='Pending'") == pendingBefore && pendingBefore > 0);
        check("stock restored", Db.count("SELECT COUNT(*) FROM medication WHERE stock_quantity = 0") == 0);
        check("persons same", Db.count("SELECT COUNT(*) FROM person") == persons);
        check("weak entity keys kept", Db.count("SELECT COUNT(*) FROM medical_record WHERE patient_id=1 AND record_no=2") == 1);
        check("generated total recomputed", Db.count("SELECT COUNT(*) FROM bill WHERE total <> ROUND(amount*1.15,2)") == 0);
        check("dates with a default survive a restore", oldestBill.equals(Db.scalar("SELECT MIN(bill_date) FROM bill"))
                && oldestAudit.equals(Db.scalar("SELECT CAST(MIN(logged_at) AS CHAR) FROM audit_log")));
        check("triage and map restored", Db.count("SELECT COUNT(*) FROM triage_case") == 5 && Db.count("SELECT COUNT(*) FROM corridor") == 24);
        check("audit kept (+restore entries)", Db.count("SELECT COUNT(*) FROM audit_log") >= audits);
        int entries = Db.count("SELECT COUNT(*) FROM audit_log");
        BackupService.restore(f, key);
        check("a second restore adds no old audit entries", Db.count("SELECT COUNT(*) FROM audit_log") == entries + 1);
        String script = BackupService.decrypt(f.toPath(), key);
        int before = Db.count("SELECT COUNT(*) FROM person");
        raw[raw.length / 2] ^= 1;
        java.nio.file.Files.write(f.toPath(), raw);
        expect("changed backup", HmsException.class, () -> BackupService.restore(f, key));
        java.nio.file.Files.writeString(f.toPath(), script);
        expect("unencrypted backup", HmsException.class, () -> BackupService.restore(f, key));
        write(f, key, script + "DROP TABLE bill;");
        expect("foreign statement in a backup", HmsException.class, () -> BackupService.restore(f, key));
        write(f, key, script.replace("INSERT INTO room (", "INSERT INTO room (no_such_column, "));
        expect("broken backup", SQLException.class, () -> BackupService.restore(f, key));
        check("failed restore rolled back", Db.count("SELECT COUNT(*) FROM person") == before && Db.count("SELECT COUNT(*) FROM room") == 12);
        f.delete();

        // ---- database made by an older version ----
        Db.update("ALTER TABLE user_account DROP COLUMN mfa_secret, DROP COLUMN mfa_last_step, DROP COLUMN locked_until, "
                + "DROP COLUMN must_change");
        Db.update("DELETE FROM corridor");
        InitDatabase.initialize(false);
        users.logout();
        users.login("admin", "admin123".toCharArray());
        check("unchanged demo passwords are found, own ones are left alone", Session.mustChangePassword()
                && Db.count("SELECT COUNT(*) FROM user_account WHERE must_change AND username IN ('lab_tech', 'nurse_test')") == 0);
        check("setup upgrades an older database", !users.hasTwoStep() && Db.count("SELECT COUNT(*) FROM corridor") == 24);

        // ---- every screen builds and loads for every role ----
        String[][] accounts = {{"admin", "admin123"}, {"dr_ahmed", "doctor123"}, {"nurse_huda", "nurse123"},
            {"reception", "reception123"}, {"pharmacist", "pharma123"}};
        users.logout();
        Db.update("UPDATE user_account SET failed_attempts = 0");
        for (String[] a : accounts) {
            users.login(a[0], a[1].toCharArray());
            for (Screen s : Screen.forRole(Session.role())) {
                AtomicInteger ok = new AtomicInteger();
                SwingUtilities.invokeAndWait(() -> {
                    try {
                        HmsScreen screen = s.create();
                        screen.refreshData();
                        ok.set(1);
                    } catch (Throwable t) {
                        t.printStackTrace();
                    }
                });
                Thread.sleep(400);
                SwingUtilities.invokeAndWait(() -> { });
                check("screen " + s + " for " + a[0], ok.get() == 1);
            }
            check(a[0] + " cannot open Admin unless admin", Screen.ADMIN.allows(Session.role()) == "admin".equals(a[0]));
            users.logout();
        }
        Thread.sleep(1500);
        System.out.println("\n" + pass + " passed, " + fail + " failed");
        System.exit(fail == 0 ? 0 : 1);
    }
}
