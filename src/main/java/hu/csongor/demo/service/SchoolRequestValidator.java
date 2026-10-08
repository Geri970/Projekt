package hu.csongor.demo.service;

import hu.csongor.demo.dto.request.SchoolCreateRequest;
import hu.csongor.demo.entity.RequesterPosition;
import hu.csongor.demo.entity.SchoolType;
import hu.csongor.demo.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.regex.Pattern;

// Az iskola-alapítási kérelem mezőinek ellenőrzése. A kapott kérésnek már "trimmed()" másolatot kell adni.
// Az első hibás mezőnél 400-at dob a mező nevével (field), amit a front-end a mező alatt jelenít meg.
@Component
public class SchoolRequestValidator {

    private static final Pattern OM_ID = Pattern.compile("\\d{6}");
    private static final Pattern POSTAL_CODE = Pattern.compile("\\d{4}");
    private static final Pattern PHONE = Pattern.compile("\\+?[0-9 ()/-]{7,20}");
    private static final Pattern EMAIL = Pattern.compile("[^@\\s]+@[^@\\s]+\\.[^@\\s]+");
    private static final Pattern WEBSITE = Pattern.compile("https?://[^\\s]+");

    public void validate(SchoolCreateRequest request) {

        requireText("name", request.name(), 120, "Add meg az iskola nevét", "Az iskola neve");
        requirePattern("omAzonosito", request.omAzonosito(), OM_ID, "Az OM azonosító 6 számjegy");
        requireOneOf("intezmenyTipus", request.intezmenyTipus(), SchoolType.ALL, "Válassz intézménytípust");
        optionalText("fenntarto", request.fenntarto(), 120, "A fenntartó");
        optionalPattern("weboldal", request.weboldal(), WEBSITE, 255, "A weboldal címe http:// vagy https:// kezdetű legyen");

        requirePattern("iranyitoszam", request.iranyitoszam(), POSTAL_CODE, "Az irányítószám 4 számjegy");
        requireText("varos", request.varos(), 80, "Add meg a települést", "A település");
        requireText("utca", request.utca(), 120, "Add meg az utcát és a házszámot", "Az utca, házszám");
        requirePattern("titkarsagTelefon", request.titkarsagTelefon(), PHONE, "Érvényes telefonszámot adj meg");
        requirePattern("iskolaEmail", request.iskolaEmail(), EMAIL, "Érvényes e-mail címet adj meg");

        requireText("igazgatoNev", request.igazgatoNev(), 100, "Add meg az igazgató nevét", "Az igazgató neve");
        optionalText("igazgatohelyettesNev", request.igazgatohelyettesNev(), 100, "Az igazgatóhelyettes neve");
        optionalPattern("igazgatoEmail", request.igazgatoEmail(), EMAIL, 255, "Érvényes e-mail címet adj meg");

        requireText("kerelmezoNev", request.kerelmezoNev(), 100, "Add meg a teljes neved", "A név");
        requireOneOf("beosztas", request.beosztas(), RequesterPosition.ALL, "Válaszd ki a beosztásod");
        requirePattern("kerelmezoTelefon", request.kerelmezoTelefon(), PHONE, "Érvényes telefonszámot adj meg");
        optionalPattern("kerelmezoEmail", request.kerelmezoEmail(), EMAIL, 255, "Érvényes e-mail címet adj meg");

        if (!request.adatkezelesElfogadva()) {
            throw bad("adatkezelesElfogadva", "Az adatkezelési tájékoztató elfogadása kötelező");
        }
        if (!request.nyilatkozatElfogadva()) {
            throw bad("nyilatkozatElfogadva", "A nyilatkozat megtétele kötelező");
        }
    }

    private void requireText(String field, String value, int maxLength, String requiredMessage, String subject) {
        if (value.isEmpty()) {
            throw bad(field, requiredMessage);
        }
        optionalText(field, value, maxLength, subject);
    }

    private void optionalText(String field, String value, int maxLength, String subject) {
        if (value.length() > maxLength) {
            throw bad(field, subject + " legfeljebb " + maxLength + " karakter lehet");
        }
    }

    private void requirePattern(String field, String value, Pattern pattern, String message) {
        if (!pattern.matcher(value).matches()) {
            throw bad(field, message);
        }
    }

    // Üres érték elfogadott; kitöltve a mintának és a hossznak kell megfelelnie
    private void optionalPattern(String field, String value, Pattern pattern, int maxLength, String message) {
        if (!value.isEmpty() && (value.length() > maxLength || !pattern.matcher(value).matches())) {
            throw bad(field, message);
        }
    }

    private void requireOneOf(String field, String value, Set<String> allowed, String message) {
        if (!allowed.contains(value)) {
            throw bad(field, message);
        }
    }

    private ApiException bad(String field, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, field, message);
    }
}
