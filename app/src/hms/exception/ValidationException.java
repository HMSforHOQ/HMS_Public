package hms.exception;

/** Checked: user input that breaks a rule (empty field, bad phone, date in the past, ...). */
public class ValidationException extends HmsException {
    private static final long serialVersionUID = 1L;
    private final String field;

    public ValidationException(String field, String message) {
        super(message);
        this.field = field;
    }

    public ValidationException(String message) {
        this(null, message);
    }

    /** The form field that caused the problem, or null. */
    public String getField() {
        return field;
    }
}
