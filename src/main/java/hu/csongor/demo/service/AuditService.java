package hu.csongor.demo.service;

import hu.csongor.demo.dto.response.AuditLogResponse;
import hu.csongor.demo.entity.AuditAction;
import hu.csongor.demo.entity.AuditLog;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

// A napló írása és olvasása. Csak létrehozni és olvasni lehet: módosító és törlő művelet szándékosan nincs.
@Service
public class AuditService {

    private static final int MAX_DETAIL_LENGTH = 500;

    private final AuditLogRepository logRepository;

    public AuditService(AuditLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    // A hívó @Transactional metódusa: a bejegyzés a művelettel együtt mentődik, vagy együtt vész el (nincs művelet napló nélkül).
    // targetId / targetName / detail elhagyható (null).
    public void record(Integer actorId, String actorName, String action, String targetType, Integer targetId, String targetName, String detail) {

        AuditLog entry = new AuditLog();
        entry.setCreatedAt(LocalDateTime.now().withNano(0));
        entry.setActorId(actorId);
        entry.setActorName(actorName);
        entry.setAction(action);
        entry.setTargetType(targetType);
        entry.setTargetId(targetId);
        entry.setTargetName(targetName);
        entry.setDetail(shortened(detail));
        logRepository.save(entry);
    }

    public void record(User actor, String action, String targetType, Integer targetId, String targetName, String detail) {
        record(actor.getId(), actor.getName(), action, targetType, targetId, targetName, detail);
    }

    // Olyan művelet, ahol a végrehajtó és a cél ugyanaz a felhasználó (belépés, 2FA ki- és bekapcsolása)
    public void recordOwnAction(Integer userId, String userName, String action) {
        record(userId, userName, action, AuditAction.TARGET_USER, userId, userName, null);
    }

    public List<AuditLogResponse> getLatest() {

        return logRepository.findTop500ByOrderByCreatedAtDescIdDesc().stream()
                .map(entry -> new AuditLogResponse(
                        entry.getId(),
                        entry.getCreatedAt(),
                        entry.getActorId(),
                        entry.getActorName(),
                        entry.getAction(),
                        entry.getTargetType(),
                        entry.getTargetId(),
                        entry.getTargetName(),
                        entry.getDetail()))
                .toList();
    }

    private String shortened(String detail) {
        if (detail == null || detail.isBlank()) {
            return null;
        }
        String trimmed = detail.trim();
        return trimmed.length() > MAX_DETAIL_LENGTH ? trimmed.substring(0, MAX_DETAIL_LENGTH) : trimmed;
    }
}
