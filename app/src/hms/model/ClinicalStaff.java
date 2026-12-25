package hms.model;

/** Superclass of the staff who treat patients: {@link Doctor} and {@link Nurse}. Both hold a license. */
public abstract class ClinicalStaff extends Staff {
    protected final String unit = "Clinical";                // shadows Staff.unit
    private String licenseNumber;

    /** Whether this person may write prescriptions. */
    public abstract boolean canPrescribe();

    @Override
    public String getUnitPath() {
        return super.unit + " / " + unit;
    }

    public String getLicenseNumber() { return licenseNumber; }
    public void setLicenseNumber(String licenseNumber) { this.licenseNumber = licenseNumber; }
}
