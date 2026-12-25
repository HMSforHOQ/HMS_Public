package hms.model;

import hms.exception.ValidationException;

/** Composite attribute of a patient: street + city + zip code. Immutable value object. */
public final class Address {
    private final String street;
    private final String city;
    private final String zipCode;

    public Address(String street, String city, String zipCode) throws ValidationException {
        this.street = trimToNull(street);
        this.city = trimToNull(city);
        this.zipCode = trimToNull(zipCode);
        if (this.zipCode != null && !this.zipCode.matches("\\d{5}")) {
            throw new ValidationException("zip", "Zip code must be exactly 5 digits.");
        }
    }

    public String getStreet() {
        return street;
    }

    public String getCity() {
        return city;
    }

    public String getZipCode() {
        return zipCode;
    }

    public boolean isEmpty() {
        return street == null && city == null && zipCode == null;
    }

    private static String trimToNull(String value) {
        return value == null || value.trim().isEmpty() ? null : value.trim();
    }

    @Override
    public String toString() {
        StringBuilder sb = new StringBuilder();
        for (String part : new String[] {street, city, zipCode}) {
            if (part != null) {
                if (sb.length() > 0) {
                    sb.append(", ");
                }
                sb.append(part);
            }
        }
        return sb.toString();
    }
}
