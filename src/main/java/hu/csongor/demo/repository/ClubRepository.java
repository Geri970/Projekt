package hu.csongor.demo.repository;

import hu.csongor.demo.entity.Club;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ClubRepository
        extends JpaRepository<Club, Integer> {

    boolean existsByName(String name);
    // A törölt szakkör neve újra felhasználható
    boolean existsByNameAndDeletedFalse(String name);
    boolean existsByNameAndDeletedFalseAndIdNot(String name, Integer id);
    List<Club> findBySchoolId(Integer schoolId);
    List<Club> findByDeleted(Boolean deleted);
    List<Club> findByTeacherIdAndDeletedFalse(
            Integer teacherId);
    Long countBySchoolId(Integer schoolId);
    List<Club> findByDeletedFalse();
}
