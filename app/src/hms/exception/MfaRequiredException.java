package hms.exception;

/** The password was right; the account also needs the 6-digit code of its authenticator app. */
public class MfaRequiredException extends AuthenticationException {
    private static final long serialVersionUID = 1L;

    public MfaRequiredException() {
        super("Enter the 6-digit code from your authenticator app.");
    }
}
