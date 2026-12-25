package hms.model;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

import hms.exception.ValidationException;

/**
 * Superclass of everybody stored in the system (EERD supertype "Person").
 * Subclasses: {@link Patient} and {@link Staff}.
 */
public abstract class Person implements Comparable<Person> {
    private int personId;
    private String firstName;
    private String lastName;
    private String email;
    private char gender;
    private LocalDate dateOfBirth;
    private final List<String> phones = new ArrayList<>();   // multi-valued attribute

    protected Person() {
    }

    protected Person(int personId, String firstName, String lastName, char gender, LocalDate dateOfBirth) {
        this.personId = personId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.gender = gender;
        this.dateOfBirth = dateOfBirth;
    }

    /** What kind of person this is, e.g. "Patient" or "Doctor". Each subclass answers differently. */
    public abstract String getCategory();

    /** One line describing the person, used in lists and the directory tree. */
    public abstract String getSummary();

    /** Derived attribute: age is computed, never stored. */
    public int getAge() {
        return dateOfBirth == null ? 0 : Period.between(dateOfBirth, LocalDate.now()).getYears();
    }

    public String getFullName() {
        return firstName + " " + lastName;
    }

    /** Checks the fields shared by every person. Subclasses extend this with their own rules. */
    public void validate() throws ValidationException {
        if (firstName == null || firstName.isBlank() || firstName.length() > 50) {
            throw new ValidationException("firstName", "First name is required (up to 50 characters).");
        }
        if (lastName == null || lastName.isBlank() || lastName.length() > 50) {
            throw new ValidationException("lastName", "Last name is required (up to 50 characters).");
        }
        if (gender != 'M' && gender != 'F') {
            throw new ValidationException("gender", "Choose a gender.");
        }
        if (dateOfBirth == null || dateOfBirth.isAfter(LocalDate.now()) || dateOfBirth.getYear() < 1900) {
            throw new ValidationException("dob", "Date of birth must be between 1900 and today.");
        }
        if (email != null && !email.matches("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$")) {
            throw new ValidationException("email", "Email address is not valid.");
        }
        for (String phone : phones) {
            if (!phone.matches("\\d{10,15}")) {
                throw new ValidationException("phone", "Phone numbers must contain 10 to 15 digits.");
            }
        }
    }

    @Override
    public int compareTo(Person other) {
        int byLast = lastName.compareToIgnoreCase(other.lastName);
        return byLast != 0 ? byLast : firstName.compareToIgnoreCase(other.firstName);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Person)) {
            return false;
        }
        return personId != 0 && personId == ((Person) o).personId;
    }

    @Override
    public int hashCode() {
        return Objects.hash(personId);
    }

    @Override
    public String toString() {
        return getFullName() + " (" + getCategory() + ")";
    }

    // ---------- getters / setters ----------
    public int getPersonId() { return personId; }
    public void setPersonId(int personId) { this.personId = personId; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName == null ? null : firstName.trim(); }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName == null ? null : lastName.trim(); }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email == null || email.isBlank() ? null : email.trim(); }
    public char getGender() { return gender; }
    public void setGender(char gender) { this.gender = gender; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public List<String> getPhones() { return Collections.unmodifiableList(phones); }

    public void addPhone(String phone) {
        if (phone != null && !phone.isBlank() && !phones.contains(phone.trim())) {
            phones.add(phone.trim());
        }
    }

    /** Replaces all phone numbers (used when a form is saved). */
    public void setPhones(List<String> newPhones) {
        phones.clear();
        for (String phone : newPhones) {
            addPhone(phone);
        }
    }

    public String getPrimaryPhone() {
        return phones.isEmpty() ? "" : phones.get(0);
    }
}
