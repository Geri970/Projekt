package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.UserResponse;
import hu.csongor.demo.entity.AuditAction;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.UserData;
import hu.csongor.demo.procedure.UserProcedures;
import hu.csongor.demo.procedure.UserStats;
import hu.csongor.demo.procedure.UserSummary;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class UserService {

    private final UserProcedures users;
    private final ActiveUsers activeUsers;
    private final AuditService audit;

    public UserService(UserProcedures users, ActiveUsers activeUsers, AuditService audit) {

        this.users = users;
        this.activeUsers = activeUsers;
        this.audit = audit;
    }

    // --- Lista (csak tanár / admin kérheti) ---

    // A tanár csak a saját iskolájának felhasználóit látja (iskola nélküli tanár: üres lista), az admin mindenkit
    public List<UserResponse> getUsers(Integer actorId) {

        UserData actor = requireManager(actorId);

        List<UserSummary> found = Role.ADMIN.equals(actor.role())
                ? users.listAll()
                : actor.schoolId() == null
                ? List.of()
                : users.listBySchool(actor.schoolId());

        return found.stream().map(this::toResponse).toList();
    }

    // --- Műveletek: mindegyiknél az actorId a műveletet végző tanár ---

    // Az admin tiltásához / rangmegvonásához indok kell (a napló rögzíti); a tanárnál az indok elhagyható.
    // Hibák: 400 (field "reason", saját fiók, rossz szerepkör), 403, 404, 409

    @Transactional
    public UserResponse tiltas(Integer id, Integer actorId, String reason) {

        UserData actor = requireManager(actorId);
        String cleanReason = reasonFor(actor, reason);
        UserSummary user = findManageableUser(id, actor);

        users.setBanned(user.id(), true, now());
        record(actor, AuditAction.USER_BANNED, user, cleanReason);
        return reload(user.id());
    }

    @Transactional
    public UserResponse feloldas(Integer id, Integer actorId) {

        UserData actor = requireManager(actorId);
        UserSummary user = findManageableUser(id, actor);

        users.setBanned(user.id(), false, now());
        record(actor, AuditAction.USER_UNBANNED, user, null);
        return reload(user.id());
    }

    @Transactional
    public UserResponse tanarraTesz(Integer id, Integer actorId) {

        UserData actor = requireManager(actorId);
        UserSummary user = findManageableUser(id, actor);

        if (!Role.STUDENT.equals(user.role())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak diákot lehet tanárrá tenni!");
        }
        users.setRole(user.id(), Role.TEACHER, now());
        record(actor, AuditAction.ROLE_GRANTED, user, null);
        return reload(user.id());
    }

    @Transactional
    public UserResponse diakkaTesz(Integer id, Integer actorId, String reason) {

        UserData actor = requireManager(actorId);
        String cleanReason = reasonFor(actor, reason);
        UserSummary user = findManageableUser(id, actor);

        if (!Role.TEACHER.equals(user.role())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak tanárt lehet diákká tenni!");
        }
        requireNoClubs(user);
        users.setRole(user.id(), Role.STUDENT, now());
        record(actor, AuditAction.ROLE_REVOKED, user, cleanReason);
        return reload(user.id());
    }

    @Transactional
    public void torles(Integer id, Integer actorId) {

        UserData actor = requireManager(actorId);
        UserSummary user = findManageableUser(id, actor);

        requireNoClubs(user);
        users.delete(user.id(), now());
        record(actor, AuditAction.USER_DELETED, user, null);
    }

    // A nem törölt fiókok számlálói
    public Map<String, Object> getStats() {

        UserStats stats = users.stats();

        return Map.of(
                "osszes", stats.total(),
                "diakok", stats.students(),
                "tanarok", stats.teachers(),
                "tiltott", stats.banned());
    }

    // --- Közös ellenőrzések ---

    // Csak tanár vagy admin kezelhet felhasználókat
    private UserData requireManager(Integer actorId) {

        UserData actor = activeUsers.require(actorId);

        if (!Role.TEACHER.equals(actor.role()) && !Role.ADMIN.equals(actor.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ehhez a művelethez tanári jogosultság kell!");
        }
        return actor;
    }

    // Admin esetén kötelező indok (a levágott szöveg), egyébként az elhagyható indok vagy null
    private String reasonFor(UserData actor, String reason) {

        if (Role.ADMIN.equals(actor.role())) {
            return ReasonValidator.require(reason);
        }
        return reason == null || reason.isBlank() ? null : reason.trim();
    }

    // A kezelhető felhasználó: létezik, nem a művelet végzője, admint csak admin módosíthat,
    // a tanár csak a saját iskolájának tagját kezelheti, az alapítót pedig csak az admin
    private UserSummary findManageableUser(Integer id, UserData actor) {

        if (actor.id().equals(id)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Saját magadon nem hajthatod végre ezt a műveletet!");
        }

        UserSummary user = users
                .findSummary(id)
                .filter(found -> !found.deleted())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Felhasználó nem található!"));

        if (Role.ADMIN.equals(user.role()) && !Role.ADMIN.equals(actor.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Admin fiókját csak admin módosíthatja!");
        }
        if (!Role.ADMIN.equals(actor.role())) {
            boolean sameSchool = actor.schoolId() != null && actor.schoolId().equals(user.schoolId());
            if (!sameSchool) {
                throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a saját iskolád tagjait kezelheted!");
            }
            if (user.founder()) {
                throw new ApiException(HttpStatus.FORBIDDEN, null, "Az alapítót csak az admin kezelheti!");
            }
        }
        return user;
    }

    // A szakkörrel rendelkező tanár nem válhat diákká és nem törölhető (a szakkörei árván maradnának)
    private void requireNoClubs(UserSummary user) {

        if (users.countClubs(user.id()) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A tanárnak még vannak szakkörei, előbb töröld őket!");
        }
    }

    private void record(UserData actor, String action, UserSummary target, String detail) {
        audit.record(actor.id(), actor.name(), action, AuditAction.TARGET_USER, target.id(), target.name(), detail);
    }

    // A módosítás utáni állapot a válaszhoz (az adatbázisból, nem a kérésből)
    private UserResponse reload(Integer id) {

        return users.findSummary(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Felhasználó nem található!"));
    }

    private LocalDateTime now() {
        return LocalDateTime.now().withNano(0);
    }

    private UserResponse toResponse(UserSummary user) {

        return new UserResponse(
                user.id(),
                user.name(),
                user.email(),
                user.role(),
                user.banned(),
                user.founder(),
                user.schoolName(),
                user.createdAt());
    }
}
