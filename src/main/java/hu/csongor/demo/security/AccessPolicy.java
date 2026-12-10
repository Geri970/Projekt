package hu.csongor.demo.security;

import hu.csongor.demo.entity.Role;
import hu.csongor.demo.exception.ApiException;
import org.springframework.http.HttpStatus;

// Jogosultsági szabályok egy helyen. A controllerek ezeket hívják, így nincs szétszórt, másolt ellenőrzés.
// A "kinek a nevében" kérdést a token dönti el: a kérésben küldött actorId / userId / teacherId csak akkor jó, ha a tokené.
public final class AccessPolicy {

    private static final String FORBIDDEN_MESSAGE = "Ehhez nincs jogosultságod";

    private AccessPolicy() {
    }

    public static void requireSelf(AuthUser me, Integer id) {
        if (id == null || !id.equals(me.id())) {
            throw forbidden();
        }
    }

    public static void requireSelfOrStaff(AuthUser me, Integer id) {
        if (!isStaff(me)) {
            requireSelf(me, id);
        }
    }

    public static void requireTeacherOrAdmin(AuthUser me) {
        if (!isStaff(me)) {
            throw forbidden();
        }
    }

    public static void requireAdmin(AuthUser me) {
        if (!Role.ADMIN.equals(me.role())) {
            throw forbidden();
        }
    }

    // Admin végpontok: admin legyen, és a kérésben küldött actorId az övé legyen
    public static void requireAdminActing(AuthUser me, Integer actorId) {
        requireAdmin(me);
        requireSelf(me, actorId);
    }

    private static boolean isStaff(AuthUser me) {
        return Role.TEACHER.equals(me.role()) || Role.ADMIN.equals(me.role());
    }

    private static ApiException forbidden() {
        return new ApiException(HttpStatus.FORBIDDEN, null, FORBIDDEN_MESSAGE);
    }
}
