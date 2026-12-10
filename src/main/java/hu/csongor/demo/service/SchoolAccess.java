package hu.csongor.demo.service;

import hu.csongor.demo.entity.MembershipStatus;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.entity.School;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.SchoolMemberRepository;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

// Közös ellenőrzések az iskolához kötődő műveletekhez (tagság, meghívó): létezik-e az iskola / felhasználó,
// és az iskola aktív tanára vagy az admin végzi-e a műveletet. Egy helyen van, hogy ne másolódjon a szabály.
@Component
public class SchoolAccess {

    private final SchoolMemberRepository memberRepository;
    private final SchoolRepository schoolRepository;
    private final UserRepository userRepository;

    public SchoolAccess(
            SchoolMemberRepository memberRepository,
            SchoolRepository schoolRepository,
            UserRepository userRepository) {

        this.memberRepository = memberRepository;
        this.schoolRepository = schoolRepository;
        this.userRepository = userRepository;
    }

    // Az iskola aktív tanára vagy az admin kell. Hibák: 404 (iskola / felhasználó), 403
    public User requireSchoolTeacher(Integer actorId, Integer schoolId) {

        findActiveSchool(schoolId);
        User actor = findActiveUser(actorId);

        boolean isAdmin = Role.ADMIN.equals(actor.getRole());
        boolean isSchoolTeacher = memberRepository.existsBySchoolIdAndUserIdAndRoleAndStatus(
                schoolId, actorId, Role.TEACHER, MembershipStatus.ACTIVE);

        if (!isAdmin && !isSchoolTeacher) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ehhez az iskola tanára kell lenned!");
        }
        return actor;
    }

    // Csak az admin végezheti. Hibák: 404 (nincs ilyen felhasználó), 403
    public User requireAdmin(Integer actorId) {

        User actor = findActiveUser(actorId);
        if (!Role.ADMIN.equals(actor.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null, "Ehhez adminisztrátori jogosultság kell!");
        }
        return actor;
    }

    public School findActiveSchool(Integer id) {

        if (id == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "schoolId", "Nincs ilyen iskola!");
        }
        return schoolRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "schoolId", "Nincs ilyen iskola!"));
    }

    public User findActiveUser(Integer id) {

        if (id == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!");
        }
        return userRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));
    }
}
