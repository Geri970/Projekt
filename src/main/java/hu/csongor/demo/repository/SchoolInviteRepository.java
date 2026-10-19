package hu.csongor.demo.repository;

import hu.csongor.demo.entity.SchoolInvite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SchoolInviteRepository
        extends JpaRepository<SchoolInvite, Integer> {

    Optional<SchoolInvite> findByCode(String code);

    boolean existsByCode(String code);

    // Az iskola még vissza nem vont meghívói (a lejáratot a szolgáltatás nézi)
    List<SchoolInvite> findBySchoolIdAndRevokedAtIsNull(Integer schoolId);
}
