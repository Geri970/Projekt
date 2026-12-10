package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.AboutUpdateRequest;
import hu.csongor.demo.dto.request.PasswordChangeRequest;
import hu.csongor.demo.dto.request.ProfileUpdateRequest;
import hu.csongor.demo.dto.response.AccountResponse;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.UserData;
import hu.csongor.demo.procedure.UserProcedures;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

// A bejelentkezett felhasználó saját fiókja: adatok lekérése, módosítása, jelszócsere, "Rólam" rész.
// A belépést érintő módosításhoz (név, e-mail, jelszó) a jelenlegi jelszó is kell. A "Rólam" rész (bemutatkozás, avatar, osztály)
// jelszó nélkül módosítható. Mindegyik csak a saját fiókra hívható: a controller a tokenhez köti az azonosítót.
//egységes hiba belépésnél, hibák jelzése
@Service
public class AccountService {

    private final UserProcedures users;
    private final ActiveUsers activeUsers;
    private final BCryptPasswordEncoder passwordEncoder;
    private final AccountValidator accountValidator;

    public AccountService(
            UserProcedures users,
            ActiveUsers activeUsers,
            BCryptPasswordEncoder passwordEncoder,
            AccountValidator accountValidator) {

        this.users = users;
        this.activeUsers = activeUsers;
        this.passwordEncoder = passwordEncoder;
        this.accountValidator = accountValidator;
    }

    // Hibák: 404 (nincs ilyen, vagy törölt fiók)
    public AccountResponse getAccount(Integer id) {

        return toResponse(activeUsers.require(id));
    }

    // Hibák: 404, 400 (hibás név / e-mail), 403 (hibás jelenlegi jelszó), 409 (foglalt név / e-mail)
    @Transactional
    public AccountResponse updateProfile(Integer id, ProfileUpdateRequest request) {

        UserData user = activeUsers.require(id);
        requireCurrentPassword(user, request.currentPassword());

        String username = trimmed(request.username());
        String email = trimmed(request.email()).toLowerCase();

        accountValidator.validateUsername(username);
        accountValidator.validateEmail(email);

        UserProcedures.Conflict conflict = users.findConflict(username, email, id);
        if (conflict.nameTaken()) {
            throw new ApiException(HttpStatus.CONFLICT, "username", "Ez a felhasználónév már foglalt");
        }
        if (conflict.emailTaken()) {
            throw new ApiException(HttpStatus.CONFLICT, "email", "Ezzel az e-mail címmel már van fiók");
        }

        users.updateProfile(id, username, email, now());
        return getAccount(id);
    }

    // Hibák: 404, 400 (hosszú bemutatkozás, ismeretlen avatar / szín, hibás osztály). Az iskola nem itt állítható: az iskolai tagságból jön.
    @Transactional
    public AccountResponse updateAbout(Integer id, AboutUpdateRequest request) {

        UserData user = activeUsers.require(id);

        String bio = trimmed(request.bio());
        String avatar = trimmed(request.avatar());
        String avatarColor = trimmed(request.avatarColor());
        String className = trimmed(request.className());

        accountValidator.validateBio(bio);
        accountValidator.validateAvatar(avatar);
        accountValidator.validateAvatarColor(avatarColor);
        accountValidator.validateClassName(className);

        if (!className.isEmpty() && !Role.STUDENT.equals(user.role())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "className", "Az osztály csak diákoknál adható meg");
        }

        users.updateAbout(id, emptyToNull(bio), emptyToNull(avatar), emptyToNull(avatarColor), emptyToNull(className), now());
        return getAccount(id);
    }

    // Hibák: 404, 400 (rövid / hosszú új jelszó), 403 (hibás jelenlegi jelszó)
    public void changePassword(Integer id, PasswordChangeRequest request) {

        UserData user = activeUsers.require(id);
        requireCurrentPassword(user, request.currentPassword());

        String newPassword = request.newPassword() == null ? "" : request.newPassword();
        accountValidator.validatePassword(newPassword, "newPassword");

        users.setPassword(id, passwordEncoder.encode(newPassword), now());
    }

    // --- Segédmetódusok ---

    private void requireCurrentPassword(UserData user, String currentPassword) {

        String password = currentPassword == null ? "" : currentPassword;
        if (!passwordEncoder.matches(password, user.passwordHash())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "currentPassword", "A jelenlegi jelszó hibás");
        }
    }

    private LocalDateTime now() {
        return LocalDateTime.now().withNano(0);
    }

    private String trimmed(String value) {
        return value == null ? "" : value.trim();
    }

    private String emptyToNull(String value) {
        return value.isEmpty() ? null : value;
    }

    private AccountResponse toResponse(UserData user) {

        return new AccountResponse(
                user.id(),
                user.name(),
                user.email(),
                user.role(),
                user.banned(),
                user.createdAt(),
                user.bio(),
                user.avatar(),
                user.avatarColor(),
                user.schoolId(),
                user.schoolName(),
                user.className());
    }
}
