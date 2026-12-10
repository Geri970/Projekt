package hu.csongor.demo.repository;

import hu.csongor.demo.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository
        extends JpaRepository<AuditLog, Integer> {

    // A legutóbbi 500 bejegyzés, a legújabb elöl
    List<AuditLog> findTop500ByOrderByCreatedAtDescIdDesc();
}