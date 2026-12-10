package hu.csongor.demo.dto.response;

// A sikeres regisztráció és bejelentkezés válasza. Jelszót soha nem tartalmaz.
// avatar, avatarColor: a profilkép kulcsa és háttérszíne (null, ha még nincs beállítva), a felső sáv ezt mutatja.
// Kétlépcsős belépésnél (v27) a jelszó után csak a twoFactorRequired = true és a challenge jegy van kitöltve (a többi null):
// a felhasználó adatait a POST /api/auth/2fa/verify adja a helyes kód után.
//avatar mezők
// token: az aláírt belépőjegy (JWT); minden további /api kérésben "Authorization: Bearer <token>" fejlécben kell küldeni.
public record AuthResponse(
        Integer id,
        String username,
        String role,
        String avatar,
        String avatarColor,
        boolean twoFactorRequired,
        String challenge,
        String token) {

    public static AuthResponse of(Integer id, String username, String role, String avatar, String avatarColor, String token) {
        return new AuthResponse(id, username, role, avatar, avatarColor, false, null, token);
    }

    public static AuthResponse challenge(String challenge) {
        return new AuthResponse(null, null, null, null, null, true, challenge, null);
    }
}
