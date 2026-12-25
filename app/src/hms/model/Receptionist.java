package hms.model;

public class Receptionist extends OfficeStaff {
    private String deskNumber;

    @Override
    public Role getRole() {
        return Role.RECEPTIONIST;
    }

    @Override
    public boolean canManageAccounts() {
        return false;
    }

    @Override
    public String getResponsibilities() {
        return "Registers patients, books appointments and issues bills at desk " + deskNumber + ".";
    }

    @Override
    public String[][] getRoleDetails() {
        return new String[][] {{"Desk", deskNumber}};
    }

    public String getDeskNumber() { return deskNumber; }
    public void setDeskNumber(String deskNumber) { this.deskNumber = deskNumber; }
}
