package hu.csongor.demo.service;

import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

// Időalapú egyszeri kódok (TOTP, RFC 6238): 6 jegyű kód, 30 másodperces időszelet, HMAC-SHA1 – ezt várja a Google Authenticator,
// a Microsoft Authenticator és a legtöbb hasonló alkalmazás. Külső könyvtár nélkül, a JDK saját titkosító osztályaival.
@Component
public class TotpService {

    private static final String BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final int SECRET_BYTES = 20;
    private static final int CODE_DIGITS = 6;
    private static final int CODE_MODULO = 1_000_000;
    private static final long STEP_SECONDS = 30;
    // Az óraeltérés miatt az előző és a következő időszelet kódját is elfogadjuk
    private static final int ALLOWED_DRIFT_STEPS = 1;
    public static final long NO_MATCH = -1;

    private final SecureRandom random = new SecureRandom();

    // Új titok Base32 szövegként (ezt írja be a felhasználó az alkalmazásba)
    public String generateSecret() {

        byte[] bytes = new byte[SECRET_BYTES];
        random.nextBytes(bytes);
        return toBase32(bytes);
    }

    // Az alkalmazásba importálható cím (otpauth://...). A kibocsátó neve az alkalmazásban látszik.
    public String buildOtpauthUrl(String issuer, String accountName, String secret) {

        String label = encode(issuer) + ":" + encode(accountName);
        return "otpauth://totp/" + label + "?secret=" + secret + "&issuer=" + encode(issuer)
                + "&algorithm=SHA1&digits=" + CODE_DIGITS + "&period=" + STEP_SECONDS;
    }

    // Az aktuális időszelet sorszáma
    public long currentStep(long epochSeconds) {
        return epochSeconds / STEP_SECONDS;
    }

    // Az az időszelet, amelyhez a kód tartozik (az elfogadott ablakon belül), vagy NO_MATCH.
    // A lastUsedStep vagy annál régebbi szeletet nem fogadja el, így a lehallgatott kód nem használható újra.
    public long findMatchingStep(String secret, String code, long epochSeconds, Long lastUsedStep) {

        if (code == null || !code.matches("\\d{" + CODE_DIGITS + "}")) {
            return NO_MATCH;
        }
        long current = currentStep(epochSeconds);
        for (int drift = -ALLOWED_DRIFT_STEPS; drift <= ALLOWED_DRIFT_STEPS; drift++) {
            long step = current + drift;
            boolean fresh = lastUsedStep == null || step > lastUsedStep;
            if (fresh && sameText(codeForStep(secret, step), code)) {
                return step;
            }
        }
        return NO_MATCH;
    }

    // Egy időszelet kódja, nullákkal 6 jegyűre egészítve
    String codeForStep(String secret, long step) {

        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(fromBase32(secret), "HmacSHA1"));
            byte[] hash = mac.doFinal(ByteBuffer.allocate(Long.BYTES).putLong(step).array());

            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset] & 0x7F) << 24)
                    | ((hash[offset + 1] & 0xFF) << 16)
                    | ((hash[offset + 2] & 0xFF) << 8)
                    | (hash[offset + 3] & 0xFF);
            return String.format("%0" + CODE_DIGITS + "d", binary % CODE_MODULO);
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("A TOTP kód számítása nem sikerült", exception);
        }
    }

    // Időállandó összehasonlítás: a válaszidőből nem derül ki, hány jegy talált
    private boolean sameText(String first, String second) {
        return MessageDigest.isEqual(first.getBytes(StandardCharsets.UTF_8), second.getBytes(StandardCharsets.UTF_8));
    }

    private String toBase32(byte[] bytes) {

        StringBuilder result = new StringBuilder();
        int buffer = 0;
        int bits = 0;
        for (byte value : bytes) {
            buffer = (buffer << 8) | (value & 0xFF);
            bits += 8;
            while (bits >= 5) {
                result.append(BASE32_ALPHABET.charAt((buffer >> (bits - 5)) & 0x1F));
                bits -= 5;
            }
        }
        if (bits > 0) {
            result.append(BASE32_ALPHABET.charAt((buffer << (5 - bits)) & 0x1F));
        }
        return result.toString();
    }

    private byte[] fromBase32(String text) {

        byte[] bytes = new byte[text.length() * 5 / 8];
        int buffer = 0;
        int bits = 0;
        int index = 0;
        for (char character : text.toCharArray()) {
            buffer = (buffer << 5) | BASE32_ALPHABET.indexOf(character);
            bits += 5;
            if (bits >= 8) {
                bytes[index++] = (byte) ((buffer >> (bits - 8)) & 0xFF);
                bits -= 8;
            }
        }
        return bytes;
    }

    private String encode(String text) {
        return java.net.URLEncoder.encode(text, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
