package hms.util;

import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/**
 * Salted PBKDF2 password hashing (built into the JDK, no extra jar needed).
 * Stored format: pbkdf2$&lt;iterations&gt;$&lt;base64 salt&gt;$&lt;base64 hash&gt;
 */
public final class PasswordUtil {
    private static final String PREFIX = "pbkdf2";
    private static final String ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final int ITERATIONS = 600_000;           // OWASP Password Storage Cheat Sheet
    private static final int SALT_BYTES = 16;
    private static final int KEY_BITS = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordUtil() {}

    public static String hash(char[] password) {
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);
        byte[] hash = derive(password, salt, ITERATIONS);
        Base64.Encoder b64 = Base64.getEncoder();
        return PREFIX + "$" + ITERATIONS + "$" + b64.encodeToString(salt) + "$" + b64.encodeToString(hash);
    }

    /** True for a stored value that is weaker than a new one would be: plain text or fewer rounds. */
    public static boolean needsRenewal(String stored) {
        return !isHashed(stored) || !stored.startsWith(PREFIX + "$" + ITERATIONS + "$");
    }

    /** Takes as long as checking a real password, so the time does not reveal which usernames exist. */
    public static void pretendToVerify(char[] password) {
        derive(password, new byte[SALT_BYTES], ITERATIONS);
    }

    public static boolean isHashed(String stored) {
        return stored != null && stored.startsWith(PREFIX + "$");
    }

    /**
     * Checks a password against a stored value. Legacy plain-text values (from older
     * seed scripts) are still accepted so they can be upgraded to a hash on first login.
     */
    public static boolean verify(char[] password, String stored) {
        if (stored == null) {
            return false;
        }
        if (!isHashed(stored)) {
            return MessageDigest.isEqual(new String(password).getBytes(), stored.getBytes());
        }
        String[] parts = stored.split("\\$");
        if (parts.length != 4) {
            return false;
        }
        try {
            int iterations = Integer.parseInt(parts[1]);
            byte[] salt = Base64.getDecoder().decode(parts[2]);
            byte[] expected = Base64.getDecoder().decode(parts[3]);
            return MessageDigest.isEqual(expected, derive(password, salt, iterations));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    /** A 256-bit key from a password; also used to encrypt backup files. */
    public static byte[] derive(char[] password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(password, salt, iterations, KEY_BITS);
        try {
            return SecretKeyFactory.getInstance(ALGORITHM).generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("PBKDF2 is not available in this JDK.", ex);
        } finally {
            spec.clearPassword();
        }
    }
}
