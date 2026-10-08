package hu.csongor.demo.dto.response;

// A sikeres regisztráció és bejelentkezés válasza. Jelszót soha nem tartalmaz.
// avatar, avatarColor: a profilkép kulcsa és háttérszíne (null, ha még nincs beállítva), a felső sáv ezt mutatja.
public record AuthResponse(
        Integer id,
        String username,
        String role,
        String avatar,
        String avatarColor) {
}
