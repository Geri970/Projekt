package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A 2FA beállításának lépései: a titok megkezdéséhez a jelszó (password), a bekapcsoláshoz a kód (code),
// a kikapcsoláshoz mindkettő kell. Amelyik az adott lépésnél nem kell, az elhagyható.
@JsonIgnoreProperties(ignoreUnknown = true)
public record TwoFactorCodeRequest(
        Integer userId,
        String password,
        String code) {
}