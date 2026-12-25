package hms.model;

import hms.exception.ValidationException;

/** Composite attribute of a patient: who to call in an emergency. */
public final class EmergencyContact {
    private final String name;
    private final String phone;

    public EmergencyContact(String name, String phone) throws ValidationException {
        this.name = name == null || name.isBlank() ? null : name.trim();
        this.phone = phone == null || phone.isBlank() ? null : phone.trim();
        if (this.phone != null && !this.phone.matches("\\d{10,15}")) {
            throw new ValidationException("emgPhone", "Emergency phone must contain 10 to 15 digits.");
        }
        if ((this.name == null) != (this.phone == null)) {
            throw new ValidationException("emgName", "Enter both the emergency contact name and phone, or neither.");
        }
    }

    public String getName() {
        return name;
    }

    public String getPhone() {
        return phone;
    }

    @Override
    public String toString() {
        return name == null ? "-" : name + " (" + phone + ")";
    }
}
