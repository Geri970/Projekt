package hu.csongor.demo.service;

import hu.csongor.demo.exception.ApiException;
import org.springframework.http.HttpStatus;

// Az admin műveletek indokának ellenőrzése (elutasítás, felfüggesztés, tiltás, rangmegvonás). Egy helyen van, hogy ne másolódjon.
public final class ReasonValidator {

    public static final int MAX_REASON_LENGTH = 500;

    private ReasonValidator() {
    }

    // Kötelező indok: a levágott szöveget adja vissza. Hiba: 400, field = "reason"
    public static String require(String reason) {

        String clean = reason == null ? "" : reason.trim();
        if (clean.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "reason", "Add meg az indokot");
        }
        if (clean.length() > MAX_REASON_LENGTH) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "reason", "Az indok legfeljebb " + MAX_REASON_LENGTH + " karakter lehet");
        }
        return clean;
    }
}
