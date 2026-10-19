package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.UserResponse;
import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.SchoolMember;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.ClubRepository;
import hu.csongor.demo.repository.SchoolMemberRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserService {

    private static final String STUDENT = "DIAK";
    private static final String TEACHER = "TANAR";
    private static final String ADMIN = "SUPERADMIN";

    private final UserRepository userRepository;
    private final ClubRepository clubRepository;
    private final SchoolMemberRepository memberRepository;

    public UserService(
            UserRepository userRepository,
            ClubRepository clubRepository,
            SchoolMemberRepository memberRepository) {

        this.userRepository = userRepository;
        this.clubRepository = clubRepository;
        this.memberRepository = memberRepository;
    }

    // --- Lista (csak tanár / admin kérheti) ---

    // A tanár csak a saját iskolájának felhasználóit látja (iskola nélküli tanár: üres lista), az admin mindenkit
    public List<UserResponse> getUsers(Integer actorId) {

        User actor = requireManager(actorId);

        List<User> users = ADMIN.equals(actor.getRole())
                ? userRepository.findByIsDeleted(false)
                : actor.getSchoolId() == null
                ? List.of()
                : userRepository.findBySchoolIdAndIsDeleted(actor.getSchoolId(), false);

        Set<Integer> founderIds = founderIdsOf(users);
        return users
                .stream()
                .map(user -> toResponse(user, founderIds.contains(user.getId())))
                .toList();
    }

    // --- Műveletek: mindegyiknél az actorId a műveletet végző tanár ---

    public UserResponse tiltas(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);
        user.setIsBanned(true);
        return save(user);
    }

    public UserResponse feloldas(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);
        user.setIsBanned(false);
        return save(user);
    }

    public UserResponse tanarraTesz(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);

        if (!STUDENT.equals(user.getRole())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak diákot lehet tanárrá tenni!");
        }
        user.setRole(TEACHER);
        syncMembershipRole(user, TEACHER);
        return save(user);
    }

    public UserResponse diakkaTesz(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);

        if (!TEACHER.equals(user.getRole())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Csak tanárt lehet diákká tenni!");
        }
        requireNoClubs(user);
        user.setRole(STUDENT);
        syncMembershipRole(user, STUDENT);
        return save(user);
    }

    public void torles(Integer id, Integer actorId) {

        User user = findManageableUser(id, actorId);

        requireNoClubs(user);
        user.setIsDeleted(true);
        user.setDeletedAt(LocalDateTime.now().withNano(0));
        userRepository.save(user);
        memberRepository.deleteAll(memberRepository.findByUserIdOrderByRequestedAtDesc(user.getId()));
    }

    public Map<String, Object> getStats() {

        Map<String, Object> stats = new HashMap<>();

        stats.put("osszes", userRepository.count());
        stats.put("diakok", userRepository.countByRole(STUDENT));
        stats.put("tanarok", userRepository.countByRole(TEACHER));
        stats.put("tiltott", userRepository.countByIsBanned(true));

        return stats;
    }

    // --- Közös ellenőrzések ---

    // Csak tanár vagy admin kezelhet felhasználókat
    private User requireManager(Integer actorId) {

        User actor = userRepository
                .findById(actorId == null ? -1 : actorId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));

        if (!TEACHER.equals(actor.getRole()) && !ADMIN.equals(actor.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ehhez a művelethez tanári jogosultság kell!");
        }
        return actor;
    }

    // A kezelhető felhasználó: létezik, nem a művelet végzője, admint csak admin módosíthat,
    // a tanár csak a saját iskolájának tagját kezelheti, az alapítót pedig csak az admin
    private User findManageableUser(Integer id, Integer actorId) {

        User actor = requireManager(actorId);

        if (actor.getId().equals(id)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Saját magadon nem hajthatod végre ezt a műveletet!");
        }

        User user = userRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Felhasználó nem található!"));

        if (ADMIN.equals(user.getRole()) && !ADMIN.equals(actor.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Admin fiókját csak admin módosíthatja!");
        }
        if (!ADMIN.equals(actor.getRole())) {
            boolean sameSchool = actor.getSchoolId() != null && actor.getSchoolId().equals(user.getSchoolId());
            if (!sameSchool) {
                throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a saját iskolád tagjait kezelheted!");
            }
            if (isFounder(user)) {
                throw new ApiException(HttpStatus.FORBIDDEN, null, "Az alapítót csak az admin kezelheti!");
            }
        }
        return user;
    }

    // A tagság szerepe a user.role tükre: a kettőt együtt kell tartani
    private void syncMembershipRole(User user, String role) {

        if (user.getSchoolId() == null) {
            return;
        }
        memberRepository
                .findBySchoolIdAndUserId(user.getSchoolId(), user.getId())
                .ifPresent(member -> {
                    member.setRole(role);
                    memberRepository.save(member);
                });
    }

    private boolean isFounder(User user) {

        return user.getSchoolId() != null && memberRepository
                .findBySchoolIdAndUserId(user.getSchoolId(), user.getId())
                .map(member -> Boolean.TRUE.equals(member.getFounder()))
                .orElse(false);
    }

    // Az adott felhasználók közül kik az iskolájuk alapítói
    private Set<Integer> founderIdsOf(List<User> users) {

        return users.stream()
                .map(User::getSchoolId)
                .filter(id -> id != null)
                .distinct()
                .flatMap(schoolId -> memberRepository.findBySchoolIdAndStatus(schoolId, MembershipStatus.ACTIVE).stream())
                .filter(member -> Boolean.TRUE.equals(member.getFounder()))
                .map(SchoolMember::getUserId)
                .collect(Collectors.toSet());
    }

    // A szakkörrel rendelkező tanár nem válhat diákká és nem törölhető (a szakkörei árván maradnának)
    private void requireNoClubs(User user) {

        if (!clubRepository.findByTeacherIdAndDeletedFalse(user.getId()).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A tanárnak még vannak szakkörei, előbb töröld őket!");
        }
    }

    private UserResponse save(User user) {

        user.setUpdatedAt(LocalDateTime.now().withNano(0));
        return toResponse(userRepository.save(user), isFounder(user));
    }

    private UserResponse toResponse(User user, boolean founder) {

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                Boolean.TRUE.equals(user.getIsBanned()),
                founder,
                user.getCreatedAt());
    }
}
