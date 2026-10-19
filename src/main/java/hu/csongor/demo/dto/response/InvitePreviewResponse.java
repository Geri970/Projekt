package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// A meghívó fogadó oldalának nyilvános adatai. Csak az iskola nyilvános adatait és a meghívó tanár nevét tartalmazza.
public record InvitePreviewResponse(
        Integer schoolId,
        String schoolName,
        String varos,
        long tanarokSzama,
        long diakokSzama,
        String invitedBy,
        LocalDateTime expiresAt) {
}
