package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A saját adatok módosításának kérése. A szerepkör nem módosítható. A módosításhoz a jelenlegi jelszó kell.
@JsonIgnoreProperties(ignoreUnknown = true)
public record ProfileUpdateRequest(
        String username,
        String email,
        String currentPassword) {
}
