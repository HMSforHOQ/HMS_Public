package hms.exception;

/** Base checked exception of the application: the caller must handle it or declare it with throws. */
public class HmsException extends Exception {
    private static final long serialVersionUID = 1L;

    public HmsException(String message) {
        super(message);
    }

    public HmsException(String message, Throwable cause) {
        super(message, cause);
    }
}
