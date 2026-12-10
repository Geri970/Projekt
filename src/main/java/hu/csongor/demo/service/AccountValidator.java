package hu.csongor.demo.service;

import hu.csongor.demo.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.regex.Pattern;

// A felhasználónév, az e-mail, a jelszó és a profil "Rólam" részének szabályai egy helyen (a regisztráció és a profil is ezt használja).
// Az adatbázis oszlophosszaihoz igazodik: user.name VARCHAR(50), user.email VARCHAR(255).
// Mindegyik metódus az első hibánál 400-as hibát dob a mező nevével.Validation
//Egységes validálás
@Component
public class AccountValidator {

    private static final int USERNAME_MIN_LENGTH = 3;
    private static final int USERNAME_MAX_LENGTH = 50;
    private static final int EMAIL_MAX_LENGTH = 255;
    private static final int PASSWORD_MIN_LENGTH = 8;
    // A BCrypt csak az első 72 bájtot dolgozza fel
    private static final int PASSWORD_MAX_LENGTH = 72;

    private static final int BIO_MAX_LENGTH = 200;
    private static final int CLASS_NAME_MAX_LENGTH = 10;

    // A választható avatarok és színek kulcsai. A front-end Shared/js/avatar-options.js fájlja ugyanezt a két listát tartalmazza.
    private static final Set<String> AVATARS = Set.of(
            "rocket", "robot", "ball", "rook", "note", "code", "palette", "leaf", "book", "owl", "trophy", "star",
            "cat", "dog", "dumbbell", "game", "flask");
    private static final Set<String> AVATAR_COLORS = Set.of(
            "blue", "indigo", "purple", "fuchsia", "pink", "red", "orange", "amber",
            "lime", "green", "teal", "cyan", "sky", "brown", "slate", "graphite");

    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[\\p{L}\\p{N}._-]+$");
    // Az üres osztály is érvényes (nincs megadva)
    private static final Pattern CLASS_NAME_PATTERN = Pattern.compile("^[\\p{L}\\p{N}./ -]*$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    // A mező neve a hibában: a regisztrációnál és a profilnál is "username"
    public void validateUsername(String username) {

        if (username.isEmpty()) {
            throw badRequest("username", "Add meg a felhasználóneved");
        }
        if (username.length() < USERNAME_MIN_LENGTH) {
            throw badRequest("username", "A felhasználónév legalább " + USERNAME_MIN_LENGTH + " karakter hosszú legyen");
        }
        if (username.length() > USERNAME_MAX_LENGTH || !USERNAME_PATTERN.matcher(username).matches()) {
            throw badRequest("username", "Csak betű, szám, pont, kötőjel és alsóvonás használható (legfeljebb "
                    + USERNAME_MAX_LENGTH + " karakter)");
        }
    }

    public void validateEmail(String email) {

        if (email.isEmpty()) {
            throw badRequest("email", "Add meg az e-mail címed");
        }
        if (email.length() > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.matcher(email).matches()) {
            throw badRequest("email", "Érvényes e-mail címet adj meg");
        }
    }

    // field: melyik mező alatt jelenjen meg a hiba ("password" vagy "newPassword")
    public void validatePassword(String password, String field) {

        if (password.length() < PASSWORD_MIN_LENGTH) {
            throw badRequest(field, "A jelszó legalább " + PASSWORD_MIN_LENGTH + " karakter hosszú legyen");
        }
        if (password.length() > PASSWORD_MAX_LENGTH) {
            throw badRequest(field, "A jelszó legfeljebb " + PASSWORD_MAX_LENGTH + " karakter hosszú lehet");
        }
    }

    // Az üres bemutatkozás megengedett (null-ra cserélődik a mentéskor)
    public void validateBio(String bio) {

        if (bio.length() > BIO_MAX_LENGTH) {
            throw badRequest("bio", "A bemutatkozás legfeljebb " + BIO_MAX_LENGTH + " karakter lehet");
        }
    }

    public void validateAvatar(String avatar) {

        if (!avatar.isEmpty() && !AVATARS.contains(avatar)) {
            throw badRequest("avatar", "Ismeretlen avatar");
        }
    }

    public void validateAvatarColor(String color) {

        if (!color.isEmpty() && !AVATAR_COLORS.contains(color)) {
            throw badRequest("avatarColor", "Ismeretlen szín");
        }
    }

    public void validateClassName(String className) {

        if (className.length() > CLASS_NAME_MAX_LENGTH || !CLASS_NAME_PATTERN.matcher(className).matches()) {
            throw badRequest("className", "Az osztály legfeljebb " + CLASS_NAME_MAX_LENGTH
                    + " karakter lehet (betű, szám, pont, törtvonal, kötőjel), pl. 13.B");
        }
    }

    private ApiException badRequest(String field, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, field, message);
    }
}
