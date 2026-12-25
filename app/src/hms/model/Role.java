package hms.model;

/** The six user roles. The database value is stored in user_account.role and staff.staff_type. */
public enum Role {
    ADMINISTRATOR("Administrator", "Administrator"),
    DOCTOR("Doctor", "Doctor"),
    NURSE("Nurse", "Nurse"),
    RECEPTIONIST("Receptionist", "Receptionist"),
    PHARMACIST("Pharmacist", "Pharmacist"),
    LAB_TECHNICIAN("LabTechnician", "Lab Technician");

    private final String dbValue;
    private final String label;

    Role(String dbValue, String label) {
        this.dbValue = dbValue;
        this.label = label;
    }

    public String dbValue() {
        return dbValue;
    }

    public String label() {
        return label;
    }

    public static Role fromDb(String value) {
        for (Role role : values()) {
            if (role.dbValue.equalsIgnoreCase(value)) {
                return role;
            }
        }
        throw new IllegalArgumentException("Unknown role: " + value);
    }

    @Override
    public String toString() {
        return label;
    }
}
