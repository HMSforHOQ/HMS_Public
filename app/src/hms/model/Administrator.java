package hms.model;

public class Administrator extends OfficeStaff {
    private String accessLevel = "Full";

    @Override
    public Role getRole() {
        return Role.ADMINISTRATOR;
    }

    @Override
    public boolean canManageAccounts() {
        return true;
    }

    @Override
    public String getResponsibilities() {
        return "Manages staff accounts, departments, backups, audit logs and data quality.";
    }

    @Override
    public String[][] getRoleDetails() {
        return new String[][] {{"Access level", accessLevel}};
    }

    public String getAccessLevel() { return accessLevel; }
    public void setAccessLevel(String accessLevel) { this.accessLevel = accessLevel; }
}
