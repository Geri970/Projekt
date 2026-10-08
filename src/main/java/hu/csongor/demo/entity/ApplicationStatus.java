package hu.csongor.demo.entity;

import java.util.Set;

// A jelentkezés állapotának lehetséges értékei (a jelentkezesek.statusz oszlopban szövegként tárolva).
// Szándékosan nem enum: az adatbázis oszlopa sima varchar, így nincs gond a séma-ellenőrzéssel (ddl-auto=validate).
public final class ApplicationStatus {

    public static final String PENDING = "FUGGOBEN";
    public static final String APPROVED = "JOVAHAGYVA";
    public static final String REJECTED = "ELUTASITVA";

    private static final Set<String> ALL = Set.of(PENDING, APPROVED, REJECTED);

    private ApplicationStatus() {
    }

    public static boolean isValid(String status) {
        return status != null && ALL.contains(status);
    }
}
