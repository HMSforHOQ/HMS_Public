package hms.exception;

/** Checked: a record the user referred to (patient ID, prescription, ...) does not exist. */
public class NotFoundException extends HmsException {
    private static final long serialVersionUID = 1L;

    public NotFoundException(String entity, Object id) {
        super(entity + " " + id + " was not found.");
    }
}
