package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.AboutUpdateRequest;
import hu.csongor.demo.dto.request.PasswordChangeRequest;
import hu.csongor.demo.dto.request.ProfileUpdateRequest;
import hu.csongor.demo.dto.response.AccountResponse;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.entity.School;
import hu.csongor.demo.repository.SchoolRepository;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

// A bejelentkezett felhasználó saját fiókja: adatok lekérése, módosítása, jelszócsere, "Rólam" rész.
// A belépést érintő módosításhoz (név, e-mail, jelszó) a jelenlegi jelszó kell: JWT hiányában ez védi a fiókot attól,
// hogy más azonosítóval módosítsák. A "Rólam" rész (bemutatkozás, avatar, osztály) jelszó nélkül módosítható.
// TODO: JWT mellett a "Rólam" végpont is csak a saját fiókra legyen hívható.
@Service
public class AccountService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final AccountValidator accountValidator;
    private final SchoolRepository schoolRepository;

    public AccountService(
            UserRepository userRepository,
            BCryptPasswordEncoder passwordEncoder,
            AccountValidator accountValidator,
            SchoolRepository schoolRepository) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.accountValidator = accountValidator;
        this.schoolRepository = schoolRepository;
    }

    // Hibák: 404 (nincs ilyen, vagy törölt fiók)
    public AccountResponse getAccount(Integer id) {

        return toResponse(findActiveUser(id));
    }

    // Hibák: 404, 400 (hibás név / e-mail), 403 (hibás jelenlegi jelszó), 409 (foglalt név / e-mail)
    public AccountResponse updateProfile(Integer id, ProfileUpdateRequest request) {

        User user = findActiveUser(id);
        requireCurrentPassword(user, request.currentPassword());

        String username = trimmed(request.username());
        String email = trimmed(request.email()).toLowerCase();

        accountValidator.validateUsername(username);
        accountValidator.validateEmail(email);

        if (userRepository.existsByNameAndIdNot(username, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "username", "Ez a felhasználónév már foglalt");
        }
        if (userRepository.existsByEmailAndIdNot(email, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "email", "Ezzel az e-mail címmel már van fiók");
        }

        user.setName(username);
        user.setEmail(email);
        user.setUpdatedAt(LocalDateTime.now().withNano(0));
        return toResponse(userRepository.save(user));
    }

    // Hibák: 404, 400 (hosszú bemutatkozás, ismeretlen avatar / szín, hibás osztály). Az iskola nem itt állítható: az iskolai tagságból jön.
    public AccountResponse updateAbout(Integer id, AboutUpdateRequest request) {

        User user = findActiveUser(id);

        String bio = trimmed(request.bio());
        String avatar = trimmed(request.avatar());
        String avatarColor = trimmed(request.avatarColor());
        String className = trimmed(request.className());

        accountValidator.validateBio(bio);
        accountValidator.validateAvatar(avatar);
        accountValidator.validateAvatarColor(avatarColor);
        accountValidator.validateClassName(className);

        if (!className.isEmpty() && !"DIAK".equals(user.getRole())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "className", "Az osztály csak diákoknál adható meg");
        }

        user.setBio(emptyToNull(bio));
        user.setAvatar(emptyToNull(avatar));
        user.setAvatarColor(emptyToNull(avatarColor));
        user.setClassName(emptyToNull(className));
        user.setUpdatedAt(LocalDateTime.now().withNano(0));
        return toResponse(userRepository.save(user));
    }

    // Hibák: 404, 400 (rövid / hosszú új jelszó), 403 (hibás jelenlegi jelszó)
    public void changePassword(Integer id, PasswordChangeRequest request) {

        User user = findActiveUser(id);
        requireCurrentPassword(user, request.currentPassword());

        String newPassword = request.newPassword() == null ? "" : request.newPassword();
        accountValidator.validatePassword(newPassword, "newPassword");

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setUpdatedAt(LocalDateTime.now().withNano(0));
        userRepository.save(user);
    }

    // --- Segédmetódusok ---

    private User findActiveUser(Integer id) {

        return userRepository
                .findById(id)
                .filter(found -> !Boolean.TRUE.equals(found.getIsDeleted()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, null, "Nincs ilyen felhasználó!"));
    }

    private void requireCurrentPassword(User user, String currentPassword) {

        String password = currentPassword == null ? "" : currentPassword;
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "currentPassword", "A jelenlegi jelszó hibás");
        }
    }

    private String trimmed(String value) {
        return value == null ? "" : value.trim();
    }

    private String emptyToNull(String value) {
        return value.isEmpty() ? null : value;
    }

    private AccountResponse toResponse(User user) {

        String schoolName = user.getSchoolId() == null ? null : schoolRepository
                .findById(user.getSchoolId())
                .map(School::getName)
                .orElse(null);

        return new AccountResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                Boolean.TRUE.equals(user.getIsBanned()),
                user.getCreatedAt(),
                user.getBio(),
                user.getAvatar(),
                user.getAvatarColor(),
                user.getSchoolId(),
                schoolName,
                user.getClassName());
    }
}
