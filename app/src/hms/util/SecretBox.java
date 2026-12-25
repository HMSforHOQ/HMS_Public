package hms.util;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Encrypts the two-step sign-in keys (AES-256-GCM) with a key that is not in the database:
 * the environment variable HMS_SECRET_KEY, which must be the same on every HMS computer.
 * Without the variable a key is stored as it is; it is encrypted at the first sign-in after the variable is set.
 */
public final class SecretBox {
    public static final String VARIABLE = "HMS_SECRET_KEY";
    private static final String PREFIX = "enc1$";
    private static final int IV_BYTES = 12;

    private SecretBox() {}

    public static boolean hasKey() {
        String key = System.getenv(VARIABLE);
        if (key != null && !key.isBlank() && key.trim().length() < 32) {
            throw new IllegalStateException(VARIABLE + " must have at least 32 characters.");
        }
        return key != null && !key.isBlank();
    }

    public static boolean isSealed(String stored) {
        return stored != null && stored.startsWith(PREFIX);
    }

    /** @param owner the account the value belongs to; a value copied to another account cannot be opened */
    public static String seal(String plain, int owner) {
        if (!hasKey()) {
            return plain;
        }
        byte[] iv = new byte[IV_BYTES];
        new SecureRandom().nextBytes(iv);
        try {
            byte[] sealed = cipher(Cipher.ENCRYPT_MODE, iv, owner).doFinal(plain.getBytes(StandardCharsets.UTF_8));
            return PREFIX + Base64.getEncoder().encodeToString(
                    ByteBuffer.allocate(iv.length + sealed.length).put(iv).put(sealed).array());
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("AES-GCM is not available in this JDK.", ex);
        }
    }

    public static String open(String stored, int owner) throws GeneralSecurityException {
        if (!isSealed(stored)) {
            return stored;
        }
        if (!hasKey()) {
            throw new GeneralSecurityException(VARIABLE + " is not set.");
        }
        byte[] all = Base64.getDecoder().decode(stored.substring(PREFIX.length()));
        byte[] iv = java.util.Arrays.copyOf(all, IV_BYTES);
        return new String(cipher(Cipher.DECRYPT_MODE, iv, owner).doFinal(all, IV_BYTES, all.length - IV_BYTES),
                StandardCharsets.UTF_8);
    }

    private static Cipher cipher(int mode, byte[] iv, int owner) throws GeneralSecurityException {
        byte[] key = MessageDigest.getInstance("SHA-256")
                .digest(System.getenv(VARIABLE).trim().getBytes(StandardCharsets.UTF_8));
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(mode, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
        c.updateAAD(("user " + owner).getBytes(StandardCharsets.UTF_8));
        return c;
    }
}
