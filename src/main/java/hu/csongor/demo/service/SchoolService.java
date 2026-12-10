package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.entity.AuditAction;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.SchoolData;
import hu.csongor.demo.procedure.SchoolProcedures;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// Az iskolák listái és az alapítási kérelmek elbírálása (admin). A kérelem beadása a SchoolRequestService-ben van.
// Jóváhagyáskor a kérelmező tanár és az iskola alapítója lesz.
// Az adatbázis-műveletek tárolt eljárások (SchoolProcedures), ide csak az üzleti szabályok tartoznak.
@Service
public class SchoolService {

    private final SchoolProcedures schools;
    private final DocumentStorage documentStorage;
    private final SchoolAccess access;
    private final AuditService audit;

    public SchoolService(
            SchoolProcedures schools,
            DocumentStorage documentStorage,
            SchoolAccess access,
            AuditService audit) {

        this.schools = schools;
        this.documentStorage = documentStorage;
        this.access = access;
        this.audit = audit;
    }

    // --- Elbírálás (admin) ---

    // Az alapító tanár lesz és az iskola aktív tagja (alapítóként). Hibák: 403 (nem admin), 404, 409 (már elbírálva)
    @Transactional
    public String approveSchool(Integer id, Integer actorId) {

        User actor = access.requireAdmin(actorId);
        SchoolData school = findPendingSchool(id);
        LocalDateTime now = LocalDateTime.now().withNano(0);

        schools.setStatus(id, SchoolStatus.APPROVED, now);
        schools.markDecided(id, now, null);

        if (school.founderId() != null) {
            access.findActiveUser(school.founderId());
            schools.makeFounderTeacher(id, school.founderId(), now);
        }
        audit.record(actor, AuditAction.SCHOOL_APPROVED, AuditAction.TARGET_SCHOOL, school.id(), school.name(), null);
        return "Az iskola jóváhagyva";
    }

    // Az indok kötelező, a kérelmező ezt látja. Hibák: 400 (field "reason"), 403 (nem admin), 404, 409 (már elbírálva)
    @Transactional
    public String rejectSchool(Integer id, Integer actorId, String reason) {

        User actor = access.requireAdmin(actorId);
        String cleanReason = ReasonValidator.require(reason);

        SchoolData school = findPendingSchool(id);
        LocalDateTime now = LocalDateTime.now().withNano(0);

        schools.setStatus(id, SchoolStatus.REJECTED, now);
        schools.markDecided(id, now, cleanReason);
        audit.record(actor, AuditAction.SCHOOL_REJECTED, AuditAction.TARGET_SCHOOL, school.id(), school.name(), cleanReason);

        return "Az iskola el lett utasítva";
    }

    // Az aktív iskola felfüggesztése (admin): nem lehet ide csatlakozni, meghívót elfogadni, szakkört létrehozni. Az indok kötelező.
    // Hibák: 400 (field "reason"), 403 (nem admin), 404, 409 (nem aktív iskola)
    @Transactional
    public String suspendSchool(Integer id, Integer actorId, String reason) {

        User actor = access.requireAdmin(actorId);
        String cleanReason = ReasonValidator.require(reason);
        SchoolData school = findSchoolWithStatus(id, SchoolStatus.APPROVED, "Csak aktív iskolát lehet felfüggeszteni!");

        changeStatus(school, SchoolStatus.SUSPENDED);
        audit.record(actor, AuditAction.SCHOOL_SUSPENDED, AuditAction.TARGET_SCHOOL, school.id(), school.name(), cleanReason);
        return "Az iskola felfüggesztve";
    }

    // A felfüggesztés feloldása (admin). Hibák: 403 (nem admin), 404, 409 (nincs felfüggesztve)
    @Transactional
    public String unsuspendSchool(Integer id, Integer actorId) {

        User actor = access.requireAdmin(actorId);
        SchoolData school = findSchoolWithStatus(id, SchoolStatus.SUSPENDED, "Az iskola nincs felfüggesztve!");

        changeStatus(school, SchoolStatus.APPROVED);
        audit.record(actor, AuditAction.SCHOOL_UNSUSPENDED, AuditAction.TARGET_SCHOOL, school.id(), school.name(), null);
        return "Az iskola újra aktív";
    }

    // Az iskola törlése (admin). A feltöltött igazoló dokumentum is törlődik.
    @Transactional
    public String torles(Integer id, Integer actorId) {

        access.requireAdmin(actorId);
        schools.find(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen iskola!"));

        schools.softDelete(id, LocalDateTime.now().withNano(0));

        schools.findDocument(id)
                .ifPresent(document -> documentStorage.delete(document.storedName()));
        return "Iskola törölve!";
    }

    // --- Listák (nyilvános adatok) ---

    public List<SchoolResponse> getAllSchools() {
        return schools.list(null);
    }

    public List<SchoolResponse> getSchoolsByStatus(String status) {
        return schools.list(status);
    }

    // --- Segédmetódusok ---

    private SchoolData findPendingSchool(Integer id) {
        return findSchoolWithStatus(id, SchoolStatus.PENDING, "Ez a kérelem már el van bírálva!");
    }

    // Az iskola, ha létezik és az elvárt állapotban van. Hibák: 404, 409 (a megadott üzenettel)
    private SchoolData findSchoolWithStatus(Integer id, String expectedStatus, String conflictMessage) {

        SchoolData school = schools
                .find(id)
                .filter(found -> !found.deleted())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen iskola!"));

        if (!expectedStatus.equalsIgnoreCase(school.status())) {
            throw new ApiException(HttpStatus.CONFLICT, null, conflictMessage);
        }
        return school;
    }

    private void changeStatus(SchoolData school, String status) {
        schools.setStatus(school.id(), status, LocalDateTime.now().withNano(0));
    }
}
