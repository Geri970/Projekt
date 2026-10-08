package hu.csongor.demo.entity;

// A felhasználó szerepkörei (a user.role oszlopban szövegként tárolva).
// Szándékosan nem enum: az adatbázis oszlopa sima varchar, így nincs gond a séma-ellenőrzéssel (ddl-auto=validate).
public final class Role {

    public static final String STUDENT = "DIAK";
    public static final String TEACHER = "TANAR";
    public static final String ADMIN = "SUPERADMIN";

    private Role() {
    }
}
