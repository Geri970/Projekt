package hu.csongor.demo.controller;

import hu.csongor.demo.security.AccessPolicy;
import hu.csongor.demo.security.AuthUser;
import hu.csongor.demo.dto.request.TwoFactorCodeRequest;
import hu.csongor.demo.dto.request.TwoFactorVerifyRequest;
import hu.csongor.demo.dto.response.AuthResponse;
import hu.csongor.demo.dto.response.TwoFactorSetupResponse;
import hu.csongor.demo.dto.response.TwoFactorStatusResponse;
import hu.csongor.demo.service.TwoFactorService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// A kétlépcsős bejelentkezés (TOTP) végpontjai. Hibák JSON-ban: { field, message }.
@RestController
@RequestMapping("/api/auth/2fa")
@CrossOrigin
public class TwoFactorController {

    private final TwoFactorService twoFactorService;

    public TwoFactorController(TwoFactorService twoFactorService) {
        this.twoFactorService = twoFactorService;
    }

    // { enabled: true / false }. Hiba: 404
    @GetMapping("/status")
    public TwoFactorStatusResponse status(AuthUser me, @RequestParam Integer userId) {
        AccessPolicy.requireSelf(me, userId);

        return twoFactorService.getStatus(userId);
    }

    // Törzs: { userId, password }. Siker: 200 + { secret, otpauthUrl }. Hiba: 403 (field password), 404, 409
    @PostMapping("/setup")
    public TwoFactorSetupResponse setup(AuthUser me, @RequestBody TwoFactorCodeRequest request) {
        AccessPolicy.requireSelf(me, request.userId());

        return twoFactorService.setup(request);
    }

    // Törzs: { userId, code }. Siker: 204. Hiba: 400 (field code), 404, 409
    @PostMapping("/enable")
    public ResponseEntity<Void> enable(AuthUser me, @RequestBody TwoFactorCodeRequest request) {
        AccessPolicy.requireSelf(me, request.userId());

        twoFactorService.enable(request);
        return ResponseEntity.noContent().build();
    }

    // Törzs: { userId, password, code }. Siker: 204. Hiba: 400 / 403 (field code / password), 404, 409
    @PostMapping("/disable")
    public ResponseEntity<Void> disable(AuthUser me, @RequestBody TwoFactorCodeRequest request) {
        AccessPolicy.requireSelf(me, request.userId());

        twoFactorService.disable(request);
        return ResponseEntity.noContent().build();
    }

    // A belépés második lépése. Törzs: { challenge, code }. Siker: 200 + a felhasználó adatai (mint a /login).
    // Hiba: 401 (lejárt jegy vagy hibás kód, field code), 403 (letiltott fiók)
    @PostMapping("/verify")
    public AuthResponse verify(@RequestBody TwoFactorVerifyRequest request) {
        return twoFactorService.verifyLogin(request);
    }
}
