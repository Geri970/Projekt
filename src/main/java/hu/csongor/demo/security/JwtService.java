package hu.csongor.demo.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Aláírt belépőjegy (JWT, HS256), külső könyvtár nélkül, a JDK saját HMAC-jével.
// Szerkezet: fejléc.törzs.aláírás (mind Base64URL). A törzs csak a felhasználó azonosítóját és a lejáratot tartalmazza.
// A szerepkört és a tiltást nem a token mondja meg, hanem minden kérésnél az adatbázis.
@Component
public class JwtService {

    private static final int MIN_SECRET_LENGTH = 32;
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    // Csak a saját generált alakot fogadjuk el, ezért elég egy szigorú minta (az aláírás ellenőrzése után fut)
    private static final Pattern PAYLOAD_PATTERN = Pattern.compile("^\\{\"sub\":(\\d{1,10}),\"iat\":(\\d{1,12}),\"exp\":(\\d{1,12})\\}$");

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();
    private static final String ENCODED_HEADER = ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));

    private final byte[] secret;
    private final long ttlSeconds;

    public JwtService(
            @Value("${edusphere.jwt.secret}") String secret,
            @Value("${edusphere.jwt.ttl-minutes:120}") long ttlMinutes) {

        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_LENGTH) {
            throw new IllegalStateException("Az edusphere.jwt.secret legalább " + MIN_SECRET_LENGTH + " karakter legyen");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttlSeconds = ttlMinutes * 60;
    }

    public String issue(Integer userId) {
        return issueAt(userId, Instant.now());
    }

    // A felhasználó azonosítója, ha a token érvényes (jó aláírás, nem járt le); különben üres
    public Optional<Integer> verify(String token) {
        return verifyAt(token, Instant.now());
    }

    String issueAt(Integer userId, Instant now) {

        long issuedAt = now.getEpochSecond();
        String payload = "{\"sub\":" + userId + ",\"iat\":" + issuedAt + ",\"exp\":" + (issuedAt + ttlSeconds) + "}";
        String signingInput = ENCODED_HEADER + "." + ENCODER.encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return signingInput + "." + ENCODER.encodeToString(sign(signingInput));
    }

    Optional<Integer> verifyAt(String token, Instant now) {

        if (token == null) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.", -1);
        if (parts.length != 3 || !ENCODED_HEADER.equals(parts[0])) {
            return Optional.empty();
        }
        try {
            byte[] givenSignature = DECODER.decode(parts[2]);
            byte[] expectedSignature = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(givenSignature, expectedSignature)) {
                return Optional.empty();
            }
            Matcher payload = PAYLOAD_PATTERN.matcher(new String(DECODER.decode(parts[1]), StandardCharsets.UTF_8));
            if (!payload.matches() || Long.parseLong(payload.group(3)) <= now.getEpochSecond()) {
                return Optional.empty();
            }
            return Optional.of(Integer.valueOf(payload.group(1)));
        } catch (IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    private byte[] sign(String signingInput) {

        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("A token aláírása nem sikerült", exception);
        }
    }
}
