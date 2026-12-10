package hu.csongor.demo.controller;

import hu.csongor.demo.dto.request.LoginRequest;
import hu.csongor.demo.dto.request.RegisterRequest;
import hu.csongor.demo.dto.response.AuthResponse;
import hu.csongor.demo.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
//Statuszkodok commentelve
@RestController
@RequestMapping("/api/auth")
@CrossOrigin
public class AuthController {

    private final AuthService authService;

    public AuthController(
            AuthService authService) {

        this.authService = authService;
    }

    // Siker: 201 Created és a létrehozott felhasználó adatai
    // Hiba: 400 (hibás adat) vagy 409 (foglalt név / e-mail), JSON-nal: { field, message )
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @RequestBody RegisterRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(authService.register(request));
    }

    // Siker: 200 OK és a felhasználó adatai
    // Hiba: 401 (hibás név vagy jelszó) vagy 403 (letiltott fiók), JSON-nal: {field, message};
    @PostMapping("/login")
    public AuthResponse login(
            @RequestBody LoginRequest request) {

        return authService.login(request);
    }
}