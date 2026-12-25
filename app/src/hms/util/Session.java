package hms.util;

import hms.model.Role;

/** The signed-in user. Filled by the login screen, cleared on log out. */
public final class Session {
    private static int userId = -1;
    private static int personId;
    private static String username;
    private static String displayName;
    private static Role role;
    private static Integer doctorId;
    private static Integer labTechId;
    private static boolean mustChangePassword;

    private Session() {}

    public static void start(int user, int person, String name, String display, Role userRole,
                             Integer doctor, Integer labTech, boolean mustChange) {
        userId = user;
        personId = person;
        username = name;
        displayName = display;
        role = userRole;
        doctorId = doctor;
        labTechId = labTech;
        mustChangePassword = mustChange;
    }

    public static void end() {
        userId = -1;
        personId = 0;
        username = null;
        displayName = null;
        role = null;
        doctorId = null;
        labTechId = null;
        mustChangePassword = false;
    }

    public static boolean isLoggedIn() { return userId >= 0; }
    public static int userId() { return userId; }
    public static int personId() { return personId; }
    public static String username() { return username; }
    public static String displayName() { return displayName; }
    public static Role role() { return role; }
    public static Integer doctorId() { return doctorId; }
    public static Integer labTechId() { return labTechId; }
    /** The password was chosen by somebody else (setup or administrator): no screen opens before it is changed. */
    public static boolean mustChangePassword() { return mustChangePassword; }
    public static void passwordChanged() { mustChangePassword = false; }
    public static boolean is(Role r) { return role == r; }
}
