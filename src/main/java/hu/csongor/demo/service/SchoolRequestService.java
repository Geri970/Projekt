package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.SchoolCreateRequest;
import hu.csongor.demo.dto.response.SchoolRequestResponse;
import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.School;
import hu.csongor.demo.entity.SchoolRequest;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.SchoolMemberRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.SchoolRequestRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// Az iskola-alapítási kérelem (diák): beadás igazoló dokumentummal, saját kérelmek listája, visszavonás.
// Az elbírálás (admin) a SchoolService-ben van. Mindenki diákként regisztrál; jóváhagyáskor a kérelmező tanár lesz.
@Service
public class SchoolRequestService {

    private final SchoolRepository schoolRepository;
    private final SchoolRequestRepository requestRepository;
    private final SchoolMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final SchoolRequestValidator validator;
    private final DocumentStorage documentStorage;

    public SchoolRequestService(
            SchoolRepository schoolRepository,
            SchoolRequestRepository requestRepository,
            SchoolMemberRepository memberRepository,
            UserRepository userRepository,
            SchoolRequestValidator validator,
            DocumentStorage documentStorage) {

        this.schoolRepository = schoolRepository;
        this.requestRepository = requestRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.validator = validator;
        this.documentStorage = documentStorage;
    }

    // Hibák: 400 (hibás mező / dokumentum; field), 403 (nem diák), 404, 409 (már tag / függő kérelem / foglalt név vagy OM azonosító)
    @Transactional
    public SchoolRequestResponse createRequest(SchoolCreateRequest rawRequest, MultipartFile document) {

        SchoolCreateRequest request = rawRequest.trimmed();
        validator.validate(request);

        User founder = findActiveUser(request.founderId());
        requireCanFound(founder);
        requireUnique(request);

        // A fájlt az adatok ellenőrzése után mentjük; ha a mentés bármi miatt elbukik, a fájlt töröljük
        StoredDocument stored = documentStorage.store(document);
        try {
            return toResponse(saveRequest(request, founder, stored));
        } catch (RuntimeException exception) {
            documentStorage.delete(stored.storedName());
            throw exception;
        }
    }

    // A felhasználó saját alapítási kérelmei (a legújabb elöl)
    public List<SchoolRequestResponse> getFounderRequests(Integer userId) {

        findActiveUser(userId);
        List<School> schools = schoolRepository.findByFounderIdAndIsDeletedFalseOrderByCreatedAtDesc(userId);
        Map<Integer, SchoolRequest> details = requestsBySchool(schools);

        return schools.stream()
                .filter(school -> details.containsKey(school.getId()))
                .map(school -> toResponse(school, details.get(school.getId())))
                .toList();
    }

    // A saját, még el nem bírált kérelem visszavonása (az iskola és a feltöltött fájl is törlődik).
    // Hibák: 403 (nem a sajátod), 404, 409 (már elbírált)
    public void withdraw(Integer schoolId, Integer founderId) {

        School school = schoolRepository
                .findById(schoolId)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen kérelem!"));

        if (school.getFounderId() == null || !school.getFounderId().equals(founderId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a saját kérelmedet vonhatod vissza!");
        }
        if (!SchoolStatus.PENDING.equalsIgnoreCase(school.getStatusz())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Csak függő kérelem vonható vissza!");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        school.setIsDeleted(true);
        school.setDeletedAt(now);
        school.setUpdatedAt(now);
        schoolRepository.save(school);

        requestRepository.findBySchoolId(schoolId)
                .ifPresent(details -> documentStorage.delete(details.getDokumentumFajl()));
    }

    // --- Segédmetódusok ---

    private SchoolRequest saveRequest(SchoolCreateRequest request, User founder, StoredDocument document) {

        LocalDateTime now = LocalDateTime.now().withNano(0);

        School school = new School();
        school.setName(request.name());
        school.setOmAzonosito(request.omAzonosito());
        school.setIntezmenyTipus(request.intezmenyTipus());
        school.setVaros(request.varos());
        school.setStatusz(SchoolStatus.PENDING);
        school.setFounderId(founder.getId());
        school.setCreatedAt(now);
        school.setUpdatedAt(now);
        school.setIsDeleted(false);
        School saved = schoolRepository.save(school);

        SchoolRequest details = new SchoolRequest();
        details.setSchoolId(saved.getId());
        details.setFenntarto(request.fenntarto());
        details.setWeboldal(request.weboldal());
        details.setIranyitoszam(request.iranyitoszam());
        details.setUtca(request.utca());
        details.setTitkarsagTelefon(request.titkarsagTelefon());
        details.setIskolaEmail(request.iskolaEmail());
        details.setIgazgatoNev(request.igazgatoNev());
        details.setIgazgatohelyettesNev(request.igazgatohelyettesNev());
        details.setIgazgatoEmail(request.igazgatoEmail());
        details.setKerelmezoNev(request.kerelmezoNev());
        details.setBeosztas(request.beosztas());
        details.setKerelmezoTelefon(request.kerelmezoTelefon());
        details.setKerelmezoEmail(request.kerelmezoEmail());
        details.setDokumentumFajl(document.storedName());
        details.setDokumentumNev(document.originalName());
        details.setDokumentumMeret(document.size());
        details.setConsentAt(now);
        return requestRepository.save(details);
    }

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
        if (schoolRepository.existsByFounderIdAndStatuszIgnoreCaseAndIsDeletedFalse(founder.getId(), SchoolStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Az előző iskola-kérelmed még elbírálásra vár!");
        }
    }

    // Foglalt név vagy OM azonosító: a függő és az elfogadott iskolák között keresünk
    private void requireUnique(SchoolCreateRequest request) {

        for (String status : List.of(SchoolStatus.PENDING, SchoolStatus.APPROVED)) {
            if (schoolRepository.existsByNameIgnoreCaseAndStatuszIgnoreCaseAndIsDeletedFalse(request.name(), status)) {
                throw new ApiException(HttpStatus.CONFLICT, "name", "Már létezik ilyen nevű iskola!");
            }
            if (schoolRepository.existsByOmAzonositoAndStatuszIgnoreCaseAndIsDeletedFalse(request.omAzonosito(), status)) {
                throw new ApiException(HttpStatus.CONFLICT, "omAzonosito", "Ezzel az OM azonosítóval már van iskola vagy kérelem!");
            }
        }
    }

    private Map<Integer, SchoolRequest> requestsBySchool(List<School> schools) {

        List<Integer> ids = schools.stream().map(School::getId).toList();
        return requestRepository.findBySchoolIdIn(ids).stream()
                .collect(Collectors.toMap(SchoolRequest::getSchoolId, Function.identity()));
    }

    private User findActiveUser(Integer id) {

        if (id == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!");
        }
        return userRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));
    }

    private SchoolRequestResponse toResponse(SchoolRequest details) {

        School school = schoolRepository.findById(details.getSchoolId()).orElseThrow();
        return toResponse(school, details);
    }

    private SchoolRequestResponse toResponse(School school, SchoolRequest details) {

        // A kérelem azonosítója az évszámból és az iskola azonosítójából áll: EDU-K-2026-0142
        String identifier = String.format("EDU-K-%d-%04d", school.getCreatedAt().getYear(), school.getId());

        return new SchoolRequestResponse(
                school.getId(),
                identifier,
                school.getStatusz(),
                school.getName(),
                school.getOmAzonosito(),
                school.getIntezmenyTipus(),
                details.getFenntarto(),
                details.getWeboldal(),
                details.getIranyitoszam(),
                school.getVaros(),
                details.getUtca(),
                details.getIranyitoszam() + " " + school.getVaros() + ", " + details.getUtca(),
                details.getTitkarsagTelefon(),
                details.getIskolaEmail(),
                details.getIgazgatoNev(),
                details.getIgazgatohelyettesNev(),
                details.getIgazgatoEmail(),
                details.getKerelmezoNev(),
                details.getBeosztas(),
                details.getKerelmezoTelefon(),
                details.getKerelmezoEmail(),
                details.getDokumentumNev(),
                details.getDokumentumMeret(),
                details.getElutasitasOka(),
                school.getCreatedAt(),
                details.getDecidedAt());
    }
}
