package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.TwoFactorCodeRequest;
import hu.csongor.demo.dto.request.TwoFactorVerifyRequest;
import hu.csongor.demo.dto.response.AuthResponse;
import hu.csongor.demo.dto.response.TwoFactorSetupResponse;
import hu.csongor.demo.dto.response.TwoFactorStatusResponse;
import hu.csongor.demo.entity.AuditAction;
import hu.csongor.demo.entity.Role;
import hu.csongor.demo.exception.ApiException;
import hu.csongor.demo.procedure.UserData;
import hu.csongor.demo.procedure.UserProcedures;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

// A kétlépcsős bejelentkezés (TOTP) beállítása, kikapcsolása és a belépés második lépése.
// Beállítás: setup (jelszó) -> a titok megjelenik -> enable (a hitelesítő alkalmazás első kódja). Kikapcsolás: jelszó + kód.
// A beállítás, bekapcsolás és kikapcsolás csak a saját fiókra működik: a kérés userId-ja egyezzen a tokenével (lásd a controllert).
@Service
public class TwoFactorService {

    private static final String ISSUER = "EduSphere";

    private final UserProcedures users;
    private final ActiveUsers activeUsers;
    private final BCryptPasswordEncoder passwordEncoder;
    private final TotpService totpService;
    private final LoginChallengeStore challengeStore;
    private final AuthService authService;
    private final AuditService audit;

    public TwoFactorService(
            UserProcedures users,
            ActiveUsers activeUsers,
            BCryptPasswordEncoder passwordEncoder,
            TotpService totpService,
            LoginChallengeStore challengeStore,
            AuthService authService,
            AuditService audit) {

        this.users = users;
        this.activeUsers = activeUsers;
        this.passwordEncoder = passwordEncoder;
        this.totpService = totpService;
        this.challengeStore = challengeStore;
        this.authService = authService;
        this.audit = audit;
    }

    // Hiba: 404
    public TwoFactorStatusResponse getStatus(Integer userId) {
        return new TwoFactorStatusResponse(activeUsers.require(userId).hasTwoFactor());
    }

    // 1. lépés: új titok (a régi, meg nem erősített titok felülíródik). Hibák: 403 (field "password"), 404, 409 (már be van kapcsolva)
    @Transactional
    public TwoFactorSetupResponse setup(TwoFactorCodeRequest request) {

        UserData user = requireUserWithPassword(request);
        if (user.hasTwoFactor()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A kétlépcsős bejelentkezés már be van kapcsolva");
        }

        String secret = totpService.generateSecret();
        users.beginTotp(user.id(), secret);

        return new TwoFactorSetupResponse(secret, totpService.buildOtpauthUrl(ISSUER, user.name(), secret));
    }

    // 2. lépés: az alkalmazás első kódjával bekapcsol. Hibák: 400 (field "code", vagy nincs megkezdett beállítás), 404, 409
    @Transactional
    public void enable(TwoFactorCodeRequest request) {

        UserData user = activeUsers.require(request.userId());
        if (user.hasTwoFactor()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A kétlépcsős bejelentkezés már be van kapcsolva");
        }
        if (user.totpSecret() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, null, "Előbb indítsd el a beállítást");
        }

        long step = requireValidCode(user, request.code());
        users.enableTotp(user.id(), step);
        audit.recordOwnAction(user.id(), user.name(), AuditAction.TWO_FACTOR_ENABLED);
    }

    // Kikapcsolás: jelszó és aktuális kód is kell. Hibák: 400 / 403 (field "code" / "password"), 404, 409 (nincs bekapcsolva)
    @Transactional
    public void disable(TwoFactorCodeRequest request) {

        UserData user = requireUserWithPassword(request);
        if (!user.hasTwoFactor()) {
            throw new ApiException(HttpStatus.CONFLICT, null, "A kétlépcsős bejelentkezés nincs bekapcsolva");
        }

        requireValidCode(user, request.code());
        users.disableTotp(user.id());
        audit.recordOwnAction(user.id(), user.name(), AuditAction.TWO_FACTOR_DISABLED);
    }

    // A belépés második lépése. Hibák: 401 (lejárt jegy, vagy field "code" hibás kód), 403 (letiltott fiók)
    @Transactional
    public AuthResponse verifyLogin(TwoFactorVerifyRequest request) {

        Integer userId = challengeStore.findUserId(request.challenge())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, null, "A bejelentkezés lejárt, jelentkezz be újra"));
        UserData user = activeUsers.require(userId);

        if (user.banned()) {
            throw new ApiException(HttpStatus.FORBIDDEN, null,
                    "A fiókodat letiltották. Fordulj a tanárodhoz vagy az adminisztrátorhoz.");
        }

        long step = totpService.findMatchingStep(
                user.totpSecret(), request.code(), Instant.now().getEpochSecond(), user.totpLastStep());
        if (step == TotpService.NO_MATCH) {
            challengeStore.registerFailure(request.challenge());
            if (Role.ADMIN.equals(user.role())) {
                audit.recordOwnAction(user.id(), user.name(), AuditAction.LOGIN_2FA_FAILED);
            }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "code", "Hibás vagy már felhasznált kód");
        }

        users.setTotpStep(user.id(), step);
        challengeStore.consume(request.challenge());
        return authService.completeLogin(user);
    }

    // --- Segédmetódusok ---

    // Az érvényes kód időszelete. Hiba: 400, field = "code"
    private long requireValidCode(UserData user, String code) {

        long step = totpService.findMatchingStep(
                user.totpSecret(), code, Instant.now().getEpochSecond(), user.totpLastStep());
        if (step == TotpService.NO_MATCH) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "code", "Hibás vagy már felhasznált kód");
        }
        return step;
    }

    // A felhasználó, ha a megadott jelszó helyes. Hibák: 404, 403 (field "password")
    private UserData requireUserWithPassword(TwoFactorCodeRequest request) {

        UserData user = activeUsers.require(request.userId());
        String password = request.password() == null ? "" : request.password();
        if (!passwordEncoder.matches(password, user.passwordHash())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "password", "Hibás jelszó");
        }
        return user;
    }
}
