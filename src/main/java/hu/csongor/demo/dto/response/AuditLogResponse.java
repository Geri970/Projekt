package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// Egy naplóbejegyzés az admin Napló oldalának. action: az AuditAction kulcsa; targetType: "SCHOOL" / "USER" / null.
public record AuditLogResponse(
        Integer id,
        LocalDateTime createdAt,
        Integer actorId,
        String actorName,
        String action,
        String targetType,
        Integer targetId,
        String targetName,
        String detail) {
}
