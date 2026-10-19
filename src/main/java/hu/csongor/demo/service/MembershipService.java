package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.MembershipRequest;
import hu.csongor.demo.dto.response.MembershipResponse;
import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.School;
import hu.csongor.demo.entity.SchoolMember;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.SchoolMemberRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// Az iskolai csatlakozás: a diák kérelmet küld, az iskola tanárai döntenek. Egy felhasználó egyszerre egy iskola tagja lehet
// (az aktív tagság iskolája a user.school_id oszlopban is megjelenik, így a többi oldal egyszerűen kérdezheti).
@Service
public class MembershipService {

    private final SchoolMemberRepository memberRepository;
    private final SchoolRepository schoolRepository;
    private final UserRepository userRepository;
    private final SchoolAccess access;

    public MembershipService(
            SchoolMemberRepository memberRepository,
            SchoolRepository schoolRepository,
            UserRepository userRepository,
            SchoolAccess access) {

        this.memberRepository = memberRepository;
        this.schoolRepository = schoolRepository;
        this.userRepository = userRepository;
        this.access = access;
    }

    // --- Diák ---

    // Hibák: 403 (nem diák), 404 (nincs ilyen felhasználó / iskola), 400 (az iskola nincs jóváhagyva), 409 (már tag / van függő kérelme)
    public MembershipResponse requestToJoin(MembershipRequest request) {

        User user = access.findActiveUser(request.userId());
        if (!Role.STUDENT.equals(user.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak diák kérhet csatlakozást iskolához!");
        }

        School school = access.findActiveSchool(request.schoolId());
        if (!SchoolStatus.isApproved(school.getStatusz())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "schoolId", "Az iskola nincs jóváhagyva!");
        }
        if (memberRepository.existsByUserIdAndStatus(user.getId(), MembershipStatus.ACTIVE)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Már tagja vagy egy iskolának!");
        }
        if (memberRepository.existsByUserIdAndStatus(user.getId(), MembershipStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Már van függő csatlakozási kérelmed!");
        }
        if (schoolRepository.existsByFounderIdAndStatuszIgnoreCaseAndIsDeletedFalse(user.getId(), SchoolStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Az iskola-kérelmed még elbírálásra vár!");
        }

        // Elutasítás után ugyanahhoz az iskolához újra lehet kérni: a meglévő sort élesztjük újra
        SchoolMember member = memberRepository
                .findBySchoolIdAndUserId(school.getId(), user.getId())
                .orElseGet(SchoolMember::new);
        member.setSchoolId(school.getId());
        member.setUserId(user.getId());
        member.setRole(Role.STUDENT);
        member.setFounder(false);
        member.setStatus(MembershipStatus.PENDING);
        member.setRequestedAt(LocalDateTime.now().withNano(0));
        member.setDecidedAt(null);
        member.setDecidedBy(null);

        return toResponses(List.of(memberRepository.save(member))).get(0);
    }

    // A felhasználó összes iskolai kapcsolata (a legújabb elöl)
    public List<MembershipResponse> getUserMemberships(Integer userId) {

        access.findActiveUser(userId);
        return toResponses(memberRepository.findByUserIdOrderByRequestedAtDesc(userId));
    }

    // A saját, még el nem bírált kérelem visszavonása. Hibák: 403 (nem a sajátja), 404, 409 (már el van bírálva)
    public void cancelRequest(Integer membershipId, Integer userId) {

        SchoolMember member = findMember(membershipId);
        if (!member.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Csak a saját kérelmedet vonhatod vissza!");
        }
        if (!MembershipStatus.PENDING.equals(member.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Csak függő kérelem vonható vissza!");
        }
        memberRepository.delete(member);
    }

    // Kilépés az iskolából (a saját aktív tagság megszüntetése). A tag visszaváltozik "iskola nélküli" diákká,
    // és bármikor csatlakozhat másik iskolához. A tanár szakkörei az utódjáig tanár nélkül maradnak.
    // Hibák: 403 (az alapító nem léphet ki), 404 (nincs aktív tagság)
    @Transactional
    public void leave(Integer userId) {

        User user = access.findActiveUser(userId);
        SchoolMember member = memberRepository
                .findByUserIdOrderByRequestedAtDesc(userId)
                .stream()
                .filter(found -> MembershipStatus.ACTIVE.equals(found.getStatus()))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nem vagy tagja egy iskolának sem!"));

        if (Boolean.TRUE.equals(member.getFounder())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null,
                    "Az alapító nem léphet ki az iskolából, az alapítói rangot csak az admin vonhatja meg!");
        }

        user.setSchoolId(null);
        if (Role.TEACHER.equals(user.getRole())) {
            user.setRole(Role.STUDENT);
        }
        user.setUpdatedAt(LocalDateTime.now().withNano(0));
        userRepository.save(user);
        memberRepository.delete(member);
    }

    // --- Az iskola tanárai ---

    // Az iskola függő kérelmei. Hibák: 403 (nem az iskola tanára), 404
    public List<MembershipResponse> getPendingRequests(Integer schoolId, Integer actorId) {

        access.requireSchoolTeacher(actorId, schoolId);
        return toResponses(memberRepository
                .findBySchoolIdAndStatusOrderByRequestedAtAsc(schoolId, MembershipStatus.PENDING));
    }

    // Elfogadás: a diák az iskola tagja lesz. Hibák: 403, 404, 409 (már el van bírálva / a diák közben máshol tag lett)
    @Transactional
    public MembershipResponse decide(Integer membershipId, Integer actorId, boolean approve) {

        SchoolMember member = findMember(membershipId);
        access.requireSchoolTeacher(actorId, member.getSchoolId());
        if (!MembershipStatus.PENDING.equals(member.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, null, "Ez a kérelem már el van bírálva!");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        if (approve) {
            User student = access.findActiveUser(member.getUserId());
            if (memberRepository.existsByUserIdAndStatus(student.getId(), MembershipStatus.ACTIVE)) {
                throw new ApiException(HttpStatus.CONFLICT, null, "A diák közben másik iskola tagja lett!");
            }
            student.setSchoolId(member.getSchoolId());
            student.setUpdatedAt(now);
            userRepository.save(student);
        }

        member.setStatus(approve ? MembershipStatus.ACTIVE : MembershipStatus.REJECTED);
        member.setDecidedAt(now);
        member.setDecidedBy(actorId);

        return toResponses(List.of(memberRepository.save(member))).get(0);
    }

    // --- Segédmetódusok ---

    private SchoolMember findMember(Integer id) {

        return memberRepository
                .findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen kérelem!"));
    }

    // A listához az iskolák és a felhasználók egy-egy kéréssel töltődnek (nem soronként)
    private List<MembershipResponse> toResponses(List<SchoolMember> members) {

        Map<Integer, School> schools = indexById(
                schoolRepository.findAllById(idsOf(members, SchoolMember::getSchoolId)), School::getId);
        Map<Integer, User> users = indexById(
                userRepository.findAllById(idsOf(members, SchoolMember::getUserId)), User::getId);

        return members.stream().map(member -> {
            School school = schools.get(member.getSchoolId());
            User user = users.get(member.getUserId());
            return new MembershipResponse(
                    member.getId(),
                    member.getSchoolId(),
                    school == null ? null : school.getName(),
                    school == null ? null : school.getVaros(),
                    member.getUserId(),
                    user == null ? null : user.getName(),
                    user == null ? null : user.getEmail(),
                    member.getRole(),
                    Boolean.TRUE.equals(member.getFounder()),
                    member.getStatus(),
                    member.getRequestedAt());
        }).toList();
    }

    private Collection<Integer> idsOf(List<SchoolMember> members, Function<SchoolMember, Integer> idGetter) {
        return members.stream().map(idGetter).distinct().toList();
    }

    private <T> Map<Integer, T> indexById(List<T> items, Function<T, Integer> idGetter) {
        return items.stream().collect(Collectors.toMap(idGetter, Function.identity()));
    }
}
