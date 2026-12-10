package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A regisztrációs kérés adatai. Szerepkört (role) szándékosan nem lehet megadni mert:
// aki regisztrál, mindig diák lesz. Az ismeretlen mezőket (pl. egy beküldött "teacher") figyelmen kívül hagyjuk.
@JsonIgnoreProperties(ignoreUnknown = true)
public record RegisterRequest(
        String username,
        String email,
        String password) {
}