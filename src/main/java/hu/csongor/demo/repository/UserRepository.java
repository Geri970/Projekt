package hu.csongor.demo.repository;

import hu.csongor.demo.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UserRepository
        extends JpaRepository<User, Integer> {

    boolean existsByName(String name);

    boolean existsByEmail(String email);

    // A profil módosításakor a saját rekordot nem számítjuk ütközésnek
    boolean existsByNameAndIdNot(String name, Integer id);

    boolean existsByEmailAndIdNot(String email, Integer id);

    User findByName(String name);

    Integer countByRole(String role);
    List<User> findByIsDeleted(Boolean isDeleted);

    Integer countByIsBanned(Boolean isBanned);

    // Az iskola felhasználói (a tanári felhasználólistához)
    List<User> findBySchoolIdAndIsDeleted(Integer schoolId, Boolean isDeleted);
}
