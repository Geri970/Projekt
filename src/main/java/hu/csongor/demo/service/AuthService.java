package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.LoginRequest;
import hu.csongor.demo.dto.request.RegisterRequest;
import hu.csongor.demo.dto.response.AuthResponse;
import hu.csongor.demo.entity.AuditAction;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.UserData;
import hu.csongor.demo.procedure.UserProcedures;
import hu.csongor.demo.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AuthService {

    private final UserProcedures users;
    private final BCryptPasswordEncoder passwordEncoder;
    private final AccountValidator accountValidator;
    private final LoginChallengeStore challengeStore;
    private final AuditService audit;
    private final JwtService jwtService;

    public AuthService(
            UserProcedures users,
            BCryptPasswordEncoder passwordEncoder,
            AccountValidator accountValidator,
            LoginChallengeStore challengeStore,
            AuditService audit,
            JwtService jwtService) {

        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.accountValidator = accountValidator;
        this.challengeStore = challengeStore;
        this.audit = audit;
        this.jwtService = jwtService;
    }

    // Regisztrációkor mindenki diák lesz. A tanári szerepkört csak később, külön (jogosult) művelettel lehet adni.
    public AuthResponse register(RegisterRequest request) {

        String username = trimmed(request.username());
        String email = trimmed(request.email()).toLowerCase();
        String password = request.password() == null ? "" : request.password();

        validateRegistration(username, email, password);

        UserProcedures.Conflict conflict = users.findConflict(username, email, UserProcedures.NEW_ACCOUNT);
        if (conflict.nameTaken()) {
            throw new ApiException(HttpStatus.CONFLICT, "username", "Ez a felhasználónév már foglalt");
        }
        if (conflict.emailTaken()) {
            throw new ApiException(HttpStatus.CONFLICT, "email", "Ezzel az e-mail címmel már van fiók");
        }

        Integer id = users.create(username, email, passwordEncoder.encode(password), Role.STUDENT,
                LocalDateTime.now().withNano(0));

        return AuthResponse.of(id, username, Role.STUDENT, null, null, jwtService.issue(id));
    }

    // Ha a fióknál be van kapcsolva a 2FA, a jelszó után csak egy challenge jegy jár, a belépést a TwoFactorService fejezi be.
    public AuthResponse login(LoginRequest request) {

        String username = trimmed(request.username());
        String password = request.password() == null ? "" : request.password();

        UserData user = users.findByName(username).orElse(null);

        // Nem létező, törölt vagy rossz jelszavú fiók ugyanazt a hibát adja,
        // így a válaszból nem derül ki, hogy egy felhasználónév létezik-e.
        boolean credentialsValid = user != null
                && !user.deleted()
                && passwordEncoder.matches(password, user.passwordHash());

        if (!credentialsValid) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "credentials", "Hibás felhasználónév vagy jelszó");
        }

        // A tiltást csak helyes jelszó után áruljuk el
        if (user.banned()) {
            throw new ApiException(HttpStatus.FORBIDDEN, null,
                    "A fiókodat letiltották. Fordulj a tanárodhoz vagy az adminisztrátorhoz.");
        }

        if (user.hasTwoFactor()) {
            return AuthResponse.challenge(challengeStore.create(user.id()));
        }
        return completeLogin(user);
    }

    // A sikeres belépés lezárása (a jelszó, és ha kell, a 2FA-kód is rendben volt): az admin belépését naplózza
    @Transactional
    public AuthResponse completeLogin(UserData user) {

        if (Role.ADMIN.equals(user.role())) {
            audit.recordOwnAction(user.id(), user.name(), AuditAction.ADMIN_LOGIN);
        }
        return AuthResponse.of(user.id(), user.name(), user.role(), user.avatar(), user.avatarColor(),
                jwtService.issue(user.id()));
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
}
