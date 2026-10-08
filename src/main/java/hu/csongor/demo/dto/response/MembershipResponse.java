package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// Egy iskolai kapcsolat (kérelem vagy tagság). Jelszót soha nem tartalmaz.
//   role   – "DIAK" vagy "TANAR" (az iskolán belül)
//   status – "PENDING", "ACTIVE" vagy "REJECTED"
public record MembershipResponse(
        Integer id,
        Integer schoolId,
        String schoolName,
        String varos,
        Integer userId,
        String userName,
        String userEmail,
        String role,
        boolean founder,
        String status,
        LocalDateTime requestedAt) {
}
