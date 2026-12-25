package hms.model;

import java.util.Arrays;

/**
 * An array of Staff objects that grows when needed and stays sorted by name.
 * One array holds every subclass, so the loops below call the overridden methods polymorphically.
 */
public class StaffRegister {
    private Staff[] items = new Staff[8];
    private int size;

    /** Inserts at the sorted position: later elements are shifted one place to the right. */
    public void add(Staff member) {
        if (size == items.length) {
            items = Arrays.copyOf(items, size * 2);
        }
        int i = size;
        while (i > 0 && items[i - 1].compareTo(member) > 0) {
            items[i] = items[i - 1];
            i--;
        }
        items[i] = member;
        size++;
    }

    /** Removes by staff number: later elements are shifted one place to the left. */
    public boolean remove(int staffId) {
        for (int i = 0; i < size; i++) {
            if (items[i].getStaffId() == staffId) {
                System.arraycopy(items, i + 1, items, i, size - i - 1);
                items[--size] = null;
                return true;
            }
        }
        return false;
    }

    public int size() {
        return size;
    }

    // ---------- overloaded search ----------
    /** @return the member with this staff number, or null */
    public Staff search(int staffId) {
        for (int i = 0; i < size; i++) {
            if (items[i].getStaffId() == staffId) {
                return items[i];
            }
        }
        return null;
    }

    /** Everybody whose name or summary contains the text. */
    public Staff[] search(String text) {
        return search(text, null);
    }

    /** The same, limited to one role (null = every role). */
    public Staff[] search(String text, Role role) {
        Staff[] found = new Staff[size];
        int n = 0;
        for (int i = 0; i < size; i++) {
            if ((role == null || items[i].getRole() == role) && items[i].matches(text)) {
                found[n++] = items[i];
            }
        }
        return Arrays.copyOf(found, n);
    }
}
