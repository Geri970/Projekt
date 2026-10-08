package hu.csongor.demo.repository;

import hu.csongor.demo.entity.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ApplicationRepository
        extends JpaRepository<Application, Integer> {
    boolean existsByUserIdAndClubId(
            Integer userId,
            Integer clubId
    );
    boolean existsByUserIdAndClubIdAndStatusz(
            Integer userId,
            Integer clubId,
            String statusz
    );

    List<Application> findByUserId(Integer userId);
    List<Application> findByClubId(Integer clubId);
    Long countByClubId(
            Integer clubId
    );
    Long countByClubIdAndStatuszNot(
            Integer clubId,
            String statusz
    );

    List<Application> findByClubIdIn(List<Integer> clubIds);
}
