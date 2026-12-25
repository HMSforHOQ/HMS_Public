package hms.dao;

import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;

import hms.db.AuditLogger;
import hms.db.Db;
import hms.exception.AuthenticationException;
import hms.exception.MfaRequiredException;
import hms.exception.ValidationException;
import hms.model.Role;
import hms.util.ErrorLog;
import hms.util.PasswordUtil;
import hms.util.SecretBox;
import hms.util.Session;
import hms.util.Totp;
import hms.util.Validators;

/** Login, lockout and password changes. */
public class UserDao {
    public static final int MAX_FAILED_ATTEMPTS = 5;
    public static final int LOCK_MINUTES = 15;
    private static final String IS_LOCKED = "COALESCE(locked_until > NOW(), FALSE)";

    /**
     * Checks the username and password and starts the session.
     * The role comes from the account itself, so a user cannot pick a role they do not have.
     */
    public void login(String username, char[] password) throws AuthenticationException, SQLException {
        login(username, password, null);
    }

    /**
     * Same as above for accounts with two-step sign-in. Without a code it throws
     * {@link MfaRequiredException} once the password is right, so the form can ask for the code.
     */
    public void login(String username, char[] password, String code) throws AuthenticationException, SQLException {
        if (username == null || username.isBlank() || password.length == 0) {
            throw new AuthenticationException("Enter your username and password.");
        }
        List<Object[]> rows = Db.query(
            "SELECT ua.user_id, ua.person_id, ua.password_hash, ua.role, ua.is_active, " + IS_LOCKED + ", "
          + "       CONCAT(pe.first_name, ' ', pe.last_name), d.doctor_id, lt.labtech_id, ua.mfa_secret, ua.must_change "
          + "FROM user_account ua JOIN person pe ON pe.person_id = ua.person_id "
          + "LEFT JOIN staff s ON s.person_id = pe.person_id "
          + "LEFT JOIN doctor d ON d.staff_id = s.staff_id "
          + "LEFT JOIN lab_technician lt ON lt.staff_id = s.staff_id "
          + "WHERE ua.username = ?", username.trim());
        if (rows.isEmpty()) {
            PasswordUtil.pretendToVerify(password);
            AuditLogger.log("user_account", null, "LOGIN_FAIL", "Unknown username");
            throw wrongPassword();
        }
        Object[] r = rows.get(0);
        int userId = ((Number) r[0]).intValue();
        String stored = (String) r[2];
        boolean right = PasswordUtil.verify(password, stored);
        if (toBool(r[5])) {                                       // the answer must not tell whether the password was right
            AuditLogger.log("user_account", userId, "LOGIN_FAIL", "Tried while locked: " + username.trim());
            throw wrongPassword();
        }
        if (!right) {
            countFailure(userId, "Wrong password for " + username.trim());
            throw wrongPassword();
        }
        if (!toBool(r[4])) {
            AuditLogger.log("user_account", userId, "LOGIN_FAIL", "Disabled account: " + username.trim());
            throw new AuthenticationException("This account is disabled. Contact the administrator.");
        }
        String secret = (String) r[9];
        if (secret != null) {
            if (code == null || code.isBlank()) {
                throw new MfaRequiredException();
            }
            if (!useCode(userId, openSecret(secret, userId), code)) {
                countFailure(userId, "Wrong two-step code for " + username.trim());
                throw new AuthenticationException("The code is wrong or was already used. After " + MAX_FAILED_ATTEMPTS
                        + " wrong attempts the account is locked for " + LOCK_MINUTES + " minutes.");
            }
        }
        Role role = Role.fromDb((String) r[3]);
        Session.start(userId, ((Number) r[1]).intValue(), username.trim(), (String) r[6], role,
                r[7] == null ? null : ((Number) r[7]).intValue(), r[8] == null ? null : ((Number) r[8]).intValue(),
                toBool(r[10]));
        try {
            AuditLogger.log("user_account", userId, "LOGIN", role.label() + " signed in");
            if (PasswordUtil.needsRenewal(stored)) {
                Db.update("UPDATE user_account SET password_hash = ? WHERE user_id = ?", PasswordUtil.hash(password), userId);
                AuditLogger.log("user_account", userId, "UPDATE", "Same password, stored with a stronger hash at sign-in");
            }
            if (secret != null && !SecretBox.isSealed(secret) && SecretBox.hasKey()) {
                Db.update("UPDATE user_account SET mfa_secret = ? WHERE user_id = ?", SecretBox.seal(secret, userId), userId);
            }
            Db.update("UPDATE user_account SET failed_attempts = 0, locked_until = NULL, last_login = NOW() WHERE user_id = ?", userId);
        } catch (SQLException ex) {
            Session.end();                                        // a sign-in that cannot be logged does not happen
            throw ex;
        }
    }

    /** The same text for an unknown username, a wrong password and a locked account. */
    private static AuthenticationException wrongPassword() {
        return new AuthenticationException("Username or password is incorrect. After " + MAX_FAILED_ATTEMPTS
                + " wrong attempts an account is locked for " + LOCK_MINUTES + " minutes.");
    }

    /** Counts a wrong password or code. MySQL sets the columns from left to right, so the last one sees the new count. */
    private static void countFailure(int userId, String logged) throws SQLException {
        Db.update("UPDATE user_account SET failed_attempts = IF(locked_until IS NULL, failed_attempts + 1, 1), "
                + "locked_until = IF(failed_attempts >= ?, NOW() + INTERVAL ? MINUTE, NULL) WHERE user_id = ?",
                MAX_FAILED_ATTEMPTS, LOCK_MINUTES, userId);
        AuditLogger.log("user_account", userId, "LOGIN_FAIL", logged);
    }

    /** Asks a signed-in user for the password again, with the same limit as the sign-in screen. */
    private static void checkOwnPassword(char[] typed, String shown) throws AuthenticationException, SQLException {
        List<Object[]> rows = Db.query("SELECT password_hash, " + IS_LOCKED + " FROM user_account WHERE user_id = ?", Session.userId());
        if (rows.isEmpty()) {
            throw new AuthenticationException("This account no longer exists.");
        }
        if (toBool(rows.get(0)[1])) {
            throw new AuthenticationException("Too many wrong passwords. Try again in " + LOCK_MINUTES + " minutes.");
        }
        if (!PasswordUtil.verify(typed, (String) rows.get(0)[0])) {
            countFailure(Session.userId(), "Wrong password while changing security settings");
            throw new AuthenticationException(shown);
        }
        Db.update("UPDATE user_account SET failed_attempts = 0, locked_until = NULL WHERE user_id = ?", Session.userId());
    }

    private static String openSecret(String stored, int userId) throws AuthenticationException {
        try {
            return SecretBox.open(stored, userId);
        } catch (GeneralSecurityException ex) {
            ErrorLog.write("open the two-step key of user " + userId, ex);
            throw new AuthenticationException("This computer cannot check two-step codes. Ask the administrator to set "
                    + SecretBox.VARIABLE + " to the value the other computers use.");
        }
    }

    /** Accepts a code only once: the time step must be newer than the last one used (checked in one UPDATE). */
    private static boolean useCode(int userId, String secret, String code) throws SQLException {
        long step = Totp.matchingStep(secret, code);
        return step >= 0 && Db.update("UPDATE user_account SET mfa_last_step = ? WHERE user_id = ? AND mfa_last_step < ?",
                step, userId, step) == 1;
    }

    public boolean hasTwoStep() throws SQLException {
        return Db.count("SELECT COUNT(*) FROM user_account WHERE user_id = ? AND mfa_secret IS NOT NULL", Session.userId()) == 1;
    }

    /** Turns two-step sign-in on for the current user, after a first code proves that the app is set up. */
    public void enableTwoStep(String secret, String code) throws AuthenticationException, SQLException {
        long step = Totp.matchingStep(secret, code);
        if (step < 0) {
            throw new AuthenticationException("That code does not match. Check the setup key and the time on your phone.");
        }
        Db.update("UPDATE user_account SET mfa_secret = ?, mfa_last_step = ? WHERE user_id = ?",
                SecretBox.seal(secret, Session.userId()), step, Session.userId());
        AuditLogger.log("user_account", Session.userId(), "MFA_ON", "Two-step sign-in turned on");
    }

    /** Turning it off needs the password again, so an unattended screen is not enough. */
    public void disableTwoStep(char[] password) throws AuthenticationException, SQLException {
        checkOwnPassword(password, "Your password is incorrect.");
        Db.update("UPDATE user_account SET mfa_secret = NULL WHERE user_id = ?", Session.userId());
        AuditLogger.log("user_account", Session.userId(), "MFA_OFF", "Two-step sign-in turned off");
    }

    public void logout() {
        logout("LOGOUT");
    }

    /** @param reason LOGOUT, or TIMEOUT when the session ended because nobody used the computer */
    public void logout(String reason) {
        if (Session.isLoggedIn()) {
            AuditLogger.tryLog("user_account", Session.userId(), reason, null);      // nothing may stop a sign-out
        }
        Session.end();
    }

    public void changePassword(char[] current, char[] fresh, char[] repeat)
            throws AuthenticationException, ValidationException, SQLException {
        checkOwnPassword(current, "Your current password is incorrect.");
        if (!Arrays.equals(fresh, repeat)) {
            throw new ValidationException("Password", "The new passwords do not match.");
        }
        if (Arrays.equals(fresh, current)) {
            throw new ValidationException("Password", "Choose a password that is different from the current one.");
        }
        Validators.password(fresh, Session.username());
        Db.update("UPDATE user_account SET password_hash = ?, must_change = FALSE WHERE user_id = ?",
                PasswordUtil.hash(fresh), Session.userId());
        Session.passwordChanged();
    }

    private static boolean toBool(Object value) {
        return value instanceof Boolean ? (Boolean) value : ((Number) value).intValue() != 0;
    }
}
