package hu.csongor.demo.procedure;

import java.time.LocalDateTime;

// Egy iskola alapadatai az sp_school_get eljárásból (adathordozó, nem JPA entitás).
public record SchoolData(
        Integer id,
        String name,
        String city,
        String status,
        String omId,
        String institutionType,
        Integer founderId,
        LocalDateTime createdAt,
        boolean deleted) {
}
