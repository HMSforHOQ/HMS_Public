package hms.model;

/** Superclass of the staff who run the hospital's office work: {@link Receptionist} and {@link Administrator}. */
public abstract class OfficeStaff extends Staff {
    protected final String unit = "Office";                  // shadows Staff.unit

    /** Whether this person may open and close staff accounts. */
    public abstract boolean canManageAccounts();

    @Override
    public String getUnitPath() {
        return super.unit + " / " + unit;
    }
}
