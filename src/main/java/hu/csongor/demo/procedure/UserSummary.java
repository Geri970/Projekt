package hu.csongor.demo.procedure;

import java.time.LocalDateTime;

// Egy sor a felhasználólistából (sp_user_list_* és sp_user_summary): a kezeléshez szükséges adatok, jelszó nélkül.
public record UserSummary(
        Integer id,
        String name,
        String email,
        String role,
        boolean banned,
        boolean founder,
        String schoolName,
        LocalDateTime createdAt,
        Integer schoolId,
        boolean deleted) {
}
