package hms.util;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;

import hms.exception.ValidationException;

/** Input checks shared by every form. Each method throws a checked ValidationException naming the field. */
public final class Validators {
    private Validators() {}

    public static String required(String value, String field, int maxLength) throws ValidationException {
        String text = value == null ? "" : value.trim();
        if (text.isEmpty()) {
            throw new ValidationException(field, field + " is required.");
        }
        if (text.length() > maxLength) {
            throw new ValidationException(field, field + " must be at most " + maxLength + " characters.");
        }
        return text;
    }

    public static String optional(String value, int maxLength, String field) throws ValidationException {
        String text = value == null ? "" : value.trim();
        if (text.length() > maxLength) {
            throw new ValidationException(field, field + " must be at most " + maxLength + " characters.");
        }
        return text.isEmpty() ? null : text;
    }

    public static String phone(String value, String field) throws ValidationException {
        String text = required(value, field, 15);
        if (!text.matches("\\d{10,15}")) {
            throw new ValidationException(field, field + " must contain 10 to 15 digits.");
        }
        return text;
    }

    public static String email(String value) throws ValidationException {
        String text = optional(value, 100, "Email");
        if (text != null && !text.matches("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$")) {
            throw new ValidationException("Email", "Email address is not valid.");
        }
        return text;
    }

    public static LocalDate date(String value, String field) throws ValidationException {
        try {
            return LocalDate.parse(required(value, field, 10));
        } catch (DateTimeParseException ex) {
            throw new ValidationException(field, field + " must look like 2026-12-31.");
        }
    }

    public static LocalDate birthDate(String value) throws ValidationException {
        LocalDate dob = date(value, "Date of birth");
        if (dob.isAfter(LocalDate.now()) || dob.getYear() < 1900) {
            throw new ValidationException("Date of birth", "Date of birth must be between 1900 and today.");
        }
        return dob;
    }

    public static LocalDateTime futureDateTime(String date, String time) throws ValidationException {
        LocalDate day = date(date, "Date");
        LocalTime clock;
        try {
            clock = LocalTime.parse(required(time, "Time", 5));
        } catch (DateTimeParseException ex) {
            throw new ValidationException("Time", "Time must look like 09:30.");
        }
        LocalDateTime when = LocalDateTime.of(day, clock);
        if (when.isBefore(LocalDateTime.now())) {
            throw new ValidationException("Date", "Appointments cannot be in the past.");
        }
        if (clock.isBefore(LocalTime.of(8, 0)) || clock.isAfter(LocalTime.of(20, 0))) {
            throw new ValidationException("Time", "Clinic hours are 08:00 to 20:00.");
        }
        return when;
    }

    public static BigDecimal money(String value, String field, boolean allowZero) throws ValidationException {
        String text = required(value, field, 12);
        if (!text.matches("\\d{1,9}(\\.\\d{1,2})?")) {
            throw new ValidationException(field, field + " must be a number with up to 2 decimals.");
        }
        BigDecimal amount = new BigDecimal(text);
        if (!allowZero && amount.signum() == 0) {
            throw new ValidationException(field, field + " must be greater than zero.");
        }
        return amount;
    }

    public static int intRange(String value, String field, int min, int max) throws ValidationException {
        String text = required(value, field, 9);
        try {
            int number = Integer.parseInt(text);
            if (number < min || number > max) {
                throw new ValidationException(field, field + " must be between " + min + " and " + max + ".");
            }
            return number;
        } catch (NumberFormatException ex) {
            throw new ValidationException(field, field + " must be a whole number.");
        }
    }

    public static BigDecimal decimalRange(String value, String field, double min, double max) throws ValidationException {
        String text = optional(value, 8, field);
        if (text == null) {
            return null;
        }
        try {
            BigDecimal number = new BigDecimal(text);
            if (number.doubleValue() < min || number.doubleValue() > max) {
                throw new ValidationException(field, field + " must be between " + min + " and " + max + ".");
            }
            return number;
        } catch (NumberFormatException ex) {
            throw new ValidationException(field, field + " must be a number.");
        }
    }

    /** Words that people use as a password, usually with a number or a sign after them. */
    private static final java.util.Set<String> COMMON = java.util.Set.of((
        "password passwort passcode pass secret letmein welcome login signin access admin administrator root user guest test tester "
      + "demo default changeme temp hello iloveyou love lovely sunshine princess prince dragon monkey shadow master superman batman "
      + "football baseball soccer hockey basketball michael jennifer jordan daniel ashley charlie thomas robert andrew jessica "
      + "qwerty qwertyuiop qwertyui asdfgh asdfghjkl asdf zxcvbn zxcvbnm qazwsx qazwsxedc azerty abc abcd abcde abcdef abcdefg "
      + "abcdefgh computer internet samsung google facebook whatsapp android iphone apple windows microsoft starwars pokemon "
      + "summer winter spring autumn january february march april june july august september october november december "
      + "sunday monday tuesday wednesday thursday friday saturday saudi arabia saudiarabia riyadh jeddah dammam makkah khobar "
      + "mohammed mohammad muhammad ahmed ali fatima sara khalid abdullah bismillah allah hospital clinic health doctor nurse "
      + "reception receptionist pharma pharmacy pharmacist lab laboratory patient medical hms freedom whatever trustno killer "
      + "cheese flower cookie chocolate banana orange silver golden diamond mustang ferrari mercedes toyota liverpool barcelona "
      + "chelsea arsenal realmadrid alhilal alnassr alittihad alahli q1w2e3r4 1q2w3e4r 1q2w3e4r5t 1qaz2wsx zaq12wsx a1b2c3d4").split(" "));

    /**
     * Password policy for new passwords: at least 8 characters with letters and digits, and not a common password.
     * "Doctor2026!" and "P@ssw0rd1" count as common, because only the word in the middle is compared.
     */
    public static void password(char[] password, String username) throws ValidationException {
        String text = new String(password);
        if (text.length() < 8 || !text.matches(".*[A-Za-z].*") || !text.matches(".*\\d.*")) {
            throw new ValidationException("Password", "Password must be at least 8 characters with letters and digits.");
        }
        String lower = text.toLowerCase(java.util.Locale.ROOT);
        String word = lower.replaceAll("^[^a-z@$]+|[^a-z]+$", "")
                .replace('0', 'o').replace('1', 'i').replace('3', 'e').replace('4', 'a').replace('5', 's').replace('7', 't')
                .replace('@', 'a').replace('$', 's').replace('!', 'i');
        boolean ownName = username != null && username.trim().length() >= 3
                && lower.contains(username.trim().toLowerCase(java.util.Locale.ROOT));
        if (COMMON.contains(lower) || COMMON.contains(word) || ownName || lower.chars().distinct().count() < 5) {
            throw new ValidationException("Password", "This password is easy to guess. Do not use your username or a common word "
                    + "with a number. Three or four unrelated words and a number are strong and easy to remember.");
        }
    }
}
