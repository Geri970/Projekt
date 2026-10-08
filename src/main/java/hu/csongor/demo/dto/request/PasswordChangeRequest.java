package hu.csongor.demo.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// A jelszócsere kérése: a jelenlegi és az új jelszó.
@JsonIgnoreProperties(ignoreUnknown = true)
public record PasswordChangeRequest(
        String currentPassword,
        String newPassword) {
}
