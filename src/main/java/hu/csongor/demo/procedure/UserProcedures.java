package hu.csongor.demo.procedure;

import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// A felhasználó modul adatbázis-műveletei: minden metódus egy tárolt eljárást hív (src/main/resources/db/procedures_user.sql).
// Az üzleti szabályok (jogosultság, hibaüzenetek) a service-ekben maradnak, itt csak az adat mozog.
@Component
public class UserProcedures {

    // Új fiók ellenőrzésekor nincs "saját" fiók, amit ki kellene hagyni az ütközésből
    public static final int NEW_ACCOUNT = 0;

    private final ProcedureRunner runner;

    public UserProcedures(ProcedureRunner runner) {
        this.runner = runner;
    }

    // --- Fiók ---

    // Egy fiók (törölt is)
    public Optional<UserData> find(Integer id) {

        if (id == null) {
            return Optional.empty();
        }
        return runner.query("sp_user_get", id).stream().findFirst().map(this::toUserData);
    }

    // Egy fiók, ha nincs törölve
    public Optional<UserData> findActive(Integer id) {
        return find(id).filter(user -> !user.deleted());
    }

    public Optional<UserData> findByName(String name) {
        return runner.query("sp_user_get_by_name", name).stream().findFirst().map(this::toUserData);
    }

    // exceptId: a saját fiók, amit nem számolunk ütközésnek (új fióknál NEW_ACCOUNT)
    public Conflict findConflict(String name, String email, int exceptId) {

        Row row = runner.query("sp_user_conflict", name, email, exceptId).get(0);
        return new Conflict(row.bool(0), row.bool(1));
    }

    // Az új fiók azonosítóját adja vissza
    public Integer create(String name, String email, String passwordHash, String role, LocalDateTime now) {
        return runner.query("sp_user_create", name, email, passwordHash, role, now).get(0).integer(0);
    }

    public void updateProfile(Integer id, String name, String email, LocalDateTime now) {
        runner.execute("sp_user_update_profile", id, name, email, now);
    }

    // A bio, avatar, avatarColor és className lehet null
    public void updateAbout(Integer id, String bio, String avatar, String avatarColor, String className, LocalDateTime now) {
        runner.execute("sp_user_update_about", id, bio, avatar, avatarColor, className, now);
    }

    public void setPassword(Integer id, String passwordHash, LocalDateTime now) {
        runner.execute("sp_user_set_password", id, passwordHash, now);
    }

    // --- Kétlépcsős bejelentkezés ---

    public void beginTotp(Integer id, String secret) {
        runner.execute("sp_user_totp_begin", id, secret);
    }

    public void enableTotp(Integer id, long step) {
        runner.execute("sp_user_totp_enable", id, step);
    }

    public void disableTotp(Integer id) {
        runner.execute("sp_user_totp_disable", id);
    }

    public void setTotpStep(Integer id, long step) {
        runner.execute("sp_user_totp_set_step", id, step);
    }

    // --- Felhasználókezelés ---

    // Egy sor a felhasználólistából (törölt is)
    public Optional<UserSummary> findSummary(Integer id) {
        return runner.query("sp_user_summary", id).stream().findFirst().map(this::toSummary);
    }

    public List<UserSummary> listAll() {
        return runner.query("sp_user_list_all").stream().map(this::toSummary).toList();
    }

    public List<UserSummary> listBySchool(Integer schoolId) {
        return runner.query("sp_user_list_by_school", schoolId).stream().map(this::toSummary).toList();
    }

    // A logikai értéket 0/1 számként adjuk át (az eljárás TINYINT paramétert vár)
    public void setBanned(Integer id, boolean banned, LocalDateTime now) {
        runner.execute("sp_user_set_banned", id, banned ? 1 : 0, now);
    }

    // A user.role és az iskolai tagság szerepe együtt változik
    public void setRole(Integer id, String role, LocalDateTime now) {
        runner.execute("sp_user_set_role", id, role, now);
    }

    public int countClubs(Integer teacherId) {
        return runner.query("sp_user_count_clubs", teacherId).get(0).integer(0);
    }

    // Puha törlés, az iskolai tagságok megszűnnek
    public void delete(Integer id, LocalDateTime now) {
        runner.execute("sp_user_delete", id, now);
    }

    public UserStats stats() {

        Row row = runner.query("sp_user_stats").get(0);
        return new UserStats(row.longValue(0), row.longValue(1), row.longValue(2), row.longValue(3));
    }

    public record Conflict(boolean nameTaken, boolean emailTaken) {
    }

    // Az oszlopsorrend az sp_user_get (v_user_account nézet) SELECT-jének sorrendje
    private UserData toUserData(Row row) {

        return new UserData(
                row.integer(0), row.string(1), row.string(2), row.string(3), row.string(4), row.dateTime(5),
                row.string(6), row.string(7), row.string(8), row.integer(9), row.string(10),
                row.bool(11), row.bool(12), row.string(13), row.bool(14), row.longValue(15), row.string(16));
    }

    // Az oszlopsorrend a v_user_list nézet sorrendje
    private UserSummary toSummary(Row row) {

        return new UserSummary(
                row.integer(0), row.string(1), row.string(2), row.string(3), row.bool(4), row.bool(5),
                row.string(6), row.dateTime(7), row.integer(8), row.bool(9));
    }
}
