package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.SchoolCreateRequest;
import hu.csongor.demo.dto.response.SchoolRequestResponse;
import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.SchoolData;
import hu.csongor.demo.procedure.SchoolProcedures;
import hu.csongor.demo.repository.SchoolMemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

// Az iskola-alapítási kérelem (diák): beadás igazoló dokumentummal, saját kérelmek listája, visszavonás.
// Az elbírálás (admin) a SchoolService-ben van. Mindenki diákként regisztrál; jóváhagyáskor a kérelmező tanár lesz.
// Az iskola és a kérelem adatbázis-műveletei tárolt eljárások (SchoolProcedures).
@Service
public class SchoolRequestService {

    private final SchoolProcedures schools;
    private final SchoolMemberRepository memberRepository;
    private final SchoolRequestValidator validator;
    private final DocumentStorage documentStorage;
    private final SchoolAccess access;

    public SchoolRequestService(
            SchoolProcedures schools,
            SchoolMemberRepository memberRepository,
            SchoolRequestValidator validator,
            DocumentStorage documentStorage,
            SchoolAccess access) {

        this.schools = schools;
        this.memberRepository = memberRepository;
        this.validator = validator;
        this.documentStorage = documentStorage;
        this.access = access;
    }

    // Hibák: 400 (hibás mező / dokumentum; field), 403 (nem diák), 404, 409 (már tag / függő kérelem / foglalt név vagy OM azonosító)
    @Transactional
    public SchoolRequestResponse createRequest(SchoolCreateRequest rawRequest, MultipartFile document) {

        SchoolCreateRequest request = rawRequest.trimmed();
        validator.validate(request);

        User founder = access.findActiveUser(request.founderId());
        requireCanFound(founder);
        requireUnique(request);

        // A fájlt az adatok ellenőrzése után mentjük; ha a mentés bármi miatt elbukik, a fájlt töröljük
        StoredDocument stored = documentStorage.store(document);
        try {
            Integer schoolId = schools.createRequest(request, stored, LocalDateTime.now().withNano(0));
            return schools.findRequest(schoolId).orElseThrow();
        } catch (RuntimeException exception) {
            documentStorage.delete(stored.storedName());
            throw exception;
        }
    }

    // A felhasználó saját alapítási kérelmei (a legújabb elöl)
    public List<SchoolRequestResponse> getFounderRequests(Integer userId) {

        access.findActiveUser(userId);
        return schools.listRequestsByFounder(userId);
    }

    // Az összes kérelem a teljes adatokkal (admin), a legújabb elöl. Hibák: 403 (nem admin), 404
    public List<SchoolRequestResponse> getAllRequests(Integer actorId) {

        access.requireAdmin(actorId);
        return schools.listRequests();
    }

    // Az igazoló dokumentum letöltése (admin). Hibák: 403 (nem admin), 404
    public DocumentDownload getDocument(Integer schoolId, Integer actorId) {

        access.requireAdmin(actorId);
        SchoolProcedures.RequestDocument details = schools
                .findDocument(schoolId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen kérelem!"));

        DocumentContent stored = documentStorage.load(details.storedName());
        return new DocumentDownload(stored.content(), stored.contentType(), details.originalName());
    }

    // A saját, még el nem bírált kérelem visszavonása (az iskola és a feltöltött fájl is törlődik).
    // Hibák: 403 (nem a sajátod), 404, 409 (már elbírált)
    @Transactional
    public void withdraw(Integer schoolId, Integer founderId) {

        SchoolData school = schools
                .find(schoolId)
                .filter(found -> !found.deleted())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen kérelem!"));

        if (school.founderId() == null || !school.founderId().equals(founderId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a saját kérelmedet vonhatod vissza!");
        }
        if (!SchoolStatus.PENDING.equalsIgnoreCase(school.status())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Csak függő kérelem vonható vissza!");
        }

        schools.softDelete(schoolId, LocalDateTime.now().withNano(0));

        schools.findDocument(schoolId)
                .ifPresent(document -> documentStorage.delete(document.storedName()));
    }

    // --- Segédmetódusok ---

    private void requireCanFound(User founder) {

        if (!Role.STUDENT.equals(founder.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Iskolát csak diák hozhat létre kérelemmel!");
        }
        if (memberRepository.existsByUserIdAndStatus(founder.getId(), MembershipStatus.ACTIVE)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Már tagja vagy egy iskolának!");
        }
        if (memberRepository.existsByUserIdAndStatus(founder.getId(), MembershipStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Van függő csatlakozási kérelmed, előbb azt vond vissza!");
        }
        if (schools.hasPendingRequest(founder.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Az előző iskola-kérelmed még elbírálásra vár!");
        }
    }

    // Foglalt név vagy OM azonosító: a függő, az elfogadott és a felfüggesztett iskolák között keresünk
    private void requireUnique(SchoolCreateRequest request) {

        SchoolProcedures.Conflict conflict = schools.findConflict(request.name(), request.omAzonosito());
        if (conflict.nameTaken()) {
            throw new ApiException(HttpStatus.CONFLICT, "name", "Már létezik ilyen nevű iskola!");
        }
        if (conflict.omTaken()) {
            throw new ApiException(HttpStatus.CONFLICT, "omAzonosito", "Ezzel az OM azonosítóval már van iskola vagy kérelem!");
        }
    }
}
