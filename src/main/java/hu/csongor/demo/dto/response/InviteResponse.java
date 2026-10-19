package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// Az iskola érvényes meghívója a tanárnak (a Meghívó link ablakhoz).
//   code        – a link végén lévő kód
//   joinedCount – hányan csatlakoztak már ezzel a meghívóval
public record InviteResponse(
        String code,
        LocalDateTime createdAt,
        LocalDateTime expiresAt,
        long joinedCount) {
}
