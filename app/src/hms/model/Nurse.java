package hms.model;

public class Nurse extends ClinicalStaff {
    public static final String[] SHIFTS = {"Morning", "Evening", "Night"};

    private String shiftType = "Morning";

    @Override
    public Role getRole() {
        return Role.NURSE;
    }

    @Override
    public boolean canPrescribe() {
        return false;
    }

    @Override
    public String getResponsibilities() {
        return "Monitors admitted patients and manages room occupancy during the " + shiftType.toLowerCase() + " shift.";
    }

    @Override
    public String[][] getRoleDetails() {
        return new String[][] {{"Shift", shiftType}, {"License", getLicenseNumber()}};
    }

    public String getShiftType() { return shiftType; }
    public void setShiftType(String shiftType) { this.shiftType = shiftType; }
}
