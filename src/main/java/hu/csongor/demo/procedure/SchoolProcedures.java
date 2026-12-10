package hu.csongor.demo.procedure;

import hu.csongor.demo.dto.request.SchoolCreateRequest;
import hu.csongor.demo.dto.response.SchoolRequestResponse;
import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.service.StoredDocument;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// Az iskola modul adatbázis-műveletei: minden metódus egy tárolt eljárást hív (src/main/resources/db/procedures_school.sql).
// Az üzleti szabályok (jogosultság, hibaüzenetek) a service-ekben maradnak, itt csak az adat mozog.
@Component
public class SchoolProcedures {

    private final ProcedureRunner runner;

    public SchoolProcedures(ProcedureRunner runner) {
        this.runner = runner;
    }

    // Egy iskola (törölt is)
    public Optional<SchoolData> find(Integer id) {

        return runner.query("sp_school_get", id).stream().findFirst()
                .map(row -> new SchoolData(
                        row.integer(0), row.string(1), row.string(2), row.string(3), row.string(4), row.string(5),
                        row.integer(6), row.dateTime(7), row.bool(8)));
    }

    // A nem törölt iskolák; status = null esetén mind
    public List<SchoolResponse> list(String status) {

        return runner.query("sp_school_list", status).stream()
                .map(row -> new SchoolResponse(
                        row.integer(0), row.string(1), row.string(2), row.string(3), row.string(4), row.string(5),
                        row.longValue(6), row.longValue(7), row.longValue(8)))
                .toList();
    }

    public Conflict findConflict(String name, String omAzonosito) {

        Row row = runner.query("sp_school_conflict", name, omAzonosito).get(0);
        return new Conflict(row.bool(0), row.bool(1));
    }

    public boolean hasPendingRequest(Integer founderId) {
        return runner.query("sp_school_has_pending", founderId).get(0).bool(0);
    }

    // Az iskola és a kérelem egyben; az új iskola azonosítóját adja vissza
    public Integer createRequest(SchoolCreateRequest request, StoredDocument document, LocalDateTime now) {

        return runner.query("sp_school_request_create",
                request.name(), request.omAzonosito(), request.intezmenyTipus(), request.varos(), request.founderId(),
                request.fenntarto(), request.weboldal(), request.iranyitoszam(), request.utca(),
                request.titkarsagTelefon(), request.iskolaEmail(),
                request.igazgatoNev(), request.igazgatohelyettesNev(), request.igazgatoEmail(),
                request.kerelmezoNev(), request.beosztas(), request.kerelmezoTelefon(), request.kerelmezoEmail(),
                document.storedName(), document.originalName(), document.size(),
                now).get(0).integer(0);
    }

    public void setStatus(Integer id, String status, LocalDateTime now) {
        runner.execute("sp_school_set_status", id, status, now);
    }

    public void softDelete(Integer id, LocalDateTime now) {
        runner.execute("sp_school_soft_delete", id, now);
    }

    public void markDecided(Integer schoolId, LocalDateTime decidedAt, String reason) {
        runner.execute("sp_school_request_mark_decided", schoolId, decidedAt, reason);
    }

    public void makeFounderTeacher(Integer schoolId, Integer userId, LocalDateTime now) {
        runner.execute("sp_school_make_founder_teacher", schoolId, userId, now);
    }

    public Optional<RequestDocument> findDocument(Integer schoolId) {

        return runner.query("sp_school_request_document", schoolId).stream().findFirst()
                .map(row -> new RequestDocument(row.string(0), row.string(1)));
    }

    public Optional<SchoolRequestResponse> findRequest(Integer schoolId) {
        return runner.query("sp_school_request_get", schoolId).stream().findFirst().map(this::toRequestResponse);
    }

    public List<SchoolRequestResponse> listRequests() {
        return runner.query("sp_school_request_list").stream().map(this::toRequestResponse).toList();
    }

    public List<SchoolRequestResponse> listRequestsByFounder(Integer founderId) {
        return runner.query("sp_school_request_list_by_founder", founderId).stream().map(this::toRequestResponse).toList();
    }

    // A három kérelem-eljárás ugyanazt az oszlopsorrendet adja (lásd a procedures_school.sql-t)
    private SchoolRequestResponse toRequestResponse(Row row) {

        Integer id = row.integer(0);
        LocalDateTime createdAt = row.dateTime(6);
        String city = row.string(5);
        String postalCode = row.string(9);
        String street = row.string(10);

        // A kérelem azonosítója az évszámból és az iskola azonosítójából áll: EDU-K-2026-0142
        String identifier = String.format("EDU-K-%d-%04d", createdAt.getYear(), id);

        return new SchoolRequestResponse(
                id, identifier, row.string(1), row.string(2), row.string(3), row.string(4),
                row.string(7), row.string(8), postalCode, city, street,
                postalCode + " " + city + ", " + street,
                row.string(11), row.string(12), row.string(13), row.string(14), row.string(15),
                row.string(16), row.string(17), row.string(18), row.string(19),
                row.string(20), row.longValue(21), row.string(22), createdAt, row.dateTime(23));
    }

    // Foglalt-e a név, illetve az OM azonosító
    public record Conflict(boolean nameTaken, boolean omTaken) {
    }

    // Az igazoló dokumentum: a lemezen használt név és az eredeti név
    public record RequestDocument(String storedName, String originalName) {
    }
}
