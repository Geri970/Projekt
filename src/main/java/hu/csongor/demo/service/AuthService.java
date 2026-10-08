package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.LoginRequest;
import hu.csongor.demo.dto.request.RegisterRequest;
import hu.csongor.demo.dto.response.AuthResponse;
import hu.csongor.demo.entity.User;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AuthService {

    // Regisztrációkor mindenki diák lesz. A tanári szerepkört csak később, külön (jogosult) művelettel lehet adni.
    private static final String ROLE_STUDENT = "DIAK";

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final AccountValidator accountValidator;

    public AuthService(
            UserRepository userRepository,
            BCryptPasswordEncoder passwordEncoder,
            AccountValidator accountValidator) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.accountValidator = accountValidator;
    }

    public AuthResponse register(RegisterRequest request) {

        String username = trimmed(request.username());
        String email = trimmed(request.email()).toLowerCase();
        String password = request.password() == null ? "" : request.password();

        validateRegistration(username, email, password);

        if (userRepository.existsByName(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "username", "Ez a felhasználónév már foglalt");
        }
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "email", "Ezzel az e-mail címmel már van fiók");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);

        User user = new User();
        user.setName(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(ROLE_STUDENT);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        user.setIsDeleted(false);
        user.setIsBanned(false);

        userRepository.save(user);

        return toAuthResponse(user);
    }

    public AuthResponse login(LoginRequest request) {

        String username = trimmed(request.username());
        String password = request.password() == null ? "" : request.password();

        User user = userRepository.findByName(username);

        // Nem létező, törölt vagy rossz jelszavú fiók ugyanazt a hibát adja,
        // így a válaszból nem derül ki, hogy egy felhasználónév létezik-e.
        boolean credentialsValid = user != null
                && !Boolean.TRUE.equals(user.getIsDeleted())
                && passwordEncoder.matches(password, user.getPassword());

        if (!credentialsValid) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "credentials", "Hibás felhasználónév vagy jelszó");
        }

        // A tiltást csak helyes jelszó után áruljuk el
        if (Boolean.TRUE.equals(user.getIsBanned())) {
            throw new ApiException(HttpStatus.FORBIDDEN, null,
                    "A fiókodat letiltották. Fordulj a tanárodhoz vagy az adminisztrátorhoz.");
        }

        return toAuthResponse(user);
    }

    // --- Segédmetódusok ---

    // Az első hibás mezőnél megáll, és 400-as hibát dob a mező nevével
    private void validateRegistration(String username, String email, String password) {

        accountValidator.validateUsername(username);
        accountValidator.validateEmail(email);
        accountValidator.validatePassword(password, "password");
    }

    // null esetén üres szöveget ad, így nem kell mindenhol null-ellenőrzés
    private String trimmed(String value) {
        return value == null ? "" : value.trim();
    }

    private AuthResponse toAuthResponse(User user) {
        return new AuthResponse(user.getId(), user.getName(), user.getRole(), user.getAvatar(), user.getAvatarColor());
    }
}

