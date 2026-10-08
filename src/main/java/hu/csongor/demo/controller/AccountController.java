package hu.csongor.demo.controller;

import hu.csongor.demo.dto.request.AboutUpdateRequest;
import hu.csongor.demo.dto.request.PasswordChangeRequest;
import hu.csongor.demo.dto.request.ProfileUpdateRequest;
import hu.csongor.demo.dto.response.AccountResponse;
import hu.csongor.demo.service.AccountService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// A felhasználó saját fiókjának végpontjai (Profil oldal).
// Hibák: 404 (nincs ilyen fiók / iskola), 400 (hibás adat), 403 (hibás jelenlegi jelszó), 409 (foglalt név / e-mail)
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping("/{id}")
    public AccountResponse getAccount(@PathVariable Integer id) {
        return accountService.getAccount(id);
    }

    @PutMapping("/{id}/profile")
    public AccountResponse updateProfile(
            @PathVariable Integer id,
            @RequestBody ProfileUpdateRequest request) {

        return accountService.updateProfile(id, request);
    }

    @PutMapping("/{id}/about")
    public AccountResponse updateAbout(
            @PathVariable Integer id,
            @RequestBody AboutUpdateRequest request) {

        return accountService.updateAbout(id, request);
    }

    @PutMapping("/{id}/password")
    public ResponseEntity<Void> changePassword(
            @PathVariable Integer id,
            @RequestBody PasswordChangeRequest request) {

        accountService.changePassword(id, request);
        return ResponseEntity.noContent().build();
    }
}
