package hu.csongor.demo.repository;

import hu.csongor.demo.entity.Notice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoticeRepository
        extends JpaRepository<Notice, Integer> {

    List<Notice> findByIsDeletedFalse();

    List<Notice> findBySchoolIdAndIsDeletedFalse(
            Integer schoolId
    );

    List<Notice> findByTeacherIdAndIsDeletedFalse(
            Integer teacherId
    );
}