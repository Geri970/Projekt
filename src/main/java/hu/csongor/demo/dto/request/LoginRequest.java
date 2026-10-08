package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A bejelentkezési kérés adatai. Külön DTO, hogy a kliens ne tudjon más User-mezőket beküldeni.
@JsonIgnoreProperties(ignoreUnknown = true)
public record LoginRequest(
        String username,
        String password) {
}