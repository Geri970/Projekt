package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// A bejelentkezett felhasználó saját fiókja a Profil oldalnak (jelszót soha nem tartalmaz).
// A tanári listák UserResponse-a ennél kevesebbet tud, ezért külön típus.
//   schoolName – az iskola neve (null, ha nincs iskola megadva)
public record AccountResponse(
        Integer id,
        String name,
        String email,
        String role,
        boolean banned,
        LocalDateTime createdAt,
        String bio,
        String avatar,
        String avatarColor,
        Integer schoolId,
        String schoolName,
        String className) {
}
