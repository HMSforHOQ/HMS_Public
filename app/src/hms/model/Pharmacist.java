package hms.model;

public class Pharmacist extends TechnicalStaff {
    private String licenseNumber;

    @Override
    public Role getRole() {
        return Role.PHARMACIST;
    }

    @Override
    public String getHandledRequests() {
        return "Prescriptions";
    }

    @Override
    public String getResponsibilities() {
        return "Dispenses prescriptions and keeps the medication stock above its reorder level.";
    }

    @Override
    public String[][] getRoleDetails() {
        return new String[][] {{"License", licenseNumber}};
    }

    public String getLicenseNumber() { return licenseNumber; }
    public void setLicenseNumber(String licenseNumber) { this.licenseNumber = licenseNumber; }
}
