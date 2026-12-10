package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A belépés második lépése: a jelszó után kapott challenge jegy és a hitelesítő alkalmazás 6 jegyű kódja.
@JsonIgnoreProperties(ignoreUnknown = true)
public record TwoFactorVerifyRequest(
        String challenge,
        String code) {
}
