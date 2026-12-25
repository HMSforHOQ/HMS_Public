package hms.model;

/** Superclass of the staff who work on requests from doctors: {@link Pharmacist} and {@link LabTechnician}. */
public abstract class TechnicalStaff extends Staff {
    protected final String unit = "Technical";               // shadows Staff.unit

    /** The kind of request this person completes, e.g. "Prescriptions". */
    public abstract String getHandledRequests();

    @Override
    public String getUnitPath() {
        return super.unit + " / " + unit;
    }
}
