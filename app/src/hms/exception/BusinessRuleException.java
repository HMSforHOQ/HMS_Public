package hms.exception;

/** Unchecked: an action that is not allowed in the current state (e.g. dispensing a cancelled prescription). */
public class BusinessRuleException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public BusinessRuleException(String message) {
        super(message);
    }
}
