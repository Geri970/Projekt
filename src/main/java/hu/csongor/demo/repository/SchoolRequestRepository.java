package hu.csongor.demo.repository;

import hu.csongor.demo.entity.SchoolRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SchoolRequestRepository
        extends JpaRepository<SchoolRequest, Integer> {

    Optional<SchoolRequest> findBySchoolId(Integer schoolId);

    // Több iskola kérelme egyszerre (a listák kirajzolásához, iskolánként külön lekérdezés helyett)
    List<SchoolRequest> findBySchoolIdIn(List<Integer> schoolIds);
}
