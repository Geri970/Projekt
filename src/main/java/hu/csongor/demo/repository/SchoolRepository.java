package hu.csongor.demo.repository;

import hu.csongor.demo.entity.School;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SchoolRepository
        extends JpaRepository<School, Integer> {

    // Foglalt név / OM azonosító: csak a függő vagy elfogadott, nem törölt iskola számít (az elutasított vagy visszavont nem)
    boolean existsByNameIgnoreCaseAndStatuszIgnoreCaseAndIsDeletedFalse(String name, String statusz);

    boolean existsByOmAzonositoAndStatuszIgnoreCaseAndIsDeletedFalse(String omAzonosito, String statusz);

    // A régi adatok az állapotot kisbetűvel is tárolhatják, ezért a kis- és nagybetű nem számít
    List<School> findByStatuszIgnoreCaseAndIsDeletedFalse(
            String statusz);
    List<School> findByIsDeletedFalse();

    // Az alapító saját kérelmei, a legújabb elöl
    List<School> findByFounderIdAndIsDeletedFalseOrderByCreatedAtDesc(Integer founderId);

    boolean existsByFounderIdAndStatuszIgnoreCaseAndIsDeletedFalse(Integer founderId, String statusz);
}
