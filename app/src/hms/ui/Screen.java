package hms.ui;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.function.Supplier;

import hms.model.Role;
import hms.ui.screens.AdminPanel;
import hms.ui.screens.BillingPanel;
import hms.ui.screens.DashboardPanel;
import hms.ui.screens.DoctorPanel;
import hms.ui.screens.LabPanel;
import hms.ui.screens.NursePanel;
import hms.ui.screens.PharmacyPanel;
import hms.ui.screens.ProfilePanel;
import hms.ui.screens.QueriesPanel;
import hms.ui.screens.ReceptionPanel;
import hms.ui.screens.StaffDirectoryPanel;
import hms.ui.screens.TriagePanel;

/** Every screen of the application and the roles allowed to open it (role-based access control). */
public enum Screen {
    DASHBOARD("Dashboard", DashboardPanel::new, EnumSet.allOf(Role.class)),
    RECEPTION("Reception", ReceptionPanel::new, EnumSet.of(Role.RECEPTIONIST, Role.ADMINISTRATOR)),
    TRIAGE("Emergency Triage", TriagePanel::new, EnumSet.of(Role.NURSE, Role.DOCTOR, Role.ADMINISTRATOR)),
    DOCTOR("My Patients", DoctorPanel::new, EnumSet.of(Role.DOCTOR)),
    NURSE("Wards & Rooms", NursePanel::new, EnumSet.of(Role.NURSE, Role.ADMINISTRATOR)),
    LAB("Laboratory", LabPanel::new, EnumSet.of(Role.LAB_TECHNICIAN, Role.ADMINISTRATOR)),
    PHARMACY("Pharmacy", PharmacyPanel::new, EnumSet.of(Role.PHARMACIST, Role.ADMINISTRATOR)),
    BILLING("Billing", BillingPanel::new, EnumSet.of(Role.RECEPTIONIST, Role.ADMINISTRATOR)),
    DIRECTORY("Staff Directory", StaffDirectoryPanel::new,
            EnumSet.of(Role.ADMINISTRATOR, Role.DOCTOR, Role.NURSE, Role.RECEPTIONIST)),
    QUERIES("Reports & SQL", QueriesPanel::new, EnumSet.of(Role.ADMINISTRATOR)),
    ADMIN("Administration", AdminPanel::new, EnumSet.of(Role.ADMINISTRATOR)),
    PROFILE("My Profile", ProfilePanel::new, EnumSet.allOf(Role.class));

    private final String label;
    private final Supplier<HmsScreen> factory;
    private final Set<Role> roles;

    Screen(String label, Supplier<HmsScreen> factory, Set<Role> roles) {
        this.label = label;
        this.factory = factory;
        this.roles = roles;
    }

    public String label() {
        return label;
    }

    public HmsScreen create() {
        return factory.get();
    }

    public boolean allows(Role role) {
        return role != null && roles.contains(role);
    }

    public static List<Screen> forRole(Role role) {
        List<Screen> list = new ArrayList<>();
        for (Screen s : values()) {
            if (s.allows(role)) {
                list.add(s);
            }
        }
        return list;
    }
}
