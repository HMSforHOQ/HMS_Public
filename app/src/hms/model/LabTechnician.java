package hms.model;

public class LabTechnician extends TechnicalStaff {
    private int labTechId;
    private String labSection;

    @Override
    public Role getRole() {
        return Role.LAB_TECHNICIAN;
    }

    @Override
    public String getHandledRequests() {
        return "Lab tests";
    }

    @Override
    public String getResponsibilities() {
        return "Processes lab requests in the " + labSection + " section and records the results.";
    }

    @Override
    public String[][] getRoleDetails() {
        return new String[][] {{"Lab section", labSection}};
    }

    public int getLabTechId() { return labTechId; }
    public void setLabTechId(int labTechId) { this.labTechId = labTechId; }
    public String getLabSection() { return labSection; }
    public void setLabSection(String labSection) { this.labSection = labSection; }
}
