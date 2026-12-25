package hms.model;

import java.math.BigDecimal;

import hms.exception.ValidationException;

/** EERD subtype of Person: somebody who receives care. */
public class Patient extends Person {
    public static final String[] BLOOD_TYPES = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};

    private int patientId;
    private String bloodType;
    private String insuranceNumber;
    private Address address;
    private EmergencyContact emergencyContact;
    private String roomNumber;
    private BigDecimal balance = BigDecimal.ZERO;

    public Patient() {
    }

    @Override
    public String getCategory() {
        return "Patient";
    }

    @Override
    public String getSummary() {
        return "Patient #" + patientId + " - " + getFullName() + ", " + getAge() + " y"
                + (bloodType == null ? "" : ", " + bloodType);
    }

    @Override
    public void validate() throws ValidationException {
        super.validate();
        if (getPhones().isEmpty()) {
            throw new ValidationException("phone", "At least one phone number is required.");
        }
        if (bloodType != null && !java.util.Arrays.asList(BLOOD_TYPES).contains(bloodType)) {
            throw new ValidationException("bloodType", "Unknown blood type.");
        }
        if (insuranceNumber != null && insuranceNumber.length() > 50) {
            throw new ValidationException("insurance", "Insurance number is too long.");
        }
    }

    public boolean isAdmitted() {
        return roomNumber != null;
    }

    public int getPatientId() { return patientId; }
    public void setPatientId(int patientId) { this.patientId = patientId; }
    public String getBloodType() { return bloodType; }
    public void setBloodType(String bloodType) { this.bloodType = bloodType == null || bloodType.isBlank() ? null : bloodType; }
    public String getInsuranceNumber() { return insuranceNumber; }
    public void setInsuranceNumber(String v) { this.insuranceNumber = v == null || v.isBlank() ? null : v.trim(); }
    public Address getAddress() { return address; }
    public void setAddress(Address address) { this.address = address; }
    public EmergencyContact getEmergencyContact() { return emergencyContact; }
    public void setEmergencyContact(EmergencyContact c) { this.emergencyContact = c; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public BigDecimal getBalance() { return balance; }
    public void setBalance(BigDecimal balance) { this.balance = balance == null ? BigDecimal.ZERO : balance; }
}
