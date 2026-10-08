package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.SchoolResponse;
import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.School;
import hu.csongor.demo.entity.SchoolMember;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.SchoolMemberRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.SchoolRequestRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// Az iskolák listái és az alapítási kérelmek elbírálása (admin). A kérelem beadása a SchoolRequestService-ben van.
// Jóváhagyáskor a kérelmező tanár és az iskola alapítója lesz.
@Service
public class SchoolService {

    private static final int MAX_REASON_LENGTH = 500;

    private final SchoolRepository schoolRepository;
    private final SchoolRequestRepository requestRepository;
    private final ClubRepository clubRepository;
    private final UserRepository userRepository;
    private final SchoolMemberRepository memberRepository;
    private final DocumentStorage documentStorage;

    public SchoolService(
            SchoolRepository schoolRepository,
            SchoolRequestRepository requestRepository,
            ClubRepository clubRepository,
            UserRepository userRepository,
            SchoolMemberRepository memberRepository,
            DocumentStorage documentStorage) {

        this.schoolRepository = schoolRepository;
        this.requestRepository = requestRepository;
        this.clubRepository = clubRepository;
        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
        this.documentStorage = documentStorage;
    }

    // --- Elbírálás (admin) ---

    // Az alapító tanár lesz és az iskola aktív tagja (alapítóként). Hibák: 403 (nem admin), 404, 409 (már elbírálva)
    @Transactional
    public String approveSchool(Integer id, Integer actorId) {

        requireAdmin(actorId);
        School school = findPendingSchool(id);
        LocalDateTime now = LocalDateTime.now().withNano(0);

        school.setStatusz(SchoolStatus.APPROVED);
        school.setUpdatedAt(now);
        schoolRepository.save(school);
        markDecided(id, now, null);

        if (school.getFounderId() != null) {
            makeFounderTeacher(school);
        }
        return "Az iskola jóváhagyva";
    }

    // Az indok kötelező, a kérelmező ezt látja. Hibák: 400 (field "reason"), 403 (nem admin), 404, 409 (már elbírálva)
    @Transactional
    public String rejectSchool(Integer id, Integer actorId, String reason) {

        requireAdmin(actorId);
        String cleanReason = reason == null ? "" : reason.trim();
        if (cleanReason.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "reason", "Add meg az elutasítás indokát");
        }
        if (cleanReason.length() > MAX_REASON_LENGTH) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "reason", "Az indok legfeljebb " + MAX_REASON_LENGTH + " karakter lehet");
        }

        School school = findPendingSchool(id);
        LocalDateTime now = LocalDateTime.now().withNano(0);

        school.setStatusz(SchoolStatus.REJECTED);
        school.setUpdatedAt(now);
        schoolRepository.save(school);
        markDecided(id, now, cleanReason);

        return "Az iskola el lett utasítva";
    }

    // Az iskola törlése (admin). A feltöltött igazoló dokumentum is törlődik.
    @Transactional
    public String torles(Integer id, Integer actorId) {

        requireAdmin(actorId);
        School school = schoolRepository
                .findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen iskola!"));

        LocalDateTime now = LocalDateTime.now().withNano(0);
        school.setIsDeleted(true);
        school.setDeletedAt(now);
        school.setUpdatedAt(now);
        schoolRepository.save(school);

        requestRepository.findBySchoolId(id)
                .ifPresent(details -> documentStorage.delete(details.getDokumentumFajl()));
        return "Iskola törölve!";
    }

    // --- Listák (nyilvános adatok) ---

    public List<SchoolResponse> getAllSchools() {
        return schoolRepository.findByIsDeletedFalse().stream().map(this::toResponse).toList();
    }

    public List<SchoolResponse> getSchoolsByStatus(String status) {
        return schoolRepository
                .findByStatuszIgnoreCaseAndIsDeletedFalse(status)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // --- Segédmetódusok ---

    // Az elbírálás ideje (és elutasításnál az indok) a kérelem részletei között is megjelenik; a régi iskoláknál nincs kérelem-sor
    private void markDecided(Integer schoolId, LocalDateTime decidedAt, String reason) {

        requestRepository.findBySchoolId(schoolId).ifPresent(details -> {
            details.setDecidedAt(decidedAt);
            details.setElutasitasOka(reason);
            requestRepository.save(details);
        });
    }

    // Az alapító a jóváhagyással tanár lesz, és az iskola aktív tagja (egyetlen tranzakcióban az iskola állapotával)
    private void makeFounderTeacher(School school) {

        User founder = findActiveUser(school.getFounderId());
        LocalDateTime now = LocalDateTime.now().withNano(0);

        founder.setRole(Role.TEACHER);
        founder.setSchoolId(school.getId());
        founder.setUpdatedAt(now);
        userRepository.save(founder);

        SchoolMember member = memberRepository
                .findBySchoolIdAndUserId(school.getId(), founder.getId())
                .orElseGet(SchoolMember::new);
        member.setSchoolId(school.getId());
        member.setUserId(founder.getId());
        member.setRole(Role.TEACHER);
        member.setFounder(true);
        member.setStatus(MembershipStatus.ACTIVE);
        member.setRequestedAt(now);
        member.setDecidedAt(now);
        memberRepository.save(member);
    }

    private School findPendingSchool(Integer id) {

        School school = schoolRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen iskola!"));

        if (!SchoolStatus.PENDING.equalsIgnoreCase(school.getStatusz())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Ez a kérelem már el van bírálva!");
        }
        return school;
    }

    private void requireAdmin(Integer actorId) {

        User actor = findActiveUser(actorId);
        if (!Role.ADMIN.equals(actor.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ehhez adminisztrátori jogosultság kell!");
        }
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

    private SchoolResponse toResponse(School school) {

        return new SchoolResponse(
                school.getId(),
                school.getName(),
                school.getVaros(),
                school.getIntezmenyTipus(),
                school.getOmAzonosito(),
                school.getStatusz(),
                clubRepository.countBySchoolId(school.getId()),
                memberRepository.countBySchoolIdAndRoleAndStatus(school.getId(), Role.TEACHER, MembershipStatus.ACTIVE),
                memberRepository.countBySchoolIdAndRoleAndStatus(school.getId(), Role.STUDENT, MembershipStatus.ACTIVE));
    }
}
