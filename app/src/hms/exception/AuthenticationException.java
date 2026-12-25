package hms.exception;

/** Checked: wrong username/password, inactive or locked account. */
public class AuthenticationException extends HmsException {
    private static final long serialVersionUID = 1L;

    public AuthenticationException(String message) {
        super(message);
    }
}
