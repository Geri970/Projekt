package hu.csongor.demo.service;

import hu.csongor.demo.entity.School;
import hu.csongor.demo.entity.SchoolStatus;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

// Megállapítja, melyik (jóváhagyott) iskolához tartozik egy új szakkör / hirdetmény.
// Sorrend: a tanár saját iskolája (user.school_id); ha a kérés más iskolát ad meg, 403. Ha a tanárnak nincs iskolája
// (régi adat), a kérésben megadott iskola, ennek hiányában a tanár eddigi tartalmának iskolája, végül az egyetlen jóváhagyott iskola.
@Component
public class SchoolResolver {

    private final SchoolRepository schoolRepository;
    private final UserRepository userRepository;

    public SchoolResolver(SchoolRepository schoolRepository, UserRepository userRepository) {
        this.schoolRepository = schoolRepository;
        this.userRepository = userRepository;
    }

    // teacherId: a létrehozó tanár; knownSchoolId: a tanár eddigi tartalmának iskolája (csak akkor kérjük le, ha nincs más forrás)
    public Integer resolve(Integer requestedSchoolId, Integer teacherId, Supplier<Optional<Integer>> knownSchoolId) {

        Integer ownSchoolId = userRepository
                .findById(teacherId)
                .map(User::getSchoolId)
                .orElse(null);

        if (ownSchoolId != null && requestedSchoolId != null && !ownSchoolId.equals(requestedSchoolId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "schoolId", "Csak a saját iskoládhoz hozhatsz létre tartalmat!");
        }

        Integer schoolId = requestedSchoolId != null
                ? requestedSchoolId
                : (ownSchoolId != null ? ownSchoolId : knownSchoolId.get().orElseGet(this::onlyApprovedSchoolId));

        School school = schoolRepository
                .findById(schoolId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "schoolId", "Nincs ilyen iskola!"));

        if (!SchoolStatus.isApproved(school.getStatusz())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "schoolId", "Az iskola nincs jóváhagyva!");
        }
        return school.getId();
    }

    private Integer onlyApprovedSchoolId() {

        List<School> approvedSchools = schoolRepository
                .findByStatuszIgnoreCaseAndIsDeletedFalse(SchoolStatus.APPROVED);
        if (approvedSchools.size() != 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "schoolId",
                    "Nem állapítható meg az iskola, add meg az iskola azonosítóját!");
        }
        return approvedSchools.get(0).getId();
    }
}
