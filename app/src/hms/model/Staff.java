package hms.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;

import hms.exception.ValidationException;

/**
 * EERD subtype of Person and supertype of every job role. Between Staff and the roles there is one
 * superclass for every two roles: ClinicalStaff, TechnicalStaff and OfficeStaff.
 * Each team member owns one concrete subclass: Doctor, Nurse, Receptionist,
 * Pharmacist, LabTechnician and Administrator.
 */
public abstract class Staff extends Person {
    protected final String unit = "Staff";                   // shadowed in the three subclasses below
    private int staffId;
    private LocalDate hireDate;
    private BigDecimal salary = BigDecimal.ZERO;
    private String username;
    private boolean active = true;

    protected Staff() {
    }

    /** The role this staff member logs in with. */
    public abstract Role getRole();

    /** What the role does in the hospital (polymorphism: every subclass answers differently). */
    public abstract String getResponsibilities();

    /** Fields of the subclass table, as label/value pairs for display. */
    public abstract String[][] getRoleDetails();

    /** Where the member belongs, e.g. "Staff / Clinical". */
    public abstract String getUnitPath();

    /** True when the name or the summary contains the text (upper and lower case are equal). */
    public boolean matches(String text) {
        String wanted = text == null ? "" : text.trim().toLowerCase();
        return getFullName().toLowerCase().contains(wanted) || getSummary().toLowerCase().contains(wanted);
    }

    @Override
    public String getCategory() {
        return getRole().label();
    }

    @Override
    public String getSummary() {
        return getRole().label() + " - " + getFullName() + " (" + getYearsOfService() + " y service)";
    }

    @Override
    public void validate() throws ValidationException {
        super.validate();
        if (hireDate == null || hireDate.isAfter(LocalDate.now())) {
            throw new ValidationException("hireDate", "Hire date must not be in the future.");
        }
        if (getDateOfBirth() != null && Period.between(getDateOfBirth(), hireDate).getYears() < 18) {
            throw new ValidationException("hireDate", "Staff must be at least 18 years old when hired.");
        }
        if (salary == null || salary.signum() < 0) {
            throw new ValidationException("salary", "Salary cannot be negative.");
        }
    }

    public int getYearsOfService() {
        return hireDate == null ? 0 : Period.between(hireDate, LocalDate.now()).getYears();
    }

    public int getStaffId() { return staffId; }
    public void setStaffId(int staffId) { this.staffId = staffId; }
    public LocalDate getHireDate() { return hireDate; }
    public void setHireDate(LocalDate hireDate) { this.hireDate = hireDate; }
    public BigDecimal getSalary() { return salary; }
    public void setSalary(BigDecimal salary) { this.salary = salary; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
