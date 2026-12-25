package hms.model;

import hms.exception.ValidationException;

public class Doctor extends ClinicalStaff {
    private int doctorId;
    private int departmentId;
    private String departmentName;
    private Integer supervisorId;
    private String specialization;
    private String availableDays;

    @Override
    public Role getRole() {
        return Role.DOCTOR;
    }

    @Override
    public boolean canPrescribe() {
        return true;
    }

    @Override
    public String getResponsibilities() {
        return "Examines patients, writes medical records and prescriptions, requests lab tests and performs surgery.";
    }

    @Override
    public String[][] getRoleDetails() {
        return new String[][] {
            {"Specialization", specialization},
            {"Department", departmentName},
            {"License", getLicenseNumber()},
            {"Available days", availableDays}
        };
    }

    @Override
    public String getSummary() {
        return "Dr. " + getFullName() + " - " + (specialization == null ? "Doctor" : specialization);
    }

    @Override
    public void validate() throws ValidationException {
        super.validate();
        if (getLicenseNumber() == null || getLicenseNumber().isBlank()) {
            throw new ValidationException("license", "A doctor needs a license number.");
        }
        if (departmentId <= 0) {
            throw new ValidationException("department", "A doctor must belong to a department.");
        }
    }

    public int getDoctorId() { return doctorId; }
    public void setDoctorId(int doctorId) { this.doctorId = doctorId; }
    public int getDepartmentId() { return departmentId; }
    public void setDepartmentId(int departmentId) { this.departmentId = departmentId; }
    public String getDepartmentName() { return departmentName; }
    public void setDepartmentName(String departmentName) { this.departmentName = departmentName; }
    public Integer getSupervisorId() { return supervisorId; }
    public void setSupervisorId(Integer supervisorId) { this.supervisorId = supervisorId; }
    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }
    public String getAvailableDays() { return availableDays; }
    public void setAvailableDays(String availableDays) { this.availableDays = availableDays; }
}
