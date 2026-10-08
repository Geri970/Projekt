package hu.csongor.demo.repository;

import hu.csongor.demo.entity.Rating;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface RatingRepository
        extends JpaRepository<Rating, Integer> {

    List<Rating> findByIsDeletedFalse();

    List<Rating> findByClubIdAndIsDeletedFalse(
            Integer szakkorId);

    // Több szakkör értékelései egyszerre (a tanári statisztikához)
    List<Rating> findByClubIdInAndIsDeletedFalse(
            Collection<Integer> szakkorIds);

    List<Rating> findByUserIdAndIsDeletedFalse(
            Integer userId);

    boolean existsByUserIdAndClubId(
            Integer userId,
            Integer clubId);

    boolean existsByUserIdAndClubIdAndIsDeletedFalse(
            Integer userId,
            Integer clubId);
}
